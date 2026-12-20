const Workout = require('../models/Workout');
const DailyStats = require('../models/DailyStats');
const { getOrCreateGoals } = require('./goalController');
const {
  isValidDateKey,
  getLocalTodayKey,
  shiftDateKey,
} = require('./workoutController');

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function calculateProgressPercent(actual, goal) {
  if (!Number.isFinite(goal) || goal <= 0 || !Number.isFinite(actual) || actual <= 0) {
    return 0;
  }
  return Math.round((actual / goal) * 100);
}

function formatShortDayLabel(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return `${SHORT_DAYS[dt.getUTCDay()]} ${day} ${SHORT_MONTHS[month - 1]}`;
}

function buildDateWindow(endDateKey, days = 7) {
  const keys = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(shiftDateKey(endDateKey, -i));
  }
  return keys;
}

async function computeWeeklyBreakdown(endDateKey) {
  const dateKeys = buildDateWindow(endDateKey, 7);
  const startDateKey = dateKeys[0];

  const [workouts, stepRecords] = await Promise.all([
    Workout.find({
      dateKey: { $gte: startDateKey, $lte: endDateKey },
    }).sort({ dateKey: 1, createdAt: 1 }),
    DailyStats.find({
      dateKey: { $gte: startDateKey, $lte: endDateKey },
    }),
  ]);

  const stepByDay = new Map();
  stepRecords.forEach((rec) => {
    stepByDay.set(rec.dateKey, rec.steps || 0);
  });

  const dayMap = new Map();
  dateKeys.forEach((key) => {
    dayMap.set(key, {
      dateKey: key,
      label: formatShortDayLabel(key),
      steps: stepByDay.get(key) || 0,
      durationMinutes: 0,
      caloriesBurned: 0,
      workoutCount: 0,
    });
  });

  const byExerciseType = {};

  workouts.forEach((workout) => {
    const bucket = dayMap.get(workout.dateKey);
    if (bucket) {
      bucket.durationMinutes += workout.durationMinutes || 0;
      bucket.caloriesBurned += workout.caloriesBurned || 0;
      bucket.workoutCount += 1;
    }
    const type = workout.exerciseType || 'Other';
    if (!byExerciseType[type]) {
      byExerciseType[type] = { count: 0, durationMinutes: 0, caloriesBurned: 0 };
    }
    byExerciseType[type].count += 1;
    byExerciseType[type].durationMinutes += workout.durationMinutes || 0;
    byExerciseType[type].caloriesBurned += workout.caloriesBurned || 0;
  });

  const days = dateKeys.map((key) => dayMap.get(key));

  const totals = days.reduce(
    (acc, day) => {
      acc.steps += day.steps;
      acc.durationMinutes += day.durationMinutes;
      acc.caloriesBurned += day.caloriesBurned;
      acc.workoutCount += day.workoutCount;
      if (day.steps > 0 || day.workoutCount > 0) {
        acc.activeDays += 1;
      }
      return acc;
    },
    { steps: 0, durationMinutes: 0, caloriesBurned: 0, workoutCount: 0, activeDays: 0 }
  );

  const averages = {
    stepsPerDay: Math.round(totals.steps / 7),
    minutesPerDay: Math.round(totals.durationMinutes / 7),
    caloriesPerDay: Math.round(totals.caloriesBurned / 7),
  };

  return {
    startDateKey,
    endDateKey,
    days,
    totals,
    averages,
    byExerciseType,
  };
}

async function getDailyStats(req, res, next) {
  try {
    const requestedDate = req.query.date;
    if (requestedDate && !isValidDateKey(requestedDate)) {
      return res.status(400).json({ message: 'Invalid date parameter (use YYYY-MM-DD).' });
    }

    const dateKey = requestedDate || getLocalTodayKey();

    const [
      todayWorkouts,
      todayStepDoc,
      goals,
      recentWorkouts,
      totalWorkoutsEver,
      weeklyOverview,
    ] = await Promise.all([
      Workout.find({ dateKey }).sort({ createdAt: -1 }),
      DailyStats.findOne({ dateKey }),
      getOrCreateGoals(),
      Workout.find().sort({ dateKey: -1, createdAt: -1 }).limit(5),
      Workout.countDocuments(),
      computeWeeklyBreakdown(dateKey),
    ]);

    const workoutMinutesToday = todayWorkouts.reduce(
      (sum, w) => sum + (w.durationMinutes || 0),
      0
    );
    const caloriesBurnedToday = todayWorkouts.reduce(
      (sum, w) => sum + (w.caloriesBurned || 0),
      0
    );
    const stepsToday = todayStepDoc ? todayStepDoc.steps : 0;
    const workoutsTodayCount = todayWorkouts.length;

    const progress = {
      stepsPercent: calculateProgressPercent(stepsToday, goals.stepsGoal),
      workoutMinutesPercent: calculateProgressPercent(
        workoutMinutesToday,
        goals.workoutMinutesGoal
      ),
      caloriePercent: calculateProgressPercent(
        caloriesBurnedToday,
        goals.calorieGoal
      ),
    };

    res.status(200).json({
      dateKey,
      today: {
        steps: stepsToday,
        stepRecordId: todayStepDoc ? todayStepDoc._id : null,
        caloriesBurned: caloriesBurnedToday,
        workoutMinutes: workoutMinutesToday,
        workoutCount: workoutsTodayCount,
      },
      goals: {
        stepsGoal: goals.stepsGoal,
        workoutMinutesGoal: goals.workoutMinutesGoal,
        calorieGoal: goals.calorieGoal,
      },
      progress,
      recentWorkouts,
      totalWorkoutsEver,
      weeklyOverview: {
        startDateKey: weeklyOverview.startDateKey,
        endDateKey: weeklyOverview.endDateKey,
        totals: weeklyOverview.totals,
        days: weeklyOverview.days,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getWeeklyStats(req, res, next) {
  try {
    const requestedEndDate = req.query.endDate;
    if (requestedEndDate && !isValidDateKey(requestedEndDate)) {
      return res.status(400).json({ message: 'Invalid endDate parameter (use YYYY-MM-DD).' });
    }

    const endDateKey = requestedEndDate || getLocalTodayKey();
    const [weekly, goals] = await Promise.all([
      computeWeeklyBreakdown(endDateKey),
      getOrCreateGoals(),
    ]);

    res.status(200).json({
      ...weekly,
      goals: {
        stepsGoal: goals.stepsGoal,
        workoutMinutesGoal: goals.workoutMinutesGoal,
        calorieGoal: goals.calorieGoal,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDailyStats,
  getWeeklyStats,
};

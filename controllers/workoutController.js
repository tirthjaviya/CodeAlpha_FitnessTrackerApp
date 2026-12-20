const mongoose = require('mongoose');
const Workout = require('../models/Workout');
const { EXERCISE_TYPES } = require('../models/Workout');
const DailyStats = require('../models/DailyStats');

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function isValidDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_PATTERN.test(dateKey)) {
    return false;
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function dateKeyToDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

function getLocalTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateKey(dateKey, deltaDays) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseNonNegativeNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return NaN;
  return parsed;
}

function validateWorkoutInput(body) {
  const exerciseType =
    typeof body.exerciseType === 'string' ? body.exerciseType.trim() : '';
  const dateKey =
    typeof body.dateKey === 'string' && body.dateKey.trim()
      ? body.dateKey.trim()
      : typeof body.activityDate === 'string'
        ? body.activityDate.slice(0, 10)
        : '';

  const durationMinutes = parseNonNegativeNumber(body.durationMinutes);
  const caloriesBurned = parseNonNegativeNumber(body.caloriesBurned);
  const rawSteps =
    body.steps === '' || body.steps === null || body.steps === undefined
      ? 0
      : parseNonNegativeNumber(body.steps);
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  const errors = [];

  if (!EXERCISE_TYPES.includes(exerciseType)) {
    errors.push('Please select a valid exercise type.');
  }

  if (!isValidDateKey(dateKey)) {
    errors.push('Please select a valid activity date (YYYY-MM-DD).');
  }

  if (durationMinutes === null || Number.isNaN(durationMinutes)) {
    errors.push('Workout duration must be a valid number.');
  } else if (durationMinutes < 0) {
    errors.push('Workout duration cannot be negative.');
  } else if (durationMinutes > 1440) {
    errors.push('Workout duration cannot exceed 1440 minutes.');
  }

  if (caloriesBurned === null || Number.isNaN(caloriesBurned)) {
    errors.push('Estimated calories burned must be a valid number.');
  } else if (caloriesBurned < 0) {
    errors.push('Estimated calories cannot be negative.');
  } else if (caloriesBurned > 20000) {
    errors.push('Estimated calories value is too high.');
  }

  if (Number.isNaN(rawSteps)) {
    errors.push('Steps must be a valid number.');
  } else if (rawSteps < 0) {
    errors.push('Steps cannot be negative.');
  } else if (rawSteps > 200000) {
    errors.push('Steps value is too high.');
  }

  if (notes.length > 500) {
    errors.push('Notes cannot exceed 500 characters.');
  }

  return {
    errors,
    data: {
      exerciseType,
      dateKey,
      activityDate: isValidDateKey(dateKey) ? dateKeyToDate(dateKey) : null,
      durationMinutes: Number(durationMinutes),
      caloriesBurned: Number(caloriesBurned),
      steps: Math.round(Number(rawSteps || 0)),
      notes,
    },
  };
}

// Keeps the single DailyStats record in sync when workouts with steps are added, edited, or removed
async function adjustDailySteps(dateKey, deltaSteps) {
  if (!deltaSteps || !isValidDateKey(dateKey)) return;

  const existing = await DailyStats.findOne({ dateKey });
  if (!existing) {
    if (deltaSteps > 0) {
      await DailyStats.create({ dateKey, steps: deltaSteps });
    }
    return;
  }

  const nextSteps = Math.max(0, existing.steps + deltaSteps);
  existing.steps = nextSteps;
  await existing.save();
}

async function getWorkouts(req, res, next) {
  try {
    const {
      search = '',
      type = 'All',
      period = 'all',
      date = '',
      page = '1',
      limit = '12',
    } = req.query;

    const filter = {};

    if (type && type !== 'All' && EXERCISE_TYPES.includes(type)) {
      filter.exerciseType = type;
    }

    if (date && isValidDateKey(date)) {
      filter.dateKey = date;
    } else if (period && period !== 'all') {
      const todayKey = getLocalTodayKey();
      if (period === 'today') {
        filter.dateKey = todayKey;
      } else if (period === '7d') {
        filter.dateKey = { $gte: shiftDateKey(todayKey, -6), $lte: todayKey };
      } else if (period === '30d') {
        filter.dateKey = { $gte: shiftDateKey(todayKey, -29), $lte: todayKey };
      }
    }

    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ exerciseType: pattern }, { notes: pattern }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [workouts, totalCount] = await Promise.all([
      Workout.find(filter)
        .sort({ dateKey: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Workout.countDocuments(filter),
    ]);

    res.status(200).json({
      workouts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getWorkoutById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid workout ID.' });
    }

    const workout = await Workout.findById(id);
    if (!workout) {
      return res.status(404).json({ message: 'Workout not found.' });
    }

    res.status(200).json({ workout });
  } catch (error) {
    next(error);
  }
}

async function createWorkout(req, res, next) {
  try {
    const { errors, data } = validateWorkoutInput(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const workout = await Workout.create(data);
    if (workout.steps > 0) {
      await adjustDailySteps(workout.dateKey, workout.steps);
    }

    res.status(201).json({
      message: 'Activity logged successfully.',
      workout,
    });
  } catch (error) {
    next(error);
  }
}

async function updateWorkout(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid workout ID.' });
    }

    const existing = await Workout.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Workout not found.' });
    }

    const { errors, data } = validateWorkoutInput(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const oldDateKey = existing.dateKey;
    const oldSteps = existing.steps || 0;

    existing.exerciseType = data.exerciseType;
    existing.dateKey = data.dateKey;
    existing.activityDate = data.activityDate;
    existing.durationMinutes = data.durationMinutes;
    existing.caloriesBurned = data.caloriesBurned;
    existing.steps = data.steps;
    existing.notes = data.notes;
    await existing.save();

    if (oldDateKey === data.dateKey) {
      await adjustDailySteps(data.dateKey, data.steps - oldSteps);
    } else {
      await adjustDailySteps(oldDateKey, -oldSteps);
      await adjustDailySteps(data.dateKey, data.steps);
    }

    res.status(200).json({
      message: 'Activity updated successfully.',
      workout: existing,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteWorkout(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid workout ID.' });
    }

    const workout = await Workout.findByIdAndDelete(id);
    if (!workout) {
      return res.status(404).json({ message: 'Workout not found.' });
    }

    if (workout.steps > 0) {
      await adjustDailySteps(workout.dateKey, -workout.steps);
    }

    res.status(200).json({ message: 'Activity deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

async function deleteAllWorkouts(req, res, next) {
  try {
    const [workoutResult, stepsResult] = await Promise.all([
      Workout.deleteMany({}),
      DailyStats.deleteMany({}),
    ]);

    res.status(200).json({
      message: 'All activity history cleared.',
      deletedWorkouts: workoutResult.deletedCount,
      deletedStepRecords: stepsResult.deletedCount,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getWorkouts,
  getWorkoutById,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  deleteAllWorkouts,
  isValidDateKey,
  getLocalTodayKey,
  shiftDateKey,
};

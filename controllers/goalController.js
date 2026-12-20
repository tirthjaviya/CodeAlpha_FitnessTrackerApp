const FitnessGoal = require('../models/FitnessGoal');
const { DEFAULT_GOALS } = require('../models/FitnessGoal');

async function getOrCreateGoals() {
  let goals = await FitnessGoal.findOne({ key: 'default' });
  if (!goals) {
    goals = await FitnessGoal.create({
      key: 'default',
      ...DEFAULT_GOALS,
    });
  }
  return goals;
}

function validateGoalInput(body) {
  const stepsGoal = Number(body.stepsGoal);
  const workoutMinutesGoal = Number(body.workoutMinutesGoal);
  const calorieGoal = Number(body.calorieGoal);

  const errors = [];

  if (!Number.isFinite(stepsGoal) || stepsGoal <= 0) {
    errors.push('Daily steps goal must be greater than 0.');
  } else if (stepsGoal > 200000) {
    errors.push('Daily steps goal is unrealistically high.');
  }

  if (!Number.isFinite(workoutMinutesGoal) || workoutMinutesGoal <= 0) {
    errors.push('Daily workout-minute goal must be greater than 0.');
  } else if (workoutMinutesGoal > 1440) {
    errors.push('Daily workout-minute goal cannot exceed 1440 minutes.');
  }

  if (!Number.isFinite(calorieGoal) || calorieGoal <= 0) {
    errors.push('Daily estimated-calorie goal must be greater than 0.');
  } else if (calorieGoal > 20000) {
    errors.push('Daily estimated-calorie goal is unrealistically high.');
  }

  return {
    errors,
    data: {
      stepsGoal: Math.round(stepsGoal),
      workoutMinutesGoal: Math.round(workoutMinutesGoal),
      calorieGoal: Math.round(calorieGoal),
    },
  };
}

async function getGoals(req, res, next) {
  try {
    const goals = await getOrCreateGoals();
    res.status(200).json({ goals });
  } catch (error) {
    next(error);
  }
}

async function updateGoals(req, res, next) {
  try {
    const { errors, data } = validateGoalInput(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const goals = await FitnessGoal.findOneAndUpdate(
      { key: 'default' },
      { $set: data },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Fitness goals updated.',
      goals,
    });
  } catch (error) {
    next(error);
  }
}

async function resetGoals(req, res, next) {
  try {
    const goals = await FitnessGoal.findOneAndUpdate(
      { key: 'default' },
      { $set: { ...DEFAULT_GOALS } },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Fitness goals reset to defaults.',
      goals,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getOrCreateGoals,
  getGoals,
  updateGoals,
  resetGoals,
};

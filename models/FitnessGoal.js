const mongoose = require('mongoose');

const DEFAULT_GOALS = {
  stepsGoal: 8000,
  workoutMinutesGoal: 45,
  calorieGoal: 400,
};

const fitnessGoalSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    stepsGoal: {
      type: Number,
      required: [true, 'Daily steps goal is required.'],
      min: [1, 'Daily steps goal must be greater than zero.'],
      max: [200000, 'Daily steps goal is too high.'],
      default: DEFAULT_GOALS.stepsGoal,
    },
    workoutMinutesGoal: {
      type: Number,
      required: [true, 'Daily workout-minute goal is required.'],
      min: [1, 'Daily workout-minute goal must be greater than zero.'],
      max: [1440, 'Daily workout-minute goal cannot exceed 1440 minutes.'],
      default: DEFAULT_GOALS.workoutMinutesGoal,
    },
    calorieGoal: {
      type: Number,
      required: [true, 'Daily estimated-calorie goal is required.'],
      min: [1, 'Daily estimated-calorie goal must be greater than zero.'],
      max: [20000, 'Daily estimated-calorie goal is too high.'],
      default: DEFAULT_GOALS.calorieGoal,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('FitnessGoal', fitnessGoalSchema);
module.exports.DEFAULT_GOALS = DEFAULT_GOALS;

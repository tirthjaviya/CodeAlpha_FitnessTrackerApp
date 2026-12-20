const mongoose = require('mongoose');

const EXERCISE_TYPES = [
  'Walking',
  'Running',
  'Cycling',
  'Gym',
  'Yoga',
  'Swimming',
  'Other',
];

const workoutSchema = new mongoose.Schema(
  {
    exerciseType: {
      type: String,
      required: [true, 'Exercise type is required.'],
      enum: {
        values: EXERCISE_TYPES,
        message: 'Exercise type must be one of the supported options.',
      },
    },
    activityDate: {
      type: Date,
      required: [true, 'Activity date is required.'],
    },
    // Stored as YYYY-MM-DD in the user's local calendar so timezone shifts never move a workout to another day
    dateKey: {
      type: String,
      required: [true, 'Date key is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date key must use YYYY-MM-DD format.'],
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Workout duration is required.'],
      min: [0, 'Duration cannot be negative.'],
      max: [1440, 'Duration cannot exceed 1440 minutes in a single day.'],
    },
    caloriesBurned: {
      type: Number,
      required: [true, 'Estimated calories burned is required.'],
      min: [0, 'Estimated calories cannot be negative.'],
      max: [20000, 'Estimated calories value is unrealistically high.'],
    },
    steps: {
      type: Number,
      default: 0,
      min: [0, 'Steps cannot be negative.'],
      max: [200000, 'Steps value is unrealistically high.'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Notes cannot exceed 500 characters.'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Workout', workoutSchema);
module.exports.EXERCISE_TYPES = EXERCISE_TYPES;

const mongoose = require('mongoose');

// Stores one authoritative step total per calendar day (YYYY-MM-DD) to prevent double-counting
const dailyStatsSchema = new mongoose.Schema(
  {
    dateKey: {
      type: String,
      required: [true, 'Date key is required.'],
      unique: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date key must use YYYY-MM-DD format.'],
    },
    steps: {
      type: Number,
      required: [true, 'Steps count is required.'],
      min: [0, 'Steps cannot be negative.'],
      max: [200000, 'Steps value is unrealistically high.'],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('DailyStats', dailyStatsSchema);

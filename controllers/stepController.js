const mongoose = require('mongoose');
const DailyStats = require('../models/DailyStats');
const { isValidDateKey, getLocalTodayKey } = require('./workoutController');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function validateStepInput(body, requireDate = true) {
  const dateKey =
    typeof body.dateKey === 'string' && body.dateKey.trim()
      ? body.dateKey.trim()
      : getLocalTodayKey();
  const parsedSteps = Number(body.steps);
  const errors = [];

  if (requireDate && !isValidDateKey(dateKey)) {
    errors.push('Please provide a valid date (YYYY-MM-DD).');
  }

  if (
    body.steps === '' ||
    body.steps === null ||
    body.steps === undefined ||
    !Number.isFinite(parsedSteps)
  ) {
    errors.push('Steps must be a valid number.');
  } else if (parsedSteps < 0) {
    errors.push('Steps cannot be negative.');
  } else if (parsedSteps > 200000) {
    errors.push('Steps value is too high.');
  }

  return {
    errors,
    data: {
      dateKey,
      steps: Math.round(parsedSteps),
    },
  };
}

async function getSteps(req, res, next) {
  try {
    const { date, start, end } = req.query;

    if (date) {
      if (!isValidDateKey(date)) {
        return res.status(400).json({ message: 'Invalid date format (use YYYY-MM-DD).' });
      }
      const record = await DailyStats.findOne({ dateKey: date });
      return res.status(200).json({
        stepRecord: record || { dateKey: date, steps: 0 },
      });
    }

    const filter = {};
    if (start && end && isValidDateKey(start) && isValidDateKey(end)) {
      filter.dateKey = { $gte: start, $lte: end };
    }

    const stepRecords = await DailyStats.find(filter).sort({ dateKey: -1 }).limit(60);
    res.status(200).json({ stepRecords });
  } catch (error) {
    next(error);
  }
}

// Upserts a single DailyStats record per dateKey so repeated saves update instead of duplicating
async function saveSteps(req, res, next) {
  try {
    const { errors, data } = validateStepInput(req.body || {}, true);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const stepRecord = await DailyStats.findOneAndUpdate(
      { dateKey: data.dateKey },
      { $set: { steps: data.steps } },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Daily steps saved.',
      stepRecord,
    });
  } catch (error) {
    next(error);
  }
}

async function updateStepsById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid step record ID.' });
    }

    const { errors, data } = validateStepInput(req.body || {}, false);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const stepRecord = await DailyStats.findByIdAndUpdate(
      id,
      { $set: { steps: data.steps } },
      { new: true, runValidators: true }
    );

    if (!stepRecord) {
      return res.status(404).json({ message: 'Step record not found.' });
    }

    res.status(200).json({
      message: 'Daily steps updated.',
      stepRecord,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSteps,
  saveSteps,
  updateStepsById,
};

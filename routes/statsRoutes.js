const express = require('express');
const {
  getDailyStats,
  getWeeklyStats,
} = require('../controllers/statsController');

const router = express.Router();

router.get('/daily', getDailyStats);
router.get('/weekly', getWeeklyStats);

module.exports = router;

const express = require('express');
const {
  getGoals,
  updateGoals,
  resetGoals,
} = require('../controllers/goalController');

const router = express.Router();

router.get('/', getGoals);
router.put('/', updateGoals);
router.post('/reset', resetGoals);

module.exports = router;

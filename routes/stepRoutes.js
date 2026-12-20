const express = require('express');
const {
  getSteps,
  saveSteps,
  updateStepsById,
} = require('../controllers/stepController');

const router = express.Router();

router.get('/', getSteps);
router.post('/', saveSteps);
router.put('/:id', updateStepsById);

module.exports = router;

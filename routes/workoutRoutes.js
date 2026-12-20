const express = require('express');
const {
  getWorkouts,
  getWorkoutById,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  deleteAllWorkouts,
} = require('../controllers/workoutController');

const router = express.Router();

router.get('/', getWorkouts);
router.post('/', createWorkout);
router.delete('/', deleteAllWorkouts);

router.get('/:id', getWorkoutById);
router.put('/:id', updateWorkout);
router.delete('/:id', deleteWorkout);

module.exports = router;

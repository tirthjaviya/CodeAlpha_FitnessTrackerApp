require('dotenv').config();

const path = require('path');
const express = require('express');
const connectDB = require('./config/db');
const workoutRoutes = require('./routes/workoutRoutes');
const statsRoutes = require('./routes/statsRoutes');
const goalRoutes = require('./routes/goalRoutes');
const stepRoutes = require('./routes/stepRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Serve Chart.js locally from node_modules so charts work offline too
app.get('/vendor/chart.umd.js', (req, res) => {
  res.sendFile(
    path.join(__dirname, 'node_modules', 'chart.js', 'dist', 'chart.umd.js')
  );
});

// API routes
app.use('/api/workouts', workoutRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/steps', stepRoutes);

app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body.' });
  }

  if (err.name === 'ValidationError') {
    const firstMessage =
      Object.values(err.errors)[0]?.message || 'Validation failed.';
    return res.status(400).json({ message: firstMessage });
  }

  console.error('Server error:', err.message);
  res.status(500).json({
    message: 'Something went wrong on the server. Please try again.',
  });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`StrideLog server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Server did not start because MongoDB connection failed.');
    process.exit(1);
  }
}

startServer();

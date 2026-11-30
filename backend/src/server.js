require('dotenv').config();
const app = require('./app');
const { connectDB, prisma } = require('./config/db');
const { seedTracks } = require('./controllers/track.controller');
const { seedLearningPaths } = require('./controllers/learningPath.controller');

const PORT = process.env.PORT || 5000;
let server;
let isShuttingDown = false;

const startServer = async () => {
  // Connect to Database
  await connectDB();

  // Ensure default tracks exist
  try {
    await seedTracks();
    console.log('✅ Default tracks (UI_UX, FRONTEND, BACKEND) verified.');
  } catch (err) {
    console.warn('⚠️ Track initialization warning:', err.message);
  }

  // Ensure starter learning paths, modules, lessons, and milestones exist
  try {
    const paths = await seedLearningPaths();
    if (paths && paths.length > 0) {
      console.log(`✅ Starter curriculum verified (${paths.length} learning paths).`);
    }
  } catch (err) {
    console.warn('⚠️ Learning paths initialization warning:', err.message);
  }

  server = app.listen(PORT, () => {
    console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

// Graceful shutdown for Render & cPanel Phusion Passenger
const handleShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n${signal} received. Closing HTTP server and database connections...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 5000);
  forceExitTimer.unref();

  const disconnectDb = async () => {
    try {
      await prisma.$disconnect();
      console.log('Database disconnected successfully.');
    } catch (err) {
      console.error('Error disconnecting database:', err.message);
    }
    process.exit(0);
  };

  if (server) {
    server.close(disconnectDb);
  } else {
    await disconnectDb();
  }
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer();

module.exports = app;

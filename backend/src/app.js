const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { prisma } = require('./config/db');
const AppError = require('./utils/AppError');
const errorHandler = require('./middleware/error.middleware');

// Route imports
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const cohortRoutes = require('./routes/cohort.routes');
const trackRoutes = require('./routes/track.routes');
const learningPathRoutes = require('./routes/learningPath.routes');
const moduleRoutes = require('./routes/module.routes');
const lessonRoutes = require('./routes/lesson.routes');
const milestoneRoutes = require('./routes/milestone.routes');
const progressRoutes = require('./routes/progress.routes');
const notificationRoutes = require('./routes/notification.routes');
const capstoneRoutes = require('./routes/capstone.routes');
const assessmentRoutes = require('./routes/assessment.routes');
const competencyRoutes = require('./routes/competency.routes');
const pdpRoutes = require('./routes/pdp.routes');
const auditLogRoutes = require('./routes/auditLog.routes');
const reviewerRoutes = require('./routes/reviewer.routes');
const reportRoutes = require('./routes/report.routes');

const app = express();

// Security and utility middleware
app.use(helmet());

const defaultDevOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

const envOrigins = [
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : []),
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
]
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = new Set([...defaultDevOrigins, ...envOrigins]);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server, curl, Postman, and same-origin requests with no Origin header
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new AppError(`CORS policy: Origin ${origin} is not allowed`, 403));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = 'disconnected';
  }

  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cohorts', cohortRoutes);
app.use('/api/tracks', trackRoutes);
app.use('/api/learning-paths', learningPathRoutes);
app.use('/api/modules', moduleRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/capstones', capstoneRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/competencies', competencyRoutes);
app.use('/api/pdp', pdpRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/reviewers', reviewerRoutes);
app.use('/api/reports', reportRoutes);

// 404 Not Found Handler (Matches any unmatched route)
app.use((req, res, next) => {
  next(new AppError(`Cannot ${req.method} ${req.originalUrl} - Route not found`, 404));
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;

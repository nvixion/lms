const express = require('express');
const router = express.Router();
const {
  getMyProgress,
  getUserProgress,
  getProgressHistory,
} = require('../controllers/progress.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  getUserProgressSchema,
  getProgressHistorySchema,
} = require('../validations/progress.validation');

router.use(authenticate);

router.get('/me', requirePermission(PERMISSIONS.VIEW_CURRICULUM), getMyProgress);
router.get('/history', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(getProgressHistorySchema), getProgressHistory);
router.get('/users/:userId', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(getUserProgressSchema), getUserProgress);

module.exports = router;

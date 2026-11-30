const express = require('express');
const router = express.Router();
const {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getPreferences,
  updatePreferences,
} = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  listNotificationsSchema,
  markReadSchema,
  updatePreferencesSchema,
} = require('../validations/notification.validation');

router.use(authenticate);

// Preferences routes (must precede /:id)
router.get('/preferences', getPreferences);
router.patch('/preferences', validate(updatePreferencesSchema), updatePreferences);

// Read-all route (must precede /:id)
router.patch('/read-all', markAllNotificationsRead);

// List notifications
router.get('/', validate(listNotificationsSchema), listNotifications);

// Mark single notification read
router.patch('/:id/read', validate(markReadSchema), markNotificationRead);

module.exports = router;

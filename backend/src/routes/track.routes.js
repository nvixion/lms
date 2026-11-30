const express = require('express');
const router = express.Router();
const {
  createTrack,
  listTracks,
  getTrackById,
  updateTrack,
  deleteTrack,
  handleSeedTracks,
} = require('../controllers/track.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createTrackSchema,
  updateTrackSchema,
  getTrackByIdSchema,
  deleteTrackSchema,
  listTracksSchema,
} = require('../validations/track.validation');

router.use(authenticate);

// Seed tracks endpoint (must precede /:id)
router.post('/seed', requirePermission(PERMISSIONS.MANAGE_TRACKS), handleSeedTracks);

// Standard CRUD routes
router.post(
  '/',
  requirePermission(PERMISSIONS.MANAGE_TRACKS),
  validate(createTrackSchema),
  createTrack
);

router.get(
  '/',
  requirePermission(PERMISSIONS.VIEW_TRACKS),
  validate(listTracksSchema),
  listTracks
);

router.get(
  '/:id',
  requirePermission(PERMISSIONS.VIEW_TRACKS),
  validate(getTrackByIdSchema),
  getTrackById
);

router.patch(
  '/:id',
  requirePermission(PERMISSIONS.MANAGE_TRACKS),
  validate(updateTrackSchema),
  updateTrack
);

router.delete(
  '/:id',
  requirePermission(PERMISSIONS.MANAGE_TRACKS),
  validate(deleteTrackSchema),
  deleteTrack
);

module.exports = router;

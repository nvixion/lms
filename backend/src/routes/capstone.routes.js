const express = require('express');
const router = express.Router();
const {
  listCapstones,
  getCohortCapstone,
  getCapstoneById,
  createCapstone,
  updateCapstone,
  deleteCapstone,
  submitStage,
  reviewStage,
} = require('../controllers/capstone.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createCapstoneSchema,
  updateCapstoneSchema,
  getCapstoneByIdSchema,
  getCohortCapstoneSchema,
  deleteCapstoneSchema,
  submitStageSchema,
  reviewStageSchema,
} = require('../validations/capstone.validation');

router.use(authenticate);

// Specific cohort lookup (must precede generic /:id)
router.get(
  '/cohort/:cohortId',
  requirePermission(PERMISSIONS.VIEW_CAPSTONES),
  validate(getCohortCapstoneSchema),
  getCohortCapstone
);

// Review stage submit & review
router.post(
  '/:id/stages/:stage/submit',
  requirePermission(PERMISSIONS.SUBMIT_CAPSTONES),
  validate(submitStageSchema),
  submitStage
);

router.patch(
  '/:id/stages/:stage/review',
  requirePermission(PERMISSIONS.REVIEW_CAPSTONES),
  validate(reviewStageSchema),
  reviewStage
);

// CRUD routes
router.get(
  '/',
  requirePermission(PERMISSIONS.VIEW_CAPSTONES),
  listCapstones
);

router.get(
  '/:id',
  requirePermission(PERMISSIONS.VIEW_CAPSTONES),
  validate(getCapstoneByIdSchema),
  getCapstoneById
);

router.post(
  '/',
  requirePermission(PERMISSIONS.MANAGE_CAPSTONES),
  validate(createCapstoneSchema),
  createCapstone
);

router.patch(
  '/:id',
  requirePermission(PERMISSIONS.MANAGE_CAPSTONES),
  validate(updateCapstoneSchema),
  updateCapstone
);

router.delete(
  '/:id',
  requirePermission(PERMISSIONS.MANAGE_CAPSTONES),
  validate(deleteCapstoneSchema),
  deleteCapstone
);

module.exports = router;

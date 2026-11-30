const express = require('express');
const router = express.Router();
const {
  createCohort,
  listCohorts,
  getCohortById,
  updateCohort,
  deleteCohort,
  enrollMembers,
  removeMember,
  enrollCsv,
} = require('../controllers/cohort.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createCohortSchema,
  updateCohortSchema,
  getCohortByIdSchema,
  deleteCohortSchema,
  listCohortsSchema,
  enrollMembersSchema,
  removeMemberSchema,
  enrollCsvSchema,
} = require('../validations/cohort.validation');

router.use(authenticate);

// Member enrollment & removal (must precede generic /:id route)
router.post(
  '/:id/members',
  requirePermission(PERMISSIONS.MANAGE_COHORTS),
  validate(enrollMembersSchema),
  enrollMembers
);

router.post(
  '/:id/enroll-csv',
  requirePermission(PERMISSIONS.MANAGE_COHORTS),
  validate(enrollCsvSchema),
  enrollCsv
);

router.delete(
  '/:id/members/:userId',
  requirePermission(PERMISSIONS.MANAGE_COHORTS),
  validate(removeMemberSchema),
  removeMember
);

// Standard CRUD routes
router.post(
  '/',
  requirePermission(PERMISSIONS.MANAGE_COHORTS),
  validate(createCohortSchema),
  createCohort
);

router.get(
  '/',
  requirePermission(PERMISSIONS.VIEW_COHORTS),
  validate(listCohortsSchema),
  listCohorts
);

router.get(
  '/:id',
  requirePermission(PERMISSIONS.VIEW_COHORTS),
  validate(getCohortByIdSchema),
  getCohortById
);

router.patch(
  '/:id',
  requirePermission(PERMISSIONS.MANAGE_COHORTS),
  validate(updateCohortSchema),
  updateCohort
);

router.delete(
  '/:id',
  requirePermission(PERMISSIONS.MANAGE_COHORTS),
  validate(deleteCohortSchema),
  deleteCohort
);

module.exports = router;

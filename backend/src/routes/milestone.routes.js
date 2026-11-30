const express = require('express');
const router = express.Router();
const {
  listMilestones,
  getMilestoneById,
  createMilestone,
  submitMilestone,
  getSubmissionsQueue,
  reviewSubmission,
} = require('../controllers/milestone.controller');
const {
  authenticate,
  requirePermission,
} = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createMilestoneSchema,
  getMilestonesSchema,
  getMilestoneByIdSchema,
  submitMilestoneSchema,
  reviewSubmissionSchema,
  queueSubmissionsSchema,
} = require('../validations/milestone.validation');

router.use(authenticate);

// Submissions queue and review (placed before /:id parameter)
router.get(
  '/submissions/queue',
  requirePermission(PERMISSIONS.REVIEW_MILESTONES),
  validate(queueSubmissionsSchema),
  getSubmissionsQueue
);

router.patch(
  '/submissions/:submissionId/review',
  requirePermission(PERMISSIONS.REVIEW_MILESTONES),
  validate(reviewSubmissionSchema),
  reviewSubmission
);

// General milestone routes
router.get('/', requirePermission(PERMISSIONS.VIEW_MILESTONES), validate(getMilestonesSchema), listMilestones);
router.post('/', requirePermission(PERMISSIONS.MANAGE_MILESTONES), validate(createMilestoneSchema), createMilestone);
router.get('/:id', requirePermission(PERMISSIONS.VIEW_MILESTONES), validate(getMilestoneByIdSchema), getMilestoneById);
router.post('/:id/submit', requirePermission(PERMISSIONS.SUBMIT_MILESTONES), validate(submitMilestoneSchema), submitMilestone);

module.exports = router;

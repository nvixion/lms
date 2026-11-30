const express = require('express');
const router = express.Router();
const {
  listAssessments,
  getAssessmentById,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  submitAssessment,
  getMyAttempts,
  getSubmissionsQueue,
  gradeAttempt,
} = require('../controllers/assessment.controller');
const { authenticate, authorizeRoles, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createAssessmentSchema,
  updateAssessmentSchema,
  assessmentIdParamSchema,
  submitAssessmentSchema,
  gradeAttemptSchema,
} = require('../validations/assessment.validation');

router.use(authenticate);

// Pending queue & grading (must precede /:id)
router.get(
  '/submissions/queue',
  authorizeRoles('ADMIN', 'MENTOR', 'REVIEWER'),
  getSubmissionsQueue
);

router.patch(
  '/attempts/:attemptId/grade',
  authorizeRoles('ADMIN', 'MENTOR', 'REVIEWER'),
  validate(gradeAttemptSchema),
  gradeAttempt
);

// Assessment attempt history & submission
router.get('/:id/attempts/me', validate(assessmentIdParamSchema), getMyAttempts);
router.post('/:id/submit', validate(submitAssessmentSchema), submitAssessment);

// Standard CRUD
router.get('/', listAssessments);
router.get('/:id', validate(assessmentIdParamSchema), getAssessmentById);
router.post(
  '/',
  authorizeRoles('ADMIN', 'MENTOR'),
  validate(createAssessmentSchema),
  createAssessment
);
router.patch(
  '/:id',
  authorizeRoles('ADMIN', 'MENTOR'),
  validate(updateAssessmentSchema),
  updateAssessment
);
router.delete(
  '/:id',
  authorizeRoles('ADMIN'),
  validate(assessmentIdParamSchema),
  deleteAssessment
);

module.exports = router;

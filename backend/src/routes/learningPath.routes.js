const express = require('express');
const router = express.Router();
const {
  listLearningPaths,
  getLearningPathById,
  createLearningPath,
  updateLearningPath,
  deleteLearningPath,
  handleSeedLearningPaths,
} = require('../controllers/learningPath.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createLearningPathSchema,
  updateLearningPathSchema,
  deleteLearningPathSchema,
  listLearningPathsSchema,
  getLearningPathByIdSchema,
} = require('../validations/learningPath.validation');

router.use(authenticate);

router.get('/', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(listLearningPathsSchema), listLearningPaths);
router.post('/seed', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), handleSeedLearningPaths);
router.get('/:id', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(getLearningPathByIdSchema), getLearningPathById);
router.post('/', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(createLearningPathSchema), createLearningPath);
router.patch('/:id', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(updateLearningPathSchema), updateLearningPath);
router.delete('/:id', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(deleteLearningPathSchema), deleteLearningPath);

module.exports = router;

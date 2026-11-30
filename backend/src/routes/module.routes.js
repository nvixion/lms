const express = require('express');
const router = express.Router();
const {
  listModules,
  getModuleById,
  createModule,
  updateModule,
  deleteModule,
  reorderModules,
} = require('../controllers/module.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createModuleSchema,
  listModulesSchema,
  getModuleByIdSchema,
  updateModuleSchema,
  deleteModuleSchema,
  reorderModulesSchema,
} = require('../validations/module.validation');

router.use(authenticate);

// Reorder modules (must precede /:id)
router.patch('/reorder', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(reorderModulesSchema), reorderModules);

router.get('/', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(listModulesSchema), listModules);
router.post('/', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(createModuleSchema), createModule);
router.get('/:id', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(getModuleByIdSchema), getModuleById);
router.patch('/:id', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(updateModuleSchema), updateModule);
router.delete('/:id', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(deleteModuleSchema), deleteModule);

module.exports = router;

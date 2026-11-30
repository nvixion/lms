const express = require('express');
const router = express.Router();
const {
  getMe,
  updateMe,
  listUsers,
  getUserById,
  assignUser,
  updateUserAdmin,
  deleteUser,
  getMentorMentees,
  getRoleMatrix,
  updateUserRole,
} = require('../controllers/user.controller');
const {
  authenticate,
  authorizeRoles,
  requirePermission,
} = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  getUserByIdSchema,
  updateMeSchema,
  listUsersSchema,
  assignUserSchema,
  updateUserAdminSchema,
  deleteUserSchema,
  getMentorMenteesSchema,
} = require('../validations/user.validation');

router.use(authenticate);

// Profile routes
router.get('/me', getMe);
router.patch('/me', validate(updateMeSchema), updateMe);

// Mentorship route (must precede /:id)
router.get('/mentors/:mentorId/mentees', validate(getMentorMenteesSchema), getMentorMentees);

// Role & Permission Matrix (must precede /:id)
router.get('/roles/matrix', authorizeRoles('ADMIN'), getRoleMatrix);

// User management routes
router.get('/', requirePermission(PERMISSIONS.VIEW_USERS), validate(listUsersSchema), listUsers);
router.get('/:id', validate(getUserByIdSchema), getUserById);
router.patch('/:id/role', authorizeRoles('ADMIN'), updateUserRole);
router.patch('/:id/assign', requirePermission(PERMISSIONS.MANAGE_USERS), validate(assignUserSchema), assignUser);
router.patch('/:id', requirePermission(PERMISSIONS.MANAGE_USERS), validate(updateUserAdminSchema), updateUserAdmin);
router.delete('/:id', requirePermission(PERMISSIONS.MANAGE_USERS), validate(deleteUserSchema), deleteUser);

module.exports = router;

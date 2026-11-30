const express = require('express');
const router = express.Router();
const {
  listLessons,
  getLessonById,
  createLesson,
  updateLesson,
  deleteLesson,
  completeLesson,
  reorderLessons,
  toggleBookmark,
  getBookmarksMe,
  getLessonComments,
  createLessonComment,
} = require('../controllers/lesson.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { PERMISSIONS } = require('../config/permissions');
const {
  createLessonSchema,
  listLessonsSchema,
  getLessonByIdSchema,
  updateLessonSchema,
  deleteLessonSchema,
  completeLessonSchema,
  reorderLessonsSchema,
  lessonIdParamSchema,
  createCommentSchema,
} = require('../validations/lesson.validation');

router.use(authenticate);

// Specific paths preceding /:id
router.patch('/reorder', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(reorderLessonsSchema), reorderLessons);
router.get('/bookmarks/me', getBookmarksMe);

// Comments and Bookmarks for a lesson
router.post('/:id/bookmark', validate(lessonIdParamSchema), toggleBookmark);
router.get('/:id/comments', validate(lessonIdParamSchema), getLessonComments);
router.post('/:id/comments', validate(createCommentSchema), createLessonComment);

router.get('/', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(listLessonsSchema), listLessons);
router.post('/', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(createLessonSchema), createLesson);
router.get('/:id', requirePermission(PERMISSIONS.VIEW_CURRICULUM), validate(getLessonByIdSchema), getLessonById);
router.patch('/:id', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(updateLessonSchema), updateLesson);
router.delete('/:id', requirePermission(PERMISSIONS.MANAGE_CURRICULUM), validate(deleteLessonSchema), deleteLesson);
router.post('/:id/complete', requirePermission(PERMISSIONS.COMPLETE_LESSONS), validate(completeLessonSchema), completeLesson);

module.exports = router;

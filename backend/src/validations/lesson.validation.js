const { z } = require('zod');

const createLessonSchema = {
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters long'),
    content: z.string().trim().optional(),
    resourceUrl: z.string().url('Invalid resource URL').optional().nullable().or(z.literal('')),
    order: z.number({ required_error: 'Order is required' }).int().min(1, 'Order must be a positive integer'),
    durationMins: z.number().int().min(1).default(15),
    type: z.enum(['READING', 'VIDEO', 'EXERCISE', 'QUIZ']).default('READING'),
    moduleId: z.string({ required_error: 'moduleId is required' }).uuid('Invalid moduleId UUID format'),
  }),
};

const listLessonsSchema = {
  query: z.object({
    moduleId: z.string().uuid('Invalid moduleId UUID format').optional(),
    search: z.string().trim().optional(),
  }),
};

const getLessonByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Lesson ID format'),
  }),
};

const updateLessonSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Lesson ID format'),
  }),
  body: z.object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters long').optional(),
    content: z.string().trim().optional().nullable(),
    resourceUrl: z.string().url('Invalid resource URL').optional().nullable().or(z.literal('')),
    videoUrl: z.string().url('Invalid video URL').optional().nullable().or(z.literal('')),
    attachmentUrl: z.string().url('Invalid attachment URL').optional().nullable().or(z.literal('')),
    isPublished: z.boolean().optional(),
    order: z.number().int().min(1).optional(),
    durationMins: z.number().int().min(1).optional(),
    type: z.enum(['READING', 'VIDEO', 'EXERCISE', 'QUIZ']).optional(),
    moduleId: z.string().uuid('Invalid moduleId UUID format').optional(),
  }),
};

const deleteLessonSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Lesson ID format'),
  }),
};

const completeLessonSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Lesson ID format'),
  }),
  body: z.object({
    completed: z.boolean().optional(),
  }).optional(),
};

const reorderLessonsSchema = {
  body: z.object({
    items: z
      .array(
        z.object({
          id: z.string().uuid('Invalid lesson ID format'),
          order: z.number().int().min(1, 'Order must be a positive integer'),
        })
      )
      .min(1, 'At least one lesson order item is required'),
  }),
};

const lessonIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Lesson ID format'),
  }),
};

const createCommentSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Lesson ID format'),
  }),
  body: z.object({
    content: z.string({ required_error: 'Content is required' }).trim().min(1, 'Comment cannot be empty'),
  }),
};

module.exports = {
  createLessonSchema,
  listLessonsSchema,
  getLessonByIdSchema,
  updateLessonSchema,
  deleteLessonSchema,
  completeLessonSchema,
  reorderLessonsSchema,
  lessonIdParamSchema,
  createCommentSchema,
};

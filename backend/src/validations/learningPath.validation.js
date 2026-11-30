const { z } = require('zod');

const createLearningPathSchema = {
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters long'),
    description: z.string().trim().optional().nullable(),
    trackId: z.string({ required_error: 'trackId is required' }).uuid('Invalid trackId UUID format'),
    cohortId: z.string().uuid('Invalid cohortId UUID format').optional().nullable(),
  }),
};

const updateLearningPathSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Learning Path ID format'),
  }),
  body: z.object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters long').optional(),
    description: z.string().trim().optional().nullable(),
    trackId: z.string().uuid('Invalid trackId UUID format').optional(),
    cohortId: z.string().uuid('Invalid cohortId UUID format').optional().nullable(),
  }),
};

const deleteLearningPathSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Learning Path ID format'),
  }),
};

const listLearningPathsSchema = {
  query: z.object({
    trackId: z.string().optional(),
    trackCode: z.enum(['UI_UX', 'FRONTEND', 'BACKEND']).optional(),
    cohortId: z.string().uuid('Invalid cohortId UUID format').optional(),
  }),
};

const getLearningPathByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Learning Path ID format'),
  }),
};

module.exports = {
  createLearningPathSchema,
  updateLearningPathSchema,
  deleteLearningPathSchema,
  listLearningPathsSchema,
  getLearningPathByIdSchema,
};

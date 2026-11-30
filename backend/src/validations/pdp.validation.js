const { z } = require('zod');

const createPdpSchema = {
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters'),
    targetRole: z.string({ required_error: 'targetRole is required' }).trim().min(2, 'Target role is required'),
    goals: z
      .array(
        z.object({
          id: z.string().optional(),
          title: z.string().trim().min(1, 'Goal title cannot be empty'),
          category: z.string().trim().optional().nullable(),
          targetDate: z.string().optional().nullable(),
          status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']).default('NOT_STARTED'),
          progress: z.number().min(0).max(100).default(0),
        })
      )
      .optional()
      .default([]),
  }),
};

const updatePdpSchema = {
  params: z.object({
    id: z.string().uuid('Invalid PDP ID format'),
  }),
  body: z.object({
    title: z.string().trim().min(2).optional(),
    targetRole: z.string().trim().min(2).optional(),
    goals: z.array(z.any()).optional(),
  }),
};

const pdpIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid PDP ID format'),
  }),
};

module.exports = {
  createPdpSchema,
  updatePdpSchema,
  pdpIdParamSchema,
};

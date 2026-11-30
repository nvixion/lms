const { z } = require('zod');

const createModuleSchema = {
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters long'),
    description: z.string().trim().optional(),
    order: z.number({ required_error: 'Order is required' }).int().min(1, 'Order must be a positive integer'),
    durationMins: z.number().int().min(1).default(30),
    dueDate: z.string().datetime({ message: 'dueDate must be a valid ISO datetime' }).optional().nullable(),
    learningPathId: z.string({ required_error: 'learningPathId is required' }).uuid('Invalid learningPathId UUID format'),
    prerequisiteModuleId: z.string().uuid('Invalid prerequisiteModuleId UUID format').optional().nullable(),
    isLockedByDefault: z.boolean().optional(),
  }),
};

const listModulesSchema = {
  query: z.object({
    learningPathId: z.string().uuid('Invalid learningPathId UUID format').optional(),
  }),
};

const getModuleByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Module ID format'),
  }),
};

const updateModuleSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Module ID format'),
  }),
  body: z.object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters long').optional(),
    description: z.string().trim().optional().nullable(),
    order: z.number().int().min(1).optional(),
    durationMins: z.number().int().min(1).optional(),
    dueDate: z.string().datetime({ message: 'dueDate must be a valid ISO datetime' }).optional().nullable(),
    learningPathId: z.string().uuid('Invalid learningPathId UUID format').optional(),
    prerequisiteModuleId: z.string().uuid('Invalid prerequisiteModuleId UUID format').optional().nullable(),
    isLockedByDefault: z.boolean().optional(),
  }),
};

const deleteModuleSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Module ID format'),
  }),
};

const reorderModulesSchema = {
  body: z.object({
    items: z
      .array(
        z.object({
          id: z.string().uuid('Invalid module ID format'),
          order: z.number().int().min(1, 'Order must be a positive integer'),
        })
      )
      .min(1, 'At least one module order item is required'),
  }),
};

module.exports = {
  createModuleSchema,
  listModulesSchema,
  getModuleByIdSchema,
  updateModuleSchema,
  deleteModuleSchema,
  reorderModulesSchema,
};

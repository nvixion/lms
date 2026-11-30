const { z } = require('zod');

const getUserProgressSchema = {
  params: z.object({
    userId: z.string().uuid('Invalid User ID format'),
  }),
};

const getProgressHistorySchema = {
  query: z.object({
    page: z.string().regex(/^\d+$/, 'Page must be a positive integer').optional(),
    limit: z.string().regex(/^\d+$/, 'Limit must be a positive integer').optional(),
    completedOnly: z.enum(['true', 'false']).optional(),
  }),
};

module.exports = {
  getUserProgressSchema,
  getProgressHistorySchema,
};

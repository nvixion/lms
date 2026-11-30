const { z } = require('zod');

const createCohortSchema = {
  body: z
    .object({
      name: z
        .string({ required_error: 'Cohort name is required' })
        .trim()
        .min(2, 'Cohort name must be at least 2 characters long')
        .max(100, 'Cohort name cannot exceed 100 characters'),
      description: z.string().trim().optional().nullable(),
      startDate: z
        .string({ required_error: 'startDate is required' })
        .refine((val) => !isNaN(Date.parse(val)), {
          message: 'Invalid startDate format. Please provide a valid ISO date string.',
        }),
      endDate: z
        .string({ required_error: 'endDate is required' })
        .refine((val) => !isNaN(Date.parse(val)), {
          message: 'Invalid endDate format. Please provide a valid ISO date string.',
        }),
      isActive: z.boolean().optional().default(true),
    })
    .refine((data) => new Date(data.startDate) < new Date(data.endDate), {
      message: 'startDate must be before endDate.',
      path: ['endDate'],
    }),
};

const updateCohortSchema = {
  params: z.object({
    id: z.string().uuid('Invalid cohort ID format'),
  }),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Cohort name must be at least 2 characters long')
        .max(100, 'Cohort name cannot exceed 100 characters')
        .optional(),
      description: z.string().trim().optional().nullable(),
      startDate: z
        .string()
        .refine((val) => !isNaN(Date.parse(val)), {
          message: 'Invalid startDate format. Please provide a valid ISO date string.',
        })
        .optional(),
      endDate: z
        .string()
        .refine((val) => !isNaN(Date.parse(val)), {
          message: 'Invalid endDate format. Please provide a valid ISO date string.',
        })
        .optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) => {
        if (data.startDate && data.endDate) {
          return new Date(data.startDate) < new Date(data.endDate);
        }
        return true;
      },
      {
        message: 'startDate must be before endDate.',
        path: ['endDate'],
      }
    ),
};

const getCohortByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid cohort ID format'),
  }),
};

const deleteCohortSchema = {
  params: z.object({
    id: z.string().uuid('Invalid cohort ID format'),
  }),
};

const listCohortsSchema = {
  query: z.object({
    page: z
      .string()
      .regex(/^\d+$/, 'Page must be a positive integer')
      .optional(),
    limit: z
      .string()
      .regex(/^\d+$/, 'Limit must be a positive integer')
      .optional(),
    search: z.string().optional(),
    isActive: z.enum(['true', 'false']).optional(),
  }),
};

const enrollMembersSchema = {
  params: z.object({
    id: z.string().uuid('Invalid cohort ID format'),
  }),
  body: z.object({
    userIds: z
      .array(z.string().uuid('Invalid user ID UUID format'), {
        required_error: 'userIds array is required',
      })
      .min(1, 'At least one userId is required'),
    trackId: z.string().uuid('Invalid trackId UUID format').optional().nullable(),
    primaryMentorId: z.string().uuid('Invalid primaryMentorId UUID format').optional().nullable(),
  }),
};

const removeMemberSchema = {
  params: z.object({
    id: z.string().uuid('Invalid cohort ID format'),
    userId: z.string().uuid('Invalid user ID format'),
  }),
};

const enrollCsvSchema = {
  params: z.object({
    id: z.string().uuid('Invalid cohort ID format'),
  }),
  body: z.object({
    rows: z
      .array(
        z.object({
          fullName: z
            .string({ required_error: 'fullName is required' })
            .trim()
            .min(1, 'fullName cannot be empty'),
          email: z
            .string({ required_error: 'email is required' })
            .email('Invalid email address'),
          trackCode: z.string().optional().nullable(),
          mentorEmail: z.string().email('Invalid mentor email address').optional().nullable(),
        })
      )
      .min(1, 'At least one row is required'),
  }),
};

module.exports = {
  createCohortSchema,
  updateCohortSchema,
  getCohortByIdSchema,
  deleteCohortSchema,
  listCohortsSchema,
  enrollMembersSchema,
  removeMemberSchema,
  enrollCsvSchema,
};

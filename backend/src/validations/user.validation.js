const { z } = require('zod');

const getUserByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID format'),
  }),
};

const updateMeSchema = {
  body: z.object({
    bio: z.string().trim().optional(),
    avatarUrl: z.string().url('Invalid avatar URL').optional().nullable().or(z.literal('')),
    skills: z.array(z.string()).optional(),
    portfolioLinks: z.array(z.string()).optional(),
  }),
};

const listUsersSchema = {
  query: z.object({
    role: z.enum(['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER']).optional(),
    cohortId: z.string().uuid().optional(),
    trackId: z.string().uuid().optional(),
    search: z.string().trim().optional(),
    page: z.string().regex(/^\d+$/).optional(),
    limit: z.string().regex(/^\d+$/).optional(),
  }),
};

const assignUserSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID format'),
  }),
  body: z.object({
    role: z.enum(['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER']).optional(),
    cohortId: z.string().uuid('Invalid cohortId UUID').optional().nullable(),
    trackId: z.string().uuid('Invalid trackId UUID').optional().nullable(),
    primaryMentorId: z.string().uuid('Invalid primaryMentorId UUID').optional().nullable(),
  }),
};

const updateUserAdminSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID format'),
  }),
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').optional(),
    role: z.enum(['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER']).optional(),
    isVerified: z.boolean().optional(),
    cohortId: z.string().uuid('Invalid cohortId UUID').optional().nullable(),
    trackId: z.string().uuid('Invalid trackId UUID').optional().nullable(),
    primaryMentorId: z.string().uuid('Invalid primaryMentorId UUID').optional().nullable(),
  }),
};

const deleteUserSchema = {
  params: z.object({
    id: z.string().uuid('Invalid user ID format'),
  }),
};

const getMentorMenteesSchema = {
  params: z.object({
    mentorId: z.string().uuid('Invalid mentor ID format'),
  }),
};

module.exports = {
  getUserByIdSchema,
  updateMeSchema,
  listUsersSchema,
  assignUserSchema,
  updateUserAdminSchema,
  deleteUserSchema,
  getMentorMenteesSchema,
};

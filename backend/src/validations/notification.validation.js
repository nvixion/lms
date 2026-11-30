const { z } = require('zod');

const listNotificationsSchema = {
  query: z.object({
    unreadOnly: z.enum(['true', 'false']).optional(),
    type: z
      .enum([
        'MENTOR_FEEDBACK',
        'REVIEW_UPDATE',
        'OVERDUE_ASSESSMENT',
        'OVERDUE_MILESTONE',
        'UPCOMING_DEADLINE',
      ])
      .optional(),
  }),
};

const markReadSchema = {
  params: z.object({
    id: z.string().uuid('Invalid notification ID format'),
  }),
};

const updatePreferencesSchema = {
  body: z.object({
    mentorFeedback: z.boolean().optional(),
    reviewUpdates: z.boolean().optional(),
    overdueAssessments: z.boolean().optional(),
    overdueMilestones: z.boolean().optional(),
    upcomingDeadlines: z.boolean().optional(),
    emailDigest: z.boolean().optional(),
  }),
};

module.exports = {
  listNotificationsSchema,
  markReadSchema,
  updatePreferencesSchema,
};

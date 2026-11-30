const { z } = require('zod');

const createCompetencySchema = {
  body: z.object({
    userId: z.string({ required_error: 'userId is required' }).uuid('Invalid userId UUID format'),
    periodLabel: z.string({ required_error: 'periodLabel is required' }).trim().min(2, 'Period label is required'),
    skills: z
      .array(
        z.object({
          skill: z.string().trim().min(1, 'Skill name cannot be empty'),
          score: z.number().min(0, 'Score cannot be negative'),
          maxScore: z.number().min(1).default(100),
          notes: z.string().trim().optional().nullable(),
        })
      )
      .min(1, 'At least one skill is required'),
    overallScore: z.number().min(0).max(100).optional().nullable(),
  }),
};

const getUserCompetenciesSchema = {
  params: z.object({
    userId: z.string().uuid('Invalid userId UUID format'),
  }),
};

module.exports = {
  createCompetencySchema,
  getUserCompetenciesSchema,
};

const { z } = require('zod');

const questionSchema = z.object({
  id: z.string().optional(),
  prompt: z.string().optional(),
  type: z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE']).optional(),
  options: z.array(z.string()).optional(),
  correctAnswers: z.any().optional(),
  points: z.number().optional(),
}).passthrough();

const createAssessmentSchema = {
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).trim().min(3, 'Title must be at least 3 characters long'),
    description: z.string().trim().optional().nullable(),
    type: z.enum(['QUIZ', 'ASSIGNMENT'], {
      errorMap: () => ({ message: "Type must be either 'QUIZ' or 'ASSIGNMENT'" }),
    }),
    trackId: z.string().uuid('Invalid trackId UUID format').optional().nullable(),
    moduleId: z.string().uuid('Invalid moduleId UUID format').optional().nullable(),
    instructions: z.string().trim().optional().nullable(),
    durationMinutes: z.number().int().min(1).optional().nullable(),
    maxAttempts: z.number().int().min(1).optional().default(1),
    dueDate: z
      .string()
      .optional()
      .nullable()
      .refine((val) => !val || !isNaN(Date.parse(val)), {
        message: 'Invalid dueDate format',
      }),
    allowLate: z.boolean().optional().default(true),
    allowResubmit: z.boolean().optional().default(false),
    randomizeQuestions: z.boolean().optional().default(false),
    questions: z.array(questionSchema).optional().default([]),
    rubricCriteria: z.array(z.any()).optional().default([]),
    isPublished: z.boolean().optional().default(true),
  }),
};

const updateAssessmentSchema = {
  params: z.object({
    id: z.string().uuid('Invalid assessment ID format'),
  }),
  body: z.object({
    title: z.string().trim().min(3).optional(),
    description: z.string().trim().optional().nullable(),
    type: z.enum(['QUIZ', 'ASSIGNMENT']).optional(),
    trackId: z.string().uuid().optional().nullable(),
    moduleId: z.string().uuid().optional().nullable(),
    instructions: z.string().trim().optional().nullable(),
    durationMinutes: z.number().int().min(1).optional().nullable(),
    maxAttempts: z.number().int().min(1).optional(),
    dueDate: z
      .string()
      .optional()
      .nullable()
      .refine((val) => !val || !isNaN(Date.parse(val)), {
        message: 'Invalid dueDate format',
      }),
    allowLate: z.boolean().optional(),
    allowResubmit: z.boolean().optional(),
    randomizeQuestions: z.boolean().optional(),
    questions: z.array(questionSchema).optional(),
    rubricCriteria: z.array(z.any()).optional(),
    isPublished: z.boolean().optional(),
  }),
};

const assessmentIdParamSchema = {
  params: z.object({
    id: z.string().uuid('Invalid assessment ID format'),
  }),
};

const submitAssessmentSchema = {
  params: z.object({
    id: z.string().uuid('Invalid assessment ID format'),
  }),
  body: z.object({
    answers: z.any().optional(),
    fileUrl: z.string().url('Invalid file URL').optional().nullable().or(z.literal('')),
    notes: z.string().trim().optional().nullable(),
  }),
};

const gradeAttemptSchema = {
  params: z.object({
    attemptId: z.string().uuid('Invalid attempt ID format'),
  }),
  body: z.object({
    criterionScores: z
      .array(
        z.object({
          criterionId: z.string(),
          score: z.number(),
          feedback: z.string().optional().nullable(),
        })
      )
      .optional(),
    score: z.number().optional().nullable(),
    mentorFeedback: z.string().trim().optional().nullable(),
    status: z.enum(['GRADED', 'APPROVED', 'CHANGES_REQUESTED']).optional(),
  }),
};

module.exports = {
  createAssessmentSchema,
  updateAssessmentSchema,
  assessmentIdParamSchema,
  submitAssessmentSchema,
  gradeAttemptSchema,
};

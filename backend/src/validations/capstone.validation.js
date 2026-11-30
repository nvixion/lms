const { z } = require('zod');

const STAGES = [
  'PRD_SIGNOFF',
  'DESIGN_REVIEW',
  'MVP_DEMO',
  'MIDPOINT_REVIEW',
  'FINAL_DEMO',
];

const REVIEW_STATUSES = [
  'NOT_STARTED',
  'SUBMITTED',
  'CHANGES_REQUESTED',
  'APPROVED',
];

const createCapstoneSchema = {
  body: z.object({
    cohortId: z.string().uuid('Invalid cohort ID format'),
    title: z.string().trim().min(3, 'Title must be at least 3 characters long'),
    projectScope: z
      .string()
      .trim()
      .min(10, 'Project scope must be at least 10 characters long'),
    repoUrl: z.string().url('Invalid repo URL').optional().nullable().or(z.literal('')),
    figmaUrl: z.string().url('Invalid Figma URL').optional().nullable().or(z.literal('')),
    liveDemoUrl: z.string().url('Invalid Live Demo URL').optional().nullable().or(z.literal('')),
    sprintPlans: z.array(z.any()).optional(),
    deliverables: z.array(z.any()).optional(),
    checkpoints: z.array(z.any()).optional(),
  }),
};

const updateCapstoneSchema = {
  params: z.object({
    id: z.string().uuid('Invalid capstone ID format'),
  }),
  body: z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters long').optional(),
    projectScope: z
      .string()
      .trim()
      .min(10, 'Project scope must be at least 10 characters long')
      .optional(),
    repoUrl: z.string().url('Invalid repo URL').optional().nullable().or(z.literal('')),
    figmaUrl: z.string().url('Invalid Figma URL').optional().nullable().or(z.literal('')),
    liveDemoUrl: z.string().url('Invalid Live Demo URL').optional().nullable().or(z.literal('')),
    sprintPlans: z.array(z.any()).optional(),
    deliverables: z.array(z.any()).optional(),
    checkpoints: z.array(z.any()).optional(),
  }),
};

const getCapstoneByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid capstone ID format'),
  }),
};

const getCohortCapstoneSchema = {
  params: z.object({
    cohortId: z.string().uuid('Invalid cohort ID format'),
  }),
};

const deleteCapstoneSchema = {
  params: z.object({
    id: z.string().uuid('Invalid capstone ID format'),
  }),
};

const submitStageSchema = {
  params: z.object({
    id: z.string().uuid('Invalid capstone ID format'),
    stage: z.enum(STAGES, {
      errorMap: () => ({
        message: `Invalid stage. Must be one of: ${STAGES.join(', ')}`,
      }),
    }),
  }),
  body: z.object({
    artifactUrl: z.string().url('Invalid artifact URL format'),
    notes: z.string().trim().optional().nullable(),
  }),
};

const reviewStageSchema = {
  params: z.object({
    id: z.string().uuid('Invalid capstone ID format'),
    stage: z.enum(STAGES, {
      errorMap: () => ({
        message: `Invalid stage. Must be one of: ${STAGES.join(', ')}`,
      }),
    }),
  }),
  body: z.object({
    status: z.enum(REVIEW_STATUSES, {
      errorMap: () => ({
        message: `Invalid status. Must be one of: ${REVIEW_STATUSES.join(', ')}`,
      }),
    }),
    feedback: z.string().trim().optional().nullable(),
    score: z.number().min(0).max(100).optional().nullable(),
    notes: z.string().trim().optional().nullable(),
  }),
};

module.exports = {
  STAGES,
  REVIEW_STATUSES,
  createCapstoneSchema,
  updateCapstoneSchema,
  getCapstoneByIdSchema,
  getCohortCapstoneSchema,
  deleteCapstoneSchema,
  submitStageSchema,
  reviewStageSchema,
};

const { z } = require('zod');

const createMilestoneSchema = {
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters long'),
    description: z.string().trim().optional(),
    order: z.number({ required_error: 'Order is required' }).int().min(1, 'Order must be a positive integer'),
    dueDate: z.string().datetime({ message: 'dueDate must be a valid ISO datetime' }).optional().nullable(),
    rubricCriteria: z.array(z.string()).default([]),
    moduleId: z.string({ required_error: 'moduleId is required' }).uuid('Invalid moduleId UUID format'),
  }),
};

const getMilestonesSchema = {
  query: z.object({
    moduleId: z.string().uuid('Invalid moduleId UUID format').optional(),
    trackId: z.string().uuid('Invalid trackId UUID format').optional(),
  }),
};

const getMilestoneByIdSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Milestone ID format'),
  }),
};

const submitMilestoneSchema = {
  params: z.object({
    id: z.string().uuid('Invalid Milestone ID format'),
  }),
  body: z.object({
    artifactUrl: z.string().url('Invalid artifact URL format').optional().nullable().or(z.literal('')),
    repoUrl: z.string().url('Invalid repo URL format').optional().nullable().or(z.literal('')),
    designUrl: z.string().url('Invalid design URL format').optional().nullable().or(z.literal('')),
    fileUrl: z.string().url('Invalid file URL format').optional().nullable().or(z.literal('')),
    notes: z.string().trim().optional().nullable(),
    version: z.string().trim().default('v1.0'),
  }),
};

const reviewSubmissionSchema = {
  params: z.object({
    submissionId: z.string().uuid('Invalid submissionId UUID format'),
  }),
  body: z.object({
    status: z
      .enum(['ACHIEVED', 'REVISION_REQUIRED', 'UNDER_REVIEW', 'SUBMITTED', 'APPROVED', 'CHANGES_REQUESTED'])
      .optional(),
    signOffStatus: z.enum(['APPROVED', 'CHANGES_REQUESTED', 'PENDING']).optional().nullable(),
    score: z.number().min(0, 'Score cannot be negative').max(100, 'Score cannot exceed 100').optional().nullable(),
    feedback: z.string().trim().optional().nullable(),
  }),
};

const queueSubmissionsSchema = {
  query: z.object({
    status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'ACHIEVED', 'REVISION_REQUIRED']).optional(),
  }),
};

module.exports = {
  createMilestoneSchema,
  getMilestonesSchema,
  getMilestoneByIdSchema,
  submitMilestoneSchema,
  reviewSubmissionSchema,
  queueSubmissionsSchema,
};

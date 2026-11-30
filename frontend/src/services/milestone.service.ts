import api from './api';
import type { Milestone, MilestoneSubmission } from '../types';

export const milestoneService = {
  /**
   * List milestones (optionally filtered by moduleId or trackId)
   * GET /api/milestones
   */
  async getMilestones(params?: {
    moduleId?: string;
    trackId?: string;
  }): Promise<Milestone[]> {
    const res = await api.get('/milestones', { params });
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Get single milestone by ID with submissions and rubric criteria
   * GET /api/milestones/:id
   */
  async getMilestoneById(id: string): Promise<Milestone> {
    const res = await api.get(`/milestones/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Submit milestone deliverable with multi-evidence fields (repoUrl, designUrl, fileUrl, artifactUrl)
   * POST /api/milestones/:id/submit
   */
  async submitMilestone(
    id: string,
    payload: {
      artifactUrl?: string;
      repoUrl?: string;
      designUrl?: string;
      fileUrl?: string;
      notes?: string;
      version?: string;
    }
  ): Promise<MilestoneSubmission> {
    const res = await api.post(`/milestones/${id}/submit`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Get submissions queue for mentors/reviewers
   * GET /api/milestones/submissions/queue
   */
  async getSubmissionsQueue(params?: {
    status?: string;
    cohortId?: string;
  }): Promise<MilestoneSubmission[]> {
    const res = await api.get('/milestones/submissions/queue', { params });
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Review and grade a milestone submission with explicit sign-off status
   * PATCH /api/milestones/submissions/:submissionId/review
   */
  async reviewSubmission(
    submissionId: string,
    payload: {
      status?: string;
      signOffStatus?: 'APPROVED' | 'CHANGES_REQUESTED' | string;
      score?: number;
      feedback?: string;
    }
  ): Promise<MilestoneSubmission> {
    const res = await api.patch(
      `/milestones/submissions/${submissionId}/review`,
      payload
    );
    return res.data?.data || res.data;
  },
};

export default milestoneService;

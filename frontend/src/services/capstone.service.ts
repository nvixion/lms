import api from './api';
import type {
  CapstoneProject,
  CapstoneReview,
  CapstoneStage,
  SubmitCapstoneStagePayload,
  ReviewCapstoneStagePayload,
} from '../types';

export const capstoneService = {
  /**
   * Get capstone project for a specific cohort (seeds default if not exists)
   * GET /api/capstones/cohort/:cohortId
   */
  async getCohortCapstone(cohortId: string): Promise<CapstoneProject> {
    const res = await api.get(`/capstones/cohort/${cohortId}`);
    return res.data?.data || res.data;
  },

  /**
   * Get capstone project by ID
   * GET /api/capstones/:id
   */
  async getCapstoneById(id: string): Promise<CapstoneProject> {
    const res = await api.get(`/capstones/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * List all capstone projects
   * GET /api/capstones
   */
  async listCapstones(): Promise<CapstoneProject[]> {
    const res = await api.get('/capstones');
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Create capstone project
   * POST /api/capstones
   */
  async createCapstone(payload: Partial<CapstoneProject>): Promise<CapstoneProject> {
    const res = await api.post('/capstones', payload);
    return res.data?.data || res.data;
  },

  /**
   * Update capstone workspace details (repoUrl, figmaUrl, liveDemoUrl, sprintPlans, etc.)
   * PATCH /api/capstones/:id
   */
  async updateCapstone(
    id: string,
    payload: Partial<CapstoneProject>
  ): Promise<CapstoneProject> {
    const res = await api.patch(`/capstones/${id}`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Submit deliverable and notes for a stage
   * POST /api/capstones/:id/stages/:stage/submit
   */
  async submitStage(
    id: string,
    stage: CapstoneStage,
    payload: SubmitCapstoneStagePayload
  ): Promise<CapstoneReview> {
    const res = await api.post(`/capstones/${id}/stages/${stage}/submit`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Review/grade a capstone stage (approve, request changes, score, feedback)
   * PATCH /api/capstones/:id/stages/:stage/review
   */
  async reviewStage(
    id: string,
    stage: CapstoneStage,
    payload: ReviewCapstoneStagePayload
  ): Promise<CapstoneReview> {
    const res = await api.patch(`/capstones/${id}/stages/${stage}/review`, payload);
    return res.data?.data || res.data;
  },
};

export default capstoneService;

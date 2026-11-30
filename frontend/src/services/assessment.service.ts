import api from './api';
import type {
  Assessment,
  AssessmentAttempt,
  CriterionScore,
} from '../types';

export const assessmentService = {
  /**
   * List assessments (optionally filtered by trackId, moduleId, type)
   * GET /api/assessments
   */
  async listAssessments(params?: {
    trackId?: string;
    moduleId?: string;
    type?: string;
  }): Promise<Assessment[]> {
    const res = await api.get('/assessments', { params });
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Get single assessment by ID with questions (sanitized for intern) or rubricCriteria
   * GET /api/assessments/:id
   */
  async getAssessmentById(id: string): Promise<Assessment> {
    const res = await api.get(`/assessments/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Create an assessment (Quiz or Assignment) - Staff only
   * POST /api/assessments
   */
  async createAssessment(payload: Partial<Assessment>): Promise<Assessment> {
    const res = await api.post('/assessments', payload);
    return res.data?.data || res.data;
  },

  /**
   * Update an assessment - Staff only
   * PATCH /api/assessments/:id
   */
  async updateAssessment(
    id: string,
    payload: Partial<Assessment>
  ): Promise<Assessment> {
    const res = await api.patch(`/assessments/${id}`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Submit quiz answers or assignment deliverable
   * POST /api/assessments/:id/submit
   */
  async submitAssessment(
    id: string,
    payload: {
      answers?: Record<string, any>;
      fileUrl?: string;
      notes?: string;
    }
  ): Promise<AssessmentAttempt> {
    const res = await api.post(`/assessments/${id}/submit`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Get authenticated user's attempt history for an assessment
   * GET /api/assessments/:id/attempts/me
   */
  async getMyAttempts(id: string): Promise<AssessmentAttempt[]> {
    const res = await api.get(`/assessments/${id}/attempts/me`);
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Get pending submissions queue for mentors and reviewers
   * GET /api/assessments/submissions/queue
   */
  async getSubmissionsQueue(): Promise<AssessmentAttempt[]> {
    const res = await api.get('/assessments/submissions/queue');
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Grade an assignment attempt with rubric criterion scores and feedback
   * PATCH /api/assessments/attempts/:attemptId/grade
   */
  async gradeAttempt(
    attemptId: string,
    payload: {
      criterionScores?: CriterionScore[];
      score?: number;
      mentorFeedback?: string;
      status?: 'GRADED' | 'REVISION_REQUIRED' | string;
    }
  ): Promise<AssessmentAttempt> {
    const res = await api.patch(`/assessments/attempts/${attemptId}/grade`, payload);
    return res.data?.data || res.data;
  },
};

export default assessmentService;

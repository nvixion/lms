import api from './api';
import type {
  CompetencyAssessment,
  PersonalDevelopmentPlan,
  CompetencySkill,
  PdpGoal,
} from '../types';

export const growthService = {
  /**
   * Get authenticated user's competency assessments
   * GET /api/competencies/me
   */
  async getMyCompetencies(): Promise<CompetencyAssessment[]> {
    const res = await api.get('/competencies/me');
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Get competency assessments for a specific user (Staff)
   * GET /api/competencies/user/:userId
   */
  async getUserCompetencies(userId: string): Promise<CompetencyAssessment[]> {
    const res = await api.get(`/competencies/user/${userId}`);
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Record a new competency assessment (Mentor / Admin)
   * POST /api/competencies
   */
  async createCompetency(payload: {
    userId: string;
    periodLabel: string;
    skills: CompetencySkill[];
    overallScore?: number;
  }): Promise<CompetencyAssessment> {
    const res = await api.post('/competencies', payload);
    return res.data?.data || res.data;
  },

  /**
   * Get authenticated user's Personal Development Plans
   * GET /api/pdp/me
   */
  async getMyPdp(): Promise<PersonalDevelopmentPlan[]> {
    const res = await api.get('/pdp/me');
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : [];
  },

  /**
   * Create personal development plan
   * POST /api/pdp
   */
  async createPdp(payload: {
    title: string;
    targetRole: string;
    goals: PdpGoal[];
  }): Promise<PersonalDevelopmentPlan> {
    const res = await api.post('/pdp', payload);
    return res.data?.data || res.data;
  },

  /**
   * Update personal development plan
   * PATCH /api/pdp/:id
   */
  async updatePdp(
    id: string,
    payload: {
      title?: string;
      targetRole?: string;
      goals?: PdpGoal[];
    }
  ): Promise<PersonalDevelopmentPlan> {
    const res = await api.patch(`/pdp/${id}`, payload);
    return res.data?.data || res.data;
  },
};

export default growthService;

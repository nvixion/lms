import api from './api';
import type {
  CohortDetail,
  CreateCohortPayload,
  UpdateCohortPayload,
  CsvEnrollmentRow,
  CsvEnrollmentResponse,
} from '../types';

export const cohortService = {
  /**
   * List all cohorts
   * GET /api/cohorts
   */
  async getCohorts(params?: {
    search?: string;
    isActive?: boolean;
  }): Promise<CohortDetail[]> {
    const res = await api.get('/cohorts', { params });
    const payload = res.data?.data || res.data;
    return Array.isArray(payload) ? payload : payload?.cohorts || [];
  },

  /**
   * Get cohort by ID with members & average progress
   * GET /api/cohorts/:id
   */
  async getCohortById(id: string): Promise<CohortDetail> {
    const res = await api.get(`/cohorts/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Create new cohort
   * POST /api/cohorts
   */
  async createCohort(payload: CreateCohortPayload): Promise<CohortDetail> {
    const res = await api.post('/cohorts', payload);
    return res.data?.data || res.data;
  },

  /**
   * Update cohort
   * PATCH /api/cohorts/:id
   */
  async updateCohort(id: string, payload: UpdateCohortPayload): Promise<CohortDetail> {
    const res = await api.patch(`/cohorts/${id}`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Delete cohort
   * DELETE /api/cohorts/:id
   */
  async deleteCohort(id: string): Promise<{ id: string }> {
    const res = await api.delete(`/cohorts/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Bulk CSV intern enrollment
   * POST /api/cohorts/:id/enroll-csv
   */
  async enrollCsv(
    cohortId: string,
    rows: CsvEnrollmentRow[]
  ): Promise<CsvEnrollmentResponse> {
    const res = await api.post(`/cohorts/${cohortId}/enroll-csv`, { rows });
    return res.data?.data || res.data;
  },
};

export default cohortService;

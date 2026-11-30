import api from './api';
import type { User, Track, Cohort, UserWithStats, AssignUserPayload } from '../types';

export const userService = {
  /**
   * Fetch current authenticated user's profile
   * Backend returns: { success: true, data: user }
   */
  getMe: async (): Promise<User> => {
    const response = await api.get('/users/me');
    const resData = response.data;
    if (resData && typeof resData === 'object') {
      if ('data' in resData && resData.data) {
        return resData.data as User;
      }
      if ('user' in resData && resData.user) {
        return resData.user as User;
      }
    }
    return resData as User;
  },

  /**
   * Update current user's profile
   * Backend returns: { success: true, data: user }
   */
  updateMe: async (data: Partial<User>): Promise<User> => {
    const response = await api.patch('/users/me', data);
    const resData = response.data;
    if (resData && typeof resData === 'object') {
      if ('data' in resData && resData.data) {
        return resData.data as User;
      }
      if ('user' in resData && resData.user) {
        return resData.user as User;
      }
    }
    return resData as User;
  },

  /**
   * List users with optional role, cohort, track, and search filters
   * GET /api/users
   */
  listUsers: async (params?: {
    role?: string;
    cohortId?: string;
    trackId?: string;
    search?: string;
  }): Promise<UserWithStats[]> => {
    const response = await api.get('/users', { params });
    const payload = response.data?.data || response.data;
    if (Array.isArray(payload)) return payload as UserWithStats[];
    return (payload?.users || []) as UserWithStats[];
  },

  /**
   * Get user by ID including progress stats
   * GET /api/users/:id
   */
  getUserById: async (id: string): Promise<UserWithStats> => {
    const response = await api.get(`/users/${id}`);
    return (response.data?.data || response.data) as UserWithStats;
  },

  /**
   * Assign user cohort, track, primaryMentor, or role
   * PATCH /api/users/:id/assign
   */
  assignUser: async (id: string, payload: AssignUserPayload): Promise<UserWithStats> => {
    const response = await api.patch(`/users/${id}/assign`, payload);
    return (response.data?.data || response.data) as UserWithStats;
  },

  /**
   * Fetch all available learning tracks
   * Backend returns: { success: true, data: tracks }
   */
  getTracks: async (): Promise<Track[]> => {
    const response = await api.get('/tracks');
    const resData = response.data;
    if (resData && typeof resData === 'object') {
      if ('data' in resData && Array.isArray(resData.data)) {
        return resData.data as Track[];
      }
      if ('tracks' in resData && Array.isArray(resData.tracks)) {
        return resData.tracks as Track[];
      }
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Fetch all cohorts
   * Backend returns: { success: true, data: cohorts }
   */
  getCohorts: async (): Promise<Cohort[]> => {
    const response = await api.get('/cohorts');
    const resData = response.data;
    if (resData && typeof resData === 'object') {
      if ('data' in resData && Array.isArray(resData.data)) {
        return resData.data as Cohort[];
      }
      if ('cohorts' in resData && Array.isArray(resData.cohorts)) {
        return resData.cohorts as Cohort[];
      }
    }
    return Array.isArray(resData) ? resData : [];
  },
};

export default userService;

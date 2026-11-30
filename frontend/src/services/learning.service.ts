import api from './api';
import type {
  LearningPath,
  Module,
  Lesson,
  LessonCompletionResponse,
  ProgressOverview,
  LessonComment,
} from '../types';

export const learningService = {
  /**
   * Search lessons across all tracks and modules
   */
  searchLessons: async (search: string): Promise<Lesson[]> => {
    const response = await api.get('/lessons', { params: { search } });
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return Array.isArray(resData.data) ? resData.data : [];
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Get user's bookmarked lessons
   */
  getBookmarksMe: async (): Promise<Lesson[]> => {
    const response = await api.get('/lessons/bookmarks/me');
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return Array.isArray(resData.data) ? resData.data : [];
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Toggle bookmark for a lesson
   */
  toggleBookmark: async (
    lessonId: string
  ): Promise<{ bookmarked: boolean; message: string }> => {
    const response = await api.post(`/lessons/${lessonId}/bookmark`);
    const resData = response.data;
    return resData?.data || resData || { bookmarked: false };
  },

  /**
   * Get comments discussion for a lesson
   */
  getLessonComments: async (lessonId: string): Promise<LessonComment[]> => {
    const response = await api.get(`/lessons/${lessonId}/comments`);
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return Array.isArray(resData.data) ? resData.data : [];
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Add a comment to a lesson
   */
  createLessonComment: async (
    lessonId: string,
    comment: string
  ): Promise<LessonComment> => {
    const response = await api.post(`/lessons/${lessonId}/comments`, { comment });
    const resData = response.data;
    return (resData?.data || resData) as LessonComment;
  },

  /**
   * Create new lesson (Mentor / Admin)
   */
  createLesson: async (payload: Partial<Lesson>): Promise<Lesson> => {
    const response = await api.post('/lessons', payload);
    const resData = response.data;
    return (resData?.data || resData) as Lesson;
  },

  /**
   * Update existing lesson (Mentor / Admin)
   */
  updateLesson: async (
    id: string,
    payload: Partial<Lesson>
  ): Promise<Lesson> => {
    const response = await api.patch(`/lessons/${id}`, payload);
    const resData = response.data;
    return (resData?.data || resData) as Lesson;
  },

  /**
   * Delete lesson (Mentor / Admin)
   */
  deleteLesson: async (id: string): Promise<{ id: string }> => {
    const response = await api.delete(`/lessons/${id}`);
    const resData = response.data;
    return resData?.data || resData || { id };
  },

  /**
   * Fetch all learning paths (optionally filtered by trackId or cohortId)
   */
  getLearningPaths: async (params?: {
    trackId?: string;
    cohortId?: string;
  }): Promise<LearningPath[]> => {
    const response = await api.get('/learning-paths', { params });
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return Array.isArray(resData.data) ? resData.data : [];
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Fetch a single learning path with modules, lessons, and progress by ID
   */
  getLearningPathById: async (id: string): Promise<LearningPath> => {
    const response = await api.get(`/learning-paths/${id}`);
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return resData.data as LearningPath;
    }
    return resData as LearningPath;
  },

  /**
   * Fetch all modules (optionally filtered by learningPathId)
   */
  getModules: async (learningPathId?: string): Promise<Module[]> => {
    const response = await api.get('/modules', {
      params: learningPathId ? { learningPathId } : undefined,
    });
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return Array.isArray(resData.data) ? resData.data : [];
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Fetch a single module by ID with lessons and milestones
   */
  getModuleById: async (id: string): Promise<Module> => {
    const response = await api.get(`/modules/${id}`);
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return resData.data as Module;
    }
    return resData as Module;
  },

  /**
   * Fetch lessons (optionally filtered by moduleId)
   */
  getLessons: async (moduleId?: string): Promise<Lesson[]> => {
    const response = await api.get('/lessons', {
      params: moduleId ? { moduleId } : undefined,
    });
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return Array.isArray(resData.data) ? resData.data : [];
    }
    return Array.isArray(resData) ? resData : [];
  },

  /**
   * Fetch single lesson details with content, resourceUrl, and module context
   */
  getLessonById: async (id: string): Promise<Lesson> => {
    const response = await api.get(`/lessons/${id}`);
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return resData.data as Lesson;
    }
    return resData as Lesson;
  },

  /**
   * Toggle or set completion status for a lesson
   */
  completeLesson: async (
    id: string,
    completed?: boolean
  ): Promise<LessonCompletionResponse> => {
    const response = await api.post(`/lessons/${id}/complete`, {
      ...(typeof completed === 'boolean' && { completed }),
    });
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return resData.data as LessonCompletionResponse;
    }
    return resData as LessonCompletionResponse;
  },

  /**
   * Get detailed curriculum and milestone progress overview for current user
   */
  getMyProgress: async (): Promise<ProgressOverview> => {
    const response = await api.get('/progress/me');
    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData) {
      return resData.data as ProgressOverview;
    }
    return resData as ProgressOverview;
  },
};

export default learningService;

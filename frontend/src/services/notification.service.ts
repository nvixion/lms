import api from './api';
import type {
  Notification,
  NotificationsListResponse,
  NotificationPreferences,
} from '../types';

export const notificationService = {
  /**
   * List user notifications with dynamic deadline checks
   * GET /api/notifications?unreadOnly=true&type=...
   */
  async getNotifications(params?: {
    unreadOnly?: boolean;
    type?: string;
  }): Promise<NotificationsListResponse> {
    const res = await api.get('/notifications', { params });
    const payload = res.data?.data || res.data;
    return {
      notifications: payload?.notifications || [],
      unreadCount: payload?.unreadCount || 0,
      total: payload?.total || 0,
    };
  },

  /**
   * Mark single notification as read
   * PATCH /api/notifications/:id/read
   */
  async markNotificationRead(id: string): Promise<Notification> {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data?.data || res.data;
  },

  /**
   * Mark all user notifications as read
   * PATCH /api/notifications/read-all
   */
  async markAllNotificationsRead(): Promise<{ count: number }> {
    const res = await api.patch('/notifications/read-all');
    return res.data?.data || res.data;
  },

  /**
   * Get user notification preferences
   * GET /api/notifications/preferences
   */
  async getPreferences(): Promise<NotificationPreferences> {
    const res = await api.get('/notifications/preferences');
    return res.data?.data || res.data;
  },

  /**
   * Update user notification preferences
   * PATCH /api/notifications/preferences
   */
  async updatePreferences(
    payload: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    const res = await api.patch('/notifications/preferences', payload);
    return res.data?.data || res.data;
  },
};

export default notificationService;

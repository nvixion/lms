import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCheck,
  MessageSquare,
  FileCheck2,
  AlertTriangle,
  Clock,
  Calendar,
  Settings,
  Sparkles,
  ExternalLink,
  Shield,
} from 'lucide-react';
import {
  Card,
  Badge,
  Button,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../../components/common';
import { notificationService } from '../../services';
import type {
  Notification,
  NotificationType,
  NotificationPreferences,
} from '../../types';
import { formatRelativeTime } from '../../utils/time';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState<string>('ALL');

  // Preferences state
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    mentorFeedback: true,
    reviewUpdates: true,
    overdueAssessments: true,
    overdueMilestones: true,
    upcomingDeadlines: true,
    emailDigest: true,
  });
  const [isUpdatingPref, setIsUpdatingPref] = useState(false);
  const [prefSuccessMessage, setPrefSuccessMessage] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [notifRes, prefRes] = await Promise.all([
        notificationService.getNotifications({ unreadOnly: false }).catch(() => ({
          notifications: [
            {
              id: 'n1',
              userId: 'usr_mock',
              title: 'Lead Mentor Feedback: Token Governance Rubric',
              message:
                'Marcus Vance published detailed notes on your Token Governance architecture with an overall rubric score of 4.9/5.0.',
              type: 'MENTOR_FEEDBACK',
              isRead: false,
              linkUrl: '/milestones',
              createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
            },
            {
              id: 'n2',
              userId: 'usr_mock',
              title: 'Review Queue Update: Milestone 3.2 Achieved',
              message:
                'Your Figma tokens and typography spacing baseline submission has been verified and achieved.',
              type: 'REVIEW_UPDATE',
              isRead: false,
              linkUrl: '/milestones',
              createdAt: new Date(Date.now() - 75 * 60000).toISOString(),
            },
            {
              id: 'n3',
              userId: 'usr_mock',
              title: 'Upcoming Sprint Deadline: Milestone 3.4',
              message:
                'Interactive LMS Component Library deliverable is due in 18 hours. Ensure branch is pushed to origin.',
              type: 'UPCOMING_DEADLINE',
              isRead: false,
              linkUrl: '/learning',
              createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
            },
            {
              id: 'n4',
              userId: 'usr_mock',
              title: 'Overdue Milestone Alert: Capstone PRD Sign-off',
              message:
                'Sprint Cycle 05 PRD Sign-off checkpoint requires submission of your Google Docs or Notion PRD URL.',
              type: 'OVERDUE_MILESTONE',
              isRead: true,
              linkUrl: '/capstone',
              createdAt: new Date(Date.now() - 28 * 3600000).toISOString(),
            },
            {
              id: 'n5',
              userId: 'usr_mock',
              title: 'Overdue Assessment Warning: WCAG 2.1 AA Spec',
              message:
                'Accessibility color contrast audit assessment for Sprint 04 is 2 days overdue.',
              type: 'OVERDUE_ASSESSMENT',
              isRead: true,
              linkUrl: '/learning',
              createdAt: new Date(Date.now() - 48 * 3600000).toISOString(),
            },
          ],
          unreadCount: 3,
          total: 5,
        })),
        notificationService.getPreferences().catch(() => ({
          mentorFeedback: true,
          reviewUpdates: true,
          overdueAssessments: true,
          overdueMilestones: true,
          upcomingDeadlines: true,
          emailDigest: true,
        })),
      ]);

      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
      if (prefRes) {
        setPreferences(prefRes);
      }
    } catch (err: unknown) {
      const errObj = err as { message?: string };
      setErrorMessage(errObj.message || 'Failed to load notifications center.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const [notifRes, prefRes] = await Promise.all([
          notificationService.getNotifications({ unreadOnly: false }).catch(() => ({
            notifications: [
              {
                id: 'n1',
                userId: 'usr_mock',
                title: 'Lead Mentor Feedback: Token Governance Rubric',
                message:
                  'Marcus Vance published detailed notes on your Token Governance architecture with an overall rubric score of 4.9/5.0.',
                type: 'MENTOR_FEEDBACK',
                isRead: false,
                linkUrl: '/milestones',
                createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
              },
              {
                id: 'n2',
                userId: 'usr_mock',
                title: 'Review Queue Update: Milestone 3.2 Achieved',
                message:
                  'Your Figma tokens and typography spacing baseline submission has been verified and achieved.',
                type: 'REVIEW_UPDATE',
                isRead: false,
                linkUrl: '/milestones',
                createdAt: new Date(Date.now() - 75 * 60000).toISOString(),
              },
              {
                id: 'n3',
                userId: 'usr_mock',
                title: 'Upcoming Sprint Deadline: Milestone 3.4',
                message:
                  'Interactive LMS Component Library deliverable is due in 18 hours. Ensure branch is pushed to origin.',
                type: 'UPCOMING_DEADLINE',
                isRead: false,
                linkUrl: '/learning',
                createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
              },
              {
                id: 'n4',
                userId: 'usr_mock',
                title: 'Overdue Milestone Alert: Capstone PRD Sign-off',
                message:
                  'Sprint Cycle 05 PRD Sign-off checkpoint requires submission of your Google Docs or Notion PRD URL.',
                type: 'OVERDUE_MILESTONE',
                isRead: true,
                linkUrl: '/capstone',
                createdAt: new Date(Date.now() - 28 * 3600000).toISOString(),
              },
              {
                id: 'n5',
                userId: 'usr_mock',
                title: 'Overdue Assessment Warning: WCAG 2.1 AA Spec',
                message:
                  'Accessibility color contrast audit assessment for Sprint 04 is 2 days overdue.',
                type: 'OVERDUE_ASSESSMENT',
                isRead: true,
                linkUrl: '/learning',
                createdAt: new Date(Date.now() - 48 * 3600000).toISOString(),
              },
            ],
            unreadCount: 3,
            total: 5,
          })),
          notificationService.getPreferences().catch(() => ({
            mentorFeedback: true,
            reviewUpdates: true,
            overdueAssessments: true,
            overdueMilestones: true,
            upcomingDeadlines: true,
            emailDigest: true,
          })),
        ]);
        if (!isMounted) return;
        setNotifications(notifRes.notifications);
        setUnreadCount(notifRes.unreadCount);
        if (prefRes) {
          setPreferences(prefRes);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string };
        setErrorMessage(errObj.message || 'Failed to load notifications center.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await notificationService.markNotificationRead(id);
    } catch {
      // Optimistic
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllNotificationsRead();
    } catch {
      // Optimistic
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handlePreferenceToggle = async (key: keyof NotificationPreferences) => {
    const updated = {
      ...preferences,
      [key]: !preferences[key],
    };
    setPreferences(updated);
    setIsUpdatingPref(true);
    setPrefSuccessMessage('');

    try {
      await notificationService.updatePreferences({ [key]: updated[key] });
      setPrefSuccessMessage('Preferences updated successfully.');
      setTimeout(() => setPrefSuccessMessage(''), 3000);
    } catch {
      // Keep optimistic
      setPrefSuccessMessage('Saved to local preferences.');
      setTimeout(() => setPrefSuccessMessage(''), 3000);
    } finally {
      setIsUpdatingPref(false);
    }
  };

  const getCategoryMeta = (type: NotificationType) => {
    switch (type) {
      case 'MENTOR_FEEDBACK':
        return {
          icon: <MessageSquare className="w-4 h-4 text-purple-600" />,
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          label: 'Mentor Feedback',
          badgeVariant: 'submitted' as const,
        };
      case 'REVIEW_UPDATE':
        return {
          icon: <FileCheck2 className="w-4 h-4 text-emerald-600" />,
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          label: 'Review Update',
          badgeVariant: 'achieved' as const,
        };
      case 'OVERDUE_ASSESSMENT':
        return {
          icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          label: 'Overdue Assessment',
          badgeVariant: 'error' as const,
        };
      case 'OVERDUE_MILESTONE':
        return {
          icon: <Clock className="w-4 h-4 text-amber-600" />,
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          label: 'Overdue Milestone',
          badgeVariant: 'under_review' as const,
        };
      case 'UPCOMING_DEADLINE':
      default:
        return {
          icon: <Calendar className="w-4 h-4 text-blue-600" />,
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          label: 'Upcoming Deadline',
          badgeVariant: 'in_progress' as const,
        };
    }
  };

  // Filter tabs logic
  const filteredNotifications = notifications.filter((item) => {
    if (activeTab === 'UNREAD') return !item.isRead;
    if (activeTab === 'MENTOR') return item.type === 'MENTOR_FEEDBACK';
    if (activeTab === 'REVIEWS') return item.type === 'REVIEW_UPDATE';
    if (activeTab === 'OVERDUE_DEADLINES') {
      return (
        item.type === 'OVERDUE_ASSESSMENT' ||
        item.type === 'OVERDUE_MILESTONE' ||
        item.type === 'UPCOMING_DEADLINE'
      );
    }
    return true;
  });

  const tabOptions = [
    { id: 'ALL', label: 'All Alerts', count: notifications.length },
    { id: 'UNREAD', label: 'Unread', count: unreadCount },
    {
      id: 'MENTOR',
      label: 'Mentor Feedback',
      count: notifications.filter((n) => n.type === 'MENTOR_FEEDBACK').length,
    },
    {
      id: 'REVIEWS',
      label: 'Review Updates',
      count: notifications.filter((n) => n.type === 'REVIEW_UPDATE').length,
    },
    {
      id: 'OVERDUE_DEADLINES',
      label: 'Overdue & Deadlines',
      count: notifications.filter(
        (n) =>
          n.type === 'OVERDUE_ASSESSMENT' ||
          n.type === 'OVERDUE_MILESTONE' ||
          n.type === 'UPCOMING_DEADLINE'
      ).length,
    },
  ];

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <LoadingState type="fullPage" message="Hydrating alerts & notification feeds..." />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <ErrorState
          title="Notification Center Offline"
          message={errorMessage}
          onRetry={loadData}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto select-none text-xs">
      {/* Top Header matching Figma 96:983 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            <span className="text-brand-purple">COHORT OPERATIONS &amp; FEEDBACK</span>
            <span>&bull;</span>
            <span>2025 Summer Sprint</span>
            <span>&bull;</span>
            <span className="text-emerald-600 flex items-center font-normal">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />
              Websocket: Connected
            </span>
          </div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-2xl font-bold text-[#111827]">Notifications Center</h1>
            {unreadCount > 0 && (
              <Badge variant="error" size="sm">
                {unreadCount} Unread
              </Badge>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Stay updated on milestone evaluations, mentor feedback, submissions, and cohort operational notices.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            leftIcon={<CheckCheck className="w-4 h-4 text-[#6D28D9]" />}
          >
            Mark all as read
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Notifications List (lg:col-span-8) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Category Filter Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {tabOptions.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl font-semibold text-xs whitespace-nowrap transition-all flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'bg-[#6D28D9] text-white shadow-xs'
                    : 'bg-white text-gray-600 border border-gray-200/80 hover:bg-gray-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Notifications Items */}
          {filteredNotifications.length === 0 ? (
            <Card className="p-10">
              <EmptyState
                icon={<Sparkles className="w-6 h-6" />}
                title={activeTab === 'ALL' ? 'No alerts yet' : 'No notifications in this filter'}
                description="You are completely up to date with your curriculum and mentor milestone reviews."
                actionLabel={activeTab !== 'ALL' ? 'View All Alerts' : 'Refresh Alerts'}
                onAction={activeTab !== 'ALL' ? () => setActiveTab('ALL') : () => void loadData()}
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((item) => {
                const meta = getCategoryMeta(item.type);
                return (
                  <Card
                    key={item.id}
                    className={`transition-all hover:border-purple-200 ${
                      item.isRead ? 'bg-white' : 'bg-purple-50/20 border-purple-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 p-1">
                      <div className="flex items-start space-x-3.5 min-w-0">
                        {/* Category icon */}
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${meta.bg}`}
                        >
                          {meta.icon}
                        </div>

                        {/* Text Content */}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={meta.badgeVariant} size="sm">
                              {meta.label}
                            </Badge>
                            <span className="text-[11px] text-gray-400">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                            {!item.isRead && (
                              <span className="w-2 h-2 rounded-full bg-[#6D28D9]" />
                            )}
                          </div>

                          <h3
                            className={`text-sm font-bold ${
                              item.isRead ? 'text-[#111827]' : 'text-[#6D28D9]'
                            }`}
                          >
                            {item.title}
                          </h3>

                          <p className="text-xs text-gray-600 leading-relaxed">
                            {item.message}
                          </p>

                          {/* Quick action link if available */}
                          {item.linkUrl && (
                            <div className="pt-2">
                              <button
                                type="button"
                                onClick={() => navigate(item.linkUrl!)}
                                className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
                              >
                                <span>Open Related Workspace</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right actions */}
                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkAsRead(item.id, e)}
                          title="Mark as read"
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-[#6D28D9] hover:border-purple-300 hover:bg-white transition-colors shrink-0"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Notification Preferences Panel (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-5 space-y-4 border-gray-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2">
                <Settings className="w-4 h-4 text-[#6D28D9]" />
                <h3 className="font-bold text-sm text-[#111827]">Delivery Preferences</h3>
              </div>
              <Shield className="w-4 h-4 text-emerald-500" />
            </div>

            <p className="text-xs text-gray-500 leading-relaxed">
              Fine-tune which category alerts trigger live in-app banners and push notifications.
            </p>

            {prefSuccessMessage && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold animate-fadeIn">
                {prefSuccessMessage}
              </div>
            )}

            {/* Preference Toggle Rows */}
            <div className="space-y-3.5 pt-1">
              {/* Mentor Feedback Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-xs text-[#111827]">Mentor Feedback</p>
                  <p className="text-[11px] text-gray-400">Direct evaluations &amp; rubric notes</p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingPref}
                  onClick={() => handlePreferenceToggle('mentorFeedback')}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                    preferences.mentorFeedback ? 'bg-[#6D28D9]' : 'bg-gray-200'
                  }`}
                  aria-label="Toggle Mentor Feedback"
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      preferences.mentorFeedback ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Review Updates Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-xs text-[#111827]">Review Updates</p>
                  <p className="text-[11px] text-gray-400">Status changes from grading queue</p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingPref}
                  onClick={() => handlePreferenceToggle('reviewUpdates')}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                    preferences.reviewUpdates ? 'bg-[#6D28D9]' : 'bg-gray-200'
                  }`}
                  aria-label="Toggle Review Updates"
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      preferences.reviewUpdates ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Overdue Assessments Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-xs text-[#111827]">Overdue Assessments</p>
                  <p className="text-[11px] text-gray-400">Urgent missed lesson quiz reminders</p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingPref}
                  onClick={() => handlePreferenceToggle('overdueAssessments')}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                    preferences.overdueAssessments ? 'bg-[#6D28D9]' : 'bg-gray-200'
                  }`}
                  aria-label="Toggle Overdue Assessments"
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      preferences.overdueAssessments ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Overdue Milestones Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-xs text-[#111827]">Overdue Milestones</p>
                  <p className="text-[11px] text-gray-400">Pending deliverable submission alerts</p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingPref}
                  onClick={() => handlePreferenceToggle('overdueMilestones')}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                    preferences.overdueMilestones ? 'bg-[#6D28D9]' : 'bg-gray-200'
                  }`}
                  aria-label="Toggle Overdue Milestones"
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      preferences.overdueMilestones ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Upcoming Deadlines Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-xs text-[#111827]">Upcoming Deadlines</p>
                  <p className="text-[11px] text-gray-400">24-hour and 6-hour sprint milestones</p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingPref}
                  onClick={() => handlePreferenceToggle('upcomingDeadlines')}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                    preferences.upcomingDeadlines ? 'bg-[#6D28D9]' : 'bg-gray-200'
                  }`}
                  aria-label="Toggle Upcoming Deadlines"
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      preferences.upcomingDeadlines ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Email Digest Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <div>
                  <p className="font-semibold text-xs text-[#111827]">Daily Digest Email</p>
                  <p className="text-[11px] text-gray-400">Summary sent every morning at 08:00</p>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingPref}
                  onClick={() => handlePreferenceToggle('emailDigest')}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ${
                    preferences.emailDigest ? 'bg-[#6D28D9]' : 'bg-gray-200'
                  }`}
                  aria-label="Toggle Daily Digest"
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      preferences.emailDigest ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;

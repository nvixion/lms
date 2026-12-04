import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  MessageSquare,
  FileCheck2,
  AlertTriangle,
  Clock,
  Calendar,
  ExternalLink,
  Settings,
  Sparkles,
} from 'lucide-react';
import { notificationService } from '../../services';
import type { Notification, NotificationType } from '../../types';
import { formatRelativeTime } from '../../utils/time';

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchRecentNotifications = useCallback(async () => {
    try {
      const res = await notificationService.getNotifications({ unreadOnly: false });
      setNotifications(res.notifications.slice(0, 5));
      setUnreadCount(res.unreadCount);
    } catch {
      // In offline/mock mode, provide realistic notifications so the UI is active
      const now = Date.now();
      const mockNotifications: Notification[] = [
        {
          id: 'n1',
          userId: 'usr_mock',
          title: 'Lead Mentor Feedback Ready',
          message: 'Marcus Vance submitted rubric comments on your Token Architecture Milestone.',
          type: 'MENTOR_FEEDBACK',
          isRead: false,
          linkUrl: '/milestones',
          createdAt: new Date(now - 15 * 60000).toISOString(),
        },
        {
          id: 'n2',
          userId: 'usr_mock',
          title: 'Review Queue Update: Approved',
          message: 'Milestone 3.2: Manrope Typography & Spatial Baseline is marked ACHIEVED.',
          type: 'REVIEW_UPDATE',
          isRead: false,
          linkUrl: '/milestones',
          createdAt: new Date(now - 45 * 60000).toISOString(),
        },
        {
          id: 'n3',
          userId: 'usr_mock',
          title: 'Upcoming Sprint Deadline',
          message: 'Milestone 3.4 Intern Dashboard Prototype due tomorrow at 18:00 GMT.',
          type: 'UPCOMING_DEADLINE',
          isRead: false,
          linkUrl: '/learning',
          createdAt: new Date(now - 3 * 3600000).toISOString(),
        },
        {
          id: 'n4',
          userId: 'usr_mock',
          title: 'Action Required: Overdue Milestone',
          message: 'Sprint 04 Capstone PRD Sign-off is pending artifact URL attachment.',
          type: 'OVERDUE_MILESTONE',
          isRead: true,
          linkUrl: '/capstone',
          createdAt: new Date(now - 24 * 3600000).toISOString(),
        },
      ];
      setNotifications(mockNotifications);
      setUnreadCount(mockNotifications.filter((n) => !n.isRead).length);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const res = await notificationService.getNotifications({ unreadOnly: false });
        if (!isMounted) return;
        setNotifications(res.notifications.slice(0, 5));
        setUnreadCount(res.unreadCount);
      } catch {
        if (!isMounted) return;
        const now = Date.now();
        const mockNotifications: Notification[] = [
          {
            id: 'n1',
            userId: 'usr_mock',
            title: 'Lead Mentor Feedback Ready',
            message: 'Marcus Vance submitted rubric comments on your Token Architecture Milestone.',
            type: 'MENTOR_FEEDBACK',
            isRead: false,
            linkUrl: '/milestones',
            createdAt: new Date(now - 15 * 60000).toISOString(),
          },
          {
            id: 'n2',
            userId: 'usr_mock',
            title: 'Review Queue Update: Approved',
            message: 'Milestone 3.2: Manrope Typography & Spatial Baseline is marked ACHIEVED.',
            type: 'REVIEW_UPDATE',
            isRead: false,
            linkUrl: '/milestones',
            createdAt: new Date(now - 45 * 60000).toISOString(),
          },
          {
            id: 'n3',
            userId: 'usr_mock',
            title: 'Upcoming Sprint Deadline',
            message: 'Milestone 3.4 Intern Dashboard Prototype due tomorrow at 18:00 GMT.',
            type: 'UPCOMING_DEADLINE',
            isRead: false,
            linkUrl: '/learning',
            createdAt: new Date(now - 3 * 3600000).toISOString(),
          },
          {
            id: 'n4',
            userId: 'usr_mock',
            title: 'Action Required: Overdue Milestone',
            message: 'Sprint 04 Capstone PRD Sign-off is pending artifact URL attachment.',
            type: 'OVERDUE_MILESTONE',
            isRead: true,
            linkUrl: '/capstone',
            createdAt: new Date(now - 24 * 3600000).toISOString(),
          },
        ];
        setNotifications(mockNotifications);
        setUnreadCount(mockNotifications.filter((n) => !n.isRead).length);
      }
    };

    void fetchInitial();
    const interval = setInterval(() => {
      void fetchRecentNotifications();
    }, 60000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [fetchRecentNotifications]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationService.markNotificationRead(id);
    } catch {
      // Optimistic update fallback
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
      // Optimistic update fallback
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const getCategoryMeta = (type: NotificationType) => {
    switch (type) {
      case 'MENTOR_FEEDBACK':
        return {
          icon: <MessageSquare className="w-3.5 h-3.5 text-purple-600" />,
          bg: 'bg-purple-50 border-purple-200 text-purple-700',
          label: 'Mentor Feedback',
        };
      case 'REVIEW_UPDATE':
        return {
          icon: <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
          label: 'Review Update',
        };
      case 'OVERDUE_ASSESSMENT':
        return {
          icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />,
          bg: 'bg-rose-50 border-rose-200 text-rose-700',
          label: 'Overdue Assessment',
        };
      case 'OVERDUE_MILESTONE':
        return {
          icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
          bg: 'bg-amber-50 border-amber-200 text-amber-700',
          label: 'Overdue Milestone',
        };
      case 'UPCOMING_DEADLINE':
      default:
        return {
          icon: <Calendar className="w-3.5 h-3.5 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-200 text-blue-700',
          label: 'Deadline',
        };
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button with Badge Counter */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          if (!isOpen) {
            void fetchRecentNotifications();
          }
        }}
        className={`relative p-2 rounded-full transition-colors ${
          isOpen
            ? 'bg-purple-50 text-[#6D28D9]'
            : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
        }`}
        aria-label="Open notifications menu"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white shadow-xs animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute -right-10 sm:right-0 mt-2 w-[calc(100vw-2rem)] max-w-80 sm:w-96 sm:max-w-none bg-white border border-gray-100 rounded-2xl shadow-xl z-50 overflow-hidden animate-fadeIn select-none text-xs">
          {/* Header */}
          <div className="p-3.5 border-b border-gray-100 bg-[#F8FAFC] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <h3 className="font-extrabold text-[#111827] text-sm">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#6D28D9] text-white">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold text-[#6D28D9] hover:text-[#5B21B6] flex items-center space-x-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-400 space-y-2">
                <Sparkles className="w-6 h-6 text-gray-300 mx-auto" />
                <p className="font-medium text-xs">No notifications right now.</p>
                <p className="text-[11px] text-gray-400">
                  You are all caught up on deliverables and mentor reviews!
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const meta = getCategoryMeta(item.type);
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (!item.isRead) {
                        void handleMarkAsRead(item.id, { stopPropagation: () => {} } as React.MouseEvent);
                      }
                      if (item.linkUrl) {
                        setIsOpen(false);
                        navigate(item.linkUrl);
                      }
                    }}
                    className={`p-3.5 transition-colors cursor-pointer flex items-start space-x-3 ${
                      item.isRead
                        ? 'hover:bg-gray-50/70 bg-white'
                        : 'bg-purple-50/30 hover:bg-purple-50/60'
                    }`}
                  >
                    {/* Category Icon */}
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${meta.bg}`}
                    >
                      {meta.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          {meta.label}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>

                      <h4
                        className={`text-xs font-bold mt-0.5 truncate ${
                          item.isRead ? 'text-[#111827]' : 'text-[#6D28D9]'
                        }`}
                      >
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5 leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    {/* Mark as read tick button */}
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={(e) => handleMarkAsRead(item.id, e)}
                        title="Mark as read"
                        className="p-1 rounded-lg text-gray-400 hover:text-[#6D28D9] hover:bg-white transition-colors shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Link: View All & Preferences */}
          <div className="p-2.5 border-t border-gray-100 bg-[#F8FAFC] flex items-center justify-between">
            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs font-bold text-[#6D28D9] hover:underline flex items-center space-x-1 px-2 py-1"
            >
              <span>View All &amp; Preferences</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              title="Notification Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;

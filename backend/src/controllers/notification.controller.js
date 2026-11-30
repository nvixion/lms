const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { checkDeadlinesAndOverdue } = require('../services/notification.service');

// @desc    List user notifications with dynamic deadline checks
// @route   GET /api/notifications
// @access  Private (All authenticated users)
const listNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { unreadOnly, type } = req.query;

    // Dynamically check upcoming deadlines and overdue milestones
    await checkDeadlinesAndOverdue(userId);

    const where = { userId };

    if (unreadOnly === 'true') {
      where.isRead = false;
    }

    if (type) {
      where.type = type;
    }

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        notifications,
        unreadCount,
        total: notifications.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a specific notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private (Owner only)
const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findUnique({
      where: { id },
    });

    if (!notification || notification.userId !== userId) {
      throw new AppError(`Notification with id ${id} was not found.`, 404);
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all user notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
const markAllNotificationsRead = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      data: { count: result.count },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user notification preferences
// @route   GET /api/notifications/preferences
// @access  Private
const getPreferences = async (req, res, next) => {
  try {
    const userId = req.user.id;

    let preferences = await prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!preferences) {
      preferences = await prisma.notificationPreference.create({
        data: { userId },
      });
    }

    res.status(200).json({
      success: true,
      data: preferences,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user notification preferences
// @route   PATCH /api/notifications/preferences
// @access  Private
const updatePreferences = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      mentorFeedback,
      reviewUpdates,
      overdueAssessments,
      overdueMilestones,
      upcomingDeadlines,
      emailDigest,
    } = req.body;

    const updateData = {};
    if (mentorFeedback !== undefined) updateData.mentorFeedback = mentorFeedback;
    if (reviewUpdates !== undefined) updateData.reviewUpdates = reviewUpdates;
    if (overdueAssessments !== undefined) updateData.overdueAssessments = overdueAssessments;
    if (overdueMilestones !== undefined) updateData.overdueMilestones = overdueMilestones;
    if (upcomingDeadlines !== undefined) updateData.upcomingDeadlines = upcomingDeadlines;
    if (emailDigest !== undefined) updateData.emailDigest = emailDigest;

    const preferences = await prisma.notificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...updateData,
      },
      update: updateData,
    });

    res.status(200).json({
      success: true,
      message: 'Notification preferences updated successfully.',
      data: preferences,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getPreferences,
  updatePreferences,
};

const { prisma } = require('../config/db');

/**
 * Creates a notification for a user, respecting their notification preferences
 */
const createNotification = async ({ userId, type, title, message, link = null, metadata = null }) => {
  try {
    // Check user preference
    const pref = await prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (pref) {
      if (type === 'MENTOR_FEEDBACK' && !pref.mentorFeedback) return null;
      if (type === 'REVIEW_UPDATE' && !pref.reviewUpdates) return null;
      if (type === 'OVERDUE_ASSESSMENT' && !pref.overdueAssessments) return null;
      if (type === 'OVERDUE_MILESTONE' && !pref.overdueMilestones) return null;
      if (type === 'UPCOMING_DEADLINE' && !pref.upcomingDeadlines) return null;
    }

    return await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        link,
        metadata: metadata || undefined,
      },
    });
  } catch (error) {
    console.error('Error creating notification:', error.message);
    return null;
  }
};

/**
 * Dynamically checks for upcoming deadlines (within 72h) and overdue milestones
 * for a given user, creating notifications if not already triggered.
 */
const checkDeadlinesAndOverdue = async (userId) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, cohortId: true, trackId: true },
    });

    if (!user || user.role !== 'INTERN') return;

    let pref = await prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!pref) {
      pref = await prisma.notificationPreference.create({
        data: { userId },
      });
    }

    const now = new Date();
    const in72Hours = new Date(now.getTime() + 72 * 60 * 60 * 1000);

    // Find milestones for user's track or all milestones
    const whereMilestone = {
      dueDate: { not: null },
    };

    if (user.trackId) {
      whereMilestone.module = {
        learningPath: {
          trackId: user.trackId,
        },
      };
    }

    const milestones = await prisma.milestone.findMany({
      where: whereMilestone,
      include: {
        submissions: {
          where: { internId: userId },
        },
      },
    });

    for (const milestone of milestones) {
      const isCompleted = milestone.submissions.some(
        (sub) => sub.status === 'ACHIEVED' || sub.status === 'SUBMITTED' || sub.status === 'UNDER_REVIEW'
      );

      if (isCompleted) continue;

      const dueDate = new Date(milestone.dueDate);

      // 1. Check for upcoming deadline within 72 hours
      if (pref.upcomingDeadlines && dueDate > now && dueDate <= in72Hours) {
        const existing = await prisma.notification.findFirst({
          where: {
            userId,
            type: 'UPCOMING_DEADLINE',
            metadata: {
              path: ['milestoneId'],
              equals: milestone.id,
            },
          },
        });

        if (!existing) {
          const hoursLeft = Math.max(1, Math.round((dueDate.getTime() - now.getTime()) / (60 * 60 * 1000)));
          await prisma.notification.create({
            data: {
              userId,
              type: 'UPCOMING_DEADLINE',
              title: `Upcoming Deadline: ${milestone.title}`,
              message: `Milestone "${milestone.title}" is due in ${hoursLeft} hours.`,
              link: `/milestones/${milestone.id}`,
              metadata: { milestoneId: milestone.id, dueDate: milestone.dueDate },
            },
          });
        }
      }

      // 2. Check for overdue milestone
      if (pref.overdueMilestones && dueDate < now) {
        const existing = await prisma.notification.findFirst({
          where: {
            userId,
            type: 'OVERDUE_MILESTONE',
            metadata: {
              path: ['milestoneId'],
              equals: milestone.id,
            },
          },
        });

        if (!existing) {
          await prisma.notification.create({
            data: {
              userId,
              type: 'OVERDUE_MILESTONE',
              title: `Overdue Milestone: ${milestone.title}`,
              message: `Milestone "${milestone.title}" was due on ${dueDate.toLocaleDateString()}. Please submit as soon as possible.`,
              link: `/milestones/${milestone.id}`,
              metadata: { milestoneId: milestone.id, dueDate: milestone.dueDate },
            },
          });
        }
      }
    }
  } catch (error) {
    console.error('Error checking deadlines and overdue items:', error.message);
  }
};

module.exports = {
  createNotification,
  checkDeadlinesAndOverdue,
};

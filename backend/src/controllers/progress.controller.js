const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');

// Transient error retry helper for connection drops
const withRetry = async (fn, retries = 2) => {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isConnectionError =
        err.code === 'P1017' ||
        err.code === 'P1001' ||
        err.message?.includes('Server has closed the connection') ||
        err.message?.includes("Can't reach database server");
      if (i < retries && isConnectionError) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      throw err;
    }
  }
};

// Helper to compute detailed user curriculum progress
const calculateDetailedUserProgress = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      trackId: true,
      cohortId: true,
      primaryMentorId: true,
      track: true,
      cohort: true,
      primaryMentor: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError(`User with id ${userId} was not found.`, 404);
  }

  if (!user.trackId) {
    return {
      user,
      track: null,
      cohort: user.cohort,
      totalLessons: 0,
      completedLessons: 0,
      progressPercentage: 0,
      totalModules: 0,
      completedModules: 0,
      nextLesson: null,
      modules: [],
      milestonesSummary: {
        totalMilestones: 0,
        submittedMilestones: 0,
        achievedMilestones: 0,
        pendingReviewMilestones: 0,
        milestones: [],
      },
    };
  }

  // Fetch learning paths for user's track (and matching cohort if assigned)
  const whereConditions = {
    trackId: user.trackId,
  };
  if (user.cohortId) {
    whereConditions.OR = [
      { cohortId: null },
      { cohortId: user.cohortId },
    ];
  } else {
    whereConditions.cohortId = null;
  }

  const learningPaths = await prisma.learningPath.findMany({
    where: whereConditions,
    orderBy: { createdAt: 'asc' },
    include: {
      modules: {
        orderBy: { order: 'asc' },
        include: {
          lessons: {
            orderBy: { order: 'asc' },
          },
          milestones: {
            orderBy: { order: 'asc' },
          },
        },
      },
    },
  });

  const allLessonIds = [];
  const allMilestoneIds = [];
  learningPaths.forEach((lp) => {
    lp.modules.forEach((mod) => {
      mod.lessons.forEach((l) => allLessonIds.push(l.id));
      mod.milestones.forEach((m) => allMilestoneIds.push(m.id));
    });
  });

  // Query completed lesson progress
  const completedProgress = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lessonId: { in: allLessonIds },
      completed: true,
    },
    select: {
      lessonId: true,
      completedAt: true,
    },
  });

  const completedLessonMap = new Map(completedProgress.map((p) => [p.lessonId, p.completedAt]));

  // Query milestone submissions
  const submissions = await prisma.milestoneSubmission.findMany({
    where: {
      internId: userId,
      milestoneId: { in: allMilestoneIds },
    },
    orderBy: { submittedAt: 'desc' },
    include: {
      reviewer: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
  });

  // Map latest submission per milestone
  const latestSubmissionMap = new Map();
  submissions.forEach((sub) => {
    if (!latestSubmissionMap.has(sub.milestoneId)) {
      latestSubmissionMap.set(sub.milestoneId, sub);
    }
  });

  let totalLessons = 0;
  let completedLessons = 0;
  let totalModules = 0;
  let completedModules = 0;
  let nextLesson = null;
  const modulesList = [];

  learningPaths.forEach((lp) => {
    lp.modules.forEach((mod) => {
      totalModules++;
      let modCompletedLessons = 0;
      const modTotalLessons = mod.lessons.length;

      const lessonsWithStatus = mod.lessons.map((lesson) => {
        const isCompleted = completedLessonMap.has(lesson.id);
        if (isCompleted) {
          modCompletedLessons++;
        } else if (!nextLesson) {
          nextLesson = {
            id: lesson.id,
            title: lesson.title,
            order: lesson.order,
            durationMins: lesson.durationMins,
            type: lesson.type,
            moduleId: mod.id,
            moduleTitle: mod.title,
            learningPathId: lp.id,
          };
        }
        return {
          id: lesson.id,
          title: lesson.title,
          order: lesson.order,
          durationMins: lesson.durationMins,
          type: lesson.type,
          isCompleted,
          completedAt: completedLessonMap.get(lesson.id) || null,
        };
      });

      totalLessons += modTotalLessons;
      completedLessons += modCompletedLessons;

      const isModCompleted = modTotalLessons > 0 && modCompletedLessons === modTotalLessons;
      if (isModCompleted) completedModules++;

      const modPercentage =
        modTotalLessons > 0 ? Math.round((modCompletedLessons / modTotalLessons) * 100) : 0;

      modulesList.push({
        id: mod.id,
        title: mod.title,
        description: mod.description,
        order: mod.order,
        durationMins: mod.durationMins,
        dueDate: mod.dueDate,
        learningPathId: lp.id,
        learningPathTitle: lp.title,
        totalLessons: modTotalLessons,
        completedLessons: modCompletedLessons,
        progressPercentage: modPercentage,
        isCompleted: isModCompleted,
        lessons: lessonsWithStatus,
      });
    });
  });

  const progressPercentage =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  // Build milestone summary
  let totalMilestones = 0;
  let submittedMilestones = 0;
  let achievedMilestones = 0;
  let pendingReviewMilestones = 0;
  const milestonesList = [];

  learningPaths.forEach((lp) => {
    lp.modules.forEach((mod) => {
      mod.milestones.forEach((m) => {
        totalMilestones++;
        const latestSub = latestSubmissionMap.get(m.id);
        let status = 'NOT_STARTED';
        let score = null;
        let feedback = null;
        let submission = null;

        if (latestSub) {
          submittedMilestones++;
          status = latestSub.status;
          score = latestSub.score;
          feedback = latestSub.feedback;
          submission = {
            id: latestSub.id,
            artifactUrl: latestSub.artifactUrl,
            version: latestSub.version,
            status: latestSub.status,
            score: latestSub.score,
            feedback: latestSub.feedback,
            submittedAt: latestSub.submittedAt,
            reviewedAt: latestSub.reviewedAt,
            reviewer: latestSub.reviewer,
          };
          if (status === 'ACHIEVED') {
            achievedMilestones++;
          } else if (status === 'SUBMITTED' || status === 'UNDER_REVIEW') {
            pendingReviewMilestones++;
          }
        }

        milestonesList.push({
          id: m.id,
          title: m.title,
          description: m.description,
          order: m.order,
          dueDate: m.dueDate,
          rubricCriteria: m.rubricCriteria,
          moduleId: mod.id,
          moduleTitle: mod.title,
          status,
          score,
          feedback,
          latestSubmission: submission,
        });
      });
    });
  });

  return {
    user,
    track: user.track,
    cohort: user.cohort,
    totalLessons,
    completedLessons,
    progressPercentage,
    totalModules,
    completedModules,
    nextLesson,
    modules: modulesList,
    milestonesSummary: {
      totalMilestones,
      submittedMilestones,
      achievedMilestones,
      pendingReviewMilestones,
      milestones: milestonesList,
    },
  };
};

// @desc    Get current user's detailed progress
// @route   GET /api/progress/me
// @access  Private (VIEW_CURRICULUM)
const getMyProgress = async (req, res, next) => {
  try {
    const progress = await withRetry(() => calculateDetailedUserProgress(req.user.id));
    res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get specific user's detailed progress (ADMIN, assigned MENTOR, or self)
// @route   GET /api/progress/users/:userId
// @access  Private (ADMIN, assigned MENTOR, or self)
const getUserProgress = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Authorization check
    if (req.user.id !== userId && req.user.role !== 'ADMIN') {
      if (req.user.role === 'MENTOR') {
        const targetUser = await prisma.user.findUnique({
          where: { id: userId },
          select: { primaryMentorId: true },
        });

        if (!targetUser) {
          throw new AppError(`User with id ${userId} was not found.`, 404);
        }

        if (targetUser.primaryMentorId !== req.user.id) {
          throw new AppError('Forbidden: You can only view progress of your assigned mentees.', 403);
        }
      } else {
        throw new AppError("Forbidden: You do not have permission to view this user's progress.", 403);
      }
    }

    const progress = await withRetry(() => calculateDetailedUserProgress(userId));
    res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's chronological lesson completion & engagement history log
// @route   GET /api/progress/history
// @access  Private (VIEW_CURRICULUM)
const getProgressHistory = async (req, res, next) => {
  try {
    const { page, limit, completedOnly } = req.query;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const whereConditions = {
      userId: req.user.id,
    };

    if (completedOnly === 'true') {
      whereConditions.completed = true;
    }

    const [total, historyRecords] = await withRetry(() =>
      Promise.all([
        prisma.lessonProgress.count({ where: whereConditions }),
        prisma.lessonProgress.findMany({
          where: whereConditions,
          skip,
          take: limitNum,
          orderBy: [{ lastAccessedAt: 'desc' }, { updatedAt: 'desc' }],
          include: {
            lesson: {
              select: {
                id: true,
                title: true,
                order: true,
                durationMins: true,
                type: true,
                resourceUrl: true,
                module: {
                  select: {
                    id: true,
                    title: true,
                    order: true,
                    learningPath: {
                      select: {
                        id: true,
                        title: true,
                        track: {
                          select: {
                            id: true,
                            name: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        }),
      ])
    );

    res.status(200).json({
      success: true,
      data: historyRecords,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProgress,
  getUserProgress,
  getProgressHistory,
  calculateDetailedUserProgress,
};

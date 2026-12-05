const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { checkLessonAccess } = require('../services/unlock.service');
const { createNotification } = require('../services/notification.service');

// @desc    List lessons (filterable by moduleId or search) with user completion status
// @route   GET /api/lessons
// @access  Private (VIEW_CURRICULUM)
const listLessons = async (req, res, next) => {
  try {
    const { moduleId, search } = req.query;

    const where = {};
    if (moduleId) {
      where.moduleId = moduleId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
      ];
    }

    const lessons = await prisma.lesson.findMany({
      where,
      orderBy: { order: 'asc' },
      include: {
        module: {
          select: {
            id: true,
            title: true,
            order: true,
            learningPathId: true,
          },
        },
      },
    });

    const lessonIds = lessons.map((l) => l.id);
    const completedProgress = await prisma.lessonProgress.findMany({
      where: {
        userId: req.user.id,
        lessonId: { in: lessonIds },
        completed: true,
      },
      select: {
        lessonId: true,
        completedAt: true,
      },
    });

    const progressMap = new Map(completedProgress.map((p) => [p.lessonId, p.completedAt]));

    let allPriorCompleted = true;
    const lessonsWithStatus = lessons.map((lesson) => {
      const isCompleted = progressMap.has(lesson.id);
      let isUnlocked = true;
      if (req.user?.role === 'INTERN' && moduleId) {
        isUnlocked = allPriorCompleted;
        if (!isCompleted) {
          allPriorCompleted = false;
        }
      }
      return {
        ...lesson,
        isCompleted,
        completed: isCompleted,
        isUnlocked,
        completedAt: isCompleted ? progressMap.get(lesson.id) : null,
      };
    });

    res.status(200).json({
      success: true,
      data: lessonsWithStatus,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single lesson by ID with module context and user completion status
// @route   GET /api/lessons/:id
// @access  Private (VIEW_CURRICULUM)
const getLessonById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            learningPath: {
              include: {
                track: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new AppError(`Lesson with id ${id} was not found.`, 404);
    }

    // Check unlocking access for INTERN
    const access = await checkLessonAccess(req.user, lesson);
    if (!access.isUnlocked) {
      throw new AppError(access.reason, 403);
    }

    const now = new Date();
    // Record or update lastAccessedAt for authenticated user
    const progressRecord = await prisma.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: req.user.id,
          lessonId: id,
        },
      },
      update: {
        lastAccessedAt: now,
      },
      create: {
        userId: req.user.id,
        lessonId: id,
        completed: false,
        startedAt: now,
        lastAccessedAt: now,
      },
    });

    const isCompleted = !!progressRecord?.completed;
    const completedAt = progressRecord?.completedAt || null;
    const startedAt = progressRecord?.startedAt || now;
    const lastAccessedAt = progressRecord?.lastAccessedAt || now;

    res.status(200).json({
      success: true,
      data: {
        ...lesson,
        isCompleted,
        completed: isCompleted,
        isUnlocked: true,
        completedAt,
        startedAt,
        lastAccessedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new lesson inside a module
// @route   POST /api/lessons
// @access  Private (MANAGE_CURRICULUM)
const createLesson = async (req, res, next) => {
  try {
    const { title, content, resourceUrl, videoUrl, attachmentUrl, isPublished, order, durationMins, type, moduleId } = req.body;

    const moduleRecord = await prisma.module.findUnique({
      where: { id: moduleId },
      include: {
        learningPath: {
          select: { id: true, trackId: true },
        },
      },
    });
    if (!moduleRecord) {
      throw new AppError(`Module with id ${moduleId} does not exist.`, 404);
    }

    const lesson = await prisma.lesson.create({
      data: {
        title,
        content,
        resourceUrl: resourceUrl || null,
        videoUrl: videoUrl || null,
        attachmentUrl: attachmentUrl || null,
        isPublished: isPublished !== undefined ? isPublished : true,
        order,
        durationMins: durationMins || 15,
        type: type || 'READING',
        moduleId,
      },
      include: {
        module: true,
      },
    });

    // Notify enrolled interns in the track if published, and confirm to creator
    if (lesson.isPublished !== false) {
      const trackId = moduleRecord.learningPath?.trackId;
      if (trackId) {
        const trackInterns = await prisma.user.findMany({
          where: { role: 'INTERN', trackId },
          select: { id: true },
        });
        await Promise.all(
          trackInterns.map((intern) =>
            createNotification({
              userId: intern.id,
              type: 'REVIEW_UPDATE',
              title: `New Lesson Published: ${lesson.title}`,
              message: `A new lesson "${lesson.title}" has been added to ${moduleRecord.title}.`,
              link: `/learning/lessons/${lesson.id}`,
              metadata: { lessonId: lesson.id, moduleId: moduleRecord.id },
            })
          )
        );
      }

      if (req.user?.id) {
        await createNotification({
          userId: req.user.id,
          type: 'REVIEW_UPDATE',
          title: `Lesson Published: ${lesson.title}`,
          message: `Your lesson "${lesson.title}" is now live in ${moduleRecord.title}.`,
          link: `/learning/lessons/${lesson.id}`,
          metadata: { lessonId: lesson.id, moduleId: moduleRecord.id },
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Lesson created successfully.',
      data: lesson,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update lesson with versioning and multimedia
// @route   PATCH /api/lessons/:id
// @access  Private (MANAGE_CURRICULUM)
const updateLesson = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      content,
      resourceUrl,
      videoUrl,
      attachmentUrl,
      isPublished,
      order,
      durationMins,
      type,
      moduleId,
    } = req.body;

    const existing = await prisma.lesson.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(`Lesson with id ${id} was not found.`, 404);
    }

    if (moduleId && moduleId !== existing.moduleId) {
      const moduleRecord = await prisma.module.findUnique({
        where: { id: moduleId },
      });
      if (!moduleRecord) {
        throw new AppError(`Module with id ${moduleId} does not exist.`, 404);
      }
    }

    // Record version history snapshot
    const currentSnapshot = {
      version: existing.version || 1,
      title: existing.title,
      content: existing.content,
      updatedAt: existing.updatedAt,
      updatedBy: req.user?.id || 'system',
    };
    const priorHistory = Array.isArray(existing.versionHistory) ? existing.versionHistory : [];
    const newVersionHistory = [...priorHistory, currentSnapshot];
    const newVersion = (existing.version || 1) + 1;

    const updateData = {
      version: newVersion,
      versionHistory: newVersionHistory,
    };

    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (resourceUrl !== undefined) updateData.resourceUrl = resourceUrl || null;
    if (videoUrl !== undefined) updateData.videoUrl = videoUrl || null;
    if (attachmentUrl !== undefined) updateData.attachmentUrl = attachmentUrl || null;
    if (isPublished !== undefined) updateData.isPublished = isPublished;
    if (order !== undefined) updateData.order = order;
    if (durationMins !== undefined) updateData.durationMins = durationMins;
    if (type !== undefined) updateData.type = type;
    if (moduleId !== undefined) updateData.moduleId = moduleId;

    const updated = await prisma.lesson.update({
      where: { id },
      data: updateData,
      include: {
        module: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Lesson updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete lesson
// @route   DELETE /api/lessons/:id
// @access  Private (MANAGE_CURRICULUM)
const deleteLesson = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.lesson.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(`Lesson with id ${id} was not found.`, 404);
    }

    await prisma.lesson.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark/toggle a lesson as completed for authenticated user
// @route   POST /api/lessons/:id/complete
// @access  Private (COMPLETE_LESSONS)
const completeLesson = async (req, res, next) => {
  try {
    const { id } = req.params;
    const explicitCompleted = req.body?.completed;

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            lessons: true,
            learningPath: {
              include: {
                modules: {
                  include: {
                    lessons: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new AppError(`Lesson with id ${id} does not exist.`, 404);
    }

    // Check unlocking access for INTERN
    const access = await checkLessonAccess(req.user, lesson);
    if (!access.isUnlocked) {
      throw new AppError(access.reason, 403);
    }

    // Check existing progress
    const existingProgress = await prisma.lessonProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: req.user.id,
          lessonId: id,
        },
      },
    });

    // Determine target completed state:
    // If explicit completed boolean provided in body -> use it
    // If omitted and record exists -> toggle it
    // If omitted and no record -> default to true
    let targetCompleted = true;
    if (typeof explicitCompleted === 'boolean') {
      targetCompleted = explicitCompleted;
    } else if (existingProgress) {
      targetCompleted = !existingProgress.completed;
    }

    const now = new Date();
    const progressRecord = await prisma.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: req.user.id,
          lessonId: id,
        },
      },
      update: {
        completed: targetCompleted,
        completedAt: targetCompleted ? now : null,
        lastAccessedAt: now,
      },
      create: {
        userId: req.user.id,
        lessonId: id,
        completed: targetCompleted,
        completedAt: targetCompleted ? now : null,
        startedAt: now,
        lastAccessedAt: now,
      },
    });

    // Calculate module progress
    const moduleLessons = lesson.module.lessons || [];
    const moduleLessonIds = moduleLessons.map((l) => l.id);

    // Calculate learning path progress
    const lpModules = lesson.module.learningPath?.modules || [];
    const allLpLessonIds = [];
    lpModules.forEach((m) => {
      (m.lessons || []).forEach((l) => allLpLessonIds.push(l.id));
    });

    // Single query for user's completed lessons across this learning path
    const completedProgressInLp = await prisma.lessonProgress.findMany({
      where: {
        userId: req.user.id,
        lessonId: { in: allLpLessonIds },
        completed: true,
      },
      select: { lessonId: true },
    });

    const completedSet = new Set(completedProgressInLp.map((p) => p.lessonId));

    // Module stats
    const moduleCompletedCount = moduleLessonIds.filter((lid) => completedSet.has(lid)).length;
    const moduleTotalCount = moduleLessonIds.length;
    const modulePercentage =
      moduleTotalCount > 0 ? Math.round((moduleCompletedCount / moduleTotalCount) * 100) : 0;
    const isModuleCompleted = moduleTotalCount > 0 && moduleCompletedCount === moduleTotalCount;

    // Learning Path stats
    const lpTotalCount = allLpLessonIds.length;
    const lpCompletedCount = allLpLessonIds.filter((lid) => completedSet.has(lid)).length;
    const lpPercentage =
      lpTotalCount > 0 ? Math.round((lpCompletedCount / lpTotalCount) * 100) : 0;

    // Create persisted progress notification when lesson or module is completed
    if (targetCompleted) {
      await createNotification({
        userId: req.user.id,
        type: 'REVIEW_UPDATE',
        title: isModuleCompleted
          ? `Module Completed: ${lesson.module.title}`
          : `Lesson Completed: ${lesson.title}`,
        message: isModuleCompleted
          ? `Congratulations! You completed 100% of "${lesson.module.title}" (${moduleCompletedCount}/${moduleTotalCount} lessons).`
          : `You completed "${lesson.title}" (${moduleCompletedCount}/${moduleTotalCount} lessons in ${lesson.module.title}).`,
        link: isModuleCompleted ? '/learning' : `/learning/lessons/${lesson.id}`,
        metadata: {
          lessonId: lesson.id,
          moduleId: lesson.moduleId,
          isModuleCompleted,
          modulePercentage,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: targetCompleted ? 'Lesson marked as completed.' : 'Lesson marked as incomplete.',
      data: {
        lessonId: id,
        isCompleted: targetCompleted,
        completed: targetCompleted,
        completedAt: progressRecord.completedAt,
        startedAt: progressRecord.startedAt,
        lastAccessedAt: progressRecord.lastAccessedAt,
        moduleProgress: {
          moduleId: lesson.moduleId,
          totalLessons: moduleTotalCount,
          completedLessons: moduleCompletedCount,
          progressPercentage: modulePercentage,
          isCompleted: isModuleCompleted,
        },
        learningPathProgress: {
          learningPathId: lesson.module.learningPathId,
          totalLessons: lpTotalCount,
          completedLessons: lpCompletedCount,
          progressPercentage: lpPercentage,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder lessons sequence
// @route   PATCH /api/lessons/reorder
// @access  Private (MANAGE_CURRICULUM)
const reorderLessons = async (req, res, next) => {
  try {
    const { items } = req.body;

    const updated = await prisma.$transaction(
      items.map((item) =>
        prisma.lesson.update({
          where: { id: item.id },
          data: { order: item.order },
          select: { id: true, title: true, order: true },
        })
      )
    );

    res.status(200).json({
      success: true,
      message: 'Lessons reordered successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark on a lesson for authenticated user
// @route   POST /api/lessons/:id/bookmark
// @access  Private
const toggleBookmark = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      throw new AppError(`Lesson with id ${id} was not found.`, 404);
    }

    const existingBookmark = await prisma.lessonBookmark.findUnique({
      where: {
        userId_lessonId: {
          userId,
          lessonId: id,
        },
      },
    });

    if (existingBookmark) {
      await prisma.lessonBookmark.delete({
        where: { id: existingBookmark.id },
      });
      return res.status(200).json({
        success: true,
        message: 'Bookmark removed successfully.',
        data: { isBookmarked: false },
      });
    }

    const bookmark = await prisma.lessonBookmark.create({
      data: {
        userId,
        lessonId: id,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Lesson bookmarked successfully.',
      data: { isBookmarked: true, bookmark },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List authenticated user's bookmarked lessons
// @route   GET /api/lessons/bookmarks/me
// @access  Private
const getBookmarksMe = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const bookmarks = await prisma.lessonBookmark.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        lesson: {
          include: {
            module: {
              select: {
                id: true,
                title: true,
                order: true,
                learningPath: {
                  select: { id: true, title: true, track: true },
                },
              },
            },
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: bookmarks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get comments for a lesson
// @route   GET /api/lessons/:id/comments
// @access  Private
const getLessonComments = async (req, res, next) => {
  try {
    const { id } = req.params;

    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      throw new AppError(`Lesson with id ${id} was not found.`, 404);
    }

    const comments = await prisma.lessonComment.findMany({
      where: { lessonId: id },
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            role: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: comments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment to a lesson
// @route   POST /api/lessons/:id/comments
// @access  Private
const createLessonComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      throw new AppError(`Lesson with id ${id} was not found.`, 404);
    }

    const comment = await prisma.lessonComment.create({
      data: {
        lessonId: id,
        userId,
        content: content.trim(),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            role: true,
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      data: comment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listLessons,
  getLessonById,
  createLesson,
  updateLesson,
  deleteLesson,
  completeLesson,
  reorderLessons,
  toggleBookmark,
  getBookmarksMe,
  getLessonComments,
  createLessonComment,
};

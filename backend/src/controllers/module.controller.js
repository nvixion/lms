const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { computeUnlockingForModules } = require('../services/unlock.service');

// @desc    List all modules (filterable by learningPathId) with user progress
// @route   GET /api/modules
// @access  Private (VIEW_CURRICULUM)
const listModules = async (req, res, next) => {
  try {
    const { learningPathId } = req.query;

    const where = {};
    if (learningPathId) {
      where.learningPathId = learningPathId;
    }

    const modules = await prisma.module.findMany({
      where,
      orderBy: { order: 'asc' },
      include: {
        learningPath: {
          include: {
            track: true,
          },
        },
        lessons: {
          orderBy: { order: 'asc' },
        },
        milestones: {
          orderBy: { order: 'asc' },
        },
      },
    });

    // Gather all lesson IDs to check user progress
    const allLessonIds = [];
    modules.forEach((mod) => {
      mod.lessons.forEach((l) => allLessonIds.push(l.id));
    });

    const completedProgress = await prisma.lessonProgress.findMany({
      where: {
        userId: req.user.id,
        lessonId: { in: allLessonIds },
        completed: true,
      },
      select: { lessonId: true },
    });

    const completedSet = new Set(completedProgress.map((p) => p.lessonId));

    const modulesWithProgress = modules.map((mod) => {
      let completedLessonsCount = 0;
      const lessonsWithStatus = mod.lessons.map((lesson) => {
        const isCompleted = completedSet.has(lesson.id);
        if (isCompleted) completedLessonsCount++;
        return {
          ...lesson,
          isCompleted,
        };
      });

      const totalLessons = lessonsWithStatus.length;
      const isCompleted = totalLessons > 0 && completedLessonsCount === totalLessons;
      const progressPercentage =
        totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;

      return {
        ...mod,
        lessons: lessonsWithStatus,
        totalLessons,
        completedLessons: completedLessonsCount,
        isCompleted,
        progressPercentage,
        progress: {
          totalLessons,
          completedLessons: completedLessonsCount,
          isCompleted,
          progressPercentage,
        },
      };
    });

    const modulesWithUnlocks = await computeUnlockingForModules(
      req.user,
      modulesWithProgress,
      completedSet
    );

    res.status(200).json({
      success: true,
      data: modulesWithUnlocks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get module by ID with lessons, milestones, and user progress
// @route   GET /api/modules/:id
// @access  Private (VIEW_CURRICULUM)
const getModuleById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const moduleRecord = await prisma.module.findUnique({
      where: { id },
      include: {
        learningPath: {
          include: {
            track: true,
          },
        },
        lessons: {
          orderBy: { order: 'asc' },
        },
        milestones: {
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!moduleRecord) {
      throw new AppError(`Module with id ${id} was not found.`, 404);
    }

    // Attach user progress for lessons in this module
    const lessonIds = moduleRecord.lessons.map((l) => l.id);
    const completedProgress = await prisma.lessonProgress.findMany({
      where: {
        userId: req.user.id,
        lessonId: { in: lessonIds },
        completed: true,
      },
      select: { lessonId: true },
    });

    const completedSet = new Set(completedProgress.map((p) => p.lessonId));

    let completedLessonsCount = 0;
    const lessonsWithStatus = moduleRecord.lessons.map((lesson) => {
      const isCompleted = completedSet.has(lesson.id);
      if (isCompleted) completedLessonsCount++;
      return {
        ...lesson,
        isCompleted,
      };
    });

    const totalLessons = lessonsWithStatus.length;
    const isCompleted = totalLessons > 0 && completedLessonsCount === totalLessons;
    const completionPercentage =
      totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0;

    const [moduleWithUnlock] = await computeUnlockingForModules(
      req.user,
      [
        {
          ...moduleRecord,
          lessons: lessonsWithStatus,
          totalLessons,
          completedLessons: completedLessonsCount,
          isCompleted,
          progressPercentage: completionPercentage,
          progress: {
            totalLessons,
            completedLessons: completedLessonsCount,
            isCompleted,
            completionPercentage,
          },
        },
      ],
      completedSet
    );

    res.status(200).json({
      success: true,
      data: moduleWithUnlock,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new module
// @route   POST /api/modules
// @access  Private (MANAGE_CURRICULUM)
const createModule = async (req, res, next) => {
  try {
    const {
      title,
      description,
      order,
      durationMins,
      dueDate,
      learningPathId,
      prerequisiteModuleId,
      isLockedByDefault,
    } = req.body;

    const learningPath = await prisma.learningPath.findUnique({
      where: { id: learningPathId },
    });
    if (!learningPath) {
      throw new AppError(`Learning path with id ${learningPathId} does not exist.`, 404);
    }

    if (prerequisiteModuleId) {
      const prereq = await prisma.module.findUnique({ where: { id: prerequisiteModuleId } });
      if (!prereq) {
        throw new AppError(`Prerequisite module with id ${prerequisiteModuleId} does not exist.`, 404);
      }
    }

    const moduleRecord = await prisma.module.create({
      data: {
        title,
        description,
        order,
        durationMins: durationMins || 30,
        dueDate: dueDate ? new Date(dueDate) : null,
        learningPathId,
        prerequisiteModuleId: prerequisiteModuleId || null,
        isLockedByDefault: isLockedByDefault !== undefined ? isLockedByDefault : false,
      },
      include: {
        lessons: true,
        milestones: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Module created successfully.',
      data: moduleRecord,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update module
// @route   PATCH /api/modules/:id
// @access  Private (MANAGE_CURRICULUM)
const updateModule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      order,
      durationMins,
      dueDate,
      learningPathId,
      prerequisiteModuleId,
      isLockedByDefault,
    } = req.body;

    const existing = await prisma.module.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(`Module with id ${id} was not found.`, 404);
    }

    if (prerequisiteModuleId && prerequisiteModuleId !== existing.prerequisiteModuleId) {
      if (prerequisiteModuleId === id) {
        throw new AppError('A module cannot be its own prerequisite.', 400);
      }
      const prereq = await prisma.module.findUnique({ where: { id: prerequisiteModuleId } });
      if (!prereq) {
        throw new AppError(`Prerequisite module with id ${prerequisiteModuleId} does not exist.`, 404);
      }
    }

    if (learningPathId && learningPathId !== existing.learningPathId) {
      const lp = await prisma.learningPath.findUnique({
        where: { id: learningPathId },
      });
      if (!lp) {
        throw new AppError(`Learning path with id ${learningPathId} does not exist.`, 404);
      }
    }

    const updated = await prisma.module.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(order !== undefined && { order }),
        ...(durationMins !== undefined && { durationMins }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(learningPathId !== undefined && { learningPathId }),
        ...(prerequisiteModuleId !== undefined && { prerequisiteModuleId }),
        ...(isLockedByDefault !== undefined && { isLockedByDefault }),
      },
      include: {
        learningPath: true,
        lessons: true,
        milestones: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Module updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete module
// @route   DELETE /api/modules/:id
// @access  Private (MANAGE_CURRICULUM)
const deleteModule = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.module.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(`Module with id ${id} was not found.`, 404);
    }

    await prisma.module.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Module deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder modules sequence
// @route   PATCH /api/modules/reorder
// @access  Private (MANAGE_CURRICULUM)
const reorderModules = async (req, res, next) => {
  try {
    const { items } = req.body;

    const updated = await prisma.$transaction(
      items.map((item) =>
        prisma.module.update({
          where: { id: item.id },
          data: { order: item.order },
          select: { id: true, title: true, order: true },
        })
      )
    );

    res.status(200).json({
      success: true,
      message: 'Modules reordered successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listModules,
  getModuleById,
  createModule,
  updateModule,
  deleteModule,
  reorderModules,
};

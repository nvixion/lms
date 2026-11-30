const { prisma } = require('../config/db');

/**
 * Checks if an intern has 100% completed all lessons in a module
 */
const isModuleCompleted = async (userId, moduleId) => {
  if (!moduleId) return true;

  const lessons = await prisma.lesson.findMany({
    where: { moduleId },
    select: { id: true },
  });

  if (lessons.length === 0) return true;

  const completedCount = await prisma.lessonProgress.count({
    where: {
      userId,
      lessonId: { in: lessons.map((l) => l.id) },
      completed: true,
    },
  });

  return completedCount === lessons.length;
};

/**
 * Checks if a module is unlocked for a given user
 */
const isModuleUnlocked = async (user, module) => {
  if (!user || user.role !== 'INTERN') return true;
  if (!module) return true;

  if (module.prerequisiteModuleId) {
    return await isModuleCompleted(user.id, module.prerequisiteModuleId);
  }

  if (module.isLockedByDefault) {
    return false;
  }

  return true;
};

/**
 * Checks if a specific lesson is unlocked for a user
 * Accepts either lessonId or a lesson record object
 * Returns { isUnlocked: boolean, reason?: string }
 */
const checkLessonAccess = async (user, lessonIdOrLesson) => {
  if (!user || user.role !== 'INTERN') {
    return { isUnlocked: true };
  }

  let lesson = lessonIdOrLesson;
  if (!lesson || typeof lesson === 'string') {
    lesson = await prisma.lesson.findUnique({
      where: { id: lessonIdOrLesson },
      include: {
        module: true,
      },
    });
  } else if (!lesson.module && lesson.moduleId) {
    const mod = await prisma.module.findUnique({
      where: { id: lesson.moduleId },
    });
    lesson = { ...lesson, module: mod };
  }

  if (!lesson) {
    return { isUnlocked: true, notFound: true };
  }

  // 1. Check module prerequisite
  const moduleUnlocked = await isModuleUnlocked(user, lesson.module);
  if (!moduleUnlocked) {
    return {
      isUnlocked: false,
      reason: 'Access denied: Prerequisite module must be 100% completed before accessing this lesson.',
    };
  }

  // 2. Check sequential lesson unlocking within the module
  const moduleLessons = await prisma.lesson.findMany({
    where: { moduleId: lesson.moduleId },
    orderBy: { order: 'asc' },
    select: { id: true, order: true },
  });

  const priorLessons = moduleLessons.filter((l) => l.order < lesson.order);
  if (priorLessons.length > 0) {
    const priorLessonIds = priorLessons.map((l) => l.id);
    const completedCount = await prisma.lessonProgress.count({
      where: {
        userId: user.id,
        lessonId: { in: priorLessonIds },
        completed: true,
      },
    });

    if (completedCount < priorLessons.length) {
      return {
        isUnlocked: false,
        reason: 'Access denied: Please complete previous lessons in this module before accessing this lesson.',
      };
    }
  }

  return { isUnlocked: true };
};

/**
 * Helper to compute isUnlocked for an array of modules and their lessons
 */
const computeUnlockingForModules = async (user, modules, completedLessonIdSet) => {
  if (!modules || modules.length === 0) return [];
  const isIntern = user?.role === 'INTERN';

  // Find all prerequisiteModuleIds needed across the modules
  const prereqModuleIds = modules
    .map((m) => m.prerequisiteModuleId)
    .filter(Boolean);

  const completedModuleMap = new Map();

  if (isIntern && prereqModuleIds.length > 0) {
    // For each prerequisite module, check if 100% completed
    for (const prereqId of prereqModuleIds) {
      const completed = await isModuleCompleted(user.id, prereqId);
      completedModuleMap.set(prereqId, completed);
    }
  }

  return modules.map((mod) => {
    let moduleUnlocked = true;
    if (isIntern) {
      if (mod.prerequisiteModuleId) {
        moduleUnlocked = Boolean(completedModuleMap.get(mod.prerequisiteModuleId));
      } else if (mod.isLockedByDefault) {
        moduleUnlocked = false;
      }
    }

    const sortedLessons = [...(mod.lessons || [])].sort((a, b) => a.order - b.order);
    let allPriorCompleted = true;

    const lessonsWithLock = sortedLessons.map((lesson) => {
      const isCompleted = completedLessonIdSet
        ? completedLessonIdSet.has(lesson.id)
        : Boolean(lesson.isCompleted);

      let lessonUnlocked = true;
      if (isIntern) {
        if (!moduleUnlocked) {
          lessonUnlocked = false;
        } else {
          lessonUnlocked = allPriorCompleted;
        }
      }

      if (!isCompleted) {
        allPriorCompleted = false;
      }

      return {
        ...lesson,
        isUnlocked: lessonUnlocked,
      };
    });

    return {
      ...mod,
      isUnlocked: moduleUnlocked,
      lessons: lessonsWithLock,
    };
  });
};

module.exports = {
  isModuleCompleted,
  isModuleUnlocked,
  checkLessonAccess,
  computeUnlockingForModules,
};

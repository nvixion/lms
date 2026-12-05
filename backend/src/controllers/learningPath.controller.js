const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { computeUnlockingForModules } = require('../services/unlock.service');

// Helper to calculate progress for a user across a set of modules and lessons
const attachUserProgress = async (userOrId, learningPaths) => {
  if (!learningPaths || learningPaths.length === 0) return [];

  const user = typeof userOrId === 'string' ? { id: userOrId, role: 'INTERN' } : userOrId;
  const userId = user?.id;

  // Gather all lesson IDs across all learning paths
  const allLessonIds = [];
  learningPaths.forEach((lp) => {
    lp.modules?.forEach((mod) => {
      mod.lessons?.forEach((lesson) => {
        allLessonIds.push(lesson.id);
      });
    });
  });

  // Fetch completed progress for this user
  const completedProgress = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lessonId: { in: allLessonIds },
      completed: true,
    },
    select: { lessonId: true },
  });

  const completedLessonIdSet = new Set(completedProgress.map((p) => p.lessonId));

  const result = await Promise.all(
    learningPaths.map(async (lp) => {
      let lpTotalLessons = 0;
      let lpCompletedLessons = 0;
      let lpCompletedModules = 0;
      let nextLesson = null;

      const modules = lp.modules || [];
      const totalModules = modules.length;

      const modulesWithProgress = modules.map((mod) => {
        let modTotalLessons = (mod.lessons || []).length;
        let modCompletedLessons = 0;

        const lessonsWithStatus = (mod.lessons || []).map((lesson) => {
          const isCompleted = completedLessonIdSet.has(lesson.id);
          if (isCompleted) {
            modCompletedLessons++;
          } else if (!nextLesson) {
            nextLesson = {
              id: lesson.id,
              title: lesson.title,
              moduleId: mod.id,
              order: lesson.order,
            };
          }
          return {
            ...lesson,
            isCompleted,
          };
        });

        lpTotalLessons += modTotalLessons;
        lpCompletedLessons += modCompletedLessons;

        const isModuleCompleted = modTotalLessons > 0 && modCompletedLessons === modTotalLessons;
        if (isModuleCompleted) {
          lpCompletedModules++;
        }

        const modCompletionPercentage =
          modTotalLessons > 0 ? Math.round((modCompletedLessons / modTotalLessons) * 100) : 0;

        return {
          ...mod,
          lessons: lessonsWithStatus,
          isCompleted: isModuleCompleted,
          totalLessons: modTotalLessons,
          completedLessons: modCompletedLessons,
          progressPercentage: modCompletionPercentage,
          progress: {
            totalLessons: modTotalLessons,
            completedLessons: modCompletedLessons,
            completionPercentage: modCompletionPercentage,
            isCompleted: isModuleCompleted,
          },
        };
      });

      const modulesWithUnlocks = await computeUnlockingForModules(
        user,
        modulesWithProgress,
        completedLessonIdSet
      );

      const lpCompletionPercentage =
        lpTotalLessons > 0 ? Math.round((lpCompletedLessons / lpTotalLessons) * 100) : 0;

      return {
        ...lp,
        modules: modulesWithUnlocks,
        totalModules,
        completedModules: lpCompletedModules,
        totalLessons: lpTotalLessons,
        completedLessons: lpCompletedLessons,
        progressPercentage: lpCompletionPercentage,
        completionPercentage: lpCompletionPercentage,
        nextLesson,
        progress: {
          totalModules,
          completedModules: lpCompletedModules,
          totalLessons: lpTotalLessons,
          completedLessons: lpCompletedLessons,
          progressPercentage: lpCompletionPercentage,
          completionPercentage: lpCompletionPercentage,
          nextLesson,
        },
      };
    })
  );

  return result;
};

// Seed sample learning paths, modules, lessons, and milestones
const seedLearningPaths = async () => {
  const tracks = await prisma.track.findMany();
  if (tracks.length === 0) return [];

  const createdPaths = [];

  for (const track of tracks) {
    // Check if learning path already exists for this track
    const existing = await prisma.learningPath.findFirst({
      where: { trackId: track.id },
    });

    if (existing) {
      createdPaths.push(existing);
      continue;
    }

    let lpData;
    if (track.name === 'BACKEND') {
      lpData = {
        title: 'Backend Engineering & Distributed Systems',
        description: 'Comprehensive curriculum covering Node.js, Express, PostgreSQL, Prisma, Redis, Docker, and API Architecture.',
        trackId: track.id,
        modules: {
          create: [
            {
              title: 'Module 1: REST API Architecture & Express',
              description: 'Building production-grade APIs with Express, layered architecture, and robust middleware.',
              order: 1,
              durationMins: 60,
              lessons: {
                create: [
                  {
                    title: 'HTTP Protocol, Status Codes & REST Conventions',
                    content: 'In-depth review of REST constraints, idempotency, HTTP methods, and status codes.',
                    resourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP',
                    order: 1,
                    durationMins: 20,
                    type: 'READING',
                  },
                  {
                    title: 'Express Request Lifecycle & Custom Middleware',
                    content: 'Understanding how express handles routing, error propagation, and security middleware.',
                    resourceUrl: 'https://expressjs.com/en/guide/using-middleware.html',
                    order: 2,
                    durationMins: 25,
                    type: 'READING',
                  },
                ],
              },
              milestones: {
                create: [
                  {
                    title: 'Milestone 1: Production Express REST API',
                    description: 'Implement a structured Express server with validation, RBAC middleware, and error handling.',
                    order: 1,
                    rubricCriteria: [
                      'Modular controllers and route segregation',
                      'Strict request validation using Zod',
                      'Centralized error handling and operational AppError',
                    ],
                  },
                ],
              },
            },
            {
              title: 'Module 2: Relational Databases & Prisma ORM',
              description: 'PostgreSQL relational database design, migrations, and query optimization with Prisma.',
              order: 2,
              durationMins: 90,
              lessons: {
                create: [
                  {
                    title: 'Database Normalization & Foreign Key Relations',
                    content: 'Designing relational schemas with 3NF, one-to-many, and many-to-many relationships.',
                    resourceUrl: 'https://www.postgresql.org/docs/current/tutorial-fk.html',
                    order: 1,
                    durationMins: 30,
                    type: 'READING',
                  },
                ],
              },
              milestones: {
                create: [
                  {
                    title: 'Milestone 2: Database Schema & Migration Pipeline',
                    description: 'Deploy a complete database schema on Supabase PostgreSQL using Prisma migrations.',
                    order: 1,
                    rubricCriteria: [
                      'Prisma schema with enums and indexed foreign keys',
                      'Clean migration history in prisma/migrations',
                      'Connection pooling and direct URL configuration',
                    ],
                  },
                ],
              },
            },
          ],
        },
      };
    } else if (track.name === 'FRONTEND') {
      lpData = {
        title: 'Modern Frontend Engineering with React & Next.js',
        description: 'Master React, TypeScript, state management, web performance, and responsive UI design.',
        trackId: track.id,
        modules: {
          create: [
            {
              title: 'Module 1: React Fundamentals & Component Design',
              description: 'Core component design, hooks, state, and accessibility in modern React.',
              order: 1,
              durationMins: 45,
              lessons: {
                create: [
                  {
                    title: 'Component Composition & Custom Hooks',
                    content: 'Writing reusable functional components and separating business logic with hooks.',
                    resourceUrl: 'https://react.dev/learn/reusing-logic-with-custom-hooks',
                    order: 1,
                    durationMins: 20,
                    type: 'READING',
                  },
                ],
              },
              milestones: {
                create: [
                  {
                    title: 'Milestone 1: Responsive Dashboard UI',
                    description: 'Develop a responsive admin dashboard with dark mode and accessible form components.',
                    order: 1,
                    rubricCriteria: [
                      'Semantic HTML and WCAG AA accessibility',
                      'TypeScript type safety across all props',
                      'Responsive layout across mobile, tablet, and desktop',
                    ],
                  },
                ],
              },
            },
          ],
        },
      };
    } else {
      lpData = {
        title: 'UI/UX Design Systems & Product Strategy',
        description: 'User research, wireframing, design systems, and high-fidelity prototyping in Figma.',
        trackId: track.id,
        modules: {
          create: [
            {
              title: 'Module 1: Design Tokens & Component Libraries',
              description: 'Creating comprehensive Figma design libraries with typography and color tokens.',
              order: 1,
              durationMins: 45,
              lessons: {
                create: [
                  {
                    title: 'Design System Foundations: Tokens & Grids',
                    content: 'Principles of atomic design, 8pt spatial grid, and color contrast tokens.',
                    resourceUrl: 'https://m3.material.io/foundations',
                    order: 1,
                    durationMins: 25,
                    type: 'READING',
                  },
                ],
              },
              milestones: {
                create: [
                  {
                    title: 'Milestone 1: LMS Design System in Figma',
                    description: 'Publish a Figma component library for the nviXion LMS intern portal.',
                    order: 1,
                    rubricCriteria: [
                      'Full token set for light and dark themes',
                      'Auto-layout enabled on all UI components',
                      'Interactive prototype demonstrations',
                    ],
                  },
                ],
              },
            },
          ],
        },
      };
    }

    const created = await prisma.learningPath.create({
      data: lpData,
      include: {
        modules: {
          include: {
            lessons: true,
            milestones: true,
          },
        },
      },
    });
    createdPaths.push(created);
  }

  return createdPaths;
};

// @desc    List all learning paths with progress
// @route   GET /api/learning-paths
// @access  Private (All authenticated roles)
const listLearningPaths = async (req, res, next) => {
  try {
    const { trackId, trackCode, cohortId } = req.query;
    const where = {};

    let targetTrackId = trackId;
    const candidateCode =
      trackCode ||
      (trackId && ['UI_UX', 'FRONTEND', 'BACKEND'].includes(trackId.toUpperCase())
        ? trackId.toUpperCase()
        : null);

    if (candidateCode) {
      const track = await prisma.track.findUnique({
        where: { name: candidateCode },
        select: { id: true },
      });
      if (track) {
        targetTrackId = track.id;
      }
    }

    // Scope curriculum paths to the user's selected track for Interns and Mentors
    if (
      !targetTrackId &&
      (req.user?.role === 'INTERN' || req.user?.role === 'MENTOR') &&
      req.user?.trackId
    ) {
      targetTrackId = req.user.trackId;
    }

    if (targetTrackId) where.trackId = targetTrackId;
    if (cohortId) where.cohortId = cohortId;

    const learningPaths = await prisma.learningPath.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: {
        track: true,
        cohort: true,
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

    const pathsWithProgress = await attachUserProgress(req.user, learningPaths);

    res.status(200).json({
      success: true,
      data: pathsWithProgress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get learning path by ID with progress
// @route   GET /api/learning-paths/:id
// @access  Private (All authenticated roles)
const getLearningPathById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const learningPath = await prisma.learningPath.findUnique({
      where: { id },
      include: {
        track: true,
        cohort: true,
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

    if (!learningPath) {
      throw new AppError(`Learning path with id ${id} was not found.`, 404);
    }

    const [pathWithProgress] = await attachUserProgress(req.user, [learningPath]);

    res.status(200).json({
      success: true,
      data: pathWithProgress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create learning path
// @route   POST /api/learning-paths
// @access  Private (ADMIN, MENTOR)
const createLearningPath = async (req, res, next) => {
  try {
    const { title, description, trackId, cohortId } = req.body;

    const track = await prisma.track.findUnique({
      where: { id: trackId },
    });
    if (!track) {
      throw new AppError(`Track with id ${trackId} does not exist.`, 404);
    }

    if (cohortId) {
      const cohort = await prisma.cohort.findUnique({
        where: { id: cohortId },
      });
      if (!cohort) {
        throw new AppError(`Cohort with id ${cohortId} does not exist.`, 404);
      }
    }

    const learningPath = await prisma.learningPath.create({
      data: {
        title,
        description,
        trackId,
        cohortId,
      },
      include: {
        track: true,
        cohort: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Learning path created successfully.',
      data: learningPath,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update learning path
// @route   PATCH /api/learning-paths/:id
// @access  Private (MANAGE_CURRICULUM)
const updateLearningPath = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, trackId, cohortId } = req.body;

    const existing = await prisma.learningPath.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(`Learning path with id ${id} was not found.`, 404);
    }

    if (trackId && trackId !== existing.trackId) {
      const track = await prisma.track.findUnique({ where: { id: trackId } });
      if (!track) {
        throw new AppError(`Track with id ${trackId} does not exist.`, 404);
      }
    }

    if (cohortId && cohortId !== existing.cohortId) {
      const cohort = await prisma.cohort.findUnique({ where: { id: cohortId } });
      if (!cohort) {
        throw new AppError(`Cohort with id ${cohortId} does not exist.`, 404);
      }
    }

    const updated = await prisma.learningPath.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(trackId !== undefined && { trackId }),
        ...(cohortId !== undefined && { cohortId }),
      },
      include: {
        track: true,
        cohort: true,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Learning path updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete learning path
// @route   DELETE /api/learning-paths/:id
// @access  Private (MANAGE_CURRICULUM)
const deleteLearningPath = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.learningPath.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppError(`Learning path with id ${id} was not found.`, 404);
    }

    await prisma.learningPath.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Learning path deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seed sample learning paths
// @route   POST /api/learning-paths/seed
// @access  Private (ADMIN, MENTOR)
const handleSeedLearningPaths = async (req, res, next) => {
  try {
    const seeded = await seedLearningPaths();
    res.status(200).json({
      success: true,
      message: 'Learning paths seeded successfully.',
      data: seeded,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listLearningPaths,
  getLearningPathById,
  createLearningPath,
  updateLearningPath,
  deleteLearningPath,
  handleSeedLearningPaths,
  seedLearningPaths,
};

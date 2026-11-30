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
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }
};

const DEFAULT_TRACKS = [
  {
    name: 'UI_UX',
    description: 'User Interface & User Experience Design track focusing on Figma, design systems, and product thinking.',
  },
  {
    name: 'FRONTEND',
    description: 'Frontend Development track focusing on modern JavaScript, TypeScript, React, and web performance.',
  },
  {
    name: 'BACKEND',
    description: 'Backend Engineering track focusing on Node.js, Express, PostgreSQL, Prisma, APIs, and microservices.',
  },
];

// Seed/init helper function
const seedTracks = async () => {
  const seeded = [];
  for (const track of DEFAULT_TRACKS) {
    const record = await withRetry(() =>
      prisma.track.upsert({
        where: { name: track.name },
        update: {
          description: track.description,
          isActive: true,
        },
        create: {
          ...track,
          isActive: true,
        },
      })
    );
    seeded.push(record);
  }
  return seeded;
};

// Helper to find track by either UUID or TrackName code
const findTrackByIdOrCode = async (identifier) => {
  const isCode = ['UI_UX', 'FRONTEND', 'BACKEND'].includes(identifier.toUpperCase());
  if (isCode) {
    return prisma.track.findUnique({
      where: { name: identifier.toUpperCase() },
      include: {
        _count: {
          select: { users: true, learningPaths: true },
        },
      },
    });
  }

  return prisma.track.findUnique({
    where: { id: identifier },
    include: {
      _count: {
        select: { users: true, learningPaths: true },
      },
    },
  });
};

// @desc    Create a new track
// @route   POST /api/tracks
// @access  Private (MANAGE_TRACKS / ADMIN)
const createTrack = async (req, res, next) => {
  try {
    const rawName = req.body.name || req.body.code;
    const { description, isActive } = req.body;

    if (!rawName) {
      throw new AppError('Track code or name is required.', 400);
    }

    const name = rawName.toUpperCase();
    const validTrackNames = ['UI_UX', 'FRONTEND', 'BACKEND'];
    if (!validTrackNames.includes(name)) {
      throw new AppError(`Invalid track name. Allowed track names are: ${validTrackNames.join(', ')}`, 400);
    }

    const existingTrack = await withRetry(() =>
      prisma.track.findUnique({
        where: { name },
      })
    );

    if (existingTrack) {
      throw new AppError(`Track '${name}' already exists.`, 409);
    }

    const track = await withRetry(() =>
      prisma.track.create({
        data: {
          name,
          description: description ? description.trim() : null,
          isActive: typeof isActive === 'boolean' ? isActive : true,
        },
      })
    );

    res.status(201).json({
      success: true,
      message: 'Track created successfully.',
      data: track,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all tracks with intern count, learning path count, and active status
// @route   GET /api/tracks
// @access  Private (VIEW_TRACKS)
const listTracks = async (req, res, next) => {
  try {
    const { isActive } = req.query;

    const whereConditions = {};
    if (isActive !== undefined) {
      whereConditions.isActive = isActive === 'true';
    }

    const tracks = await withRetry(() =>
      prisma.track.findMany({
        where: whereConditions,
        orderBy: { createdAt: 'asc' },
        include: {
          _count: {
            select: {
              users: true,
              learningPaths: true,
            },
          },
        },
      })
    );

    res.status(200).json({
      success: true,
      data: tracks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single track by ID or code with learning paths, modules summary, interns, and average completion %
// @route   GET /api/tracks/:id
// @access  Private (VIEW_TRACKS)
const getTrackById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const isCode = ['UI_UX', 'FRONTEND', 'BACKEND'].includes(id.toUpperCase());
    const whereClause = isCode ? { name: id.toUpperCase() } : { id };

    const track = await withRetry(() =>
      prisma.track.findUnique({
        where: whereClause,
        include: {
          learningPaths: {
            orderBy: { createdAt: 'asc' },
            include: {
              modules: {
                orderBy: { order: 'asc' },
                include: {
                  lessons: {
                    select: {
                      id: true,
                      title: true,
                      order: true,
                      durationMins: true,
                      type: true,
                    },
                  },
                  milestones: {
                    select: {
                      id: true,
                      title: true,
                      order: true,
                    },
                  },
                },
              },
            },
          },
          users: {
            where: { role: 'INTERN' },
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
              avatarUrl: true,
              cohort: {
                select: { id: true, name: true },
              },
              primaryMentor: {
                select: { id: true, fullName: true, email: true },
              },
            },
          },
          _count: {
            select: {
              users: true,
              learningPaths: true,
            },
          },
        },
      })
    );

    if (!track) {
      throw new AppError(`Track with identifier '${id}' was not found.`, 404);
    }

    // Collect all lesson IDs across all learning paths in this track
    const allLessonIds = [];
    let totalModulesCount = 0;
    track.learningPaths.forEach((lp) => {
      totalModulesCount += lp.modules.length;
      lp.modules.forEach((mod) => {
        mod.lessons.forEach((l) => allLessonIds.push(l.id));
      });
    });

    const totalTrackLessons = allLessonIds.length;
    const internIds = track.users.map((u) => u.id);

    let averageTrackCompletionPercentage = 0;
    const enrolledInterns = [];

    if (internIds.length > 0 && totalTrackLessons > 0) {
      const completedProgress = await withRetry(() =>
        prisma.lessonProgress.findMany({
          where: {
            userId: { in: internIds },
            lessonId: { in: allLessonIds },
            completed: true,
          },
          select: {
            userId: true,
            lessonId: true,
          },
        })
      );

      const completedMap = {};
      completedProgress.forEach((cp) => {
        completedMap[cp.userId] = (completedMap[cp.userId] || 0) + 1;
      });

      let totalPercentageSum = 0;
      track.users.forEach((intern) => {
        const completedCount = completedMap[intern.id] || 0;
        const progressPercentage = Math.round((completedCount / totalTrackLessons) * 100);
        totalPercentageSum += progressPercentage;

        enrolledInterns.push({
          ...intern,
          completedLessonsCount: completedCount,
          totalTrackLessons,
          progressPercentage,
        });
      });

      averageTrackCompletionPercentage = Math.round(totalPercentageSum / internIds.length);
    } else {
      track.users.forEach((intern) => {
        enrolledInterns.push({
          ...intern,
          completedLessonsCount: 0,
          totalTrackLessons,
          progressPercentage: 0,
        });
      });
    }

    res.status(200).json({
      success: true,
      data: {
        id: track.id,
        name: track.name,
        description: track.description,
        isActive: track.isActive,
        createdAt: track.createdAt,
        updatedAt: track.updatedAt,
        learningPaths: track.learningPaths,
        enrolledInterns,
        stats: {
          totalInterns: track.users.length,
          totalLearningPaths: track.learningPaths.length,
          totalModules: totalModulesCount,
          totalLessons: totalTrackLessons,
          averageTrackCompletionPercentage,
        },
        averageTrackCompletionPercentage,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update track name or description
// @route   PATCH /api/tracks/:id
// @access  Private (MANAGE_TRACKS / ADMIN)
const updateTrack = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    const track = await withRetry(() => findTrackByIdOrCode(id));
    if (!track) {
      throw new AppError(`Track with identifier '${id}' was not found.`, 404);
    }

    const updateData = {};
    if (name !== undefined) {
      const upperName = name.toUpperCase();
      if (upperName !== track.name) {
        const conflict = await withRetry(() => prisma.track.findUnique({ where: { name: upperName } }));
        if (conflict) {
          throw new AppError(`Track '${upperName}' already exists.`, 409);
        }
        updateData.name = upperName;
      }
    }

    if (description !== undefined) {
      updateData.description = description ? description.trim() : null;
    }

    if (isActive !== undefined) {
      updateData.isActive = isActive;
    }

    const updated = await withRetry(() =>
      prisma.track.update({
        where: { id: track.id },
        data: updateData,
      })
    );

    res.status(200).json({
      success: true,
      message: 'Track updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Safely remove a track (unassigning users first)
// @route   DELETE /api/tracks/:id
// @access  Private (MANAGE_TRACKS / ADMIN)
const deleteTrack = async (req, res, next) => {
  try {
    const { id } = req.params;

    const track = await withRetry(() => findTrackByIdOrCode(id));
    if (!track) {
      throw new AppError(`Track with identifier '${id}' was not found.`, 404);
    }

    // Safely unassign all users assigned to this track first
    await withRetry(() =>
      prisma.$transaction([
        prisma.user.updateMany({
          where: { trackId: track.id },
          data: { trackId: null },
        }),
        prisma.track.delete({
          where: { id: track.id },
        }),
      ])
    );

    res.status(200).json({
      success: true,
      message: `Track '${track.name}' safely removed and assigned users unassigned.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Seed default tracks (UI_UX, FRONTEND, BACKEND)
// @route   POST /api/tracks/seed
// @access  Private (MANAGE_TRACKS / ADMIN)
const handleSeedTracks = async (req, res, next) => {
  try {
    const tracks = await seedTracks();
    res.status(200).json({
      success: true,
      message: 'Default tracks seeded successfully.',
      data: tracks,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTrack,
  listTracks,
  getTrackById,
  updateTrack,
  deleteTrack,
  handleSeedTracks,
  seedTracks,
};

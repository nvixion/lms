const bcrypt = require('bcryptjs');
const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { logAudit } = require('../services/audit.service');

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

// @desc    Create a new cohort
// @route   POST /api/cohorts
// @access  Private (MANAGE_COHORTS / ADMIN)
const createCohort = async (req, res, next) => {
  try {
    const { name, description, startDate, endDate, isActive } = req.body;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      throw new AppError('startDate must be before endDate.', 400);
    }

    const cohort = await withRetry(() =>
      prisma.cohort.create({
        data: {
          name: name.trim(),
          description: description ? description.trim() : null,
          startDate: start,
          endDate: end,
          isActive: typeof isActive === 'boolean' ? isActive : true,
        },
      })
    );

    res.status(201).json({
      success: true,
      message: 'Cohort created successfully.',
      data: cohort,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all cohorts with member counts, active status, and search/pagination
// @route   GET /api/cohorts
// @access  Private (VIEW_COHORTS)
const listCohorts = async (req, res, next) => {
  try {
    const { page, limit, search, isActive } = req.query;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const whereConditions = {};

    if (search && search.trim()) {
      whereConditions.OR = [
        { name: { contains: search.trim() } },
        { description: { contains: search.trim() } },
      ];
    }

    if (isActive !== undefined) {
      whereConditions.isActive = isActive === 'true';
    }

    const [total, cohorts] = await withRetry(() =>
      Promise.all([
        prisma.cohort.count({ where: whereConditions }),
        prisma.cohort.findMany({
          where: whereConditions,
          skip,
          take: limitNum,
          orderBy: { startDate: 'desc' },
          include: {
            _count: {
              select: {
                users: true,
                learningPaths: true,
              },
            },
          },
        }),
      ])
    );

    res.status(200).json({
      success: true,
      data: cohorts,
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

// @desc    Get cohort details with enrolled users, tracks, and average progress
// @route   GET /api/cohorts/:id
// @access  Private (VIEW_COHORTS)
const getCohortById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const cohort = await withRetry(() =>
      prisma.cohort.findUnique({
        where: { id },
        include: {
          users: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: true,
              avatarUrl: true,
              trackId: true,
              track: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
              primaryMentor: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                },
              },
            },
          },
          learningPaths: {
            select: {
              id: true,
              title: true,
              trackId: true,
              track: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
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

    if (!cohort) {
      throw new AppError(`Cohort with id ${id} was not found.`, 404);
    }

    // Segregate users into interns and mentors
    const interns = cohort.users.filter((u) => u.role === 'INTERN');
    const mentors = cohort.users.filter((u) => u.role === 'MENTOR');

    // Aggregate assigned tracks
    const trackMap = new Map();
    cohort.users.forEach((u) => {
      if (u.track) trackMap.set(u.track.id, u.track);
    });
    cohort.learningPaths.forEach((lp) => {
      if (lp.track) trackMap.set(lp.track.id, lp.track);
    });
    const assignedTracks = Array.from(trackMap.values());

    // Calculate cohort-wide average progress for interns
    const internIds = interns.map((i) => i.id);
    let totalProgressPercentageSum = 0;
    let averageProgressPercentage = 0;

    if (internIds.length > 0) {
      const trackIds = [...new Set(interns.map((i) => i.trackId).filter(Boolean))];
      const trackLessonCounts = {};

      if (trackIds.length > 0) {
        const learningPaths = await withRetry(() =>
          prisma.learningPath.findMany({
            where: { trackId: { in: trackIds } },
            select: {
              trackId: true,
              modules: {
                select: {
                  lessons: {
                    select: { id: true },
                  },
                },
              },
            },
          })
        );

        for (const lp of learningPaths) {
          let count = 0;
          for (const m of lp.modules) {
            count += m.lessons.length;
          }
          trackLessonCounts[lp.trackId] = (trackLessonCounts[lp.trackId] || 0) + count;
        }
      }

      // Query completed lessons for all cohort interns
      const completedProgress = await withRetry(() =>
        prisma.lessonProgress.findMany({
          where: {
            userId: { in: internIds },
            completed: true,
          },
          select: {
            userId: true,
            lessonId: true,
          },
        })
      );

      const completedMap = {};
      for (const cp of completedProgress) {
        completedMap[cp.userId] = (completedMap[cp.userId] || 0) + 1;
      }

      interns.forEach((intern) => {
        const totalTrackLessons = trackLessonCounts[intern.trackId] || 0;
        const completedLessons = completedMap[intern.id] || 0;
        const progress = totalTrackLessons > 0 ? Math.round((completedLessons / totalTrackLessons) * 100) : 0;
        intern.progressPercentage = progress;
        intern.completedLessons = completedLessons;
        intern.totalTrackLessons = totalTrackLessons;
        totalProgressPercentageSum += progress;
      });

      averageProgressPercentage = Math.round(totalProgressPercentageSum / interns.length);
    }

    res.status(200).json({
      success: true,
      data: {
        ...cohort,
        interns,
        mentors,
        assignedTracks,
        averageProgressPercentage,
        stats: {
          totalMembers: cohort.users.length,
          totalInterns: interns.length,
          totalMentors: mentors.length,
          assignedTracksCount: assignedTracks.length,
          averageProgressPercentage,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cohort details or toggle isActive status
// @route   PATCH /api/cohorts/:id
// @access  Private (MANAGE_COHORTS / ADMIN)
const updateCohort = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, startDate, endDate, isActive } = req.body;

    const existingCohort = await withRetry(() => prisma.cohort.findUnique({ where: { id } }));
    if (!existingCohort) {
      throw new AppError(`Cohort with id ${id} was not found.`, 404);
    }

    const newStart = startDate ? new Date(startDate) : existingCohort.startDate;
    const newEnd = endDate ? new Date(endDate) : existingCohort.endDate;

    if (newStart >= newEnd) {
      throw new AppError('startDate must be before endDate.', 400);
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;
    if (startDate !== undefined) updateData.startDate = newStart;
    if (endDate !== undefined) updateData.endDate = newEnd;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updatedCohort = await withRetry(() =>
      prisma.cohort.update({
        where: { id },
        data: updateData,
        include: {
          _count: {
            select: { users: true, learningPaths: true },
          },
        },
      })
    );

    res.status(200).json({
      success: true,
      message: 'Cohort updated successfully.',
      data: updatedCohort,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Safely remove cohort (unassigning users cleanly first)
// @route   DELETE /api/cohorts/:id
// @access  Private (MANAGE_COHORTS / ADMIN)
const deleteCohort = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingCohort = await withRetry(() => prisma.cohort.findUnique({ where: { id } }));
    if (!existingCohort) {
      throw new AppError(`Cohort with id ${id} was not found.`, 404);
    }

    // Safely unassign all members and learning paths from this cohort first
    await withRetry(() =>
      prisma.$transaction([
        prisma.user.updateMany({
          where: { cohortId: id },
          data: { cohortId: null },
        }),
        prisma.learningPath.updateMany({
          where: { cohortId: id },
          data: { cohortId: null },
        }),
        prisma.cohort.delete({
          where: { id },
        }),
      ])
    );

    await logAudit({
      actorId: req.user.id,
      action: 'COHORT_DELETED',
      targetType: 'COHORT',
      targetId: id,
      summary: `Cohort "${existingCohort.name}" deleted by ${req.user.fullName || req.user.email}`,
      metadata: { cohortName: existingCohort.name },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Cohort safely removed and enrolled users unassigned.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk or single enroll users into a cohort
// @route   POST /api/cohorts/:id/members
// @access  Private (MANAGE_COHORTS / ADMIN)
const enrollMembers = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { userIds, trackId, primaryMentorId } = req.body;

    // Verify cohort exists
    const cohort = await withRetry(() => prisma.cohort.findUnique({ where: { id } }));
    if (!cohort) {
      throw new AppError(`Cohort with id ${id} was not found.`, 404);
    }

    // If trackId provided, verify it exists
    if (trackId) {
      const track = await withRetry(() => prisma.track.findUnique({ where: { id: trackId } }));
      if (!track) {
        throw new AppError(`Track with id ${trackId} was not found.`, 404);
      }
    }

    // If primaryMentorId provided, verify mentor exists and has MENTOR role
    if (primaryMentorId) {
      const mentor = await withRetry(() =>
        prisma.user.findUnique({
          where: { id: primaryMentorId },
          select: { id: true, role: true },
        })
      );
      if (!mentor) {
        throw new AppError(`Mentor with id ${primaryMentorId} was not found.`, 404);
      }
      if (mentor.role !== 'MENTOR') {
        throw new AppError('Assigned primary mentor must possess the MENTOR role.', 400);
      }
    }

    // Update users
    const updateData = { cohortId: id };
    if (trackId !== undefined) updateData.trackId = trackId;
    if (primaryMentorId !== undefined) updateData.primaryMentorId = primaryMentorId;

    const result = await withRetry(() =>
      prisma.user.updateMany({
        where: { id: { in: userIds } },
        data: updateData,
      })
    );

    res.status(200).json({
      success: true,
      message: `Successfully enrolled ${result.count} user(s) into cohort '${cohort.name}'.`,
      data: {
        cohortId: id,
        cohortName: cohort.name,
        enrolledCount: result.count,
        userIds,
        trackId: trackId || null,
        primaryMentorId: primaryMentorId || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a user from a cohort
// @route   DELETE /api/cohorts/:id/members/:userId
// @access  Private (MANAGE_COHORTS / ADMIN)
const removeMember = async (req, res, next) => {
  try {
    const { id, userId } = req.params;

    const cohort = await withRetry(() => prisma.cohort.findUnique({ where: { id } }));
    if (!cohort) {
      throw new AppError(`Cohort with id ${id} was not found.`, 404);
    }

    const user = await withRetry(() =>
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, cohortId: true, fullName: true },
      })
    );

    if (!user) {
      throw new AppError(`User with id ${userId} was not found.`, 404);
    }

    if (user.cohortId !== id) {
      throw new AppError(`User '${user.fullName}' is not enrolled in cohort '${cohort.name}'.`, 400);
    }

    await withRetry(() =>
      prisma.user.update({
        where: { id: userId },
        data: { cohortId: null },
      })
    );

    res.status(200).json({
      success: true,
      message: `User '${user.fullName}' successfully removed from cohort '${cohort.name}'.`,
      data: {
        userId,
        cohortId: id,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk CSV Intern Enrollment & Mentor Assignment
// @route   POST /api/cohorts/:id/enroll-csv
// @access  Private (MANAGE_COHORTS / ADMIN)
const enrollCsv = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = req.body;

    const cohort = await withRetry(() => prisma.cohort.findUnique({ where: { id } }));
    if (!cohort) {
      throw new AppError(`Cohort with id ${id} was not found.`, 404);
    }

    const tracks = await withRetry(() => prisma.track.findMany());
    const trackMap = {};
    for (const t of tracks) {
      trackMap[t.name.toUpperCase()] = t.id;
    }

    let enrolledCount = 0;
    let createdUsers = 0;
    let updatedUsers = 0;
    const skippedOrErrors = [];

    for (const row of rows) {
      const email = row.email ? row.email.trim().toLowerCase() : '';
      const fullName = row.fullName ? row.fullName.trim() : '';
      const trackCode = row.trackCode ? row.trackCode.trim().toUpperCase() : null;
      const mentorEmail = row.mentorEmail ? row.mentorEmail.trim().toLowerCase() : null;

      if (!email || !fullName) {
        skippedOrErrors.push({ email: email || 'unknown', reason: 'Missing fullName or email' });
        continue;
      }

      try {
        let trackId = null;
        if (trackCode && trackMap[trackCode]) {
          trackId = trackMap[trackCode];
        }

        let primaryMentorId = null;
        if (mentorEmail) {
          const mentor = await withRetry(() =>
            prisma.user.findUnique({
              where: { email: mentorEmail },
              select: { id: true, role: true },
            })
          );
          if (mentor) {
            if (mentor.role === 'MENTOR') {
              primaryMentorId = mentor.id;
            } else {
              skippedOrErrors.push({ email, reason: `Assigned user '${mentorEmail}' is not a MENTOR.` });
              continue;
            }
          } else {
            skippedOrErrors.push({ email, reason: `Mentor '${mentorEmail}' was not found.` });
            continue;
          }
        }

        let user = await withRetry(() => prisma.user.findUnique({ where: { email } }));

        if (user) {
          const updateData = { cohortId: id };
          if (trackId) updateData.trackId = trackId;
          if (primaryMentorId) updateData.primaryMentorId = primaryMentorId;

          await withRetry(() =>
            prisma.user.update({
              where: { id: user.id },
              data: updateData,
            })
          );
          updatedUsers++;
          enrolledCount++;
        } else {
          const defaultPassword = 'Password123!';
          const salt = await bcrypt.genSalt(10);
          const passwordHash = await bcrypt.hash(defaultPassword, salt);

          user = await withRetry(() =>
            prisma.user.create({
              data: {
                email,
                fullName,
                passwordHash,
                role: 'INTERN',
                isVerified: true,
                cohortId: id,
                trackId: trackId || undefined,
                primaryMentorId: primaryMentorId || undefined,
              },
            })
          );
          createdUsers++;
          enrolledCount++;
        }
      } catch (rowErr) {
        skippedOrErrors.push({ email, reason: rowErr.message });
      }
    }

    if (enrolledCount > 0) {
      await logAudit({
        actorId: req.user.id,
        action: 'SENSITIVE_UPDATE',
        targetType: 'COHORT',
        targetId: id,
        summary: `CSV enrollment of ${enrolledCount} user(s) into cohort '${cohort.name}' with primary mentor assignments`,
        metadata: { cohortId: id, enrolledCount, createdUsers, updatedUsers },
        ipAddress: req.ip,
      });
    }

    res.status(200).json({
      success: true,
      message: `Enrolled ${enrolledCount} user(s) into cohort '${cohort.name}'.`,
      data: {
        cohortId: id,
        cohortName: cohort.name,
        enrolledCount,
        createdUsers,
        updatedUsers,
        skippedOrErrors,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCohort,
  listCohorts,
  getCohortById,
  updateCohort,
  deleteCohort,
  enrollMembers,
  removeMember,
  enrollCsv,
};

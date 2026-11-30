const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { logAudit } = require('../services/audit.service');

const sanitizeUser = (user) => {
  if (!user) return null;
  const {
    passwordHash,
    refreshToken,
    passwordResetToken,
    passwordResetExpiresAt,
    emailVerificationToken,
    emailVerificationExpiresAt,
    ...userWithoutSecrets
  } = user;
  return userWithoutSecrets;
};

// @desc    Get currently authenticated user profile
// @route   GET /api/users/me
// @access  Private (All authenticated roles)
const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        cohort: true,
        track: true,
        primaryMentor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            avatarUrl: true,
          },
        },
        mentees: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User profile not found.', 404);
    }

    res.status(200).json({
      success: true,
      data: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user profile (bio, avatarUrl, skills, portfolioLinks)
// @route   PATCH /api/users/me
// @access  Private (All authenticated roles)
const updateMe = async (req, res, next) => {
  try {
    const { bio, avatarUrl, skills, portfolioLinks } = req.body;
    const updateData = {};

    if (bio !== undefined) updateData.bio = bio;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;
    if (skills !== undefined) {
      if (!Array.isArray(skills)) {
        throw new AppError('Skills must be an array of strings.', 400);
      }
      updateData.skills = skills;
    }
    if (portfolioLinks !== undefined) {
      if (!Array.isArray(portfolioLinks)) {
        throw new AppError('PortfolioLinks must be an array of strings.', 400);
      }
      updateData.portfolioLinks = portfolioLinks;
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      include: {
        cohort: true,
        track: true,
        primaryMentor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: sanitizeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List users with filters
// @route   GET /api/users
// @access  Private (ADMIN, MENTOR)
const listUsers = async (req, res, next) => {
  try {
    const { role, cohortId, trackId, search, page = 1, limit = 20 } = req.query;

    const where = {};

    if (role) {
      where.role = role;
    }

    if (cohortId) {
      where.cohortId = cohortId;
    }

    if (trackId) {
      where.trackId = trackId;
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * take;

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          cohort: true,
          track: true,
          primaryMentor: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
            },
          },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: users.map(sanitizeUser),
      pagination: {
        total,
        page: pageNum,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user by ID with relations and progress stats
// @route   GET /api/users/:id
// @access  Private (ADMIN, MENTOR for assigned mentees, or the user themselves)
const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: {
        cohort: true,
        track: true,
        primaryMentor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!targetUser) {
      throw new AppError(`User with id ${id} was not found.`, 404);
    }

    // Granular authorization: ADMIN, self, or assigned MENTOR
    const isSelf = req.user.id === id;
    const isAdmin = req.user.role === 'ADMIN';
    const isAssignedMentor = req.user.role === 'MENTOR' && targetUser.primaryMentorId === req.user.id;

    if (!isSelf && !isAdmin && !isAssignedMentor) {
      throw new AppError('Forbidden: Access denied to user profile.', 403);
    }

    // Progress statistics
    const [completedLessonsCount, totalMilestoneSubmissions, achievedMilestonesCount] = await Promise.all([
      prisma.lessonProgress.count({
        where: { userId: id, completed: true },
      }),
      prisma.milestoneSubmission.count({
        where: { internId: id },
      }),
      prisma.milestoneSubmission.count({
        where: { internId: id, status: 'ACHIEVED' },
      }),
    ]);

    let totalTrackLessons = 0;
    if (targetUser.trackId) {
      totalTrackLessons = await prisma.lesson.count({
        where: {
          module: {
            learningPath: {
              trackId: targetUser.trackId,
            },
          },
        },
      });
    }

    const progressPercentage =
      totalTrackLessons > 0 ? Math.round((completedLessonsCount / totalTrackLessons) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        ...sanitizeUser(targetUser),
        progressStats: {
          completedLessonsCount,
          totalTrackLessons,
          progressPercentage,
          totalMilestoneSubmissions,
          achievedMilestonesCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign user cohort, track, primaryMentor, or role
// @route   PATCH /api/users/:id/assign
// @access  Private (ADMIN)
const assignUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { cohortId, trackId, primaryMentorId, role } = req.body;

    const targetUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      throw new AppError('Target user not found.', 404);
    }

    const updateData = {};

    if (role !== undefined) {
      const validRoles = ['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER'];
      if (!validRoles.includes(role)) {
        throw new AppError(`Invalid role. Allowed roles are: ${validRoles.join(', ')}`, 400);
      }
      updateData.role = role;
    }

    if (cohortId !== undefined) {
      if (cohortId !== null) {
        const cohort = await prisma.cohort.findUnique({ where: { id: cohortId } });
        if (!cohort) {
          throw new AppError(`Cohort with id ${cohortId} was not found.`, 404);
        }
      }
      updateData.cohortId = cohortId;
    }

    if (trackId !== undefined) {
      if (trackId !== null) {
        const track = await prisma.track.findUnique({ where: { id: trackId } });
        if (!track) {
          throw new AppError(`Track with id ${trackId} was not found.`, 404);
        }
      }
      updateData.trackId = trackId;
    }

    let isMentorChange = false;
    let oldMentorId = targetUser.primaryMentorId;
    let newMentor = null;

    if (primaryMentorId !== undefined) {
      if (primaryMentorId !== null) {
        if (primaryMentorId === id) {
          throw new AppError('User cannot be their own mentor.', 400);
        }
        const mentor = await prisma.user.findUnique({ where: { id: primaryMentorId } });
        if (!mentor) {
          throw new AppError(`Mentor with id ${primaryMentorId} was not found.`, 404);
        }
        if (mentor.role !== 'MENTOR') {
          throw new AppError('Only users with the MENTOR role can be assigned as a primary mentor.', 400);
        }
        newMentor = mentor;
      }
      updateData.primaryMentorId = primaryMentorId;
      if (primaryMentorId !== targetUser.primaryMentorId) {
        isMentorChange = true;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        cohort: true,
        track: true,
        primaryMentor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    const isRoleChange = role !== undefined && role !== targetUser.role;
    await logAudit({
      actorId: req.user.id,
      action: isRoleChange ? 'ROLE_CHANGE' : 'SENSITIVE_UPDATE',
      targetType: 'USER',
      targetId: id,
      summary: isRoleChange
        ? `Role for user ${targetUser.email} changed from ${targetUser.role} to ${role}`
        : isMentorChange
          ? `Primary mentor for user ${targetUser.email} ${oldMentorId ? `reassigned from ${oldMentorId} to ${newMentor?.email || primaryMentorId}` : `assigned to ${newMentor?.email || primaryMentorId}`}`
          : `Assignments updated for user ${targetUser.email}`,
      metadata: {
        ...updateData,
        isMentorChange,
        previousMentorId: oldMentorId,
      },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'User assignments updated successfully.',
      data: sanitizeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user details (ADMIN only)
// @route   PATCH /api/users/:id
// @access  Private (ADMIN)
const updateUserAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { fullName, role, isVerified, cohortId, trackId, primaryMentorId } = req.body;

    const targetUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      throw new AppError(`User with id ${id} was not found.`, 404);
    }

    const updateData = {};

    if (fullName !== undefined) updateData.fullName = fullName.trim();
    if (isVerified !== undefined) updateData.isVerified = Boolean(isVerified);

    if (role !== undefined) {
      const validRoles = ['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER'];
      if (!validRoles.includes(role)) {
        throw new AppError(`Invalid role. Allowed roles are: ${validRoles.join(', ')}`, 400);
      }
      updateData.role = role;
    }

    if (cohortId !== undefined) {
      if (cohortId !== null) {
        const cohort = await prisma.cohort.findUnique({ where: { id: cohortId } });
        if (!cohort) {
          throw new AppError(`Cohort with id ${cohortId} was not found.`, 404);
        }
      }
      updateData.cohortId = cohortId;
    }

    if (trackId !== undefined) {
      if (trackId !== null) {
        const track = await prisma.track.findUnique({ where: { id: trackId } });
        if (!track) {
          throw new AppError(`Track with id ${trackId} was not found.`, 404);
        }
      }
      updateData.trackId = trackId;
    }

    if (primaryMentorId !== undefined) {
      if (primaryMentorId !== null) {
        if (primaryMentorId === id) {
          throw new AppError('User cannot be their own mentor.', 400);
        }
        const mentor = await prisma.user.findUnique({ where: { id: primaryMentorId } });
        if (!mentor) {
          throw new AppError(`Mentor with id ${primaryMentorId} was not found.`, 404);
        }
        if (mentor.role !== 'MENTOR') {
          throw new AppError('Only users with the MENTOR role can be assigned as a primary mentor.', 400);
        }
      }
      updateData.primaryMentorId = primaryMentorId;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        cohort: true,
        track: true,
        primaryMentor: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    const isRoleChange = role !== undefined && role !== targetUser.role;
    await logAudit({
      actorId: req.user.id,
      action: isRoleChange ? 'ROLE_CHANGE' : 'SENSITIVE_UPDATE',
      targetType: 'USER',
      targetId: id,
      summary: isRoleChange
        ? `User ${targetUser.email} role updated from ${targetUser.role} to ${role} by admin`
        : `User ${targetUser.email} details updated by admin`,
      metadata: updateData,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'User updated successfully by admin.',
      data: sanitizeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Safely delete a user account
// @route   DELETE /api/users/:id
// @access  Private (ADMIN only)
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.id === id) {
      throw new AppError('Cannot delete your own account.', 400);
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      throw new AppError(`User with id ${id} was not found.`, 404);
    }

    // Safely disassociate mentees if target was a mentor
    await prisma.user.updateMany({
      where: { primaryMentorId: id },
      data: { primaryMentorId: null },
    });

    // Delete user (cascade handles LessonProgress & MilestoneSubmissions where configured)
    await prisma.user.delete({
      where: { id },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'USER_DELETED',
      targetType: 'USER',
      targetId: id,
      summary: `User ${targetUser.email} (${targetUser.fullName}) deleted by ${req.user.fullName || req.user.email}`,
      metadata: { email: targetUser.email, fullName: targetUser.fullName, role: targetUser.role },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'User account deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all mentees assigned to a mentor
// @route   GET /api/users/mentors/:mentorId/mentees
// @access  Private (ADMIN or that specific MENTOR)
const getMentorMentees = async (req, res, next) => {
  try {
    const { mentorId } = req.params;

    const isAdmin = req.user.role === 'ADMIN';
    const isTargetMentor = req.user.role === 'MENTOR' && req.user.id === mentorId;

    if (!isAdmin && !isTargetMentor) {
      throw new AppError('Forbidden: Access denied to mentor mentees list.', 403);
    }

    const mentor = await prisma.user.findUnique({
      where: { id: mentorId },
    });

    if (!mentor) {
      throw new AppError(`Mentor with id ${mentorId} was not found.`, 404);
    }

    const mentees = await prisma.user.findMany({
      where: { primaryMentorId: mentorId },
      orderBy: { fullName: 'asc' },
      include: {
        cohort: true,
        track: true,
      },
    });

    const menteeIds = mentees.map((m) => m.id);

    // Fetch lesson progress for these mentees
    const completedProgress = await prisma.lessonProgress.findMany({
      where: {
        userId: { in: menteeIds },
        completed: true,
      },
      select: { userId: true },
    });

    const completedCountMap = {};
    completedProgress.forEach((p) => {
      completedCountMap[p.userId] = (completedCountMap[p.userId] || 0) + 1;
    });

    const menteesWithStats = mentees.map((mentee) => {
      const completedLessons = completedCountMap[mentee.id] || 0;
      return {
        ...sanitizeUser(mentee),
        progressStats: {
          completedLessons,
        },
      };
    });

    res.status(200).json({
      success: true,
      count: menteesWithStats.length,
      data: menteesWithStats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get system role & permission matrix
// @route   GET /api/users/roles/matrix
// @access  Private (ADMIN)
const getRoleMatrix = async (req, res, next) => {
  try {
    const { ROLE_PERMISSIONS, PERMISSIONS } = require('../config/permissions');
    res.status(200).json({
      success: true,
      data: {
        roles: ['ADMIN', 'MENTOR', 'REVIEWER', 'INTERN'],
        permissions: PERMISSIONS,
        matrix: ROLE_PERMISSIONS,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user's role
// @route   PATCH /api/users/:id/role
// @access  Private (ADMIN)
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const validRoles = ['INTERN', 'MENTOR', 'ADMIN', 'REVIEWER'];
    if (!role || !validRoles.includes(role)) {
      throw new AppError(`Invalid role. Allowed roles are: ${validRoles.join(', ')}`, 400);
    }

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) {
      throw new AppError(`User with id ${id} was not found.`, 404);
    }

    const oldRole = targetUser.role;
    const updated = await prisma.user.update({
      where: { id },
      data: { role },
      include: {
        cohort: true,
        track: true,
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'ROLE_CHANGE',
      targetType: 'USER',
      targetId: id,
      summary: `Role for user ${targetUser.email} changed from ${oldRole} to ${role} by ${req.user.fullName || req.user.email}`,
      metadata: { oldRole, newRole: role, userEmail: targetUser.email },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Role for user ${targetUser.email} updated to ${role}.`,
      data: sanitizeUser(updated),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMe,
  updateMe,
  listUsers,
  getUserById,
  assignUser,
  updateUserAdmin,
  deleteUser,
  getMentorMentees,
  getRoleMatrix,
  updateUserRole,
};

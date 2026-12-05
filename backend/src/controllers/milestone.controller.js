const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notification.service');
const { logAudit } = require('../services/audit.service');

// @desc    List all milestones with optional filtering
// @route   GET /api/milestones
// @access  Private (All authenticated roles)
const listMilestones = async (req, res, next) => {
  try {
    const { moduleId, trackId } = req.query;
    const where = {};

    if (moduleId) {
      where.moduleId = moduleId;
    }

    if (trackId) {
      where.module = {
        learningPath: {
          trackId,
        },
      };
    }

    const milestones = await prisma.milestone.findMany({
      where,
      orderBy: { order: 'asc' },
      include: {
        module: {
          select: {
            id: true,
            title: true,
            order: true,
            learningPath: {
              select: {
                id: true,
                title: true,
                trackId: true,
              },
            },
          },
        },
        _count: {
          select: { submissions: true },
        },
      },
    });

    // If caller is an INTERN (or any role requesting their status), attach latest submission
    let result = milestones;
    if (req.user.role === 'INTERN') {
      const milestoneIds = milestones.map((m) => m.id);
      const userSubmissions = await prisma.milestoneSubmission.findMany({
        where: {
          internId: req.user.id,
          milestoneId: { in: milestoneIds },
        },
        orderBy: { submittedAt: 'desc' },
      });

      // Map to latest submission per milestone
      const latestSubmissionMap = new Map();
      userSubmissions.forEach((sub) => {
        if (!latestSubmissionMap.has(sub.milestoneId)) {
          latestSubmissionMap.set(sub.milestoneId, sub);
        }
      });

      result = milestones.map((m) => {
        const latest = latestSubmissionMap.get(m.id);
        return {
          ...m,
          mySubmission: latest
            ? {
                id: latest.id,
                status: latest.status,
                score: latest.score,
                feedback: latest.feedback,
                version: latest.version,
                submittedAt: latest.submittedAt,
                reviewedAt: latest.reviewedAt,
              }
            : null,
          status: latest ? latest.status : 'NOT_STARTED',
        };
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get milestone details by ID with submissions
// @route   GET /api/milestones/:id
// @access  Private (All authenticated roles)
const getMilestoneById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            learningPath: {
              select: {
                id: true,
                title: true,
                track: true,
              },
            },
          },
        },
      },
    });

    if (!milestone) {
      throw new AppError(`Milestone with id ${id} was not found.`, 404);
    }

    // Role-dependent submissions visibility
    let submissions = [];
    if (req.user.role === 'INTERN') {
      submissions = await prisma.milestoneSubmission.findMany({
        where: {
          milestoneId: id,
          internId: req.user.id,
        },
        orderBy: { submittedAt: 'desc' },
        include: {
          reviewer: {
            select: { id: true, fullName: true, role: true },
          },
        },
      });
    } else {
      // ADMIN, MENTOR, REVIEWER see all submissions
      submissions = await prisma.milestoneSubmission.findMany({
        where: { milestoneId: id },
        orderBy: { submittedAt: 'desc' },
        include: {
          intern: {
            select: { id: true, fullName: true, email: true, avatarUrl: true },
          },
          reviewer: {
            select: { id: true, fullName: true, role: true },
          },
        },
      });
    }

    res.status(200).json({
      success: true,
      data: {
        ...milestone,
        submissions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a milestone under a module
// @route   POST /api/milestones
// @access  Private (ADMIN, MENTOR)
const createMilestone = async (req, res, next) => {
  try {
    const { title, description, order, dueDate, rubricCriteria, moduleId } = req.body;

    const moduleRecord = await prisma.module.findUnique({
      where: { id: moduleId },
    });
    if (!moduleRecord) {
      throw new AppError(`Module with id ${moduleId} does not exist.`, 404);
    }

    const milestone = await prisma.milestone.create({
      data: {
        title,
        description,
        order,
        dueDate: dueDate ? new Date(dueDate) : null,
        rubricCriteria: rubricCriteria || [],
        moduleId,
      },
      include: {
        module: true,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Milestone created successfully.',
      data: milestone,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit deliverable for a milestone
// @route   POST /api/milestones/:id/submit
// @access  Private (INTERN)
const submitMilestone = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { artifactUrl, repoUrl, designUrl, fileUrl, notes, version } = req.body;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
    });
    if (!milestone) {
      throw new AppError(`Milestone with id ${id} does not exist.`, 404);
    }

    // Determine version number if not explicitly specified
    let submissionVersion = version || 'v1.0';
    if (!version) {
      const priorCount = await prisma.milestoneSubmission.count({
        where: {
          milestoneId: id,
          internId: req.user.id,
        },
      });
      submissionVersion = `v${priorCount + 1}.0`;
    }

    const finalArtifactUrl = artifactUrl || repoUrl || designUrl || fileUrl || 'https://submission.nvixion.io';

    const submission = await prisma.milestoneSubmission.create({
      data: {
        milestoneId: id,
        internId: req.user.id,
        artifactUrl: finalArtifactUrl,
        repoUrl: repoUrl || null,
        designUrl: designUrl || null,
        fileUrl: fileUrl || null,
        notes: notes || null,
        version: submissionVersion,
        status: 'SUBMITTED',
        signOffStatus: 'PENDING',
        submittedAt: new Date(),
      },
      include: {
        milestone: {
          select: { id: true, title: true, rubricCriteria: true },
        },
        intern: {
          select: { id: true, fullName: true, email: true, primaryMentorId: true, trackId: true },
        },
      },
    });

    // Notify assigned primary mentor (or track mentors) of new milestone submission
    const recipientIds = new Set();
    if (submission.intern?.primaryMentorId) {
      recipientIds.add(submission.intern.primaryMentorId);
    } else {
      const mentorWhere = {
        role: 'MENTOR',
        ...(submission.intern?.trackId ? { trackId: submission.intern.trackId } : {}),
      };
      const mentors = await prisma.user.findMany({
        where: mentorWhere,
        select: { id: true },
        take: 5,
      });
      mentors.forEach((m) => recipientIds.add(m.id));
    }

    await Promise.all(
      Array.from(recipientIds).map((mentorId) =>
        createNotification({
          userId: mentorId,
          type: 'REVIEW_UPDATE',
          title: `New Milestone Submission: ${submission.milestone.title}`,
          message: `${submission.intern.fullName} submitted deliverable v${submission.version} for "${submission.milestone.title}".`,
          link: '/reviewer',
          metadata: {
            milestoneId: submission.milestoneId,
            submissionId: submission.id,
            internId: submission.internId,
          },
        })
      )
    );

    res.status(201).json({
      success: true,
      message: 'Milestone deliverable submitted successfully.',
      data: submission,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List submissions pending review
// @route   GET /api/milestones/submissions/queue
// @access  Private (MENTOR, REVIEWER, ADMIN)
const getSubmissionsQueue = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = {};

    if (status) {
      where.status = status;
    } else {
      where.status = {
        in: ['SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUIRED'],
      };
    }

    const queue = await prisma.milestoneSubmission.findMany({
      where,
      orderBy: { submittedAt: 'asc' },
      include: {
        intern: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            track: true,
            cohort: true,
          },
        },
        milestone: {
          select: {
            id: true,
            title: true,
            rubricCriteria: true,
            module: {
              select: {
                id: true,
                title: true,
                learningPath: {
                  select: { id: true, title: true, track: true },
                },
              },
            },
          },
        },
        reviewer: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      total: queue.length,
      data: queue,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Review and grade a milestone submission with sign-off history
// @route   PATCH /api/milestones/submissions/:submissionId/review
// @access  Private (MENTOR, REVIEWER, ADMIN)
const reviewSubmission = async (req, res, next) => {
  try {
    const { submissionId } = req.params;
    const { status, signOffStatus, score, feedback } = req.body;

    const existingSubmission = await prisma.milestoneSubmission.findUnique({
      where: { id: submissionId },
    });

    if (!existingSubmission) {
      throw new AppError(`Submission with id ${submissionId} was not found.`, 404);
    }

    // Map sign-off status and database status enum
    let dbStatus = existingSubmission.status;
    let resolvedSignOff = signOffStatus || existingSubmission.signOffStatus || 'PENDING';

    if (status === 'APPROVED') {
      dbStatus = 'ACHIEVED';
      resolvedSignOff = 'APPROVED';
    } else if (status === 'CHANGES_REQUESTED') {
      dbStatus = 'REVISION_REQUIRED';
      resolvedSignOff = 'CHANGES_REQUESTED';
    } else if (status) {
      dbStatus = status;
      if (status === 'ACHIEVED') resolvedSignOff = 'APPROVED';
      if (status === 'REVISION_REQUIRED') resolvedSignOff = 'CHANGES_REQUESTED';
    }

    if (signOffStatus === 'APPROVED') {
      dbStatus = 'ACHIEVED';
      resolvedSignOff = 'APPROVED';
    } else if (signOffStatus === 'CHANGES_REQUESTED') {
      dbStatus = 'REVISION_REQUIRED';
      resolvedSignOff = 'CHANGES_REQUESTED';
    }

    const newHistoryEntry = {
      status: dbStatus,
      signOffStatus: resolvedSignOff,
      score: score !== undefined ? score : existingSubmission.score,
      feedback: feedback !== undefined ? feedback : existingSubmission.feedback,
      reviewerId: req.user.id,
      reviewedAt: new Date().toISOString(),
    };
    const priorHistory = Array.isArray(existingSubmission.reviewHistory)
      ? existingSubmission.reviewHistory
      : [];
    const reviewHistory = [...priorHistory, newHistoryEntry];

    const updated = await prisma.milestoneSubmission.update({
      where: { id: submissionId },
      data: {
        status: dbStatus,
        signOffStatus: resolvedSignOff,
        reviewHistory,
        score: score !== undefined ? score : existingSubmission.score,
        feedback: feedback !== undefined ? feedback : existingSubmission.feedback,
        reviewerId: req.user.id,
        reviewedAt: new Date(),
      },
      include: {
        milestone: {
          select: { id: true, title: true },
        },
        intern: {
          select: { id: true, fullName: true, email: true },
        },
        reviewer: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    // Notify intern of review feedback
    await createNotification({
      userId: existingSubmission.internId,
      type: 'MENTOR_FEEDBACK',
      title: `Milestone Review: ${updated.milestone.title}`,
      message: `Your submission for "${updated.milestone.title}" was marked as ${resolvedSignOff || dbStatus}.${score !== undefined && score !== null ? ` Score: ${score}` : ''}`,
      link: `/milestones/${updated.milestoneId}`,
      metadata: {
        milestoneId: updated.milestoneId,
        submissionId: updated.id,
        status: updated.status,
        signOffStatus: updated.signOffStatus,
        score: updated.score,
      },
    });

    await logAudit({
      actorId: req.user.id,
      action: 'GRADE_CHANGE',
      targetType: 'MILESTONE_SUBMISSION',
      targetId: submissionId,
      summary: `Milestone submission for "${updated.milestone?.title}" reviewed with status ${resolvedSignOff || dbStatus}`,
      metadata: {
        milestoneId: updated.milestoneId,
        submissionId: updated.id,
        status: updated.status,
        score: updated.score,
      },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Submission marked as ${resolvedSignOff || dbStatus}.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listMilestones,
  getMilestoneById,
  createMilestone,
  submitMilestone,
  getSubmissionsQueue,
  reviewSubmission,
};

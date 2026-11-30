const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notification.service');

// @desc    Get competency assessments for authenticated user
// @route   GET /api/competencies/me
// @access  Private
const getMyCompetencies = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const assessments = await prisma.competencyAssessment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        assessor: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: assessments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get competency assessments for a specific user
// @route   GET /api/competencies/user/:userId
// @access  Private (ADMIN, MENTOR)
const getUserCompetencies = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError(`User with id ${userId} was not found.`, 404);
    }

    const assessments = await prisma.competencyAssessment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        assessor: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: assessments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record a competency assessment
// @route   POST /api/competencies
// @access  Private (MENTOR, ADMIN)
const createCompetency = async (req, res, next) => {
  try {
    const { userId, periodLabel, skills, overallScore } = req.body;
    const assessorId = req.user.id;

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      throw new AppError(`Target user with id ${userId} was not found.`, 404);
    }

    // Calculate overallScore if not explicitly given
    let calculatedOverall = overallScore;
    if (calculatedOverall === undefined || calculatedOverall === null) {
      if (Array.isArray(skills) && skills.length > 0) {
        const totalPercentage = skills.reduce((acc, s) => {
          const max = s.maxScore || 100;
          return acc + ((s.score || 0) / max) * 100;
        }, 0);
        calculatedOverall = Math.round(totalPercentage / skills.length);
      } else {
        calculatedOverall = 0;
      }
    }

    const assessment = await prisma.competencyAssessment.create({
      data: {
        userId,
        assessorId,
        periodLabel,
        skills,
        overallScore: calculatedOverall,
      },
      include: {
        user: {
          select: { id: true, fullName: true, email: true },
        },
        assessor: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    // Notify intern
    await createNotification({
      userId,
      type: 'MENTOR_FEEDBACK',
      title: `Competency Assessment: ${periodLabel}`,
      message: `Your competency assessment for ${periodLabel} has been recorded with an overall score of ${calculatedOverall}%.`,
      link: '/competencies',
      metadata: {
        assessmentId: assessment.id,
        periodLabel,
        overallScore: calculatedOverall,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Competency assessment recorded successfully.',
      data: assessment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyCompetencies,
  getUserCompetencies,
  createCompetency,
};

const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');

// @desc    Get authenticated user's PDP
// @route   GET /api/pdp/me
// @access  Private
const getMyPdp = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const pdpList = await prisma.personalDevelopmentPlan.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({
      success: true,
      data: pdpList,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create personal development plan
// @route   POST /api/pdp
// @access  Private
const createPdp = async (req, res, next) => {
  try {
    const { title, targetRole, goals } = req.body;
    const userId = req.user.id;

    const pdp = await prisma.personalDevelopmentPlan.create({
      data: {
        userId,
        title,
        targetRole,
        goals: goals || [],
      },
    });

    res.status(201).json({
      success: true,
      message: 'Personal Development Plan created successfully.',
      data: pdp,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update personal development plan
// @route   PATCH /api/pdp/:id
// @access  Private (Owner or ADMIN)
const updatePdp = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, targetRole, goals } = req.body;
    const userId = req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    const existing = await prisma.personalDevelopmentPlan.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError(`Personal Development Plan with id ${id} was not found.`, 404);
    }

    if (!isAdmin && existing.userId !== userId) {
      throw new AppError('Forbidden: You can only update your own PDP.', 403);
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (targetRole !== undefined) updateData.targetRole = targetRole;
    if (goals !== undefined) updateData.goals = goals;

    const updated = await prisma.personalDevelopmentPlan.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({
      success: true,
      message: 'Personal Development Plan updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyPdp,
  createPdp,
  updatePdp,
};

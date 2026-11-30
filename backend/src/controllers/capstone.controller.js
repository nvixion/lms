const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notification.service');
const { logAudit } = require('../services/audit.service');
const { STAGES } = require('../validations/capstone.validation');

// Helper to seed a default realistic Capstone Workspace for a cohort
const seedCapstoneForCohort = async (cohort) => {
  const capstone = await prisma.capstoneProject.create({
    data: {
      cohortId: cohort.id,
      title: `${cohort.name} Capstone Project - nviXion Enterprise Platform`,
      projectScope:
        'Build an end-to-end multi-tenant learning management and talent assessment system featuring automated grading, real-time collaboration, and portfolio verification.',
      repoUrl: 'https://github.com/nvixion/nvixion-lms-capstone',
      figmaUrl: 'https://www.figma.com/file/nvixion-capstone-spec',
      liveDemoUrl: 'https://capstone.staging.nvixion.io',
      sprintPlans: [
        {
          sprint: 1,
          goal: 'Architecture Design & PRD Sign-off',
          status: 'COMPLETED',
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        },
        {
          sprint: 2,
          goal: 'Figma Prototypes & Design System Review',
          status: 'IN_PROGRESS',
          dueDate: new Date(Date.now() + 14 * 86400000).toISOString(),
        },
        {
          sprint: 3,
          goal: 'Core API & Frontend MVP Demo',
          status: 'PLANNED',
          dueDate: new Date(Date.now() + 21 * 86400000).toISOString(),
        },
        {
          sprint: 4,
          goal: 'Integration & Midpoint Review',
          status: 'PLANNED',
          dueDate: new Date(Date.now() + 28 * 86400000).toISOString(),
        },
        {
          sprint: 5,
          goal: 'Production Hardening & Final Presentation',
          status: 'PLANNED',
          dueDate: new Date(Date.now() + 35 * 86400000).toISOString(),
        },
      ],
      deliverables: [
        {
          id: 'del-1',
          title: 'Product Requirement Document (PRD)',
          url: 'https://docs.nvixion.io/capstone/prd',
          status: 'SUBMITTED',
          submittedAt: new Date().toISOString(),
        },
        {
          id: 'del-2',
          title: 'UI/UX High-Fidelity Prototype',
          url: 'https://figma.com/nvixion-designs',
          status: 'PENDING',
          submittedAt: null,
        },
        {
          id: 'del-3',
          title: 'Interactive MVP Demo',
          url: 'https://demo.nvixion.io',
          status: 'PENDING',
          submittedAt: null,
        },
        {
          id: 'del-4',
          title: 'End-to-End Test Report & Midpoint Demo',
          url: null,
          status: 'PENDING',
          submittedAt: null,
        },
        {
          id: 'del-5',
          title: 'Final Production Deployment & Presentation',
          url: null,
          status: 'PENDING',
          submittedAt: null,
        },
      ],
      checkpoints: [
        {
          id: 'cp-1',
          title: 'Repo Setup & CI/CD Pipeline',
          date: new Date().toISOString(),
          completed: true,
        },
        {
          id: 'cp-2',
          title: 'Design System Token Alignment',
          date: new Date(Date.now() + 7 * 86400000).toISOString(),
          completed: false,
        },
        {
          id: 'cp-3',
          title: 'Alpha Release Testing',
          date: new Date(Date.now() + 14 * 86400000).toISOString(),
          completed: false,
        },
        {
          id: 'cp-4',
          title: 'Beta Deployment & Security Audit',
          date: new Date(Date.now() + 21 * 86400000).toISOString(),
          completed: false,
        },
        {
          id: 'cp-5',
          title: 'Final Showcase & Evaluation',
          date: new Date(Date.now() + 30 * 86400000).toISOString(),
          completed: false,
        },
      ],
    },
  });

  // Seed all 5 review stages
  for (const stage of STAGES) {
    await prisma.capstoneReview.create({
      data: {
        capstoneId: capstone.id,
        stage,
        status: 'NOT_STARTED',
      },
    });
  }

  return prisma.capstoneProject.findUnique({
    where: { id: capstone.id },
    include: {
      cohort: true,
      reviews: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });
};

// @desc    List all capstone workspaces
// @route   GET /api/capstones
// @access  Private
const listCapstones = async (req, res, next) => {
  try {
    const { cohortId } = req.query;
    const where = {};

    if (cohortId) {
      where.cohortId = cohortId;
      // Auto-seed if none exists for this specific cohort
      const existing = await prisma.capstoneProject.findFirst({ where: { cohortId } });
      if (!existing) {
        const cohort = await prisma.cohort.findUnique({ where: { id: cohortId } });
        if (cohort) {
          await seedCapstoneForCohort(cohort);
        }
      }
    }

    const capstones = await prisma.capstoneProject.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        cohort: {
          select: { id: true, name: true, isActive: true },
        },
        reviews: {
          orderBy: { createdAt: 'asc' },
          include: {
            reviewer: {
              select: { id: true, fullName: true, role: true },
            },
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: capstones,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Fetch cohort capstone workspace (with auto-seeding if missing)
// @route   GET /api/capstones/cohort/:cohortId
// @access  Private
const getCohortCapstone = async (req, res, next) => {
  try {
    const { cohortId } = req.params;

    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
    });

    if (!cohort) {
      throw new AppError(`Cohort with id ${cohortId} was not found.`, 404);
    }

    let capstone = await prisma.capstoneProject.findFirst({
      where: { cohortId },
      include: {
        cohort: true,
        reviews: {
          orderBy: { createdAt: 'asc' },
          include: {
            reviewer: {
              select: { id: true, fullName: true, role: true },
            },
          },
        },
      },
    });

    if (!capstone) {
      capstone = await seedCapstoneForCohort(cohort);
    }

    res.status(200).json({
      success: true,
      data: capstone,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single capstone workspace by ID
// @route   GET /api/capstones/:id
// @access  Private
const getCapstoneById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const capstone = await prisma.capstoneProject.findUnique({
      where: { id },
      include: {
        cohort: true,
        reviews: {
          orderBy: { createdAt: 'asc' },
          include: {
            reviewer: {
              select: { id: true, fullName: true, role: true },
            },
          },
        },
      },
    });

    if (!capstone) {
      throw new AppError(`Capstone workspace with id ${id} was not found.`, 404);
    }

    res.status(200).json({
      success: true,
      data: capstone,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new capstone workspace
// @route   POST /api/capstones
// @access  Private (MANAGE_CAPSTONES / ADMIN, MENTOR)
const createCapstone = async (req, res, next) => {
  try {
    const {
      cohortId,
      title,
      projectScope,
      repoUrl,
      figmaUrl,
      liveDemoUrl,
      sprintPlans,
      deliverables,
      checkpoints,
    } = req.body;

    const cohort = await prisma.cohort.findUnique({
      where: { id: cohortId },
    });

    if (!cohort) {
      throw new AppError(`Cohort with id ${cohortId} was not found.`, 404);
    }

    const capstone = await prisma.capstoneProject.create({
      data: {
        cohortId,
        title,
        projectScope,
        repoUrl: repoUrl || null,
        figmaUrl: figmaUrl || null,
        liveDemoUrl: liveDemoUrl || null,
        sprintPlans: sprintPlans || [],
        deliverables: deliverables || [],
        checkpoints: checkpoints || [],
      },
    });

    // Initialize the 5 review stages if not already present
    for (const stage of STAGES) {
      await prisma.capstoneReview.create({
        data: {
          capstoneId: capstone.id,
          stage,
          status: 'NOT_STARTED',
        },
      });
    }

    const result = await prisma.capstoneProject.findUnique({
      where: { id: capstone.id },
      include: {
        cohort: true,
        reviews: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Capstone workspace created successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update capstone workspace details
// @route   PATCH /api/capstones/:id
// @access  Private (MANAGE_CAPSTONES / ADMIN, MENTOR)
const updateCapstone = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      projectScope,
      repoUrl,
      figmaUrl,
      liveDemoUrl,
      sprintPlans,
      deliverables,
      checkpoints,
    } = req.body;

    const existing = await prisma.capstoneProject.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError(`Capstone workspace with id ${id} was not found.`, 404);
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (projectScope !== undefined) updateData.projectScope = projectScope;
    if (repoUrl !== undefined) updateData.repoUrl = repoUrl;
    if (figmaUrl !== undefined) updateData.figmaUrl = figmaUrl;
    if (liveDemoUrl !== undefined) updateData.liveDemoUrl = liveDemoUrl;
    if (sprintPlans !== undefined) updateData.sprintPlans = sprintPlans;
    if (deliverables !== undefined) updateData.deliverables = deliverables;
    if (checkpoints !== undefined) updateData.checkpoints = checkpoints;

    const updated = await prisma.capstoneProject.update({
      where: { id },
      data: updateData,
      include: {
        cohort: true,
        reviews: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    res.status(200).json({
      success: true,
      message: 'Capstone workspace updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete capstone workspace
// @route   DELETE /api/capstones/:id
// @access  Private (MANAGE_CAPSTONES / ADMIN)
const deleteCapstone = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.capstoneProject.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError(`Capstone workspace with id ${id} was not found.`, 404);
    }

    await prisma.capstoneProject.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Capstone workspace deleted successfully.',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit deliverable/notes for a capstone stage
// @route   POST /api/capstones/:id/stages/:stage/submit
// @access  Private (INTERN, ADMIN)
const submitStage = async (req, res, next) => {
  try {
    const { id, stage } = req.params;
    const { artifactUrl, notes } = req.body;

    const capstone = await prisma.capstoneProject.findUnique({
      where: { id },
    });

    if (!capstone) {
      throw new AppError(`Capstone workspace with id ${id} was not found.`, 404);
    }

    const review = await prisma.capstoneReview.upsert({
      where: {
        capstoneId_stage: {
          capstoneId: id,
          stage,
        },
      },
      create: {
        capstoneId: id,
        stage,
        artifactUrl,
        notes: notes || null,
        status: 'SUBMITTED',
      },
      update: {
        artifactUrl,
        notes: notes || null,
        status: 'SUBMITTED',
      },
    });

    res.status(200).json({
      success: true,
      message: `Stage ${stage} artifact submitted successfully.`,
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Review/grade a capstone stage and notify cohort interns
// @route   PATCH /api/capstones/:id/stages/:stage/review
// @access  Private (MENTOR, REVIEWER, ADMIN)
const reviewStage = async (req, res, next) => {
  try {
    const { id, stage } = req.params;
    const { status, feedback, score, notes } = req.body;

    const capstone = await prisma.capstoneProject.findUnique({
      where: { id },
      include: {
        cohort: {
          include: {
            users: {
              where: { role: 'INTERN' },
              select: { id: true, email: true },
            },
          },
        },
      },
    });

    if (!capstone) {
      throw new AppError(`Capstone workspace with id ${id} was not found.`, 404);
    }

    const updateData = {
      status,
      reviewerId: req.user.id,
      reviewedAt: new Date(),
    };

    if (feedback !== undefined) updateData.feedback = feedback;
    if (score !== undefined) updateData.score = score;
    if (notes !== undefined) updateData.notes = notes;

    const review = await prisma.capstoneReview.upsert({
      where: {
        capstoneId_stage: {
          capstoneId: id,
          stage,
        },
      },
      create: {
        capstoneId: id,
        stage,
        ...updateData,
      },
      update: updateData,
      include: {
        reviewer: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    // Notify cohort interns of capstone review update
    if (capstone.cohort?.users?.length) {
      for (const intern of capstone.cohort.users) {
        await createNotification({
          userId: intern.id,
          type: 'REVIEW_UPDATE',
          title: `Capstone Review: ${stage.replace('_', ' ')}`,
          message: `Stage ${stage.replace('_', ' ')} review status updated to ${status}.${score !== undefined && score !== null ? ` Score: ${score}` : ''}`,
          link: `/capstones/${capstone.id}`,
          metadata: {
            capstoneId: capstone.id,
            stage,
            status,
            score,
          },
        });
      }
    }

    await logAudit({
      actorId: req.user.id,
      action: 'GRADE_CHANGE',
      targetType: 'CAPSTONE_REVIEW',
      targetId: id,
      summary: `Capstone "${capstone.title}" stage ${stage} reviewed with status ${status}`,
      metadata: { capstoneId: id, stage, status, score },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Stage ${stage} review updated successfully.`,
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listCapstones,
  getCohortCapstone,
  getCapstoneById,
  createCapstone,
  updateCapstone,
  deleteCapstone,
  submitStage,
  reviewStage,
};

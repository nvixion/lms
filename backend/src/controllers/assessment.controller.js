const { prisma } = require('../config/db');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notification.service');
const { logAudit } = require('../services/audit.service');

// Fisher-Yates question shuffler that guarantees non-identity when length >= 2
const shuffleQuestions = (questions) => {
  if (!Array.isArray(questions) || questions.length <= 1) return questions;
  const shuffled = [...questions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  if (shuffled.every((q, idx) => q.id === questions[idx].id)) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return shuffled;
};

// Strip answer keys from quiz questions for interns and randomize if configured
const sanitizeAssessment = (assessment, userRole) => {
  if (!assessment) return null;
  const isIntern = userRole === 'INTERN';
  if (!isIntern) return assessment;

  const sanitized = { ...assessment };
  if (Array.isArray(sanitized.questions)) {
    let processedQuestions = sanitized.questions.map((q) => {
      const { correctAnswers, ...rest } = q;
      return rest;
    });

    if (sanitized.randomizeQuestions) {
      processedQuestions = shuffleQuestions(processedQuestions);
    }

    sanitized.questions = processedQuestions;
  }
  return sanitized;
};

// Seed sample Quiz and Assignment if none exist
const seedAssessmentsIfNone = async () => {
  try {
    const count = await prisma.assessment.count();
    if (count > 0) return;

    await prisma.assessment.createMany({
      data: [
        {
          title: 'Backend Architecture & SQL Master Quiz',
          description: 'Assess foundational understanding of distributed systems, ACID transactions, and query optimization.',
          type: 'QUIZ',
          durationMinutes: 30,
          maxAttempts: 3,
          allowLate: true,
          allowResubmit: true,
          questions: [
            {
              id: 'q1',
              prompt: 'Which isolation level prevents phantom reads in SQL?',
              type: 'SINGLE_CHOICE',
              options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
              correctAnswers: ['Serializable'],
              points: 50,
            },
            {
              id: 'q2',
              prompt: 'Select all valid HTTP methods that are defined as idempotent according to RFC 7231.',
              type: 'MULTIPLE_CHOICE',
              options: ['GET', 'PUT', 'DELETE', 'POST'],
              correctAnswers: ['GET', 'PUT', 'DELETE'],
              points: 50,
            },
          ],
          rubricCriteria: [],
          isPublished: true,
        },
        {
          title: 'Microservices Resiliency & Rate Limiting Assignment',
          description: 'Implement an atomic Redis token-bucket rate limiter with sliding window log fallback.',
          type: 'ASSIGNMENT',
          instructions: 'Build and deploy a scalable rate-limiter middleware. Submit repository link and load testing report.',
          maxAttempts: 2,
          allowLate: true,
          allowResubmit: true,
          questions: [],
          rubricCriteria: [
            {
              id: 'crit-1',
              name: 'Concurrency Safety',
              description: 'Atomic Redis Lua script prevents race conditions under high concurrency.',
              maxScore: 40,
            },
            {
              id: 'crit-2',
              name: 'Latency & Throughput',
              description: 'Maintains P99 latency under 5ms under 10k RPS load test benchmark.',
              maxScore: 30,
            },
            {
              id: 'crit-3',
              name: 'Resiliency & Graceful Degradation',
              description: 'Gracefully fails open when Redis cluster encounters network partition.',
              maxScore: 30,
            },
          ],
          isPublished: true,
        },
      ],
    });
  } catch (err) {
    console.error('Error auto-seeding assessments:', err.message);
  }
};

// @desc    List assessments
// @route   GET /api/assessments
// @access  Private
const listAssessments = async (req, res, next) => {
  try {
    await seedAssessmentsIfNone();

    const { trackId, moduleId, type } = req.query;
    const where = {};

    if (trackId) where.trackId = trackId;
    if (moduleId) where.moduleId = moduleId;
    if (type) where.type = type;

    // Only published assessments for interns
    if (req.user.role === 'INTERN') {
      where.isPublished = true;
    }

    const assessments = await prisma.assessment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        track: { select: { id: true, name: true } },
        module: { select: { id: true, title: true } },
        attempts: {
          where: { userId: req.user.id },
          orderBy: { attemptNumber: 'desc' },
        },
      },
    });

    const data = assessments.map((a) => {
      const sanitized = sanitizeAssessment(a, req.user.role);
      return {
        ...sanitized,
        userAttemptCount: a.attempts.length,
        userAttempts: a.attempts,
      };
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get assessment by ID
// @route   GET /api/assessments/:id
// @access  Private
const getAssessmentById = async (req, res, next) => {
  try {
    await seedAssessmentsIfNone();
    const { id } = req.params;

    const assessment = await prisma.assessment.findUnique({
      where: { id },
      include: {
        track: true,
        module: true,
        attempts: {
          where: { userId: req.user.id },
          orderBy: { attemptNumber: 'desc' },
        },
      },
    });

    if (!assessment) {
      throw new AppError(`Assessment with id ${id} was not found.`, 404);
    }

    const sanitized = sanitizeAssessment(assessment, req.user.role);

    res.status(200).json({
      success: true,
      data: {
        ...sanitized,
        userAttemptCount: assessment.attempts.length,
        userAttempts: assessment.attempts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new assessment
// @route   POST /api/assessments
// @access  Private (MANAGE_CURRICULUM / ADMIN / MENTOR)
const createAssessment = async (req, res, next) => {
  try {
    const {
      title,
      description,
      type,
      trackId,
      moduleId,
      instructions,
      durationMinutes,
      maxAttempts,
      dueDate,
      allowLate,
      allowResubmit,
      randomizeQuestions,
      questions,
      rubricCriteria,
      isPublished,
    } = req.body;

    const assessment = await prisma.assessment.create({
      data: {
        title,
        description: description || null,
        type,
        trackId: trackId || null,
        moduleId: moduleId || null,
        instructions: instructions || null,
        durationMinutes: durationMinutes || null,
        maxAttempts: maxAttempts !== undefined ? maxAttempts : 1,
        dueDate: dueDate ? new Date(dueDate) : null,
        allowLate: allowLate !== undefined ? allowLate : true,
        allowResubmit: allowResubmit !== undefined ? allowResubmit : false,
        randomizeQuestions: randomizeQuestions !== undefined ? Boolean(randomizeQuestions) : false,
        questions: questions || [],
        rubricCriteria: rubricCriteria || [],
        isPublished: isPublished !== undefined ? isPublished : true,
      },
    });

    res.status(201).json({
      success: true,
      message: `${type === 'QUIZ' ? 'Quiz' : 'Assignment'} created successfully.`,
      data: assessment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update assessment details
// @route   PATCH /api/assessments/:id
// @access  Private (MANAGE_CURRICULUM / ADMIN / MENTOR)
const updateAssessment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.assessment.findUnique({ where: { id } });

    if (!existing) {
      throw new AppError(`Assessment with id ${id} was not found.`, 404);
    }

    const {
      title,
      description,
      type,
      trackId,
      moduleId,
      instructions,
      durationMinutes,
      maxAttempts,
      dueDate,
      allowLate,
      allowResubmit,
      randomizeQuestions,
      questions,
      rubricCriteria,
      isPublished,
    } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (type !== undefined) updateData.type = type;
    if (trackId !== undefined) updateData.trackId = trackId;
    if (moduleId !== undefined) updateData.moduleId = moduleId;
    if (instructions !== undefined) updateData.instructions = instructions;
    if (durationMinutes !== undefined) updateData.durationMinutes = durationMinutes;
    if (maxAttempts !== undefined) updateData.maxAttempts = maxAttempts;
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
    if (allowLate !== undefined) updateData.allowLate = allowLate;
    if (allowResubmit !== undefined) updateData.allowResubmit = allowResubmit;
    if (randomizeQuestions !== undefined) updateData.randomizeQuestions = Boolean(randomizeQuestions);
    if (questions !== undefined) updateData.questions = questions;
    if (rubricCriteria !== undefined) updateData.rubricCriteria = rubricCriteria;
    if (isPublished !== undefined) updateData.isPublished = isPublished;

    const updated = await prisma.assessment.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({
      success: true,
      message: 'Assessment updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit attempt for an assessment (Quiz auto-grading or Assignment queueing)
// @route   POST /api/assessments/:id/submit
// @access  Private (INTERN)
const submitAssessment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { answers, fileUrl, notes } = req.body;

    const assessment = await prisma.assessment.findUnique({ where: { id } });
    if (!assessment) {
      throw new AppError(`Assessment with id ${id} was not found.`, 404);
    }

    const priorAttemptsCount = await prisma.assessmentAttempt.count({
      where: { assessmentId: id, userId },
    });

    if (priorAttemptsCount >= assessment.maxAttempts && !assessment.allowResubmit) {
      throw new AppError(
        `Maximum attempts (${assessment.maxAttempts}) exceeded for this assessment.`,
        400
      );
    }

    const now = new Date();
    const isLate = assessment.dueDate ? now > new Date(assessment.dueDate) : false;
    if (isLate && !assessment.allowLate) {
      throw new AppError('Late submissions are not accepted for this assessment.', 400);
    }

    const attemptNumber = priorAttemptsCount + 1;

    let score = null;
    let maxScore = null;
    let status = 'SUBMITTED';
    let gradedAt = null;

    // Objective auto-grading for QUIZ
    if (assessment.type === 'QUIZ') {
      const questions = Array.isArray(assessment.questions) ? assessment.questions : [];
      let earnedPoints = 0;
      let totalPoints = 0;

      questions.forEach((q) => {
        const qPoints = typeof q.points === 'number' ? q.points : 1;
        totalPoints += qPoints;

        const userAns = answers ? answers[q.id] : undefined;
        if (!userAns) return;

        if (q.type === 'SINGLE_CHOICE' || q.type === 'TRUE_FALSE') {
          const correct = Array.isArray(q.correctAnswers) ? q.correctAnswers[0] : q.correctAnswers || '';
          if (String(userAns).trim().toLowerCase() === String(correct).trim().toLowerCase()) {
            earnedPoints += qPoints;
          }
        } else if (q.type === 'MULTIPLE_CHOICE') {
          const correctArr = Array.isArray(q.correctAnswers)
            ? q.correctAnswers.map((a) => String(a).trim().toLowerCase()).sort()
            : [];
          const userArr = Array.isArray(userAns)
            ? userAns.map((a) => String(a).trim().toLowerCase()).sort()
            : [String(userAns).trim().toLowerCase()];

          if (
            correctArr.length === userArr.length &&
            correctArr.every((val, index) => val === userArr[index])
          ) {
            earnedPoints += qPoints;
          }
        }
      });

      score = earnedPoints;
      maxScore = totalPoints > 0 ? totalPoints : 100;
      status = 'GRADED';
      gradedAt = now;
    } else {
      // Calculate maxScore from rubric criteria for assignments
      const criteria = Array.isArray(assessment.rubricCriteria) ? assessment.rubricCriteria : [];
      maxScore = criteria.reduce((sum, c) => sum + (c.maxScore || 0), 0) || 100;
    }

    const attempt = await prisma.assessmentAttempt.create({
      data: {
        assessmentId: id,
        userId,
        attemptNumber,
        answers: answers || {},
        fileUrl: fileUrl || null,
        notes: notes || null,
        score,
        maxScore,
        isLate,
        status,
        gradedAt,
      },
      include: {
        assessment: {
          select: { id: true, title: true, type: true },
        },
      },
    });

    res.status(201).json({
      success: true,
      message:
        assessment.type === 'QUIZ'
          ? `Quiz graded objectively! You scored ${score}/${maxScore}.`
          : 'Assignment deliverable submitted for rubric evaluation.',
      data: attempt,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user attempt history for an assessment
// @route   GET /api/assessments/:id/attempts/me
// @access  Private
const getMyAttempts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const attempts = await prisma.assessmentAttempt.findMany({
      where: { assessmentId: id, userId },
      orderBy: { attemptNumber: 'desc' },
      include: {
        reviewer: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: attempts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    View pending assignment grading queue
// @route   GET /api/assessments/submissions/queue
// @access  Private (ADMIN, MENTOR, REVIEWER)
const getSubmissionsQueue = async (req, res, next) => {
  try {
    const queue = await prisma.assessmentAttempt.findMany({
      where: { status: 'SUBMITTED' },
      orderBy: { submittedAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            avatarUrl: true,
            track: true,
            cohort: true,
          },
        },
        assessment: {
          select: {
            id: true,
            title: true,
            type: true,
            rubricCriteria: true,
            dueDate: true,
          },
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

// @desc    Grade an assignment attempt with rubric criterion scores
// @route   PATCH /api/assessments/attempts/:attemptId/grade
// @access  Private (REVIEW_MILESTONES / MENTOR / REVIEWER / ADMIN)
const gradeAttempt = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const { criterionScores, score: explicitScore, mentorFeedback, status: decisionStatus } = req.body;

    const attempt = await prisma.assessmentAttempt.findUnique({
      where: { id: attemptId },
      include: {
        assessment: true,
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    if (!attempt) {
      throw new AppError(`Assessment attempt with id ${attemptId} was not found.`, 404);
    }

    let calculatedScore = explicitScore;
    if (calculatedScore === undefined || calculatedScore === null) {
      if (Array.isArray(criterionScores) && criterionScores.length > 0) {
        calculatedScore = criterionScores.reduce((acc, c) => acc + (Number(c.score) || 0), 0);
      } else {
        calculatedScore = attempt.score;
      }
    }

    const finalStatus = decisionStatus || 'GRADED';

    const updated = await prisma.assessmentAttempt.update({
      where: { id: attemptId },
      data: {
        score: calculatedScore,
        status: finalStatus,
        criterionScores: criterionScores || attempt.criterionScores,
        mentorFeedback: mentorFeedback !== undefined ? mentorFeedback : attempt.mentorFeedback,
        reviewerId: req.user.id,
        gradedAt: new Date(),
      },
      include: {
        reviewer: {
          select: { id: true, fullName: true, role: true },
        },
      },
    });

    // Notify intern
    await createNotification({
      userId: attempt.userId,
      type: 'MENTOR_FEEDBACK',
      title: `Assessment Evaluated: ${attempt.assessment.title}`,
      message: `Your attempt #${attempt.attemptNumber} for "${attempt.assessment.title}" was ${finalStatus}.${calculatedScore !== null ? ` Score: ${calculatedScore}/${attempt.maxScore || 100}` : ''}`,
      link: `/assessments/${attempt.assessmentId}`,
      metadata: {
        assessmentId: attempt.assessmentId,
        attemptId: attempt.id,
        score: calculatedScore,
        status: finalStatus,
      },
    });

    // Log audit record
    await logAudit({
      actorId: req.user.id,
      action: 'GRADE_CHANGE',
      targetType: 'ASSESSMENT_ATTEMPT',
      targetId: attemptId,
      summary: `Assessment attempt #${attempt.attemptNumber} of "${attempt.assessment.title}" evaluated with status ${finalStatus}`,
      metadata: {
        assessmentId: attempt.assessmentId,
        score: calculatedScore,
        status: finalStatus,
      },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Attempt #${attempt.attemptNumber} graded successfully.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete assessment
// @route   DELETE /api/assessments/:id
// @access  Private (MANAGE_CURRICULUM / ADMIN)
const deleteAssessment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.assessment.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(`Assessment with id ${id} was not found.`, 404);
    }

    await prisma.assessment.delete({ where: { id } });

    // Log audit record
    await logAudit({
      actorId: req.user.id,
      action: 'ASSESSMENT_DELETED',
      targetType: 'ASSESSMENT',
      targetId: id,
      summary: `Assessment "${existing.title}" deleted by ${req.user.fullName || req.user.email}`,
      metadata: { title: existing.title, type: existing.type },
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Assessment deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  seedAssessmentsIfNone,
  listAssessments,
  getAssessmentById,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  submitAssessment,
  getMyAttempts,
  getSubmissionsQueue,
  gradeAttempt,
};

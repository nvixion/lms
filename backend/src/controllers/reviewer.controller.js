const { prisma } = require('../config/db');

// @desc    Get reviewer inspection directory of interns and pending review items
// @route   GET /api/reviewers/overview
// @access  Private (REVIEWER, MENTOR, ADMIN)
const getReviewerOverview = async (req, res, next) => {
  try {
    const { cohortId, trackId, search } = req.query;

    const internWhere = { role: 'INTERN' };
    if (cohortId) internWhere.cohortId = cohortId;
    if (trackId) internWhere.trackId = trackId;
    if (search) {
      internWhere.OR = [
        { fullName: { contains: search } },
        { email: { contains: search } },
      ];
    }

    // Fetch interns with cohort, track, primaryMentor
    const interns = await prisma.user.findMany({
      where: internWhere,
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        avatarUrl: true,
        isVerified: true,
        cohort: { select: { id: true, name: true } },
        track: { select: { id: true, name: true } },
        primaryMentor: { select: { id: true, fullName: true, email: true } },
      },
    });

    const internIds = interns.map((i) => i.id);

    // Fetch total lessons count for percentage calculation
    const totalLessonsCount = await prisma.lesson.count();

    // Fetch lesson progress for all interns
    const lessonProgress = await prisma.lessonProgress.findMany({
      where: {
        userId: { in: internIds },
        completed: true,
      },
      select: { userId: true },
    });

    const completedLessonMap = new Map();
    lessonProgress.forEach((lp) => {
      completedLessonMap.set(lp.userId, (completedLessonMap.get(lp.userId) || 0) + 1);
    });

    // Fetch assessment attempts
    const assessmentAttempts = await prisma.assessmentAttempt.findMany({
      where: { userId: { in: internIds } },
      select: {
        userId: true,
        score: true,
        maxScore: true,
        status: true,
      },
    });

    const assessmentMap = new Map();
    assessmentAttempts.forEach((att) => {
      if (!assessmentMap.has(att.userId)) {
        assessmentMap.set(att.userId, { totalScore: 0, count: 0, pending: 0 });
      }
      const data = assessmentMap.get(att.userId);
      if (att.status === 'SUBMITTED') {
        data.pending += 1;
      }
      if (typeof att.score === 'number') {
        const pct = att.maxScore && att.maxScore > 0 ? (att.score / att.maxScore) * 100 : att.score;
        data.totalScore += pct;
        data.count += 1;
      }
    });

    // Fetch milestone submissions
    const milestoneSubmissions = await prisma.milestoneSubmission.findMany({
      where: { internId: { in: internIds } },
      select: {
        internId: true,
        status: true,
        signOffStatus: true,
      },
    });

    const milestoneMap = new Map();
    milestoneSubmissions.forEach((sub) => {
      if (!milestoneMap.has(sub.internId)) {
        milestoneMap.set(sub.internId, { total: 0, achieved: 0, pending: 0 });
      }
      const data = milestoneMap.get(sub.internId);
      data.total += 1;
      if (sub.signOffStatus === 'APPROVED' || sub.status === 'ACHIEVED') {
        data.achieved += 1;
      } else if (
        sub.signOffStatus === 'PENDING' ||
        sub.status === 'SUBMITTED' ||
        sub.status === 'IN_REVIEW'
      ) {
        data.pending += 1;
      }
    });

    let totalPendingMilestones = 0;
    let totalPendingAssessments = 0;
    let totalProgressSum = 0;

    const internDirectory = interns.map((intern) => {
      const completedLessons = completedLessonMap.get(intern.id) || 0;
      const progressPercentage =
        totalLessonsCount > 0 ? Math.round((completedLessons / totalLessonsCount) * 100) : 0;
      totalProgressSum += progressPercentage;

      const aData = assessmentMap.get(intern.id) || { totalScore: 0, count: 0, pending: 0 };
      const avgScore = aData.count > 0 ? Math.round((aData.totalScore / aData.count) * 10) / 10 : null;
      totalPendingAssessments += aData.pending;

      const mData = milestoneMap.get(intern.id) || { total: 0, achieved: 0, pending: 0 };
      totalPendingMilestones += mData.pending;

      const pendingReviewsCount = aData.pending + mData.pending;

      return {
        ...intern,
        progressPercentage,
        totalLessonsCompleted: completedLessons,
        assessmentAverageScore: avgScore,
        assessmentAttemptsCount: aData.count,
        milestones: {
          total: mData.total,
          achieved: mData.achieved,
          pending: mData.pending,
        },
        pendingReviewsCount,
      };
    });

    const averageCohortProgress =
      interns.length > 0 ? Math.round(totalProgressSum / interns.length) : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalInterns: interns.length,
          totalPendingMilestones,
          totalPendingAssessments,
          averageCohortProgress,
        },
        interns: internDirectory,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReviewerOverview,
};

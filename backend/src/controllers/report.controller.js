const { prisma } = require('../config/db');

// @desc    Generate cohort-by-cohort and track-by-track performance metrics (JSON or CSV)
// @route   GET /api/reports/cohorts
// @access  Private (ADMIN, MENTOR, REVIEWER)
const getCohortReports = async (req, res, next) => {
  try {
    const { cohortId, format } = req.query;

    const cohortWhere = {};
    if (cohortId) cohortWhere.id = cohortId;

    const [cohorts, totalLessons] = await Promise.all([
      prisma.cohort.findMany({
        where: cohortWhere,
        orderBy: { startDate: 'desc' },
        include: {
          users: {
            where: { role: 'INTERN' },
            include: {
              track: true,
              lessonProgress: { where: { completed: true } },
              assessmentAttempts: true,
              milestoneSubmissions: true,
            },
          },
          capstoneProjects: {
            include: {
              reviews: true,
            },
          },
        },
      }),
      prisma.lesson.count(),
    ]);

    const reportData = cohorts.map((cohort) => {
      const interns = cohort.users || [];
      const enrolledInterns = interns.length;

      // 1. Calculate Average Curriculum Progress
      let totalProgressSum = 0;
      let totalAssessmentScoreSum = 0;
      let totalAssessmentAttemptsCount = 0;
      let totalMilestonesCount = 0;
      let totalMilestonesAchieved = 0;

      // Track-by-track grouping
      const trackMap = new Map();

      interns.forEach((intern) => {
        const completedLessons = intern.lessonProgress ? intern.lessonProgress.length : 0;
        const progressPct =
          totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
        totalProgressSum += progressPct;

        // Assessments
        let internAssessmentSum = 0;
        let internAssessmentCount = 0;
        (intern.assessmentAttempts || []).forEach((att) => {
          if (typeof att.score === 'number') {
            const scorePct =
              att.maxScore && att.maxScore > 0 ? (att.score / att.maxScore) * 100 : att.score;
            totalAssessmentScoreSum += scorePct;
            totalAssessmentAttemptsCount += 1;
            internAssessmentSum += scorePct;
            internAssessmentCount += 1;
          }
        });

        // Milestones
        (intern.milestoneSubmissions || []).forEach((sub) => {
          totalMilestonesCount += 1;
          if (sub.signOffStatus === 'APPROVED' || sub.status === 'ACHIEVED') {
            totalMilestonesAchieved += 1;
          }
        });

        // Group into Track
        const trackName = intern.track?.name || 'UNASSIGNED';
        const trackId = intern.track?.id || null;
        if (!trackMap.has(trackName)) {
          trackMap.set(trackName, {
            trackId,
            trackName,
            internCount: 0,
            progressSum: 0,
            assessmentSum: 0,
            assessmentCount: 0,
          });
        }
        const tData = trackMap.get(trackName);
        tData.internCount += 1;
        tData.progressSum += progressPct;
        if (internAssessmentCount > 0) {
          tData.assessmentSum += internAssessmentSum;
          tData.assessmentCount += internAssessmentCount;
        }
      });

      const averageCurriculumProgress =
        enrolledInterns > 0 ? Math.round(totalProgressSum / enrolledInterns) : 0;

      const averageAssessmentScore =
        totalAssessmentAttemptsCount > 0
          ? Math.round((totalAssessmentScoreSum / totalAssessmentAttemptsCount) * 10) / 10
          : 0;

      const milestoneCompletionRate =
        totalMilestonesCount > 0
          ? Math.round((totalMilestonesAchieved / totalMilestonesCount) * 100)
          : 0;

      // Capstone stage progress
      const capstone = (cohort.capstoneProjects || [])[0] || null;
      const reviews = capstone?.reviews || [];
      const approvedStagesCount = reviews.filter((r) => r.status === 'APPROVED').length;
      const totalCapstoneStages = 5;
      const capstoneCompletionPercentage = Math.round(
        (approvedStagesCount / totalCapstoneStages) * 100
      );

      const tracks = Array.from(trackMap.values()).map((t) => ({
        trackId: t.trackId,
        trackName: t.trackName,
        internCount: t.internCount,
        avgProgressPercentage: t.internCount > 0 ? Math.round(t.progressSum / t.internCount) : 0,
        avgAssessmentScore:
          t.assessmentCount > 0 ? Math.round((t.assessmentSum / t.assessmentCount) * 10) / 10 : 0,
      }));

      return {
        cohortId: cohort.id,
        cohortName: cohort.name,
        startDate: cohort.startDate,
        endDate: cohort.endDate,
        isActive: cohort.isActive,
        enrolledInterns,
        averageCurriculumProgress,
        averageAssessmentScore,
        milestoneCompletionRate,
        capstoneStageProgress: {
          totalStages: totalCapstoneStages,
          approvedStages: approvedStagesCount,
          completionPercentage: capstoneCompletionPercentage,
        },
        tracks,
      };
    });

    // Check for CSV format export
    if (String(format).toLowerCase() === 'csv') {
      const header = [
        'Cohort Name',
        'Track',
        'Enrolled Interns',
        'Average Progress (%)',
        'Average Assessment Score',
        'Milestone Completion Rate (%)',
        'Capstone Approved Stages',
      ];

      const rows = [];
      reportData.forEach((c) => {
        if (c.tracks.length === 0) {
          rows.push([
            `"${c.cohortName}"`,
            '"ALL"',
            c.enrolledInterns,
            c.averageCurriculumProgress,
            c.averageAssessmentScore,
            c.milestoneCompletionRate,
            `"${c.capstoneStageProgress.approvedStages}/${c.capstoneStageProgress.totalStages}"`,
          ]);
        } else {
          c.tracks.forEach((t) => {
            rows.push([
              `"${c.cohortName}"`,
              `"${t.trackName}"`,
              t.internCount,
              t.avgProgressPercentage,
              t.avgAssessmentScore,
              c.milestoneCompletionRate,
              `"${c.capstoneStageProgress.approvedStages}/${c.capstoneStageProgress.totalStages}"`,
            ]);
          });
        }
      });

      const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="cohort-performance-report.csv"'
      );
      return res.status(200).send(csvContent);
    }

    res.status(200).json({
      success: true,
      totalCohorts: reportData.length,
      data: reportData,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCohortReports,
};

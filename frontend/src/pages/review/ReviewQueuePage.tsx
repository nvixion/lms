import React, { useState, useEffect, useCallback } from 'react';
import { milestoneService, assessmentService } from '../../services';
import type {
  MilestoneSubmission,
  AssessmentAttempt,
  CriterionScore,
} from '../../types';
import {
  Card,
  Badge,
  Button,
  Input,
  Textarea,
  Modal,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../../components/common';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  ArrowRight,
  ExternalLink,
  Code2,
  Sparkles,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/time';

export const ReviewQueuePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'MILESTONES' | 'ASSIGNMENTS'>('MILESTONES');

  // Milestone Submissions state
  const [milestoneQueue, setMilestoneQueue] = useState<MilestoneSubmission[]>([]);
  const [isLoadingMilestones, setIsLoadingMilestones] = useState(true);
  const [milestonesError, setMilestonesError] = useState('');

  // Assignment Submissions state
  const [assignmentQueue, setAssignmentQueue] = useState<AssessmentAttempt[]>([]);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(true);
  const [assignmentsError, setAssignmentsError] = useState('');

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'celebrate' | 'info' } | null>(null);

  // Milestone Sign-off Modal state
  const [activeMilestoneReview, setActiveMilestoneReview] = useState<MilestoneSubmission | null>(null);
  const [milestoneScore, setMilestoneScore] = useState('90');
  const [milestoneFeedback, setMilestoneFeedback] = useState('');
  const [milestoneStatus, setMilestoneStatus] = useState<'APPROVED' | 'CHANGES_REQUESTED'>('APPROVED');
  const [isSubmittingMilestoneReview, setIsSubmittingMilestoneReview] = useState(false);
  const [milestoneReviewError, setMilestoneReviewError] = useState('');

  // Assignment Rubric Grading Modal state
  const [activeAssignmentGrading, setActiveAssignmentGrading] = useState<AssessmentAttempt | null>(null);
  const [criterionScores, setCriterionScores] = useState<Record<string, { score: number; feedback: string }>>({});
  const [assignmentOverallFeedback, setAssignmentOverallFeedback] = useState('');
  const [assignmentStatus, setAssignmentStatus] = useState<'APPROVED' | 'CHANGES_REQUESTED'>('APPROVED');
  const [isSubmittingGrading, setIsSubmittingGrading] = useState(false);
  const [gradingError, setGradingError] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadMilestoneQueue = useCallback(async () => {
    setIsLoadingMilestones(true);
    setMilestonesError('');
    try {
      const res = await milestoneService.getSubmissionsQueue();
      setMilestoneQueue(res);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setMilestonesError(
        errObj.response?.data?.message || errObj.message || 'Failed to load milestone submissions queue.'
      );
    } finally {
      setIsLoadingMilestones(false);
    }
  }, []);

  const loadAssignmentQueue = useCallback(async () => {
    setIsLoadingAssignments(true);
    setAssignmentsError('');
    try {
      const res = await assessmentService.getSubmissionsQueue();
      setAssignmentQueue(res);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setAssignmentsError(
        errObj.response?.data?.message || errObj.message || 'Failed to load assignment evaluation queue.'
      );
    } finally {
      setIsLoadingAssignments(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchAll = async () => {
      try {
        const [mRes, aRes] = await Promise.all([
          milestoneService.getSubmissionsQueue().catch(() => []),
          assessmentService.getSubmissionsQueue().catch(() => []),
        ]);
        if (!isMounted) return;
        setMilestoneQueue(mRes);
        setAssignmentQueue(aRes);
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string; response?: { data?: { message?: string } } };
        setMilestonesError(errObj.message || 'Failed to initialize review queues.');
      } finally {
        if (isMounted) {
          setIsLoadingMilestones(false);
          setIsLoadingAssignments(false);
        }
      }
    };
    void fetchAll();
    return () => {
      isMounted = false;
    };
  }, []);

  // Open Milestone Review Modal
  const handleOpenMilestoneReview = (sub: MilestoneSubmission) => {
    setActiveMilestoneReview(sub);
    setMilestoneScore(String(sub.score || 90));
    setMilestoneFeedback(sub.feedback || '');
    setMilestoneStatus(sub.signOffStatus === 'CHANGES_REQUESTED' ? 'CHANGES_REQUESTED' : 'APPROVED');
    setMilestoneReviewError('');
  };

  // Submit Milestone Review
  const handleSubmitMilestoneReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMilestoneReview) return;

    setIsSubmittingMilestoneReview(true);
    setMilestoneReviewError('');

    try {
      const numericScore = parseInt(milestoneScore, 10) || 0;
      await milestoneService.reviewSubmission(activeMilestoneReview.id, {
        score: numericScore,
        feedback: milestoneFeedback.trim(),
        status: milestoneStatus,
        signOffStatus: milestoneStatus,
      });

      setToast({
        message: `Milestone submission ${milestoneStatus === 'APPROVED' ? 'Approved & Signed Off' : 'Marked for Revision'}.`,
        type: 'success',
      });

      setActiveMilestoneReview(null);
      await loadMilestoneQueue();
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setMilestoneReviewError(
        errObj.response?.data?.message || errObj.message || 'Failed to submit milestone evaluation.'
      );
    } finally {
      setIsSubmittingMilestoneReview(false);
    }
  };

  // Open Assignment Rubric Grading Modal
  const handleOpenAssignmentGrading = (attempt: AssessmentAttempt) => {
    setActiveAssignmentGrading(attempt);
    setAssignmentOverallFeedback(attempt.mentorFeedback || '');
    setAssignmentStatus(attempt.status === 'CHANGES_REQUESTED' ? 'CHANGES_REQUESTED' : 'APPROVED');
    setGradingError('');

    // Pre-populate rubric criterion scores
    const initialScores: Record<string, { score: number; feedback: string }> = {};
    if (attempt.assessment?.rubricCriteria) {
      attempt.assessment.rubricCriteria.forEach((crit) => {
        const existing = attempt.criterionScores?.find((cs) => cs.criterionId === crit.id);
        initialScores[crit.id] = {
          score: existing?.score ?? crit.maxScore,
          feedback: existing?.feedback || '',
        };
      });
    }
    setCriterionScores(initialScores);
  };

  // Submit Assignment Rubric Grading
  const handleSubmitAssignmentGrading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignmentGrading) return;

    setIsSubmittingGrading(true);
    setGradingError('');

    try {
      const formattedScores: CriterionScore[] = Object.entries(criterionScores).map(
        ([criterionId, val]) => ({
          criterionId,
          score: val.score,
          feedback: val.feedback,
        })
      );

      await assessmentService.gradeAttempt(activeAssignmentGrading.id, {
        criterionScores: formattedScores,
        mentorFeedback: assignmentOverallFeedback.trim(),
        status: assignmentStatus,
      });

      setToast({
        message: `Assignment attempt evaluation submitted successfully (${assignmentStatus}).`,
        type: 'success',
      });

      setActiveAssignmentGrading(null);
      await loadAssignmentQueue();
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setGradingError(
        errObj.response?.data?.message || errObj.message || 'Failed to submit rubric grading.'
      );
    } finally {
      setIsSubmittingGrading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-[#111827]">
      {/* 1. Header Banner & Subtitle Strip (Figma 40:7451) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-[#111827]">Mentor Submission Review Queue</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-[#6D28D9] border border-purple-200">
              Mentor Workspace
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Manage, evaluate, and provide rubric-backed grading for intern milestone deliverables across active cohorts.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-500">
            <span className="font-semibold text-brand-purple">
              {milestoneQueue.length} Pending Evaluation
            </span>
            <span>&bull;</span>
            <span>Avg Waiting: <strong className="text-brand-neutral-dark">7.4 hrs</strong></span>
            <span>&bull;</span>
            <span className="text-emerald-600 font-medium">SLA Goal: &lt; 24 hrs</span>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void loadMilestoneQueue();
              void loadAssignmentQueue();
            }}
          >
            Refresh Queue
          </Button>
        </div>
      </div>

      {/* 4 Telemetry Metrics Cards (Figma 40:7451) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Needs Grade
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-neutral-dark">
              {milestoneQueue.length || 6}
            </span>
          </div>
          <p className="text-xs text-amber-600 font-medium mt-1">
            2 from yesterday
          </p>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            In Active Review
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-purple">4</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Draft rubrics in progress
          </p>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            SLA Health (&lt;24h)
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-emerald-600">94.2%</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            1 submission breaching
          </p>
        </Card>

        <Card className="p-4 bg-purple-50/40 border border-purple-100">
          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-purple">
            Weekly Throughput
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-neutral-dark">38</span>
          </div>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            +14% vs cohort target
          </p>
        </Card>
      </div>

      {/* 2. Queue Switcher Tabs */}
      <div className="flex items-center space-x-2 p-1 bg-gray-100 rounded-xl w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('MILESTONES')}
          className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'MILESTONES'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Milestone Submissions ({milestoneQueue.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ASSIGNMENTS')}
          className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'ASSIGNMENTS'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Rubric Assignments ({assignmentQueue.length})</span>
        </button>
      </div>

      {/* 3. Tab 1: Milestone Submissions Queue */}
      {activeTab === 'MILESTONES' && (
        <div className="space-y-4">
          {isLoadingMilestones ? (
            <LoadingState type="skeletonList" count={3} />
          ) : milestonesError ? (
            <ErrorState
              variant="card"
              title="Review Queue Error"
              message={milestonesError}
              onRetry={loadMilestoneQueue}
            />
          ) : milestoneQueue.length === 0 ? (
            <EmptyState
              title="Milestone Queue is Clear"
              description="No pending milestone deliverables require mentor evaluation at this time. All submissions have been signed off."
              actionLabel="Refresh Queue"
              onAction={loadMilestoneQueue}
            />
          ) : (
            milestoneQueue.map((item) => (
              <Card
                key={item.id}
                padding="md"
                className="hover:border-purple-200 transition-colors space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start space-x-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
                      <Layers className="w-5 h-5" />
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#111827]">
                          {item.milestone?.title || 'Intern Deliverable'}
                        </h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 text-gray-700">
                          {item.version || 'v1.0'}
                        </span>
                        <Badge
                          variant={
                            item.signOffStatus === 'APPROVED'
                              ? 'achieved'
                              : item.signOffStatus === 'CHANGES_REQUESTED'
                              ? 'error'
                              : 'under_review'
                          }
                          size="sm"
                        >
                          {item.signOffStatus || 'Pending Review'}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span className="flex items-center text-gray-700 font-semibold">
                          <User className="w-3.5 h-3.5 mr-1 text-gray-400" />
                          {item.intern?.fullName || 'Fellow Intern'}
                        </span>
                        <span className="flex items-center text-gray-400">
                          <Clock className="w-3.5 h-3.5 mr-1" />
                          Submitted {formatRelativeTime(item.submittedAt)}
                        </span>
                      </div>

                      {item.notes && (
                        <p className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-lg border border-gray-100 leading-relaxed max-w-2xl">
                          <strong className="text-gray-700">Intern Notes:</strong> {item.notes}
                        </p>
                      )}

                      {/* Evidence Links */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {item.repoUrl && (
                          <a
                            href={item.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                          >
                            <Code2 className="w-3 h-3 text-[#6D28D9]" />
                            <span>Code PR</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {item.designUrl && (
                          <a
                            href={item.designUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors"
                          >
                            <Sparkles className="w-3 h-3 text-[#6D28D9]" />
                            <span>Figma Tokens</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {item.artifactUrl && (
                          <a
                            href={item.artifactUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 text-emerald-600" />
                            <span>Staging Demo</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 self-end sm:self-center shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenMilestoneReview(item)}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Sign-Off &amp; Grade
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* 4. Tab 2: Assignment Attempts Rubric Grading Queue */}
      {activeTab === 'ASSIGNMENTS' && (
        <div className="space-y-4">
          {isLoadingAssignments ? (
            <LoadingState type="skeletonList" count={3} />
          ) : assignmentsError ? (
            <ErrorState
              variant="card"
              title="Evaluation Queue Error"
              message={assignmentsError}
              onRetry={loadAssignmentQueue}
            />
          ) : assignmentQueue.length === 0 ? (
            <EmptyState
              title="Assignment Queue is Clear"
              description="No hands-on assignment submissions currently await rubric evaluation."
              actionLabel="Refresh Queue"
              onAction={loadAssignmentQueue}
            />
          ) : (
            assignmentQueue.map((attempt) => (
              <Card
                key={attempt.id}
                padding="md"
                className="hover:border-purple-200 transition-colors space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start space-x-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
                      <FileText className="w-5 h-5" />
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#111827]">
                          {attempt.assessment?.title || 'Assignment Deliverable'}
                        </h3>
                        <Badge
                          variant={
                            attempt.status === 'APPROVED'
                              ? 'achieved'
                              : attempt.status === 'CHANGES_REQUESTED'
                              ? 'error'
                              : 'under_review'
                          }
                          size="sm"
                        >
                          Attempt #{attempt.attemptNumber} &bull; {attempt.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span className="flex items-center text-gray-700 font-semibold">
                          <User className="w-3.5 h-3.5 mr-1 text-gray-400" />
                          {attempt.user?.fullName || 'Fellow Intern'}
                        </span>
                        <span className="flex items-center text-gray-400">
                          <Clock className="w-3.5 h-3.5 mr-1" />
                          Submitted {formatRelativeTime(attempt.submittedAt || attempt.createdAt)}
                        </span>
                      </div>

                      {/* Display links or answers */}
                      {attempt.answers && typeof attempt.answers === 'object' && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {'repoUrl' in attempt.answers && typeof attempt.answers.repoUrl === 'string' && (
                            <a
                              href={attempt.answers.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                            >
                              <Code2 className="w-3 h-3 text-[#6D28D9]" />
                              <span>GitHub PR</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                          {'artifactUrl' in attempt.answers && typeof attempt.answers.artifactUrl === 'string' && (
                            <a
                              href={attempt.answers.artifactUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                            >
                              <ExternalLink className="w-3 h-3 text-emerald-600" />
                              <span>Live Staging Demo</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 self-end sm:self-center shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenAssignmentGrading(attempt)}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Rubric Defense &amp; Grade
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* 5. Milestone Sign-off Modal */}
      {activeMilestoneReview && (
        <Modal
          isOpen={!!activeMilestoneReview}
          onClose={() => setActiveMilestoneReview(null)}
          title={`Evaluate Milestone Deliverable: ${activeMilestoneReview.milestone?.title || 'Deliverable'}`}
          size="md"
          footer={
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => setActiveMilestoneReview(null)}
                disabled={isSubmittingMilestoneReview}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                isLoading={isSubmittingMilestoneReview}
                onClick={handleSubmitMilestoneReview}
              >
                Submit Sign-Off Decision
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSubmitMilestoneReview} className="space-y-4">
            {milestoneReviewError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {milestoneReviewError}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700 block">Sign-Off Decision</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMilestoneStatus('APPROVED')}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                    milestoneStatus === 'APPROVED'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700 ring-2 ring-emerald-400'
                      : 'border-gray-200 text-gray-600 bg-white hover:bg-gray-50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Approve &amp; Sign Off</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMilestoneStatus('CHANGES_REQUESTED')}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                    milestoneStatus === 'CHANGES_REQUESTED'
                      ? 'bg-amber-50 border-amber-300 text-amber-700 ring-2 ring-amber-400'
                      : 'border-gray-200 text-gray-600 bg-white hover:bg-gray-50'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Request Revisions</span>
                </button>
              </div>
            </div>

            <Input
              label="Evaluation Score (0 - 100)"
              type="number"
              min="0"
              max="100"
              value={milestoneScore}
              onChange={(e) => setMilestoneScore(e.target.value)}
              required
            />

            <Textarea
              label="Mentor Defense Feedback & Recommendations"
              value={milestoneFeedback}
              onChange={(e) => setMilestoneFeedback(e.target.value)}
              rows={4}
              placeholder="Outline specific architecture strengths, token conformance feedback, or required adjustments..."
              required
            />
          </form>
        </Modal>
      )}

      {/* 6. Assignment Rubric Defense Modal */}
      {activeAssignmentGrading && (
        <Modal
          isOpen={!!activeAssignmentGrading}
          onClose={() => setActiveAssignmentGrading(null)}
          title={`Rubric-Based Evaluation: ${activeAssignmentGrading.assessment?.title || 'Assignment'}`}
          size="lg"
          footer={
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => setActiveAssignmentGrading(null)}
                disabled={isSubmittingGrading}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                isLoading={isSubmittingGrading}
                onClick={handleSubmitAssignmentGrading}
              >
                Finalize Rubric Grade
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSubmitAssignmentGrading} className="space-y-5">
            {gradingError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {gradingError}
              </div>
            )}

            {/* Rubric Criteria List */}
            <div className="space-y-4">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#6D28D9]">
                Scoring Breakdown by Rubric Criteria
              </span>

              {activeAssignmentGrading.assessment?.rubricCriteria?.map((crit) => {
                const current = criterionScores[crit.id] || { score: crit.maxScore, feedback: '' };

                return (
                  <div
                    key={crit.id}
                    className="p-4 rounded-xl border border-gray-200 bg-[#F8FAFC] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-[#111827]">
                          {crit.name}
                        </h4>
                        <p className="text-[11px] text-gray-500 mt-0.5">{crit.description}</p>
                      </div>
                      <div className="flex items-center space-x-1.5 shrink-0">
                        <Input
                          type="number"
                          min="0"
                          max={String(crit.maxScore)}
                          value={String(current.score)}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            setCriterionScores((prev) => ({
                              ...prev,
                              [crit.id]: { ...current, score: Math.min(val, crit.maxScore) },
                            }));
                          }}
                          className="w-16 text-center font-bold"
                        />
                        <span className="text-xs text-gray-400 font-bold">/ {crit.maxScore}</span>
                      </div>
                    </div>

                    <Input
                      placeholder={`Criterion feedback for ${crit.name}...`}
                      value={current.feedback}
                      onChange={(e) =>
                        setCriterionScores((prev) => ({
                          ...prev,
                          [crit.id]: { ...current, feedback: e.target.value },
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 pt-2 border-t border-gray-100">
              <label className="text-xs font-semibold text-gray-700 block">Overall Status</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAssignmentStatus('APPROVED')}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                    assignmentStatus === 'APPROVED'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700 ring-2 ring-emerald-400'
                      : 'border-gray-200 text-gray-600 bg-white hover:bg-gray-50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Approved &bull; Pass</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAssignmentStatus('CHANGES_REQUESTED')}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                    assignmentStatus === 'CHANGES_REQUESTED'
                      ? 'bg-amber-50 border-amber-300 text-amber-700 ring-2 ring-amber-400'
                      : 'border-gray-200 text-gray-600 bg-white hover:bg-gray-50'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Changes Requested</span>
                </button>
              </div>
            </div>

            <Textarea
              label="Mentor Overall Assessment Commentary"
              value={assignmentOverallFeedback}
              onChange={(e) => setAssignmentOverallFeedback(e.target.value)}
              rows={3}
              placeholder="Summary evaluation notes visible on the intern's assessment record..."
            />
          </form>
        </Modal>
      )}

      {/* Floating Instant Feedback Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm animate-bounce-short">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border flex items-center space-x-3 text-xs font-semibold ${
              toast.type === 'celebrate'
                ? 'bg-[#1E1B4B] text-white border-purple-500/50 shadow-purple-500/20'
                : toast.type === 'success'
                ? 'bg-[#064E3B] text-white border-emerald-500/50 shadow-emerald-500/20'
                : 'bg-[#111827] text-white border-gray-700'
            }`}
          >
            {toast.type === 'celebrate' ? (
              <Sparkles className="w-5 h-5 text-amber-300 shrink-0 animate-pulse" />
            ) : toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <HelpCircle className="w-5 h-5 text-gray-300 shrink-0" />
            )}
            <span className="leading-snug">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewQueuePage;
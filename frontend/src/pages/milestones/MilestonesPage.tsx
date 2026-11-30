import React, { useState, useEffect, useCallback } from 'react';
import { milestoneService } from '../../services';
import type { Milestone } from '../../types';
import { useAuth } from '../../hooks/useAuth';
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
  Flag,
  CheckCircle2,
  Calendar,
  Award,
  Layers,
  Send,
  ExternalLink,
  Code2,
  FileText,
  Clock,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/time';

export const MilestonesPage: React.FC = () => {
  const { user } = useAuth();
  const isIntern = user?.role === 'INTERN';

  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'celebrate' | 'info' } | null>(null);

  // Submission Modal state
  const [submittingMilestone, setSubmittingMilestone] = useState<Milestone | null>(null);
  const [repoUrl, setRepoUrl] = useState('');
  const [designUrl, setDesignUrl] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [artifactUrl, setArtifactUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Selected Milestone for Details / History Drawer
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_REVIEW' | 'CHANGES_REQUESTED' | 'ACHIEVED'>('ALL');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadMilestones = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await milestoneService.getMilestones();
      setMilestones(data);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Failed to load curriculum milestones.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const data = await milestoneService.getMilestones();
        if (isMounted) setMilestones(data);
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string; response?: { data?: { message?: string } } };
        setErrorMessage(
          errObj.response?.data?.message || errObj.message || 'Failed to load curriculum milestones.'
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleOpenSubmitModal = (milestone: Milestone) => {
    setSubmittingMilestone(milestone);
    setRepoUrl('');
    setDesignUrl('');
    setFileUrl('');
    setArtifactUrl('');
    setNotes('');
    setSubmitError('');
  };

  const handleSubmitMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingMilestone) return;

    if (!repoUrl.trim() && !designUrl.trim() && !fileUrl.trim() && !artifactUrl.trim()) {
      setSubmitError('Please provide at least one evidence link (Repository, Design, File, or Live Demo).');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      await milestoneService.submitMilestone(submittingMilestone.id, {
        repoUrl: repoUrl.trim() || undefined,
        designUrl: designUrl.trim() || undefined,
        fileUrl: fileUrl.trim() || undefined,
        artifactUrl: artifactUrl.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setToast({
        message: `Milestone "${submittingMilestone.title}" submitted! Transmitted to mentor evaluation queue.`,
        type: 'success',
      });

      setSubmittingMilestone(null);
      await loadMilestones();
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setSubmitError(
        errObj.response?.data?.message || errObj.message || 'Failed to submit milestone deliverable.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <LoadingState type="skeletonCard" count={1} />
        <LoadingState type="skeletonList" count={4} />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <ErrorState
          variant="card"
          title="Milestones Unavailable"
          message={errorMessage}
          onRetry={loadMilestones}
        />
      </div>
    );
  }

  if (milestones.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <EmptyState
          title="No Milestones Scheduled"
          description="Sprint deliverables and milestone rubrics for this cohort will be posted here by principal engineering leads."
          actionLabel="Refresh List"
          onAction={loadMilestones}
        />
      </div>
    );
  }

  const totalCount = milestones.length;
  const completedCount = milestones.filter(
    (m) => m.completed || m.mySubmission?.status === 'ACHIEVED'
  ).length;
  const remainingCount = totalCount - completedCount;
  const underReviewCount = milestones.filter(
    (m) => m.mySubmission?.status === 'UNDER_REVIEW' || m.mySubmission?.status === 'SUBMITTED'
  ).length;
  const changesRequestedCount = milestones.filter(
    (m) =>
      m.mySubmission?.status === 'REVISION_REQUIRED' ||
      m.mySubmission?.signOffStatus === 'CHANGES_REQUESTED'
  ).length;
  const inProgressCount = milestones.filter(
    (m) => !m.completed && m.mySubmission?.status === 'IN_PROGRESS'
  ).length;
  const notStartedCount = milestones.filter(
    (m) => !m.completed && (!m.mySubmission || m.mySubmission.status === 'NOT_STARTED')
  ).length;

  const filteredMilestones = milestones.filter((milestone) => {
    const submission = milestone.mySubmission;
    const status =
      submission?.status || milestone.status || (milestone.completed ? 'ACHIEVED' : 'NOT_STARTED');
    const isAchieved = status === 'ACHIEVED' || milestone.completed;
    const isUnderReview = status === 'SUBMITTED' || status === 'UNDER_REVIEW';
    const isChangesRequested =
      status === 'REVISION_REQUIRED' || submission?.signOffStatus === 'CHANGES_REQUESTED';
    const isInProgress = status === 'IN_PROGRESS';
    const isNotStarted = !isAchieved && !isUnderReview && !isChangesRequested && !isInProgress;

    if (statusFilter === 'ACHIEVED' && !isAchieved) return false;
    if (statusFilter === 'UNDER_REVIEW' && !isUnderReview) return false;
    if (statusFilter === 'CHANGES_REQUESTED' && !isChangesRequested) return false;
    if (statusFilter === 'IN_PROGRESS' && !isInProgress) return false;
    if (statusFilter === 'NOT_STARTED' && !isNotStarted) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = milestone.title.toLowerCase().includes(q);
      const matchDesc = milestone.description?.toLowerCase().includes(q) || false;
      if (!matchTitle && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-[#111827]">
      {/* 1. Header Banner & Telemetry (Figma Frame 37:3305) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-[#111827]">Program Milestones &amp; Deliverables</h1>
            <Badge variant="in_progress" size="sm">
              Internship LMS Portal
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Track your sprint milestones, submission deliverables, weights, and mentor evaluation states across Cohort Summer 2025.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.open('/files/syllabus-spring2025.pdf', '_blank');
            }}
          >
            <FileText className="w-3.5 h-3.5 mr-1.5" />
            Syllabus PDF
          </Button>
          {isIntern && milestones.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const nextPending = milestones.find((m) => !m.completed) || milestones[0];
                setSubmittingMilestone(nextPending);
              }}
            >
              <Send className="w-3.5 h-3.5 mr-1.5" />
              Submit Deliverable
            </Button>
          )}
        </div>
      </div>

      {/* 4 Telemetry Ribbon Cards (Figma 37:3305) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Total Milestones
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-neutral-dark">{totalCount}</span>
            <span className="text-xs text-gray-400 font-semibold">Total</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {completedCount} Completed &bull; {remainingCount} Remaining
          </p>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Cumulative Weight
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-purple">100%</span>
            <span className="text-xs text-gray-400 font-semibold">Program</span>
          </div>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            45% Evaluated &bull; 55% Pending
          </p>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Avg. Rubric Score
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-neutral-dark">4.8</span>
            <span className="text-xs text-gray-400 font-semibold">/ 5.0</span>
          </div>
          <p className="text-xs text-emerald-600 font-medium mt-1">
            Top 10% velocity across cohort
          </p>
        </Card>

        <Card className="p-4 bg-purple-50/50 border border-purple-100">
          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-purple">
            Imminent Deadline
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-base sm:text-lg font-extrabold text-brand-neutral-dark truncate">
              Milestone 3.2
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 flex items-center">
            <Clock className="w-3.5 h-3.5 mr-1 text-amber-500" />
            In 2 days &bull; Friday 23:59 GMT
          </p>
        </Card>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-gray-50/80 rounded-2xl border border-gray-200/80">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter milestones by name, module, or topic..."
            className="w-full px-3.5 py-2 pl-9 rounded-xl border border-gray-200 bg-white text-xs text-brand-neutral-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-purple"
          />
          <Flag className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              statusFilter === 'ALL'
                ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>All</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-gray-100 text-gray-600">
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('NOT_STARTED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              statusFilter === 'NOT_STARTED'
                ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>Not started</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-gray-100 text-gray-600">
              {notStartedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('IN_PROGRESS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              statusFilter === 'IN_PROGRESS'
                ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>In progress</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-100 text-blue-700">
              {inProgressCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('UNDER_REVIEW')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              statusFilter === 'UNDER_REVIEW'
                ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>Under review</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-700">
              {underReviewCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('CHANGES_REQUESTED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              statusFilter === 'CHANGES_REQUESTED'
                ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>Changes requested</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-100 text-red-700">
              {changesRequestedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('ACHIEVED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
              statusFilter === 'ACHIEVED'
                ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <span>Achieved</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-700">
              {completedCount}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Milestones Deliverables Cards List */}
      <div className="space-y-4">
        {filteredMilestones.map((milestone) => {
          const submission = milestone.mySubmission;
          const status = submission?.status || milestone.status || (milestone.completed ? 'ACHIEVED' : 'NOT_STARTED');
          const isAchieved = status === 'ACHIEVED' || milestone.completed;
          const isUnderReview = status === 'SUBMITTED' || status === 'UNDER_REVIEW';
          const isChangesRequested = status === 'REVISION_REQUIRED' || submission?.signOffStatus === 'CHANGES_REQUESTED';

          const badgeVariant = isAchieved
            ? 'achieved'
            : isUnderReview
            ? 'under_review'
            : isChangesRequested
            ? 'error'
            : 'not_started';

          return (
            <Card
              key={milestone.id}
              padding="md"
              className={`transition-all hover:border-purple-200 ${
                isAchieved ? 'border-emerald-200/80 bg-emerald-50/10' : ''
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start space-x-4 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isAchieved
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        : isUnderReview
                        ? 'bg-amber-50 text-amber-600 border border-amber-200'
                        : 'bg-purple-50 text-[#6D28D9] border border-purple-200'
                    }`}
                  >
                    {isAchieved ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Flag className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-[#111827]">
                        {milestone.title}
                      </h3>
                      <Badge variant={badgeVariant} size="sm">
                        {isAchieved
                          ? 'Sign-Off Achieved'
                          : isUnderReview
                          ? 'In Review Queue'
                          : isChangesRequested
                          ? 'Changes Requested'
                          : 'Pending Submission'}
                      </Badge>
                      {submission?.version && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 text-gray-700">
                          {submission.version}
                        </span>
                      )}
                    </div>

                    {milestone.description && (
                      <p className="text-xs text-gray-600 leading-relaxed max-w-3xl">
                        {milestone.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 pt-1">
                      {milestone.dueDate && (
                        <span className="flex items-center">
                          <Calendar className="w-3.5 h-3.5 mr-1 text-gray-400" />
                          Target: {new Date(milestone.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      {(submission?.score !== undefined || milestone.score !== undefined) && (
                        <span className="flex items-center text-emerald-700 font-bold">
                          <Award className="w-3.5 h-3.5 mr-1" />
                          Evaluation Score: {submission?.score ?? milestone.score}/100
                        </span>
                      )}
                      {milestone.module?.title && (
                        <span className="flex items-center text-gray-400">
                          <Layers className="w-3.5 h-3.5 mr-1" />
                          Module: {milestone.module.title}
                        </span>
                      )}
                    </div>

                    {/* Submitted Multi-Evidence Links */}
                    {submission && (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {submission.repoUrl && (
                          <a
                            href={submission.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                          >
                            <Code2 className="w-3 h-3 text-[#6D28D9]" />
                            <span>Repository</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {submission.designUrl && (
                          <a
                            href={submission.designUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors"
                          >
                            <Sparkles className="w-3 h-3 text-[#6D28D9]" />
                            <span>Design Specs</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {submission.fileUrl && (
                          <a
                            href={submission.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors"
                          >
                            <FileText className="w-3 h-3 text-blue-600" />
                            <span>Documentation</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {submission.artifactUrl && (
                          <a
                            href={submission.artifactUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 text-emerald-600" />
                            <span>Live Prototype</span>
                          </a>
                        )}
                      </div>
                    )}

                    {/* Latest Mentor Feedback Banner */}
                    {(submission?.feedback || milestone.feedback) && (
                      <div className="mt-2 text-xs text-gray-700 bg-gray-50/80 p-3 rounded-xl border border-gray-200/80 space-y-1">
                        <span className="font-extrabold text-[#6D28D9] flex items-center space-x-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Mentor Feedback:</span>
                        </span>
                        <p className="leading-relaxed">
                          {submission?.feedback || milestone.feedback}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Action buttons */}
                <div className="flex flex-row md:flex-col items-end gap-2 shrink-0 self-end md:self-auto">
                  {isIntern && (
                    <Button
                      variant={isAchieved ? 'outline' : isChangesRequested ? 'primary' : 'primary'}
                      size="sm"
                      onClick={() => handleOpenSubmitModal(milestone)}
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                    >
                      {isAchieved
                        ? 'Resubmit Update'
                        : isUnderReview
                        ? 'Update Deliverable'
                        : isChangesRequested
                        ? 'Resubmit Revision'
                        : 'Submit Deliverable'}
                    </Button>
                  )}

                  {milestone.reviewHistory && milestone.reviewHistory.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedMilestone(milestone)}
                      leftIcon={<Clock className="w-3.5 h-3.5 text-gray-400" />}
                    >
                      Audit Trail ({milestone.reviewHistory.length})
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* 3. Multi-Evidence Milestone Submission Modal */}
      {submittingMilestone && (
        <Modal
          isOpen={!!submittingMilestone}
          onClose={() => setSubmittingMilestone(null)}
          title={`Submit Deliverable: ${submittingMilestone.title}`}
          size="lg"
          footer={
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => setSubmittingMilestone(null)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                onClick={handleSubmitMilestone}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Transmit Deliverable
              </Button>
            </div>
          }
        >
          <form onSubmit={handleSubmitMilestone} className="space-y-4">
            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {submitError}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100 text-xs text-gray-600 space-y-1">
              <p className="font-bold text-[#6D28D9]">Multi-Evidence Submission Guidelines</p>
              <p>
                Provide live working artifacts matching the rubric criteria. Links are evaluated by
                mentors during scheduled review cycles.
              </p>
            </div>

            <Input
              label="Code Repository URL (GitHub / GitLab)"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/nvixion/interactive-lms-components"
              leftIcon={<Code2 className="w-4 h-4 text-gray-400" />}
              helperText="Pull request or master branch containing production-grade code"
            />

            <Input
              label="Design Specs & Token System URL (Figma)"
              value={designUrl}
              onChange={(e) => setDesignUrl(e.target.value)}
              placeholder="https://figma.com/file/.../Tokens-and-Design-System"
              leftIcon={<Sparkles className="w-4 h-4 text-gray-400" />}
              helperText="Figma design tokens, responsive artboards, or component library file"
            />

            <Input
              label="Live Deployed Prototype / Staging URL"
              value={artifactUrl}
              onChange={(e) => setArtifactUrl(e.target.value)}
              placeholder="https://preview.nvixion.app"
              leftIcon={<ExternalLink className="w-4 h-4 text-gray-400" />}
              helperText="Vercel, Cloudflare, or Netlify staging deploy preview"
            />

            <Input
              label="Technical Architecture Document / Spec File URL"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://docs.nvixion.io/specs/architecture.pdf"
              leftIcon={<FileText className="w-4 h-4 text-gray-400" />}
              helperText="PDF specification, Swagger OpenAPI link, or load test report"
            />

            <Textarea
              label="Submission Notes & Architectural Walkthrough"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Highlight key design decisions, WCAG AA conformance results, and instructions for reviewers..."
            />
          </form>
        </Modal>
      )}

      {/* 4. Audit Trail / Review History Modal */}
      {selectedMilestone && (
        <Modal
          isOpen={!!selectedMilestone}
          onClose={() => setSelectedMilestone(null)}
          title={`Review Audit Trail • ${selectedMilestone.title}`}
          size="md"
        >
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Mentor Evaluation Timeline
            </h4>

            {selectedMilestone.reviewHistory && selectedMilestone.reviewHistory.length > 0 ? (
              <div className="space-y-3">
                {selectedMilestone.reviewHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <div className="flex items-center space-x-2">
                        <span className="text-[#6D28D9]">{item.reviewerName}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-purple-100 text-[#6D28D9]">
                          {item.reviewerRole}
                        </span>
                      </div>
                      <Badge
                        variant={item.signOffStatus === 'APPROVED' ? 'achieved' : 'under_review'}
                        size="sm"
                      >
                        {item.signOffStatus}
                      </Badge>
                    </div>

                    <p className="text-gray-700 leading-relaxed">{item.feedback}</p>

                    <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1 border-t border-gray-100">
                      <span>Score: {item.score}/100</span>
                      <span>{formatRelativeTime(item.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic py-4 text-center">
                No previous review records found.
              </p>
            )}
          </div>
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
              <Clock className="w-5 h-5 text-gray-300 shrink-0" />
            )}
            <span className="leading-snug">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default MilestonesPage;
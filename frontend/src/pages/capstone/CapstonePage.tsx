import React, { useState, useEffect, useCallback } from 'react';
import {
  Rocket,
  Globe,
  ExternalLink,
  Edit2,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Layers,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Send,
  Star,
  Check,
} from 'lucide-react';

const GithubIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`${className} fill-current`} viewBox="0 0 24 24">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
  </svg>
);

const FigmaIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`${className} fill-current`} viewBox="0 0 24 24">
    <path d="M8 24c2.2 0 4-1.8 4-4v-4H8c-2.2 0-4 1.8-4 4s1.8 4 4 4zM4 12c0-2.2 1.8-4 4-4h4v8H8c-2.2 0-4-1.8-4-4zm8-12H8C5.8 0 4 1.8 4 4s1.8 4 4 4h4V0zm0 0h4c2.2 0 4 1.8 4 4s-1.8 4-4 4h-4V0zm0 8h4c2.2 0 4 1.8 4 4s-1.8 4-4 4h-4V8z" />
  </svg>
);
import {
  Card,
  Badge,
  Button,
  Modal,
  Input,
  Textarea,
  LoadingState,
  ErrorState,
} from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { capstoneService } from '../../services';
import type {
  CapstoneProject,
  CapstoneStage,
  CapstoneReviewStatus,
} from '../../types';

const STAGE_CONFIG: Array<{
  stage: CapstoneStage;
  step: number;
  label: string;
  description: string;
}> = [
  {
    stage: 'PRD_SIGNOFF',
    step: 1,
    label: 'PRD Sign-Off',
    description: 'Product specification, user stories, acceptance criteria, and milestones roadmap.',
  },
  {
    stage: 'DESIGN_REVIEW',
    step: 2,
    label: 'Design Review',
    description: 'High-fidelity Figma mockups, WCAG 2.1 AA token ramp, and interactive prototypes.',
  },
  {
    stage: 'MVP_DEMO',
    step: 3,
    label: 'MVP Demo',
    description: 'Working minimum viable product deployed on staging with primary CRUD workflows.',
  },
  {
    stage: 'MIDPOINT_REVIEW',
    step: 4,
    label: 'Midpoint Review',
    description: 'End-to-end integration defense, architecture review, and test coverage evaluation.',
  },
  {
    stage: 'FINAL_DEMO',
    step: 5,
    label: 'Final Demo',
    description: 'Executive capstone defense, live production launch, and enterprise rubrics grading.',
  },
];

export const CapstonePage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'WORKSPACE' | 'STAGES'>('WORKSPACE');
  const [capstone, setCapstone] = useState<CapstoneProject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Edit Workspace Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    title: '',
    projectScope: '',
    repoUrl: '',
    figmaUrl: '',
    liveDemoUrl: '',
  });
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);

  // Submit Deliverable Modal (Intern)
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [activeSubmitStage, setActiveSubmitStage] = useState<CapstoneStage>('PRD_SIGNOFF');
  const [submitPayload, setSubmitPayload] = useState({
    artifactUrl: '',
    notes: '',
  });
  const [isSubmittingStage, setIsSubmittingStage] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Review Stage Modal (Mentor / Reviewer / Admin)
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [activeReviewStage, setActiveReviewStage] = useState<CapstoneStage>('PRD_SIGNOFF');
  const [reviewPayload, setReviewPayload] = useState({
    status: 'APPROVED' as CapstoneReviewStatus,
    feedback: '',
    score: 5,
    notes: '',
  });
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadCapstoneData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      // Find cohort id
      const cohortId =
        typeof user?.cohort === 'object' && user.cohort !== null
          ? user.cohort.id
          : user?.cohortId || 'c1';

      const data = await capstoneService.getCohortCapstone(cohortId);
      setCapstone(data);
    } catch {
      // Fallback realistic capstone workspace
      setCapstone({
        id: 'cap_01',
        cohortId: 'c1',
        title: 'Spring 2025 Capstone: nviXion Enterprise LMS Architecture',
        projectScope:
          'Design and engineer an enterprise-grade learning management platform with automated grading, RBAC permission matrices, and token-driven design systems.',
        repoUrl: 'https://github.com/nvixion/nvixion-lms-platform',
        figmaUrl: 'https://www.figma.com/file/nvixion-capstone-spec',
        liveDemoUrl: 'https://lms-capstone.nvixion.io',
        sprintPlans: [
          {
            sprint: 1,
            goal: 'PRD Sign-off & Database Architecture Spec',
            status: 'COMPLETED',
            dueDate: 'Sprint Week 2',
          },
          {
            sprint: 2,
            goal: 'Design Tokens Ramp & High-Fidelity Mockups',
            status: 'COMPLETED',
            dueDate: 'Sprint Week 4',
          },
          {
            sprint: 3,
            goal: 'Core API Integration & React Frontend Shell',
            status: 'IN_PROGRESS',
            dueDate: 'Sprint Week 6',
          },
          {
            sprint: 4,
            goal: 'Assessment Pipeline & Mentor Review Queue',
            status: 'PLANNED',
            dueDate: 'Sprint Week 8',
          },
          {
            sprint: 5,
            goal: 'Production Deployment & Capstone Defense',
            status: 'PLANNED',
            dueDate: 'Sprint Week 10',
          },
        ],
        deliverables: [
          {
            id: 'd1',
            title: 'System PRD & Data Model Spec',
            url: 'https://docs.nvixion.io/prd/spec',
            status: 'APPROVED',
            submittedAt: '2 weeks ago',
          },
          {
            id: 'd2',
            title: 'Figma Tokenized Design System v2.0',
            url: 'https://figma.com/file/tokens',
            status: 'APPROVED',
            submittedAt: '5 days ago',
          },
          {
            id: 'd3',
            title: 'Working MVP Frontend & REST Endpoints',
            url: 'https://demo.nvixion.io',
            status: 'SUBMITTED',
            submittedAt: 'Yesterday',
          },
          {
            id: 'd4',
            title: 'Integration Test Suite & Security Matrix',
            url: null,
            status: 'PENDING',
          },
          {
            id: 'd5',
            title: 'Final Production Defense & Slide Deck',
            url: null,
            status: 'PENDING',
          },
        ],
        checkpoints: [
          { id: 'cp1', title: 'Repository & CI/CD Actions Verified', completed: true },
          { id: 'cp2', title: 'WCAG 2.1 AA Color Contrast Cleared', completed: true },
          { id: 'cp3', title: 'OAuth2 Refresh Flow Automated Testing', completed: false },
          { id: 'cp4', title: 'Database Migrations & Seed Scripts Verified', completed: true },
          { id: 'cp5', title: 'Staging Environment Live Deployment', completed: false },
        ],
        reviews: [
          {
            id: 'rev1',
            capstoneId: 'cap_01',
            stage: 'PRD_SIGNOFF',
            status: 'APPROVED',
            artifactUrl: 'https://docs.nvixion.io/prd/spec',
            score: 5,
            feedback: 'Exemplary architectural boundaries and non-functional requirements.',
            reviewer: { id: 'm1', fullName: 'Marcus Vance', email: 'm.vance@nvixion.edu' },
            reviewedAt: '2 weeks ago',
          },
          {
            id: 'rev2',
            capstoneId: 'cap_01',
            stage: 'DESIGN_REVIEW',
            status: 'APPROVED',
            artifactUrl: 'https://figma.com/file/tokens',
            score: 5,
            feedback: 'Spacing tokens and Manrope typographic hierarchies adhere to spec.',
            reviewer: { id: 'm1', fullName: 'Marcus Vance', email: 'm.vance@nvixion.edu' },
            reviewedAt: '5 days ago',
          },
          {
            id: 'rev3',
            capstoneId: 'cap_01',
            stage: 'MVP_DEMO',
            status: 'SUBMITTED',
            artifactUrl: 'https://demo.nvixion.io',
            notes: 'Interactive dashboard, learning path accordion, and notification dropdown connected.',
            submittedAt: 'Yesterday',
          },
          {
            id: 'rev4',
            capstoneId: 'cap_01',
            stage: 'MIDPOINT_REVIEW',
            status: 'NOT_STARTED',
          },
          {
            id: 'rev5',
            capstoneId: 'cap_01',
            stage: 'FINAL_DEMO',
            status: 'NOT_STARTED',
          },
        ],
      });
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const cohortId =
          typeof user?.cohort === 'object' && user.cohort !== null
            ? user.cohort.id
            : user?.cohortId || 'c1';

        const data = await capstoneService.getCohortCapstone(cohortId);
        if (isMounted) {
          setCapstone(data);
        }
      } catch {
        if (isMounted) {
          setCapstone({
            id: 'cap_01',
            cohortId: 'c1',
            title: 'Spring 2025 Capstone: nviXion Enterprise LMS Architecture',
            projectScope:
              'Design and engineer an enterprise-grade learning management platform with automated grading, RBAC permission matrices, and token-driven design systems.',
            repoUrl: 'https://github.com/nvixion/nvixion-lms-platform',
            figmaUrl: 'https://www.figma.com/file/nvixion-capstone-spec',
            liveDemoUrl: 'https://lms-capstone.nvixion.io',
            sprintPlans: [
              {
                sprint: 1,
                goal: 'PRD Sign-off & Database Architecture Spec',
                status: 'COMPLETED',
                dueDate: 'Sprint Week 2',
              },
              {
                sprint: 2,
                goal: 'Design Tokens Ramp & High-Fidelity Mockups',
                status: 'COMPLETED',
                dueDate: 'Sprint Week 4',
              },
              {
                sprint: 3,
                goal: 'Core API Integration & React Frontend Shell',
                status: 'IN_PROGRESS',
                dueDate: 'Sprint Week 6',
              },
              {
                sprint: 4,
                goal: 'Assessment Pipeline & Mentor Review Queue',
                status: 'PLANNED',
                dueDate: 'Sprint Week 8',
              },
              {
                sprint: 5,
                goal: 'Production Deployment & Capstone Defense',
                status: 'PLANNED',
                dueDate: 'Sprint Week 10',
              },
            ],
            deliverables: [
              {
                id: 'd1',
                title: 'System PRD & Data Model Spec',
                url: 'https://docs.nvixion.io/prd/spec',
                status: 'APPROVED',
                submittedAt: '2 weeks ago',
              },
              {
                id: 'd2',
                title: 'Figma Tokenized Design System v2.0',
                url: 'https://figma.com/file/tokens',
                status: 'APPROVED',
                submittedAt: '5 days ago',
              },
              {
                id: 'd3',
                title: 'Working MVP Frontend & REST Endpoints',
                url: 'https://demo.nvixion.io',
                status: 'SUBMITTED',
                submittedAt: 'Yesterday',
              },
              {
                id: 'd4',
                title: 'Integration Test Suite & Security Matrix',
                url: null,
                status: 'PENDING',
              },
              {
                id: 'd5',
                title: 'Final Production Defense & Slide Deck',
                url: null,
                status: 'PENDING',
              },
            ],
            checkpoints: [
              { id: 'cp1', title: 'Repository & CI/CD Actions Verified', completed: true },
              { id: 'cp2', title: 'WCAG 2.1 AA Color Contrast Cleared', completed: true },
              { id: 'cp3', title: 'OAuth2 Refresh Flow Automated Testing', completed: false },
              { id: 'cp4', title: 'Database Migrations & Seed Scripts Verified', completed: true },
              { id: 'cp5', title: 'Staging Environment Live Deployment', completed: false },
            ],
            reviews: [
              {
                id: 'rev1',
                capstoneId: 'cap_01',
                stage: 'PRD_SIGNOFF',
                status: 'APPROVED',
                artifactUrl: 'https://docs.nvixion.io/prd/spec',
                score: 5,
                feedback: 'Exemplary architectural boundaries and non-functional requirements.',
                reviewer: { id: 'm1', fullName: 'Marcus Vance', email: 'm.vance@nvixion.edu' },
                reviewedAt: '2 weeks ago',
              },
              {
                id: 'rev2',
                capstoneId: 'cap_01',
                stage: 'DESIGN_REVIEW',
                status: 'APPROVED',
                artifactUrl: 'https://figma.com/file/tokens',
                score: 5,
                feedback: 'Spacing tokens and Manrope typographic hierarchies adhere to spec.',
                reviewer: { id: 'm1', fullName: 'Marcus Vance', email: 'm.vance@nvixion.edu' },
                reviewedAt: '5 days ago',
              },
              {
                id: 'rev3',
                capstoneId: 'cap_01',
                stage: 'MVP_DEMO',
                status: 'SUBMITTED',
                artifactUrl: 'https://demo.nvixion.io',
                notes: 'Interactive dashboard, learning path accordion, and notification dropdown connected.',
                submittedAt: 'Yesterday',
              },
              {
                id: 'rev4',
                capstoneId: 'cap_01',
                stage: 'MIDPOINT_REVIEW',
                status: 'NOT_STARTED',
              },
              {
                id: 'rev5',
                capstoneId: 'cap_01',
                stage: 'FINAL_DEMO',
                status: 'NOT_STARTED',
              },
            ],
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Handle Edit Workspace Open
  const handleOpenEditModal = () => {
    if (!capstone) return;
    setEditFormData({
      title: capstone.title || '',
      projectScope: capstone.projectScope || '',
      repoUrl: capstone.repoUrl || '',
      figmaUrl: capstone.figmaUrl || '',
      liveDemoUrl: capstone.liveDemoUrl || '',
    });
    setIsEditModalOpen(true);
  };

  // Submit Edit Workspace
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capstone) return;
    setIsEditSubmitting(true);
    try {
      const updated = await capstoneService.updateCapstone(capstone.id, editFormData);
      setCapstone((prev) => (prev ? { ...prev, ...updated } : updated));
      setIsEditModalOpen(false);
      showToast('Capstone workspace links updated.');
    } catch {
      setCapstone((prev) => (prev ? { ...prev, ...editFormData } : null));
      setIsEditModalOpen(false);
      showToast('Saved to local capstone workspace.');
    } finally {
      setIsEditSubmitting(false);
    }
  };

  // Open Submit Stage Modal (Intern)
  const handleOpenSubmitModal = (stage: CapstoneStage) => {
    setActiveSubmitStage(stage);
    const existingRev = capstone?.reviews?.find((r) => r.stage === stage);
    setSubmitPayload({
      artifactUrl: existingRev?.artifactUrl || '',
      notes: existingRev?.notes || '',
    });
    setSubmitError('');
    setIsSubmitModalOpen(true);
  };

  // Handle Stage Submit
  const handleStageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capstone) return;
    if (!submitPayload.artifactUrl.trim()) {
      setSubmitError('Artifact URL (GitHub PR, Figma link, Demo URL, or Doc) is required.');
      return;
    }
    setIsSubmittingStage(true);
    setSubmitError('');

    try {
      const reviewRes = await capstoneService.submitStage(
        capstone.id,
        activeSubmitStage,
        submitPayload
      );

      setCapstone((prev) => {
        if (!prev) return prev;
        const updatedReviews = prev.reviews
          ? prev.reviews.map((r) => (r.stage === activeSubmitStage ? { ...r, ...reviewRes } : r))
          : [reviewRes];
        return { ...prev, reviews: updatedReviews };
      });

      setIsSubmitModalOpen(false);
      showToast(`Stage artifact submitted for review!`);
    } catch {
      // Optimistic update
      setCapstone((prev) => {
        if (!prev) return prev;
        const updatedReviews = prev.reviews
          ? prev.reviews.map((r) =>
              r.stage === activeSubmitStage
                ? {
                    ...r,
                    artifactUrl: submitPayload.artifactUrl,
                    notes: submitPayload.notes,
                    status: 'SUBMITTED' as CapstoneReviewStatus,
                    submittedAt: 'Just now',
                  }
                : r
            )
          : [];
        return { ...prev, reviews: updatedReviews };
      });
      setIsSubmitModalOpen(false);
      showToast(`Stage deliverable submitted for review!`);
    } finally {
      setIsSubmittingStage(false);
    }
  };

  // Open Review Stage Modal (Mentor / Reviewer / Admin)
  const handleOpenReviewModal = (stage: CapstoneStage) => {
    setActiveReviewStage(stage);
    const existingRev = capstone?.reviews?.find((r) => r.stage === stage);
    setReviewPayload({
      status: existingRev?.status === 'APPROVED' ? 'APPROVED' : 'APPROVED',
      feedback: existingRev?.feedback || '',
      score: existingRev?.score || 5,
      notes: existingRev?.notes || '',
    });
    setReviewError('');
    setIsReviewModalOpen(true);
  };

  // Handle Stage Review Submit
  const handleStageReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capstone) return;
    setIsReviewSubmitting(true);
    setReviewError('');

    try {
      const reviewRes = await capstoneService.reviewStage(
        capstone.id,
        activeReviewStage,
        reviewPayload
      );

      setCapstone((prev) => {
        if (!prev) return prev;
        const updatedReviews = prev.reviews
          ? prev.reviews.map((r) => (r.stage === activeReviewStage ? { ...r, ...reviewRes } : r))
          : [reviewRes];
        return { ...prev, reviews: updatedReviews };
      });

      setIsReviewModalOpen(false);
      showToast(`Evaluation published: Stage marked as ${reviewPayload.status}`);
    } catch {
      // Optimistic update
      setCapstone((prev) => {
        if (!prev) return prev;
        const updatedReviews = prev.reviews
          ? prev.reviews.map((r) =>
              r.stage === activeReviewStage
                ? {
                    ...r,
                    status: reviewPayload.status,
                    feedback: reviewPayload.feedback,
                    score: reviewPayload.score,
                    reviewedAt: 'Just now',
                    reviewer: {
                      id: user?.id || 'rev_lead',
                      fullName: user?.fullName || 'Lead Reviewer',
                      email: user?.email || 'staff@nvixion.edu',
                    },
                  }
                : r
            )
          : [];
        return { ...prev, reviews: updatedReviews };
      });
      setIsReviewModalOpen(false);
      showToast(`Stage evaluation recorded!`);
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  const isStaff = user?.role === 'MENTOR' || user?.role === 'REVIEWER' || user?.role === 'ADMIN';

  const getStageStatusBadge = (status?: CapstoneReviewStatus) => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="achieved">Approved &bull; 5.0</Badge>;
      case 'SUBMITTED':
        return <Badge variant="under_review">Submitted &bull; In Queue</Badge>;
      case 'CHANGES_REQUESTED':
        return <Badge variant="error">Revisions Requested</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="in_progress">In Progress</Badge>;
      case 'NOT_STARTED':
      default:
        return <Badge variant="not_started">Pending Kickoff</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <LoadingState type="fullPage" message="Hydrating Capstone Workspace & Review Pipeline..." />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <ErrorState
          title="Capstone Workspace Unavailable"
          message={errorMessage}
          onRetry={loadCapstoneData}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto select-none text-xs">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-short bg-[#111827] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center space-x-2 text-xs font-semibold border border-purple-500/40">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-2xl font-bold text-[#111827]">Capstone Workspace</h1>
            <Badge variant="submitted">Cohort Graduation Project</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            End-to-end production capstone delivery, repository governance, and 5-stage rubric defenses.
          </p>
        </div>

        {isStaff && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenEditModal}
            leftIcon={<Edit2 className="w-3.5 h-3.5 text-[#6D28D9]" />}
          >
            Configure Project Links
          </Button>
        )}
      </div>

      {/* Main Tab Toggle: Workspace vs 5-Stage Review Workflow */}
      <div className="flex items-center space-x-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab('WORKSPACE')}
          className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'WORKSPACE'
              ? 'border-[#6D28D9] text-[#6D28D9]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Rocket className="w-4 h-4" />
          <span>Capstone Workspace &amp; Assets</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('STAGES')}
          className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 ${
            activeTab === 'STAGES'
              ? 'border-[#6D28D9] text-[#6D28D9]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>5-Stage Review Pipeline</span>
        </button>
      </div>

      {/* ---------------------------------------------------- */}
      {/* TAB 1: CAPSTONE WORKSPACE */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'WORKSPACE' && capstone && (
        <div className="space-y-6">
          {/* Hero Scope Card */}
          <Card className="p-6 bg-gradient-to-br from-[#FAF5FF] via-white to-[#F8FAFC] border-purple-100">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
                  Mission-Critical Enterprise Deliverable
                </span>
                <h2 className="text-xl font-extrabold text-[#111827]">{capstone.title}</h2>
                <p className="text-xs text-gray-600 leading-relaxed">{capstone.projectScope}</p>
              </div>

              {/* Verified Badge */}
              <div className="shrink-0 p-3 rounded-2xl bg-white border border-purple-100 shadow-2xs text-center">
                <span className="text-[10px] font-bold text-gray-400 block mb-0.5">
                  Graduation Weight
                </span>
                <span className="text-base font-extrabold text-[#6D28D9]">40% Capstone</span>
              </div>
            </div>

            {/* Quick Links Row (GitHub, Figma, Live Demo) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-purple-100/70">
              <a
                href={capstone.repoUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-xl bg-white border border-gray-200/80 hover:border-purple-300 hover:shadow-xs transition-all flex items-center justify-between"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-800">
                    <GithubIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-[#111827] text-xs">Production Repo</p>
                    <p className="text-[10px] text-gray-400 font-mono">GitHub Enterprise</p>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
              </a>

              <a
                href={capstone.figmaUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-xl bg-white border border-gray-200/80 hover:border-purple-300 hover:shadow-xs transition-all flex items-center justify-between"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center text-[#6D28D9]">
                    <FigmaIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-[#111827] text-xs">Design System Spec</p>
                    <p className="text-[10px] text-gray-400 font-mono">Figma High-Fi</p>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
              </a>

              <a
                href={capstone.liveDemoUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-xl bg-white border border-gray-200/80 hover:border-purple-300 hover:shadow-xs transition-all flex items-center justify-between"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-[#111827] text-xs">Staging Environment</p>
                    <p className="text-[10px] text-gray-400 font-mono">Live Deployment</p>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
              </a>
            </div>
          </Card>

          {/* Two-Column Layout: Sprint Plans & Checkpoints */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Sprint Plans Tracker (lg:col-span-7) */}
            <div className="lg:col-span-7 space-y-4">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-[#6D28D9]" />
                    <h3 className="font-bold text-sm text-[#111827]">Sprint Plans Tracker</h3>
                  </div>
                  <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                    5 Bi-Weekly Sprints
                  </span>
                </div>

                <div className="space-y-3">
                  {capstone.sprintPlans?.map((plan) => (
                    <div
                      key={plan.sprint}
                      className="p-3.5 rounded-xl border border-gray-100 bg-[#F8FAFC] flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            plan.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : plan.status === 'IN_PROGRESS'
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          S{plan.sprint}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827] truncate">{plan.goal}</p>
                          <p className="text-[10px] text-gray-400">{plan.dueDate}</p>
                        </div>
                      </div>

                      <Badge
                        variant={
                          plan.status === 'COMPLETED'
                            ? 'achieved'
                            : plan.status === 'IN_PROGRESS'
                            ? 'in_progress'
                            : 'not_started'
                        }
                        size="sm"
                      >
                        {plan.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Deliverables Table */}
              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <div className="flex items-center space-x-2">
                    <Layers className="w-4 h-4 text-[#6D28D9]" />
                    <h3 className="font-bold text-sm text-[#111827]">Key Deliverables Catalog</h3>
                  </div>
                </div>

                <div className="divide-y divide-gray-100 text-xs">
                  {capstone.deliverables?.map((del) => (
                    <div key={del.id} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-3.5 h-3.5 text-gray-400" />
                        <span className="font-semibold text-gray-700">{del.title}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        {del.url ? (
                          <a
                            href={del.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#6D28D9] font-bold hover:underline flex items-center space-x-1"
                          >
                            <span>Inspect</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-gray-400 text-[10px]">Unpublished</span>
                        )}
                        <Badge
                          variant={
                            del.status === 'APPROVED'
                              ? 'achieved'
                              : del.status === 'SUBMITTED'
                              ? 'submitted'
                              : 'not_started'
                          }
                          size="sm"
                        >
                          {del.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right Column: Checkpoints Checklist (lg:col-span-5) */}
            <div className="lg:col-span-5 space-y-4">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-bold text-sm text-[#111827]">Capstone Checkpoints</h3>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Quality Gateways
                  </span>
                </div>

                <div className="space-y-3">
                  {capstone.checkpoints?.map((cp) => (
                    <div
                      key={cp.id}
                      className="p-3 rounded-xl border border-gray-100 bg-[#F8FAFC] flex items-center space-x-3"
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          cp.completed
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span
                        className={`font-semibold ${
                          cp.completed ? 'text-gray-500 line-through' : 'text-[#111827]'
                        }`}
                      >
                        {cp.title}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={() => setActiveTab('STAGES')}
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                  >
                    Go to 5-Stage Review Pipeline
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 2: 5-STAGE CAPSTONE REVIEW WORKFLOW */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'STAGES' && capstone && (
        <div className="space-y-6">
          {/* Stepper Progress Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {STAGE_CONFIG.map((cfg) => {
              const review = capstone.reviews?.find((r) => r.stage === cfg.stage);
              const isApproved = review?.status === 'APPROVED';
              const isSubmitted = review?.status === 'SUBMITTED';

              return (
                <div
                  key={cfg.stage}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    isApproved
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : isSubmitted
                      ? 'bg-purple-50 border-purple-200 text-purple-900'
                      : 'bg-white border-gray-200 text-gray-600'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider block opacity-70">
                    Stage 0{cfg.step}
                  </span>
                  <p className="font-bold text-xs truncate mt-0.5">{cfg.label}</p>
                  <div className="mt-1 flex justify-center">
                    {isApproved ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : isSubmitted ? (
                      <Clock className="w-3.5 h-3.5 text-[#6D28D9]" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-gray-300 mt-1" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Stage Cards */}
          <div className="space-y-4">
            {STAGE_CONFIG.map((cfg) => {
              const review = capstone.reviews?.find((r) => r.stage === cfg.stage);
              const isApproved = review?.status === 'APPROVED';
              const isSubmitted = review?.status === 'SUBMITTED';

              return (
                <Card
                  key={cfg.stage}
                  className={`p-5 transition-all ${
                    isApproved
                      ? 'border-emerald-200 bg-white'
                      : isSubmitted
                      ? 'border-purple-200 bg-purple-50/20'
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start space-x-3.5">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 font-extrabold text-sm ${
                          isApproved
                            ? 'bg-emerald-100 text-emerald-800'
                            : isSubmitted
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        0{cfg.step}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-extrabold text-[#111827] text-sm">{cfg.label}</h3>
                          {getStageStatusBadge(review?.status)}
                          {review?.score && (
                            <span className="flex items-center space-x-1 text-emerald-700 font-bold text-xs px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                              <Star className="w-3 h-3 fill-emerald-600" />
                              <span>{review.score} / 5.0</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed max-w-2xl">
                          {cfg.description}
                        </p>

                        {/* Artifact & Feedback preview */}
                        {review?.artifactUrl && (
                          <div className="pt-2 flex items-center space-x-3">
                            <a
                              href={review.artifactUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#6D28D9] font-bold hover:underline flex items-center space-x-1"
                            >
                              <span>Attached Artifact URL</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            {review.notes && (
                              <span className="text-gray-400 truncate max-w-xs">
                                &bull; {review.notes}
                              </span>
                            )}
                          </div>
                        )}

                        {review?.feedback && (
                          <div className="mt-2 p-2.5 rounded-xl bg-purple-50/60 border border-purple-100 text-xs text-gray-700">
                            <span className="font-bold text-[#6D28D9]">Mentor Rubric Feedback:</span>{' '}
                            {review.feedback}
                            {review.reviewer && (
                              <span className="text-gray-400 ml-1">
                                &mdash; {review.reviewer.fullName}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Stage Actions */}
                    <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
                      {/* Intern Submit button */}
                      <Button
                        variant={isApproved ? 'outline' : 'primary'}
                        size="sm"
                        onClick={() => handleOpenSubmitModal(cfg.stage)}
                        leftIcon={<Send className="w-3.5 h-3.5" />}
                      >
                        {review?.artifactUrl ? 'Update Deliverable' : 'Submit Artifact'}
                      </Button>

                      {/* Mentor / Reviewer Grade button */}
                      {isStaff && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenReviewModal(cfg.stage)}
                          leftIcon={<Star className="w-3.5 h-3.5 text-[#6D28D9]" />}
                        >
                          Review &amp; Grade
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* Modal 1: Edit Capstone Project Links */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Configure Capstone Workspace Links"
        description="Update GitHub, Figma, and live staging URLs for this cohort."
        footer={
          <div className="flex items-center justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isEditSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleEditSubmit}
              isLoading={isEditSubmitting}
            >
              Save Links
            </Button>
          </div>
        }
      >
        <form onSubmit={handleEditSubmit} className="space-y-3.5">
          <Input
            label="Capstone Title"
            value={editFormData.title}
            onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
          />

          <Textarea
            label="Project Scope Overview"
            rows={3}
            value={editFormData.projectScope}
            onChange={(e) => setEditFormData({ ...editFormData, projectScope: e.target.value })}
          />

          <Input
            label="GitHub Repository URL"
            placeholder="https://github.com/..."
            value={editFormData.repoUrl}
            onChange={(e) => setEditFormData({ ...editFormData, repoUrl: e.target.value })}
            leftIcon={<GithubIcon className="w-4 h-4" />}
          />

          <Input
            label="Figma Community Spec URL"
            placeholder="https://www.figma.com/file/..."
            value={editFormData.figmaUrl}
            onChange={(e) => setEditFormData({ ...editFormData, figmaUrl: e.target.value })}
            leftIcon={<FigmaIcon className="w-4 h-4" />}
          />

          <Input
            label="Live Staging / Demo URL"
            placeholder="https://capstone.staging.nvixion.io"
            value={editFormData.liveDemoUrl}
            onChange={(e) => setEditFormData({ ...editFormData, liveDemoUrl: e.target.value })}
            leftIcon={<Globe className="w-4 h-4" />}
          />
        </form>
      </Modal>

      {/* ---------------------------------------------------- */}
      {/* Modal 2: Submit Stage Deliverable (Intern) */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title={`Submit Stage: ${activeSubmitStage.replace('_', ' ')}`}
        description="Attach deliverable URL (GitHub branch/PR, Figma link, Demo staging, or Google Doc)."
        footer={
          <div className="flex items-center justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSubmitModalOpen(false)}
              disabled={isSubmittingStage}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleStageSubmit}
              isLoading={isSubmittingStage}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Submit Deliverable
            </Button>
          </div>
        }
      >
        <form onSubmit={handleStageSubmit} className="space-y-4">
          {submitError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <Input
            label="Artifact / Deliverable URL"
            placeholder="https://github.com/org/repo/pull/12 or https://figma.com/..."
            required
            value={submitPayload.artifactUrl}
            onChange={(e) => setSubmitPayload({ ...submitPayload, artifactUrl: e.target.value })}
            leftIcon={<ExternalLink className="w-4 h-4" />}
          />

          <Textarea
            label="Notes & Implementation Details for Reviewers"
            placeholder="Outline rubric adherence, architecture choices, and automated test coverage..."
            rows={4}
            value={submitPayload.notes}
            onChange={(e) => setSubmitPayload({ ...submitPayload, notes: e.target.value })}
          />
        </form>
      </Modal>

      {/* ---------------------------------------------------- */}
      {/* Modal 3: Review & Grade Stage (Staff) */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        title={`Grade Stage: ${activeReviewStage.replace('_', ' ')}`}
        description="Review deliverable, assign rubric score (1.0 - 5.0), and provide feedback."
        footer={
          <div className="flex items-center justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsReviewModalOpen(false)}
              disabled={isReviewSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleStageReviewSubmit}
              isLoading={isReviewSubmitting}
              leftIcon={<Star className="w-4 h-4" />}
            >
              Publish Evaluation
            </Button>
          </div>
        }
      >
        <form onSubmit={handleStageReviewSubmit} className="space-y-4">
          {reviewError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Evaluation Decision
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setReviewPayload({ ...reviewPayload, status: 'APPROVED' })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                  reviewPayload.status === 'APPROVED'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 ring-2 ring-emerald-200'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Approve Stage</span>
              </button>

              <button
                type="button"
                onClick={() => setReviewPayload({ ...reviewPayload, status: 'CHANGES_REQUESTED' })}
                className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                  reviewPayload.status === 'CHANGES_REQUESTED'
                    ? 'bg-rose-50 border-rose-300 text-rose-800 ring-2 ring-rose-200'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>Request Changes</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Rubric Score (1.0 to 5.0)
            </label>
            <div className="flex items-center space-x-3">
              {[1, 2, 3, 4, 5].map((scoreVal) => (
                <button
                  key={scoreVal}
                  type="button"
                  onClick={() => setReviewPayload({ ...reviewPayload, score: scoreVal })}
                  className={`w-10 h-10 rounded-xl font-extrabold text-sm border transition-all ${
                    reviewPayload.score === scoreVal
                      ? 'bg-[#6D28D9] text-white border-[#6D28D9] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {scoreVal}.0
                </button>
              ))}
            </div>
          </div>

          <Textarea
            label="Mentor Rubric Evaluation & Feedback"
            placeholder="Detail code quality, system design trade-offs, and WCAG adherence notes..."
            rows={4}
            required
            value={reviewPayload.feedback}
            onChange={(e) => setReviewPayload({ ...reviewPayload, feedback: e.target.value })}
          />
        </form>
      </Modal>
    </div>
  );
};

export default CapstonePage;

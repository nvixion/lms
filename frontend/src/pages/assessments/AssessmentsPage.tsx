import React, { useState, useEffect, useCallback } from 'react';
import { assessmentService } from '../../services';
import type {
  Assessment,
  AssessmentAttempt,
  AssessmentQuestion,
  RubricCriterion,
} from '../../types';
import { useAuth } from '../../hooks/useAuth';
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  Modal,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../../components/common';
import {
  HelpCircle,
  FileCheck2,
  Clock,
  Award,
  CheckCircle2,
  Plus,
  Play,
  RotateCcw,
  Send,
  Trash2,
  Check,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/time';

export const AssessmentsPage: React.FC = () => {
  const { user } = useAuth();
  const isMentorOrAdmin = user?.role === 'MENTOR' || user?.role === 'ADMIN';

  // Data states
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'QUIZ' | 'ASSIGNMENT'>('ALL');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'celebrate' | 'info' } | null>(null);

  // Quiz Runner Modal state
  const [activeQuiz, setActiveQuiz] = useState<Assessment | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string[]>>({});
  const [quizTimeLeftSec, setQuizTimeLeftSec] = useState<number>(0);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<AssessmentAttempt | null>(null);

  // Assignment Submission Modal state
  const [activeAssignment, setActiveAssignment] = useState<Assessment | null>(null);
  const [assignmentRepoUrl, setAssignmentRepoUrl] = useState('');
  const [assignmentArtifactUrl, setAssignmentArtifactUrl] = useState('');
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);
  const [assignmentAttempts, setAssignmentAttempts] = useState<AssessmentAttempt[]>([]);
  const [isLoadingAttempts, setIsLoadingAttempts] = useState(false);
  const [assignmentModalError, setAssignmentModalError] = useState('');

  // Assessment Builder Modal state (Mentors & Admins)
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [isSavingAssessment, setIsSavingAssessment] = useState(false);
  const [builderError, setBuilderError] = useState('');
  const [builderTitle, setBuilderTitle] = useState('');
  const [builderDescription, setBuilderDescription] = useState('');
  const [builderType, setBuilderType] = useState<'QUIZ' | 'ASSIGNMENT'>('QUIZ');
  const [builderDuration, setBuilderDuration] = useState('30');
  const [builderDeadline, setBuilderDeadline] = useState('');
  const [builderMaxAttempts, setBuilderMaxAttempts] = useState('3');
  const [builderAllowLate, setBuilderAllowLate] = useState(true);
  const [builderAllowResubmit, setBuilderAllowResubmit] = useState(true);
  const [builderIsPublished, setBuilderIsPublished] = useState(true);
  const [builderRandomizeQuestions, setBuilderRandomizeQuestions] = useState(false);
  const [builderQuestions, setBuilderQuestions] = useState<AssessmentQuestion[]>([
    {
      id: 'q1',
      prompt: '',
      type: 'SINGLE_CHOICE',
      options: ['', ''],
      correctAnswers: [],
      points: 25,
    },
  ]);
  const [builderRubrics, setBuilderRubrics] = useState<RubricCriterion[]>([
    {
      id: 'crit-1',
      name: 'Code Architecture & Correctness',
      description: 'Follows SOLID principles and adheres strictly to specification.',
      maxScore: 50,
    },
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Quiz countdown timer
  useEffect(() => {
    if (!activeQuiz || quizTimeLeftSec <= 0 || quizResult) return;
    const timer = setInterval(() => {
      setQuizTimeLeftSec((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeQuiz, quizTimeLeftSec, quizResult]);

  const loadAssessments = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await assessmentService.listAssessments();
      setAssessments(data);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Failed to load assessments.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const data = await assessmentService.listAssessments();
        if (isMounted) setAssessments(data);
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string; response?: { data?: { message?: string } } };
        setErrorMessage(
          errObj.response?.data?.message || errObj.message || 'Failed to load assessments.'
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

  // Launch Quiz Runner
  const handleStartQuiz = (quiz: Assessment) => {
    let questions = quiz.questions ? [...quiz.questions] : [];
    if (quiz.randomizeQuestions && questions.length > 1) {
      for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]];
      }
    }
    setActiveQuiz({ ...quiz, questions });
    setQuizAnswers({});
    setQuizResult(null);
    setQuizTimeLeftSec((quiz.durationMinutes || 30) * 60);
  };

  // Toggle Quiz question option answer
  const handleSelectQuizOption = (questionId: string, option: string, isSingleChoice: boolean) => {
    setQuizAnswers((prev) => {
      const current = prev[questionId] || [];
      if (isSingleChoice) {
        return { ...prev, [questionId]: [option] };
      }
      if (current.includes(option)) {
        return { ...prev, [questionId]: current.filter((o) => o !== option) };
      }
      return { ...prev, [questionId]: [...current, option] };
    });
  };

  // Submit Quiz Attempt
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setIsSubmittingQuiz(true);

    try {
      const attempt = await assessmentService.submitAssessment(activeQuiz.id, {
        answers: quizAnswers,
      });

      setQuizResult(attempt);
      setToast({
        message: `Quiz completed! Score: ${attempt.score}% (${attempt.pointsEarned ?? attempt.score}/${attempt.totalPoints ?? attempt.maxScore ?? 100} points)`,
        type: 'celebrate',
      });
      // Refresh list to update attempts count
      await loadAssessments();
    } catch {
      setToast({
        message: 'Failed to submit quiz answers. Please try again.',
        type: 'info',
      });
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  // Open Assignment Submission Modal
  const handleOpenAssignmentModal = async (assignment: Assessment) => {
    setActiveAssignment(assignment);
    setAssignmentRepoUrl('');
    setAssignmentArtifactUrl('');
    setAssignmentNotes('');
    setAssignmentModalError('');
    setIsLoadingAttempts(true);

    try {
      const attempts = await assessmentService.getMyAttempts(assignment.id);
      setAssignmentAttempts(attempts);
    } catch {
      setAssignmentAttempts([]);
    } finally {
      setIsLoadingAttempts(false);
    }
  };

  // Submit Assignment
  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;
    if (!assignmentRepoUrl.trim() && !assignmentArtifactUrl.trim()) {
      setAssignmentModalError('Please supply either a Code Repository PR URL or a Live Artifact link.');
      return;
    }

    setIsSubmittingAssignment(true);
    setAssignmentModalError('');

    try {
      const attempt = await assessmentService.submitAssessment(activeAssignment.id, {
        answers: {
          repoUrl: assignmentRepoUrl.trim(),
          artifactUrl: assignmentArtifactUrl.trim(),
          notes: assignmentNotes.trim(),
        },
      });

      setAssignmentAttempts((prev) => [attempt, ...prev]);
      setToast({
        message: 'Assignment submitted successfully! Sent to mentor review queue.',
        type: 'success',
      });
      setActiveAssignment(null);
      await loadAssessments();
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setAssignmentModalError(
        errObj.response?.data?.message || errObj.message || 'Failed to submit assignment.'
      );
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  // Builder: Add / remove questions or rubrics
  const handleAddQuestion = () => {
    setBuilderQuestions((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}`,
        prompt: '',
        type: 'SINGLE_CHOICE',
        options: ['', ''],
        correctAnswers: [],
        points: 25,
      },
    ]);
  };

  const handleAddRubric = () => {
    setBuilderRubrics((prev) => [
      ...prev,
      {
        id: `crit-${prev.length + 1}`,
        name: '',
        description: '',
        maxScore: 25,
      },
    ]);
  };

  const handleSaveAssessmentBuilder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!builderTitle.trim()) {
      setBuilderError('Title cannot be blank.');
      return;
    }

    setIsSavingAssessment(true);
    setBuilderError('');

    try {
      await assessmentService.createAssessment({
        title: builderTitle.trim(),
        description: builderDescription.trim(),
        type: builderType,
        durationMinutes: builderType === 'QUIZ' ? parseInt(builderDuration, 10) || 30 : undefined,
        deadline: builderDeadline ? new Date(builderDeadline).toISOString() : undefined,
        maxAttempts: parseInt(builderMaxAttempts, 10) || 3,
        allowLate: builderAllowLate,
        allowResubmit: builderAllowResubmit,
        randomizeQuestions: builderRandomizeQuestions,
        questions: builderType === 'QUIZ' ? builderQuestions : undefined,
        rubricCriteria: builderType === 'ASSIGNMENT' ? builderRubrics : undefined,
        isPublished: builderIsPublished,
      });

      setToast({
        message: `${builderType === 'QUIZ' ? 'Quiz' : 'Assignment'} published successfully!`,
        type: 'success',
      });

      setIsBuilderOpen(false);
      setBuilderTitle('');
      setBuilderDescription('');
      await loadAssessments();
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setBuilderError(
        errObj.response?.data?.message || errObj.message || 'Failed to create assessment.'
      );
    } finally {
      setIsSavingAssessment(false);
    }
  };

  // Filtered assessments list
  const filteredAssessments = assessments.filter((a) => {
    if (activeFilter === 'QUIZ') return a.type === 'QUIZ';
    if (activeFilter === 'ASSIGNMENT') return a.type === 'ASSIGNMENT';
    return true;
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <LoadingState type="skeletonCard" count={1} />
        <LoadingState type="skeletonList" count={3} />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <ErrorState
          variant="card"
          title="Assessments Unavailable"
          message={errorMessage}
          onRetry={loadAssessments}
        />
      </div>
    );
  }

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-[#111827]">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-[#111827]">Assessments &amp; Technical Quizzes</h1>
            <Badge variant="in_progress" size="sm">
              Live Syllabus
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Validate architectural concepts, algorithms, and system design deliverables against industry rubrics.
          </p>
        </div>

        {isMentorOrAdmin && (
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsBuilderOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Assessment
          </Button>
        )}
      </div>

      {/* 2. Filter Tabs */}
      <div className="flex items-center space-x-2 p-1 bg-gray-100 rounded-xl w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveFilter('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeFilter === 'ALL'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          All Assessments ({assessments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('QUIZ')}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeFilter === 'QUIZ'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Technical Quizzes</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveFilter('ASSIGNMENT')}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeFilter === 'ASSIGNMENT'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>Rubric Assignments</span>
        </button>
      </div>

      {/* 3. Assessments Cards List */}
      {filteredAssessments.length === 0 ? (
        <EmptyState
          title="No Assessments Scheduled"
          description="Assessments and technical quizzes for this sprint cycle will appear here once published by mentors."
          actionLabel="Refresh List"
          onAction={loadAssessments}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAssessments.map((assessment) => {
            const isQuiz = assessment.type === 'QUIZ';
            const attemptsCount = assessment.myAttemptsCount || (assessment.myLatestAttempt ? 1 : 0);
            const maxAttempts = assessment.maxAttempts || 3;
            const canAttempt = attemptsCount < maxAttempts;
            const latestScore = assessment.myLatestAttempt?.score;
            const isPassed = typeof latestScore === 'number' && latestScore >= 70;

            return (
              <Card
                key={assessment.id}
                padding="md"
                className="hover:border-purple-200 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isQuiz
                            ? 'bg-amber-50 text-amber-600 border border-amber-200'
                            : 'bg-purple-50 text-[#6D28D9] border border-purple-200'
                        }`}
                      >
                        {isQuiz ? <HelpCircle className="w-5 h-5" /> : <FileCheck2 className="w-5 h-5" />}
                      </div>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                          {isQuiz ? 'Objective Timed Quiz' : 'Hands-on Assignment'}
                        </span>
                        <h3 className="text-sm font-bold text-[#111827] line-clamp-1">
                          {assessment.title}
                        </h3>
                      </div>
                    </div>

                    <Badge
                      variant={
                        latestScore !== undefined
                          ? isPassed
                            ? 'achieved'
                            : 'error'
                          : 'not_started'
                      }
                      size="sm"
                    >
                      {latestScore !== undefined
                        ? `${latestScore}% Score`
                        : `${attemptsCount}/${maxAttempts} Attempts`}
                    </Badge>
                  </div>

                  <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                    {assessment.description || 'Evaluation deliverable measured against enterprise benchmarks.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-400 font-medium">
                    {isQuiz && (
                      <span className="flex items-center">
                        <Clock className="w-3 h-3 mr-1" />
                        {assessment.durationMinutes || 30} mins
                      </span>
                    )}
                    {assessment.deadline && (
                      <span>
                        Due: {new Date(assessment.deadline).toLocaleDateString()}
                      </span>
                    )}
                    <span>
                      {isQuiz
                        ? `${assessment.questions?.length || 0} Questions`
                        : `${assessment.rubricCriteria?.length || 0} Rubric Criteria`}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] text-gray-500 font-medium">
                    {assessment.myLatestAttempt
                      ? `Latest attempt: ${assessment.myLatestAttempt.status}`
                      : 'Not yet attempted'}
                  </span>

                  {isQuiz ? (
                    <Button
                      variant={latestScore !== undefined ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => handleStartQuiz(assessment)}
                      leftIcon={
                        latestScore !== undefined ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )
                      }
                      disabled={!canAttempt && latestScore !== undefined}
                    >
                      {latestScore !== undefined
                        ? canAttempt
                          ? 'Retake Quiz'
                          : 'Max Attempts Reached'
                        : 'Launch Quiz'}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenAssignmentModal(assessment)}
                      rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    >
                      {assessment.myLatestAttempt ? 'View / Resubmit' : 'Submit Work'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 4. Quiz Runner Modal */}
      {activeQuiz && (
        <Modal
          isOpen={!!activeQuiz}
          onClose={() => {
            if (quizResult || window.confirm('Exit quiz? Any unsubmitted progress will be discarded.')) {
              setActiveQuiz(null);
              setQuizResult(null);
            }
          }}
          title={quizResult ? 'Quiz Completed & Scored' : `Technical Quiz: ${activeQuiz.title}`}
          size="lg"
        >
          <div className="space-y-6">
            {/* If quiz has already been submitted and result is returned */}
            {quizResult ? (
              <div className="space-y-6 py-2 text-center">
                <div
                  className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center shadow-md ${
                    (quizResult.score || 0) >= 70
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-amber-100 text-amber-600'
                  }`}
                >
                  <Award className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-[#111827]">
                    {(quizResult.score || 0) >= 70
                      ? 'Excellent Performance! Quiz Passed'
                      : 'Quiz Completed'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Your answers were objectively evaluated against the master solution rubric.
                  </p>
                </div>

                {/* Score Stats Grid */}
                <div className="grid grid-cols-3 gap-3 p-4 bg-[#F8FAFC] rounded-2xl border border-gray-200">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Total Score</span>
                    <p className="text-xl font-extrabold text-[#6D28D9]">{quizResult.score}%</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Points Earned</span>
                    <p className="text-xl font-extrabold text-[#111827]">
                      {quizResult.pointsEarned ?? quizResult.score} / {quizResult.totalPoints ?? quizResult.maxScore ?? 100}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-gray-400">Evaluation</span>
                    <p className="text-sm font-bold text-emerald-600 mt-1">Verified ✓</p>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    setActiveQuiz(null);
                    setQuizResult(null);
                  }}
                  className="w-full sm:w-auto"
                >
                  Close &amp; Return to Assessments
                </Button>
              </div>
            ) : (
              /* Live Quiz Runner View */
              <div className="space-y-6">
                {/* Timer Header */}
                <div className="flex items-center justify-between p-3.5 bg-gray-900 text-white rounded-xl shadow-xs">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-bold">Time Remaining</span>
                  </div>
                  <span
                    className={`font-mono font-bold text-sm ${
                      quizTimeLeftSec < 300 ? 'text-red-400 animate-pulse' : 'text-purple-300'
                    }`}
                  >
                    {formatTimer(quizTimeLeftSec)}
                  </span>
                </div>

                {/* Questions List */}
                <div className="space-y-6">
                  {activeQuiz.questions?.map((q, qIdx) => {
                    const isTrueFalse = q.type === 'TRUE_FALSE';
                    const isSingle = q.type === 'SINGLE_CHOICE' || isTrueFalse;
                    const selected = quizAnswers[q.id] || [];

                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-xl border border-gray-200 bg-white space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-xs sm:text-sm font-bold text-[#111827]">
                            <span className="text-[#6D28D9] mr-2">Question {qIdx + 1}.</span>
                            {q.prompt}
                          </h4>
                          <div className="flex items-center space-x-1.5 shrink-0">
                            {isTrueFalse && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700">
                                True / False
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-[#6D28D9]">
                              {q.points} pts
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] text-gray-400 italic">
                          {isTrueFalse
                            ? 'Select True or False:'
                            : isSingle
                            ? 'Select one correct answer:'
                            : 'Select all that apply:'}
                        </p>

                        {isTrueFalse ? (
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            {['True', 'False'].map((opt) => {
                              const isChecked = selected.includes(opt);
                              const isTrue = opt === 'True';
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleSelectQuizOption(q.id, opt, true)}
                                  className={`p-4 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-2 cursor-pointer ${
                                    isChecked
                                      ? 'bg-purple-50/80 border-[#6D28D9] ring-2 ring-[#6D28D9] text-[#6D28D9] shadow-xs'
                                      : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50/60 text-gray-700 bg-white'
                                  }`}
                                >
                                  <div
                                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold transition-colors ${
                                      isChecked
                                        ? 'bg-[#6D28D9] text-white shadow-xs'
                                        : isTrue
                                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                        : 'bg-rose-50 text-rose-600 border border-rose-200'
                                    }`}
                                  >
                                    {isTrue ? 'T' : 'F'}
                                  </div>
                                  <span className="font-bold text-sm tracking-wide">{opt}</span>
                                  <span className="text-[10px] text-gray-400">
                                    {isChecked ? '✓ Selected Answer' : 'Click to select'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {q.options.map((opt) => {
                              const isChecked = selected.includes(opt);
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleSelectQuizOption(q.id, opt, isSingle)}
                                  className={`w-full p-3 rounded-lg border text-left text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${
                                    isChecked
                                      ? 'bg-purple-50 border-[#6D28D9] text-[#6D28D9] font-bold ring-1 ring-[#6D28D9]'
                                      : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                                  }`}
                                >
                                  <span>{opt}</span>
                                  {isChecked && <Check className="w-4 h-4 text-[#6D28D9] shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      if (window.confirm('Cancel quiz attempt?')) {
                        setActiveQuiz(null);
                      }
                    }}
                    disabled={isSubmittingQuiz}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    isLoading={isSubmittingQuiz}
                    onClick={handleSubmitQuiz}
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    Submit Quiz Answers
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* 5. Assignment Submission Modal */}
      {activeAssignment && (
        <Modal
          isOpen={!!activeAssignment}
          onClose={() => setActiveAssignment(null)}
          title={`Assignment: ${activeAssignment.title}`}
          size="lg"
        >
          <div className="space-y-6">
            {assignmentModalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {assignmentModalError}
              </div>
            )}

            {/* Assignment instructions & rubric overview */}
            <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 space-y-2 text-xs">
              <span className="font-extrabold uppercase tracking-wider text-[#6D28D9]">
                Deliverable Instructions &amp; Rubric Criteria
              </span>
              <p className="text-gray-700 leading-relaxed">
                {activeAssignment.instructions || activeAssignment.description}
              </p>

              {activeAssignment.rubricCriteria && activeAssignment.rubricCriteria.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <span className="font-bold text-gray-700">Evaluation Criteria:</span>
                  <div className="space-y-1">
                    {activeAssignment.rubricCriteria.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between text-[11px] bg-white p-2 rounded-lg border border-purple-100"
                      >
                        <span className="font-semibold text-gray-800">{c.name}</span>
                        <span className="text-[#6D28D9] font-bold">{c.maxScore} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Previous Attempts History */}
            {assignmentAttempts.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-gray-700">Previous Submissions</span>
                {isLoadingAttempts ? (
                  <LoadingState type="skeletonList" count={1} />
                ) : (
                  <div className="space-y-2">
                    {assignmentAttempts.map((attempt) => (
                      <div
                        key={attempt.id}
                        className="p-3 bg-[#F8FAFC] rounded-xl border border-gray-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-[#111827]">
                              Attempt #{attempt.attemptNumber}
                            </span>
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
                              {attempt.status}
                            </Badge>
                          </div>
                          <span className="text-[10px] text-gray-400">
                            {formatRelativeTime(attempt.submittedAt || attempt.createdAt)}
                          </span>
                          {attempt.mentorFeedback && (
                            <p className="text-[11px] text-gray-600 mt-1">
                              Mentor Feedback: {attempt.mentorFeedback}
                            </p>
                          )}
                        </div>
                        {attempt.score !== undefined && (
                          <span className="text-sm font-extrabold text-[#6D28D9]">
                            {attempt.score}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Submission Form */}
            <form onSubmit={handleSubmitAssignment} className="space-y-4 pt-2">
              <Input
                label="GitHub Pull Request / Branch URL"
                value={assignmentRepoUrl}
                onChange={(e) => setAssignmentRepoUrl(e.target.value)}
                placeholder="https://github.com/nvixion/project/pull/42"
                helperText="Link to the repository PR or branch containing your deliverable implementation"
              />

              <Input
                label="Deployed Prototype / Documentation / Artifact URL"
                value={assignmentArtifactUrl}
                onChange={(e) => setAssignmentArtifactUrl(e.target.value)}
                placeholder="https://design-system.nvixion.dev or Loom demo"
              />

              <Textarea
                label="Implementation Notes & Solution Walkthrough"
                value={assignmentNotes}
                onChange={(e) => setAssignmentNotes(e.target.value)}
                rows={3}
                placeholder="Detail key architectural decisions, test results, and trade-offs..."
              />

              <div className="flex justify-end space-x-3 pt-3">
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setActiveAssignment(null)}
                  disabled={isSubmittingAssignment}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  type="submit"
                  isLoading={isSubmittingAssignment}
                  leftIcon={<Send className="w-4 h-4" />}
                >
                  Submit Assignment for Review
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* 6. Mentor / Admin Assessment Builder Modal */}
      <Modal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        title="Author Technical Assessment / Rubric"
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsBuilderOpen(false)}
              disabled={isSavingAssessment}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={isSavingAssessment}
              onClick={handleSaveAssessmentBuilder}
            >
              Publish Assessment
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveAssessmentBuilder} className="space-y-4">
          {builderError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {builderError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Assessment Type"
              value={builderType}
              onChange={(e) => setBuilderType(e.target.value as 'QUIZ' | 'ASSIGNMENT')}
              options={[
                { value: 'QUIZ', label: 'Objective Timed Quiz' },
                { value: 'ASSIGNMENT', label: 'Rubric-Graded Assignment' },
              ]}
            />
            <Input
              label="Title"
              value={builderTitle}
              onChange={(e) => setBuilderTitle(e.target.value)}
              placeholder="e.g. Distributed Database & ACID Master Quiz"
              required
            />
          </div>

          <Textarea
            label="Description & Instructions"
            value={builderDescription}
            onChange={(e) => setBuilderDescription(e.target.value)}
            rows={2}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {builderType === 'QUIZ' && (
              <Input
                label="Duration (Minutes)"
                type="number"
                value={builderDuration}
                onChange={(e) => setBuilderDuration(e.target.value)}
              />
            )}
            <Input
              label="Deadline (Optional)"
              type="date"
              value={builderDeadline}
              onChange={(e) => setBuilderDeadline(e.target.value)}
            />
            <Input
              label="Max Allowed Attempts"
              type="number"
              min="1"
              max="10"
              value={builderMaxAttempts}
              onChange={(e) => setBuilderMaxAttempts(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center space-x-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={builderAllowLate}
                onChange={(e) => setBuilderAllowLate(e.target.checked)}
                className="w-4 h-4 text-[#6D28D9] rounded"
              />
              <span>Allow Late Submissions</span>
            </label>
            <label className="flex items-center space-x-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={builderAllowResubmit}
                onChange={(e) => setBuilderAllowResubmit(e.target.checked)}
                className="w-4 h-4 text-[#6D28D9] rounded"
              />
              <span>Allow Resubmissions</span>
            </label>
            <label className="flex items-center space-x-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={builderIsPublished}
                onChange={(e) => setBuilderIsPublished(e.target.checked)}
                className="w-4 h-4 text-[#6D28D9] rounded"
              />
              <span>Publish Immediately</span>
            </label>
            <label className="flex items-center space-x-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={builderRandomizeQuestions}
                onChange={(e) => setBuilderRandomizeQuestions(e.target.checked)}
                className="w-4 h-4 text-[#6D28D9] rounded"
              />
              <span>Randomize Question Order</span>
            </label>
          </div>

          {/* Quiz Questions Section */}
          {builderType === 'QUIZ' && (
            <div className="space-y-4 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-[#6D28D9]">
                  Quiz Questions ({builderQuestions.length})
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddQuestion}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Question
                </Button>
              </div>

              {builderQuestions.map((q, qIndex) => (
                <div key={q.id} className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-700">Question {qIndex + 1}</span>
                    {builderQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setBuilderQuestions((prev) => prev.filter((_, idx) => idx !== qIndex))
                        }
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      label="Question Format"
                      value={q.type}
                      onChange={(e) => {
                        const newType = e.target.value as 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
                        setBuilderQuestions((prev) =>
                          prev.map((item, idx) => {
                            if (idx !== qIndex) return item;
                            if (newType === 'TRUE_FALSE') {
                              return {
                                ...item,
                                type: newType,
                                options: ['True', 'False'],
                                correctAnswers: item.correctAnswers?.includes('False') ? ['False'] : ['True'],
                              };
                            }
                            return {
                              ...item,
                              type: newType,
                              options: item.options.length >= 2 ? item.options : ['Option 1', 'Option 2'],
                            };
                          })
                        );
                      }}
                      options={[
                        { value: 'SINGLE_CHOICE', label: 'Single Choice (Radio)' },
                        { value: 'MULTIPLE_CHOICE', label: 'Multiple Choice (Checkboxes)' },
                        { value: 'TRUE_FALSE', label: 'True / False (Binary Choice)' },
                      ]}
                    />
                    <Input
                      label="Points"
                      type="number"
                      min="1"
                      value={String(q.points || 25)}
                      onChange={(e) =>
                        setBuilderQuestions((prev) =>
                          prev.map((item, idx) =>
                            idx === qIndex ? { ...item, points: parseInt(e.target.value, 10) || 25 } : item
                          )
                        )
                      }
                    />
                  </div>

                  <Input
                    label="Question Prompt"
                    value={q.prompt}
                    onChange={(e) =>
                      setBuilderQuestions((prev) =>
                        prev.map((item, idx) =>
                          idx === qIndex ? { ...item, prompt: e.target.value } : item
                        )
                      )
                    }
                    placeholder="e.g. Which HTTP status code indicates rate limiting?"
                  />

                  {q.type === 'TRUE_FALSE' ? (
                    <div className="space-y-2 pt-1">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Correct Answer (Select True or False):
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {['True', 'False'].map((tfVal) => {
                          const isCorrect = (q.correctAnswers || ['True']).includes(tfVal);
                          return (
                            <button
                              key={tfVal}
                              type="button"
                              onClick={() =>
                                setBuilderQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIndex ? { ...item, correctAnswers: [tfVal] } : item
                                  )
                                )
                              }
                              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                                isCorrect
                                  ? 'bg-purple-50 border-[#6D28D9] text-[#6D28D9] ring-1 ring-[#6D28D9]'
                                  : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                              }`}
                            >
                              <span>{tfVal}</span>
                              {isCorrect && <Check className="w-3.5 h-3.5 text-[#6D28D9]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-gray-700 block">
                        Options (Check the box next to correct answer)
                      </label>
                      {q.options.map((opt, optIdx) => {
                        const currentCorrect = q.correctAnswers || [];
                        const isCorrect = currentCorrect.includes(opt);
                        return (
                          <div key={optIdx} className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={isCorrect && opt.trim().length > 0}
                              onChange={(e) => {
                                const newCorrect = e.target.checked
                                  ? [...currentCorrect, opt]
                                  : currentCorrect.filter((a) => a !== opt);
                                setBuilderQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIndex ? { ...item, correctAnswers: newCorrect } : item
                                  )
                                );
                              }}
                              className="w-4 h-4 text-[#6D28D9] rounded"
                            />
                            <Input
                              value={opt}
                              onChange={(e) => {
                                const val = e.target.value;
                                const updatedOptions = [...q.options];
                                updatedOptions[optIdx] = val;
                                setBuilderQuestions((prev) =>
                                  prev.map((item, idx) =>
                                    idx === qIndex ? { ...item, options: updatedOptions } : item
                                  )
                                );
                              }}
                              placeholder={`Option ${optIdx + 1}`}
                            />
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => {
                          const updatedOptions = [...q.options, ''];
                          setBuilderQuestions((prev) =>
                            prev.map((item, idx) =>
                              idx === qIndex ? { ...item, options: updatedOptions } : item
                            )
                          );
                        }}
                        className="text-xs font-bold text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        + Add Option
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Assignment Rubrics Section */}
          {builderType === 'ASSIGNMENT' && (
            <div className="space-y-4 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-[#6D28D9]">
                  Rubric Criteria ({builderRubrics.length})
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddRubric}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Criterion
                </Button>
              </div>

              {builderRubrics.map((crit, cIndex) => (
                <div key={crit.id} className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-700">Criterion {cIndex + 1}</span>
                    {builderRubrics.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setBuilderRubrics((prev) => prev.filter((_, idx) => idx !== cIndex))
                        }
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <Input
                        label="Criterion Name"
                        value={crit.name}
                        onChange={(e) =>
                          setBuilderRubrics((prev) =>
                            prev.map((c, idx) =>
                              idx === cIndex ? { ...c, name: e.target.value } : c
                            )
                          )
                        }
                        placeholder="e.g. Test Coverage & Benchmark Latency"
                      />
                    </div>
                    <Input
                      label="Max Score Points"
                      type="number"
                      value={String(crit.maxScore)}
                      onChange={(e) =>
                        setBuilderRubrics((prev) =>
                          prev.map((c, idx) =>
                            idx === cIndex
                              ? { ...c, maxScore: parseInt(e.target.value, 10) || 10 }
                              : c
                          )
                        )
                      }
                    />
                  </div>

                  <Textarea
                    label="Description / Expected Standard"
                    value={crit.description}
                    onChange={(e) =>
                      setBuilderRubrics((prev) =>
                        prev.map((c, idx) =>
                          idx === cIndex ? { ...c, description: e.target.value } : c
                        )
                      )
                    }
                    rows={2}
                  />
                </div>
              ))}
            </div>
          )}
        </form>
      </Modal>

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

export default AssessmentsPage;
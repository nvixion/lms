import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { learningService } from '../../services';
import type { Lesson, LessonComment } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  Modal,
  ProgressBar,
  LoadingState,
  ErrorState,
} from '../../components/common';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  BookOpen,
  Video,
  Code2,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Layers,
  Sparkles,
  Bookmark,
  BookmarkCheck,
  History,
  MessageSquare,
  Send,
  FileDown,
  Edit3,
  Loader2,
  Calendar,
  Lock,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/time';

const getEmbedUrl = (url: string): { type: 'iframe' | 'video'; embedUrl: string } => {
  if (!url) return { type: 'iframe', embedUrl: '' };

  // YouTube match
  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return { type: 'iframe', embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  // Loom match
  const loomMatch = url.match(/loom\.com\/(?:share|embed)\/([a-f0-9]+)/);
  if (loomMatch && loomMatch[1]) {
    return { type: 'iframe', embedUrl: `https://www.loom.com/embed/${loomMatch[1]}` };
  }

  // Check if direct video file
  if (url.match(/\.(mp4|webm|ogg)$/i)) {
    return { type: 'video', embedUrl: url };
  }

  return { type: 'iframe', embedUrl: url };
};

export const LessonDetailsPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMentorOrAdmin = user?.role === 'MENTOR' || user?.role === 'ADMIN';

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [siblingLessons, setSiblingLessons] = useState<Lesson[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);

  // Comments state
  const [comments, setComments] = useState<LessonComment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  // Version History Modal state
  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);

  // Edit Lesson Modal state (Mentors / Admins)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState<'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ'>('READING');
  const [editDuration, setEditDuration] = useState('20');
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editAttachmentUrl, setEditAttachmentUrl] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editIsPublished, setEditIsPublished] = useState(true);
  const [editError, setEditError] = useState('');

  // Local progress tracking state
  const [isCompleted, setIsCompleted] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'celebrate' | 'info' } | null>(null);
  const [moduleProgress, setModuleProgress] = useState<{
    completedLessons: number;
    totalLessons: number;
    progressPercentage: number;
  }>({ completedLessons: 0, totalLessons: 0, progressPercentage: 0 });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadLesson = useCallback(async () => {
    if (!lessonId) return;
    setIsLoading(true);
    setErrorMessage('');

    try {
      const lessonData = await learningService.getLessonById(lessonId);
      setLesson(lessonData);
      setIsCompleted(!!lessonData.isCompleted || !!lessonData.completed);

      // Populate edit form defaults
      setEditTitle(lessonData.title);
      setEditType((lessonData.type as 'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ') || 'READING');
      setEditDuration(String(lessonData.durationMins || 20));
      setEditVideoUrl(lessonData.videoUrl || '');
      setEditAttachmentUrl(lessonData.attachmentUrl || '');
      setEditContent(lessonData.content || '');
      setEditIsPublished(lessonData.isPublished !== false);

      // Fetch siblings for module navigation
      if (lessonData.moduleId) {
        const siblings = await learningService.getLessons(lessonData.moduleId);
        setSiblingLessons(siblings);

        const total = siblings.length;
        const completed = siblings.filter(
          (l) => l.isCompleted || (l.id === lessonData.id && (lessonData.isCompleted || lessonData.completed))
        ).length;
        const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
        setModuleProgress({
          totalLessons: total,
          completedLessons: completed,
          progressPercentage: pct,
        });
      }
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Failed to load lesson details.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    if (!lessonId) return;
    let isMounted = true;

    const fetchInitial = async () => {
      try {
        const lessonData = await learningService.getLessonById(lessonId);
        if (!isMounted) return;
        setLesson(lessonData);
        setIsCompleted(!!lessonData.isCompleted || !!lessonData.completed);

        setEditTitle(lessonData.title);
        setEditType((lessonData.type as 'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ') || 'READING');
        setEditDuration(String(lessonData.durationMins || 20));
        setEditVideoUrl(lessonData.videoUrl || '');
        setEditAttachmentUrl(lessonData.attachmentUrl || '');
        setEditContent(lessonData.content || '');
        setEditIsPublished(lessonData.isPublished !== false);

        if (lessonData.moduleId) {
          const siblings = await learningService.getLessons(lessonData.moduleId);
          if (!isMounted) return;
          setSiblingLessons(siblings);

          const total = siblings.length;
          const completed = siblings.filter(
            (l) => l.isCompleted || (l.id === lessonData.id && (lessonData.isCompleted || lessonData.completed))
          ).length;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
          setModuleProgress({
            totalLessons: total,
            completedLessons: completed,
            progressPercentage: pct,
          });
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string; response?: { data?: { message?: string } } };
        setErrorMessage(
          errObj.response?.data?.message || errObj.message || 'Failed to load lesson details.'
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, [lessonId]);

  // Load lesson comments
  useEffect(() => {
    if (!lessonId) return;
    let isMounted = true;

    const fetchComments = async () => {
      setIsLoadingComments(true);
      try {
        const commentsData = await learningService.getLessonComments(lessonId);
        if (isMounted) setComments(commentsData);
      } catch {
        if (isMounted) setComments([]);
      } finally {
        if (isMounted) setIsLoadingComments(false);
      }
    };

    void fetchComments();
    return () => {
      isMounted = false;
    };
  }, [lessonId]);

  const isLocked = lesson?.isUnlocked === false;
  const prerequisiteTitle = lesson?.prerequisiteModuleTitle || 'prerequisite module';

  const handleToggleComplete = async () => {
    if (!lessonId || isLocked) {
      if (isLocked) {
        setToast({
          message: 'Locked — Complete prerequisite module first.',
          type: 'info',
        });
      }
      return;
    }
    setIsCompleting(true);
    const targetState = !isCompleted;

    setIsCompleted(targetState);
    if (targetState) {
      setToast({
        message: '✓ Lesson marked as complete! Velocity updated.',
        type: 'success',
      });
    } else {
      setToast({
        message: 'Lesson marked as incomplete.',
        type: 'info',
      });
    }

    try {
      const res = await learningService.completeLesson(lessonId, targetState);
      setIsCompleted(res.isCompleted);

      if (res.moduleProgress) {
        setModuleProgress({
          totalLessons: res.moduleProgress.totalLessons,
          completedLessons: res.moduleProgress.completedLessons,
          progressPercentage: res.moduleProgress.progressPercentage,
        });

        if (res.isCompleted && res.moduleProgress.progressPercentage === 100) {
          setToast({
            message: '🏆 Module Complete! 100% velocity achieved across all lessons.',
            type: 'celebrate',
          });
        }
      }

      setSiblingLessons((prev) =>
        prev.map((l) => (l.id === lessonId ? { ...l, isCompleted: res.isCompleted } : l))
      );
    } catch (err: unknown) {
      setIsCompleted(!targetState);
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setToast({
        message:
          errObj.response?.data?.message ||
          errObj.message ||
          'Failed to synchronize with server. Please try again.',
        type: 'info',
      });
    } finally {
      setIsCompleting(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!lesson) return;
    setIsBookmarking(true);
    const target = !lesson.isBookmarked;

    setLesson((prev) => (prev ? { ...prev, isBookmarked: target } : null));

    try {
      const res = await learningService.toggleBookmark(lesson.id);
      setLesson((prev) => (prev ? { ...prev, isBookmarked: res.bookmarked } : null));
      setToast({
        message: res.bookmarked ? 'Lesson saved to bookmarks.' : 'Bookmark removed.',
        type: 'info',
      });
    } catch {
      setLesson((prev) => (prev ? { ...prev, isBookmarked: !target } : null));
      setToast({
        message: 'Failed to toggle bookmark.',
        type: 'info',
      });
    } finally {
      setIsBookmarking(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonId || !newCommentText.trim()) return;

    setIsPostingComment(true);
    try {
      const createdComment = await learningService.createLessonComment(
        lessonId,
        newCommentText.trim()
      );
      setComments((prev) => [createdComment, ...prev]);
      setNewCommentText('');
      setToast({
        message: 'Comment posted to lesson discussion thread.',
        type: 'success',
      });
    } catch {
      setToast({
        message: 'Failed to post comment. Please try again.',
        type: 'info',
      });
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleSaveEditLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonId || !editTitle.trim()) {
      setEditError('Lesson title cannot be empty.');
      return;
    }

    setIsSavingEdit(true);
    setEditError('');

    try {
      const updated = await learningService.updateLesson(lessonId, {
        title: editTitle.trim(),
        type: editType,
        durationMins: parseInt(editDuration, 10) || 20,
        content: editContent.trim(),
        videoUrl: editVideoUrl.trim() || undefined,
        attachmentUrl: editAttachmentUrl.trim() || undefined,
        isPublished: editIsPublished,
      });

      setLesson(updated);
      setIsEditModalOpen(false);
      setToast({
        message: 'Lesson content and media updated successfully.',
        type: 'success',
      });
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setEditError(
        errObj.response?.data?.message || errObj.message || 'Failed to update lesson.'
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const getLessonTypeIcon = (type: string) => {
    switch (type?.toUpperCase()) {
      case 'VIDEO':
        return <Video className="w-4 h-4 text-blue-500" />;
      case 'EXERCISE':
        return <Code2 className="w-4 h-4 text-emerald-500" />;
      case 'QUIZ':
        return <HelpCircle className="w-4 h-4 text-amber-500" />;
      case 'READING':
      default:
        return <BookOpen className="w-4 h-4 text-[#6D28D9]" />;
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-10 space-y-6">
        <LoadingState type="fullPage" message="Loading lesson materials and test specs..." />
      </div>
    );
  }

  if (errorMessage || !lesson) {
    return (
      <div className="max-w-3xl mx-auto py-10">
        <ErrorState
          variant="card"
          title="Lesson Not Found"
          message={errorMessage || 'The requested lesson could not be located in this curriculum.'}
          onRetry={loadLesson}
        />
      </div>
    );
  }

  // Find previous and next lessons
  const currentIndex = siblingLessons.findIndex((l) => l.id === lesson.id);
  const previousLesson = currentIndex > 0 ? siblingLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < siblingLessons.length - 1
      ? siblingLessons[currentIndex + 1]
      : null;

  const videoMeta = lesson.videoUrl ? getEmbedUrl(lesson.videoUrl) : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-[#111827]">
      {/* 1. Breadcrumbs & Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-100">
        <nav className="flex items-center space-x-2 text-xs font-medium text-gray-500 truncate">
          <Link to="/learning" className="hover:text-[#6D28D9] transition-colors flex items-center">
            <Layers className="w-3.5 h-3.5 mr-1" />
            <span>Learning Path</span>
          </Link>
          <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
          <Link
            to="/learning"
            className="hover:text-[#6D28D9] transition-colors truncate max-w-[200px]"
          >
            {lesson.module?.title || 'Module Overview'}
          </Link>
          <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />
          <span className="text-[#111827] font-semibold truncate max-w-[220px]">
            {lesson.title}
          </span>
        </nav>

        <div className="flex items-center space-x-3 self-start sm:self-auto">
          {/* Version History Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVersionModalOpen(true)}
            leftIcon={<History className="w-3.5 h-3.5 text-gray-500" />}
          >
            <span>v{lesson.version || '1.0'}</span>
          </Button>

          {/* Mentor / Admin Edit Button */}
          {isMentorOrAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(true)}
              leftIcon={<Edit3 className="w-3.5 h-3.5 text-[#6D28D9]" />}
            >
              Edit Lesson
            </Button>
          )}

          <Link
            to="/learning"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-gray-500 hover:text-[#6D28D9] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Modules</span>
          </Link>
        </div>
      </div>

      {/* 2. Lesson Title & Completion Header Card */}
      <Card padding="lg" className="border-gray-200/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-purple-50 text-[#6D28D9] text-xs font-bold border border-purple-100">
                {getLessonTypeIcon(lesson.type)}
                <span className="capitalize">{lesson.type.toLowerCase()}</span>
              </span>
              <span className="inline-flex items-center space-x-1 text-xs text-gray-500 px-2 py-0.5 rounded bg-gray-100 font-medium">
                <Clock className="w-3 h-3 text-gray-400" />
                <span>{lesson.durationMins} mins duration</span>
              </span>
              {isLocked ? (
                <Badge variant="locked" size="sm" dot={false} className="bg-gray-100 text-gray-700 border-gray-300 font-bold">
                  <Lock className="w-3 h-3 mr-1 inline" />
                  <span>Locked — Complete prerequisite module first</span>
                </Badge>
              ) : (
                <Badge variant={isCompleted ? 'achieved' : 'in_progress'} size="sm">
                  {isCompleted ? 'Completed' : 'In Progress'}
                </Badge>
              )}
              {lesson.isPublished === false && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Draft Mode
                </span>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                {lesson.title}
              </h1>

              {/* Bookmark Toggle Icon Button */}
              <button
                type="button"
                disabled={isBookmarking}
                onClick={handleToggleBookmark}
                title={lesson.isBookmarked ? 'Remove Bookmark' : 'Bookmark this Lesson'}
                className={`p-2 rounded-xl border transition-all ${
                  lesson.isBookmarked
                    ? 'bg-purple-50 text-[#6D28D9] border-purple-200'
                    : 'text-gray-400 hover:text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {isBookmarking ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#6D28D9]" />
                ) : lesson.isBookmarked ? (
                  <BookmarkCheck className="w-4 h-4 fill-[#6D28D9]" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Module: <strong className="text-gray-700">{lesson.module?.title || 'Active Track'}</strong>
            </p>
          </div>

          {/* Quick Mark Complete Button */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0">
            {isMentorOrAdmin ? (
              <Badge variant="submitted" size="md">
                Instructor Curriculum View
              </Badge>
            ) : (
              <Button
                variant={isLocked ? 'outline' : isCompleted ? 'secondary' : 'primary'}
                size="md"
                isLoading={isCompleting}
                disabled={isLocked || isCompleting}
                onClick={handleToggleComplete}
                leftIcon={
                  isLocked ? (
                    <Lock className="w-4 h-4 text-gray-400" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  )
                }
                className={
                  isLocked
                    ? 'cursor-not-allowed bg-gray-100 text-gray-400 border-gray-300 hover:bg-gray-100'
                    : isCompleted
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : ''
                }
              >
                {isLocked ? 'Locked (Prerequisite Required)' : isCompleted ? 'Completed ✓' : 'Mark as Completed'}
              </Button>
            )}

            {/* Module progress mini indicator */}
            <div className="w-48 text-right space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-gray-500">
                <span>Module Progress:</span>
                <span className="text-[#6D28D9] font-bold">
                  {moduleProgress.progressPercentage}%
                </span>
              </div>
              <ProgressBar
                value={moduleProgress.progressPercentage}
                color={moduleProgress.progressPercentage === 100 ? 'emerald' : 'purple'}
                size="sm"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Locked Prerequisite Alert Banner */}
      {isLocked && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-amber-950 shadow-2xs">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-900">
                Locked — Complete prerequisite module first
              </h3>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                This lesson is locked until you complete all exercises and milestones in the prerequisite module ({prerequisiteTitle}). Completion toggles and submissions are disabled.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/learning')}
            className="bg-white text-amber-900 border-amber-300 hover:bg-amber-100/60 shrink-0 self-start sm:self-auto"
          >
            Curriculum Roadmap
          </Button>
        </div>
      )}

      {/* Completion Next Action Banner */}
      {isCompleted && nextLesson && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-purple-50 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#111827]">
                Lesson Mastered! Ready for the next topic?
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Up next: <strong className="text-[#6D28D9]">{nextLesson.title}</strong>
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(`/learning/lessons/${nextLesson.id}`)}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Continue to Next Lesson
          </Button>
        </div>
      )}

      {/* 3. Embedded Video Player (if videoUrl is present) */}
      {lesson.videoUrl && videoMeta && (
        <Card padding="none" className="overflow-hidden border-purple-200 shadow-md">
          <div className="p-4 bg-gray-900 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold">
              <Video className="w-4 h-4 text-purple-400" />
              <span>Interactive Video Tutorial &amp; Code Walkthrough</span>
            </div>
            <span className="text-[11px] text-gray-400 font-mono">1080p HD Stream</span>
          </div>

          <div className="aspect-video w-full bg-black flex items-center justify-center">
            {videoMeta.type === 'video' ? (
              <video
                src={videoMeta.embedUrl}
                controls
                className="w-full h-full object-contain"
              >
                <track kind="captions" />
                Your browser does not support embedded video playback.
              </video>
            ) : (
              <iframe
                src={videoMeta.embedUrl}
                title={lesson.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            )}
          </div>
        </Card>
      )}

      {/* 4. Downloadable Resource / PDF Attachment (if attachmentUrl is present) */}
      {lesson.attachmentUrl && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50/80 to-blue-50/60 border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center shrink-0 shadow-xs">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#111827]">Downloadable Lesson Resource &amp; Spec Sheet</p>
              <p className="text-[11px] text-gray-500 font-mono truncate max-w-md mt-0.5">
                {lesson.attachmentUrl}
              </p>
            </div>
          </div>

          <a
            href={lesson.attachmentUrl}
            target="_blank"
            rel="noreferrer"
            download
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white border border-purple-200 text-xs font-bold text-[#6D28D9] hover:bg-purple-50 transition-colors shadow-2xs self-start sm:self-auto shrink-0"
          >
            <FileDown className="w-4 h-4" />
            <span>Download PDF / Starter Kit</span>
          </a>
        </div>
      )}

      {/* 5. Main Lesson Content Area */}
      <Card padding="lg" className="border-gray-200/80 space-y-6">
        <div className="prose prose-sm max-w-none text-gray-800 space-y-4 leading-relaxed">
          <div className="pb-3 border-b border-gray-100 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
              Technical Content &amp; Instructions
            </span>
            <span className="text-xs text-purple-700 font-semibold flex items-center space-x-1">
              <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Production Standard</span>
            </span>
          </div>

          {lesson.content ? (
            <div className="whitespace-pre-line text-xs sm:text-sm text-gray-700 leading-relaxed font-sans">
              {lesson.content}
            </div>
          ) : (
            <div className="space-y-4 text-xs sm:text-sm text-gray-700">
              <p>
                In this lesson, you will work through the architectural principles and implementation
                patterns required for this curriculum deliverable. Review the code guidelines and
                complete the hands-on checkpoints below.
              </p>
              <div className="bg-[#F8FAFC] p-4 rounded-xl border border-gray-200 font-mono text-xs text-gray-800 space-y-1">
                <p className="text-gray-400">&#47;&#47; Checklist &amp; Validation Requirements</p>
                <p className="text-[#6D28D9]">&bull; Adhere strictly to nviXion design tokens</p>
                <p className="text-[#6D28D9]">&bull; Ensure WCAG 2.1 AA accessibility contrast</p>
                <p className="text-[#6D28D9]">&bull; Verify modular separation of concerns</p>
              </div>
            </div>
          )}
        </div>

        {/* External Resource Card (if resourceUrl is present) */}
        {lesson.resourceUrl && (
          <div className="mt-6 p-4 rounded-xl bg-purple-50/50 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
                <ExternalLink className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#111827]">Attached External Reference</p>
                <p className="text-[11px] text-gray-500 font-mono truncate max-w-sm mt-0.5">
                  {lesson.resourceUrl}
                </p>
              </div>
            </div>

            <a
              href={lesson.resourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-[#6D28D9] hover:bg-purple-100 transition-colors shadow-2xs self-start sm:self-auto shrink-0"
            >
              <span>Open External Resource</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </Card>

      {/* 6. Lesson Comments & Peer Discussion Section */}
      <Card padding="lg" className="border-gray-200/80 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-[#6D28D9]" />
            <h3 className="text-sm font-bold text-[#111827]">Lesson Discussion &amp; Mentor Q&amp;A</h3>
          </div>
          <span className="text-xs text-gray-500 font-semibold">
            {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
          </span>
        </div>

        {/* New comment input form */}
        <form onSubmit={handlePostComment} className="space-y-3">
          <Textarea
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            rows={2}
            placeholder="Ask a question about this lesson or share your solution insight with peers and mentors..."
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isPostingComment}
              disabled={!newCommentText.trim()}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Post Comment
            </Button>
          </div>
        </form>

        {/* Comments stream list */}
        {isLoadingComments ? (
          <LoadingState type="skeletonList" count={2} />
        ) : comments.length === 0 ? (
          <p className="text-xs text-gray-400 italic py-4 text-center">
            No questions or comments yet. Be the first intern or mentor to start the discussion!
          </p>
        ) : (
          <div className="space-y-3 pt-2">
            {comments.map((comment) => {
              const authorName = comment.author?.fullName || comment.user?.fullName || 'Cohort Intern';
              const authorRole = comment.author?.role || comment.user?.role;
              const commentText = comment.comment || comment.text || '';

              return (
                <div
                  key={comment.id}
                  className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-[#111827]">
                        {authorName}
                      </span>
                      {authorRole && authorRole !== 'INTERN' && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-purple-100 text-[#6D28D9]">
                          {authorRole}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-gray-400">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed">{commentText}</p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* 7. Bottom Previous / Complete / Next Lesson Navigation Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs">
        <div>
          {previousLesson ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/learning/lessons/${previousLesson.id}`)}
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              <span className="truncate max-w-[140px] sm:max-w-[200px]">
                {previousLesson.title}
              </span>
            </Button>
          ) : (
            <span className="text-xs text-gray-400 font-medium">First lesson in module</span>
          )}
        </div>

        <div>
          {isMentorOrAdmin ? (
            <Badge variant="submitted" size="md">
              Instructor Curriculum View
            </Badge>
          ) : (
            <Button
              variant={isLocked ? 'outline' : isCompleted ? 'secondary' : 'primary'}
              size="md"
              isLoading={isCompleting}
              disabled={isLocked || isCompleting}
              onClick={handleToggleComplete}
              leftIcon={
                isLocked ? (
                  <Lock className="w-4 h-4 text-gray-400" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )
              }
              className={
                isLocked
                  ? 'cursor-not-allowed bg-gray-100 text-gray-400 border-gray-300'
                  : ''
              }
            >
              {isLocked ? 'Locked (Prerequisite Required)' : isCompleted ? 'Completed ✓' : 'Mark Lesson Complete'}
            </Button>
          )}
        </div>

        <div>
          {nextLesson ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/learning/lessons/${nextLesson.id}`)}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              <span className="truncate max-w-[140px] sm:max-w-[200px]">{nextLesson.title}</span>
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/learning')}
              rightIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
            >
              Module Finished &bull; Back
            </Button>
          )}
        </div>
      </div>

      {/* 8. Version History Modal */}
      <Modal
        isOpen={isVersionModalOpen}
        onClose={() => setIsVersionModalOpen(false)}
        title={`Version History • ${lesson.title}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#6D28D9]">Current Live Version</span>
              <p className="text-sm font-extrabold text-[#111827]">Version {lesson.version || '1.0'}</p>
            </div>
            <Badge variant="achieved" size="sm">
              Production
            </Badge>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Revision Log &amp; Changes
            </h4>

            {lesson.versionHistory && lesson.versionHistory.length > 0 ? (
              lesson.versionHistory.map((vh) => (
                <div
                  key={vh.version}
                  className="p-3 rounded-xl border border-gray-200 bg-white space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-[#6D28D9]">Version {vh.version}</span>
                    <span className="text-gray-400 font-normal">
                      {vh.timestamp || vh.updatedAt
                        ? formatRelativeTime(vh.timestamp || vh.updatedAt!)
                        : 'Earlier'}
                    </span>
                  </div>
                  <p className="text-gray-600">
                    {vh.changesSummary || vh.notes || 'Updated lesson instructions and examples.'}
                  </p>
                  {vh.author && (
                    <p className="text-[10px] text-gray-400">Updated by: {vh.author}</p>
                  )}
                </div>
              ))
            ) : (
              <div className="p-3 rounded-xl border border-gray-200 bg-white space-y-1 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[#6D28D9]">Version 1.0 (Initial Draft)</span>
                  <span className="text-gray-400 font-normal flex items-center">
                    <Calendar className="w-3 h-3 mr-1" />
                    Sprint Seed
                  </span>
                </div>
                <p className="text-gray-600">
                  Initial lesson created and approved for curriculum syllabus.
                </p>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* 9. Mentor / Admin Edit Lesson Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Lesson Specifications"
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isSavingEdit}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={isSavingEdit}
              onClick={handleSaveEditLesson}
            >
              Save Changes
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveEditLesson} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {editError}
            </div>
          )}

          <Input
            label="Lesson Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Lesson Type"
              value={editType}
              onChange={(e) =>
                setEditType(e.target.value as 'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ')
              }
              options={[
                { value: 'READING', label: 'Reading Material' },
                { value: 'VIDEO', label: 'Video Lecture' },
                { value: 'EXERCISE', label: 'Technical Hands-on Lab' },
                { value: 'QUIZ', label: 'Quiz Assessment' },
              ]}
            />

            <Input
              label="Duration (Minutes)"
              type="number"
              min="5"
              max="240"
              value={editDuration}
              onChange={(e) => setEditDuration(e.target.value)}
            />
          </div>

          <Input
            label="Video Stream URL"
            value={editVideoUrl}
            onChange={(e) => setEditVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or Loom embed"
          />

          <Input
            label="Downloadable Attachment / Resource URL"
            value={editAttachmentUrl}
            onChange={(e) => setEditAttachmentUrl(e.target.value)}
            placeholder="https://nvixion.io/docs/spec.pdf"
          />

          <Textarea
            label="Technical Instructions / Content"
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={6}
          />

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="editPublishCheckbox"
              checked={editIsPublished}
              onChange={(e) => setEditIsPublished(e.target.checked)}
              className="w-4 h-4 text-[#6D28D9] rounded border-gray-300 focus:ring-[#6D28D9]"
            />
            <label htmlFor="editPublishCheckbox" className="text-xs font-semibold text-gray-700 cursor-pointer">
              Published to enrolled cohort interns
            </label>
          </div>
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

export default LessonDetailsPage;
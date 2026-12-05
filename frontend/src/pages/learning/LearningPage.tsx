import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { learningService } from '../../services';
import type { LearningPath, ProgressOverview, Module, Lesson } from '../../types';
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
  EmptyState,
  ErrorState,
} from '../../components/common';
import {
  BookOpen,
  Video,
  Code2,
  HelpCircle,
  Play,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  ArrowRight,
  Layers,
  Sparkles,
  Loader2,
  Search,
  Bookmark,
  BookmarkCheck,
  Plus,
  History,
  BookMarked,
  Lock,
} from 'lucide-react';

export const LearningPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMentorOrAdmin = user?.role === 'MENTOR' || user?.role === 'ADMIN';

  // Data states
  const [learningPaths, setLearningPaths] = useState<LearningPath[]>([]);
  const [selectedPathIndex, setSelectedPathIndex] = useState(0);
  const [progress, setProgress] = useState<ProgressOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [togglingLessonId, setTogglingLessonId] = useState<string | null>(null);
  const [bookmarkingId, setBookmarkingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'celebrate' | 'info' } | null>(null);

  // Tabs: 'roadmap' | 'bookmarks'
  const [activeTab, setActiveTab] = useState<'roadmap' | 'bookmarks'>('roadmap');

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Lesson[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Bookmarks & Activity state
  const [bookmarkedLessons, setBookmarkedLessons] = useState<Lesson[]>([]);
  const [isLoadingBookmarks, setIsLoadingBookmarks] = useState(false);

  // Create Lesson modal state (for Mentors & Admins)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingLesson, setIsCreatingLesson] = useState(false);
  const [newLessonModuleId, setNewLessonModuleId] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonType, setNewLessonType] = useState<'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ'>('READING');
  const [newLessonDuration, setNewLessonDuration] = useState('20');
  const [newLessonVideoUrl, setNewLessonVideoUrl] = useState('');
  const [newLessonAttachmentUrl, setNewLessonAttachmentUrl] = useState('');
  const [newLessonContent, setNewLessonContent] = useState('');
  const [newLessonIsPublished, setNewLessonIsPublished] = useState(true);
  const [createModalError, setCreateModalError] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [pathsRes, progressRes] = await Promise.all([
        learningService.getLearningPaths(),
        learningService.getMyProgress().catch(() => null),
      ]);

      const safePaths = Array.isArray(pathsRes) ? pathsRes : [];
      setLearningPaths(safePaths);
      setProgress(progressRes);

      // Auto-expand active module
      const firstPathModules = Array.isArray(safePaths[0]?.modules) ? safePaths[0].modules : [];
      const progressModules = Array.isArray(progressRes?.modules) ? progressRes.modules : [];
      if (firstPathModules.length > 0) {
        const firstActive = firstPathModules.find((m) => !m.isCompleted) || firstPathModules[0];
        if (firstActive) {
          setExpandedModules({ [firstActive.id]: true });
        }
      } else if (progressModules.length > 0) {
        const firstActive = progressModules.find((m) => !m.isCompleted) || progressModules[0];
        if (firstActive) {
          setExpandedModules({ [firstActive.id]: true });
        }
      }
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setErrorMessage(
        errObj.response?.data?.message || errObj.message || 'Failed to load curriculum learning path.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const [pathsRes, progressRes] = await Promise.all([
          learningService.getLearningPaths(),
          learningService.getMyProgress().catch(() => null),
        ]);
        if (!isMounted) return;
        const safePaths = Array.isArray(pathsRes) ? pathsRes : [];
        setLearningPaths(safePaths);
        setProgress(progressRes);

        const firstPathModules = Array.isArray(safePaths[0]?.modules) ? safePaths[0].modules : [];
        const progressModules = Array.isArray(progressRes?.modules) ? progressRes.modules : [];
        if (firstPathModules.length > 0) {
          const firstActive = firstPathModules.find((m) => !m.isCompleted) || firstPathModules[0];
          if (firstActive) {
            setExpandedModules({ [firstActive.id]: true });
          }
        } else if (progressModules.length > 0) {
          const firstActive = progressModules.find((m) => !m.isCompleted) || progressModules[0];
          if (firstActive) {
            setExpandedModules({ [firstActive.id]: true });
          }
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string; response?: { data?: { message?: string } } };
        setErrorMessage(
          errObj.response?.data?.message || errObj.message || 'Failed to load curriculum learning path.'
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

  // Fetch bookmarks when switching to bookmarks tab
  useEffect(() => {
    if (activeTab === 'bookmarks') {
      let isMounted = true;
      const fetchBookmarks = async () => {
        setIsLoadingBookmarks(true);
        try {
          const res = await learningService.getBookmarksMe();
          if (isMounted) setBookmarkedLessons(Array.isArray(res) ? res : []);
        } catch {
          // If fallback fails, empty list
          if (isMounted) setBookmarkedLessons([]);
        } finally {
          if (isMounted) setIsLoadingBookmarks(false);
        }
      };
      void fetchBookmarks();
      return () => {
        isMounted = false;
      };
    }
  }, [activeTab]);

  // Handle Search Input Debounce
  useEffect(() => {
    let isMounted = true;
    const delayTimer = setTimeout(async () => {
      const query = searchQuery.trim();
      if (!query) {
        if (isMounted) {
          setSearchResults([]);
          setIsSearching(false);
        }
        return;
      }

      if (isMounted) setIsSearching(true);
      try {
        const results = await learningService.searchLessons(query);
        if (isMounted) {
          setSearchResults(Array.isArray(results) ? results : []);
        }
      } catch {
        if (isMounted) setSearchResults([]);
      } finally {
        if (isMounted) setIsSearching(false);
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(delayTimer);
    };
  }, [searchQuery]);

  const toggleModuleExpand = (moduleId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const handleToggleLessonComplete = async (lesson: Lesson, e: React.MouseEvent, isLocked?: boolean) => {
    e.stopPropagation();
    if (isLocked || lesson.isUnlocked === false) {
      setToast({
        message: 'Locked — Complete prerequisite module first to unlock lesson completion.',
        type: 'info',
      });
      return;
    }
    setTogglingLessonId(lesson.id);
    const targetState = !lesson.isCompleted;

    // Optimistically update local learning paths state immediately
    setLearningPaths((prevPaths) =>
      prevPaths.map((lp) => ({
        ...lp,
        modules: lp.modules?.map((mod) => {
          if (mod.id !== lesson.moduleId) return mod;
          const updatedLessons = mod.lessons?.map((l) =>
            l.id === lesson.id ? { ...l, isCompleted: targetState, completed: targetState } : l
          );
          const total = updatedLessons?.length || 0;
          const completed = updatedLessons?.filter((l) => l.isCompleted).length || 0;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
          const isModDone = total > 0 && completed === total;

          if (targetState && isModDone) {
            setToast({
              message: `🏆 Outstanding! Module "${mod.title}" is now 100% complete!`,
              type: 'celebrate',
            });
          } else if (targetState) {
            setToast({
              message: `✓ Lesson "${lesson.title}" marked as complete! Velocity updated.`,
              type: 'success',
            });
          } else {
            setToast({
              message: `Lesson "${lesson.title}" marked as incomplete.`,
              type: 'info',
            });
          }

          return {
            ...mod,
            lessons: updatedLessons,
            completedLessons: completed,
            progressPercentage: pct,
            isCompleted: isModDone,
          };
        }),
      }))
    );

    try {
      await learningService.completeLesson(lesson.id, targetState);
      const updatedProgress = await learningService.getMyProgress().catch(() => null);
      if (updatedProgress) {
        setProgress(updatedProgress);
      }
    } catch (err: unknown) {
      // Revert optimistic update on failure
      setLearningPaths((prevPaths) =>
        (Array.isArray(prevPaths) ? prevPaths : []).map((lp) => ({
          ...lp,
          modules: (Array.isArray(lp.modules) ? lp.modules : []).map((mod) => {
            if (mod.id !== lesson.moduleId) return mod;
            const revertedLessons = (Array.isArray(mod.lessons) ? mod.lessons : []).map((l) =>
              l.id === lesson.id ? { ...l, isCompleted: !targetState, completed: !targetState } : l
            );
            const total = revertedLessons.length;
            const completed = revertedLessons.filter((l) => l.isCompleted).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            return {
              ...mod,
              lessons: revertedLessons,
              completedLessons: completed,
              progressPercentage: pct,
              isCompleted: total > 0 && completed === total,
            };
          }),
        }))
      );
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setToast({
        message:
          errObj.response?.data?.message ||
          errObj.message ||
          'Network synchronization error. Please try again.',
        type: 'info',
      });
    } finally {
      setTogglingLessonId(null);
    }
  };

  const handleToggleBookmark = async (lesson: Lesson, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarkingId(lesson.id);
    const currentlyBookmarked = !!lesson.isBookmarked;

    // Optimistic toggle in local state
    const updateBookmarkInModules = (lessonsList?: Lesson[]) =>
      lessonsList?.map((l) => (l.id === lesson.id ? { ...l, isBookmarked: !currentlyBookmarked } : l));

    setLearningPaths((prev) =>
      prev.map((lp) => ({
        ...lp,
        modules: lp.modules?.map((m) => ({
          ...m,
          lessons: updateBookmarkInModules(m.lessons),
        })),
      }))
    );

    if (currentlyBookmarked) {
      setBookmarkedLessons((prev) => prev.filter((b) => b.id !== lesson.id));
    } else {
      setBookmarkedLessons((prev) => [...prev, { ...lesson, isBookmarked: true }]);
    }

    try {
      const res = await learningService.toggleBookmark(lesson.id);
      setToast({
        message: res.bookmarked
          ? `Saved "${lesson.title}" to your Bookmarks.`
          : `Removed "${lesson.title}" from your Bookmarks.`,
        type: 'info',
      });
    } catch {
      // Revert on error
      setLearningPaths((prev) =>
        prev.map((lp) => ({
          ...lp,
          modules: lp.modules?.map((m) => ({
            ...m,
            lessons: m.lessons?.map((l) =>
              l.id === lesson.id ? { ...l, isBookmarked: currentlyBookmarked } : l
            ),
          })),
        }))
      );
      setToast({
        message: 'Failed to update bookmark status.',
        type: 'info',
      });
    } finally {
      setBookmarkingId(null);
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLessonModuleId || !newLessonTitle.trim()) {
      setCreateModalError('Please select a module and specify a lesson title.');
      return;
    }

    setIsCreatingLesson(true);
    setCreateModalError('');
    try {
      await learningService.createLesson({
        moduleId: newLessonModuleId,
        title: newLessonTitle.trim(),
        type: newLessonType,
        durationMins: parseInt(newLessonDuration, 10) || 20,
        content: newLessonContent.trim(),
        videoUrl: newLessonVideoUrl.trim() || undefined,
        attachmentUrl: newLessonAttachmentUrl.trim() || undefined,
        isPublished: newLessonIsPublished,
      });

      setToast({
        message: `Lesson "${newLessonTitle.trim()}" created successfully!`,
        type: 'success',
      });

      setIsCreateModalOpen(false);
      setNewLessonTitle('');
      setNewLessonContent('');
      setNewLessonVideoUrl('');
      setNewLessonAttachmentUrl('');
      setNewLessonDuration('20');

      // Refresh curriculum
      await loadData();
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setCreateModalError(
        errObj.response?.data?.message || errObj.message || 'Failed to create new lesson.'
      );
    } finally {
      setIsCreatingLesson(false);
    }
  };

  const getLessonTypeIcon = (type: string) => {
    switch (type.toUpperCase()) {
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
      <div className="space-y-6 max-w-6xl mx-auto">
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
          title="Curriculum Unavailable"
          message={errorMessage}
          onRetry={loadData}
        />
      </div>
    );
  }

  const safePaths = Array.isArray(learningPaths) ? learningPaths : [];
  const userTrackId =
    user?.trackId || (typeof user?.track === 'object' ? user.track?.id : undefined);
  const userTrackName =
    typeof user?.track === 'object'
      ? user.track?.name
      : typeof user?.track === 'string'
      ? user.track
      : undefined;
  const isTrackScopedUser =
    (user?.role === 'INTERN' || user?.role === 'MENTOR') &&
    Boolean(userTrackId || userTrackName);

  const scopedPaths = isTrackScopedUser
    ? safePaths.filter((p) => {
        if (userTrackId && p.trackId === userTrackId) return true;
        if (userTrackName && p.track?.name === userTrackName) return true;
        return false;
      })
    : safePaths;

  const activePathIndex = selectedPathIndex < scopedPaths.length ? selectedPathIndex : 0;
  const primaryPath: LearningPath | undefined = scopedPaths[activePathIndex];
  const primaryPathModules = Array.isArray(primaryPath?.modules) ? primaryPath.modules : [];
  const progressModules = Array.isArray(progress?.modules) ? progress.modules : [];
  const allModules: Module[] =
    primaryPathModules.length > 0 ? primaryPathModules : progressModules;

  const getTrackTabLabel = (path: LearningPath, index: number): string => {
    const trackName = path.track?.name;
    if (trackName === 'UI_UX') return 'UI/UX Design';
    if (trackName === 'FRONTEND') return 'Frontend';
    if (trackName === 'BACKEND') return 'Backend';
    return path.track?.displayName || path.title || `Track ${index + 1}`;
  };

  if (allModules.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8">
        <EmptyState
          title="No Learning Paths Assigned Yet"
          description="Your track curriculum or cohort modules are currently being prepared by the principal mentors. Check back shortly or view your cohort guidelines."
          actionLabel="Refresh Curriculum"
          onAction={loadData}
        />
      </div>
    );
  }

  // Calculate overall stats from progress or primary path
  const overallPercentage =
    progress?.progressPercentage !== undefined
      ? progress.progressPercentage
      : primaryPath?.progressPercentage || 0;

  const totalLessonsCount =
    progress?.totalLessons !== undefined ? progress.totalLessons : primaryPath?.totalLessons || 0;
  const completedLessonsCount =
    progress?.completedLessons !== undefined
      ? progress.completedLessons
      : primaryPath?.completedLessons || 0;

  const totalModulesCount = allModules.length;
  const completedModulesCount = allModules.filter((m) => m.isCompleted).length;

  const nextLessonId =
    progress?.nextLesson?.id ||
    primaryPath?.nextLesson?.id ||
    allModules[0]?.lessons?.[0]?.id;

  return (
    <div className="space-y-8 max-w-6xl mx-auto text-[#111827]">
      {/* Multi-Track Switcher Tabs (Admins or users without an assigned track) */}
      {scopedPaths.length > 1 && (user?.role === 'ADMIN' || !userTrackId) && (
        <div className="flex items-center space-x-2 p-1.5 bg-gray-100/90 rounded-2xl border border-gray-200/80 w-fit max-w-full overflow-x-auto">
          {scopedPaths.map((path, idx) => (
            <button
              key={path.id || idx}
              type="button"
              onClick={() => {
                setSelectedPathIndex(idx);
                const targetModules = Array.isArray(path.modules) ? path.modules : [];
                const firstActive = targetModules.find((m) => !m.isCompleted) || targetModules[0];
                if (firstActive) {
                  setExpandedModules({ [firstActive.id]: true });
                } else {
                  setExpandedModules({});
                }
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activePathIndex === idx
                  ? 'bg-[#6D28D9] text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
              }`}
            >
              {getTrackTabLabel(path, idx)}
            </button>
          ))}
        </div>
      )}

      {/* 1. Hero Progress Summary Card */}
      <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#5B21B6] text-white shadow-md overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-full bg-white/5 transform skew-x-12 pointer-events-none" />
        <div className="absolute -right-12 -bottom-12 w-56 h-56 bg-purple-400/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-extrabold uppercase tracking-wider text-purple-100 border border-white/20">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {primaryPath?.track?.displayName ||
                    progress?.track?.name ||
                    'Professional Fellowship Curriculum'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {primaryPath?.title || 'Interactive Systems-Grade Learning Path'}
              </h1>
              <p className="text-xs sm:text-sm text-purple-100/90 max-w-2xl leading-relaxed">
                {primaryPath?.description ||
                  'Structured sprint deliverables, technical labs, and architectural reviews designed for enterprise engineering mastery.'}
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              {isMentorOrAdmin && (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setNewLessonModuleId(allModules[0]?.id || '');
                    setIsCreateModalOpen(true);
                  }}
                  className="!text-white bg-white/15 hover:bg-white/25 border border-white/30 backdrop-blur-xs shadow-sm"
                  leftIcon={<Plus className="w-3.5 h-3.5 text-white" />}
                >
                  Create Lesson
                </Button>
              )}
              {nextLessonId && (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => navigate(`/learning/lessons/${nextLessonId}`)}
                  className="bg-white text-[#6D28D9] border-white hover:bg-gray-50 shadow-sm"
                  leftIcon={<Play className="w-3.5 h-3.5 fill-[#6D28D9]" />}
                >
                  Resume Next Lesson
                </Button>
              )}
            </div>
          </div>

          {/* Progress Bar & Counters */}
          <div className="pt-4 border-t border-white/15 space-y-3">
            <div className="flex flex-wrap items-center justify-between text-xs font-semibold text-purple-100 gap-2">
              <span className="flex items-center space-x-2">
                <span>Overall Track Mastery:</span>
                <span className="text-white font-extrabold text-sm">{overallPercentage}%</span>
              </span>
              <div className="flex items-center space-x-4 text-purple-200">
                <span>
                  <strong className="text-white">{completedModulesCount}</strong> of {totalModulesCount}{' '}
                  Modules
                </span>
                <span>&bull;</span>
                <span>
                  <strong className="text-white">{completedLessonsCount}</strong> of {totalLessonsCount}{' '}
                  Lessons Completed
                </span>
              </div>
            </div>

            <ProgressBar
              value={overallPercentage}
              color="emerald"
              size="md"
              className="bg-white/20"
            />
          </div>
        </div>
      </div>

      {/* 2. Search & Filter Bar + Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Navigation Tabs */}
        <div className="flex items-center space-x-1.5 p-1 bg-gray-100/80 rounded-xl border border-gray-200/80 w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'roadmap'
                ? 'bg-white text-[#6D28D9] shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Curriculum Roadmap</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bookmarks')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'bookmarks'
                ? 'bg-white text-[#6D28D9] shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>Bookmarked Lessons &amp; Activity</span>
          </button>
        </div>

        {/* Real-time Lesson Search Bar */}
        <div className="relative w-full sm:w-80">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search lessons, topics, labs..."
            leftIcon={<Search className="w-4 h-4 text-gray-400" />}
            rightIcon={
              isSearching ? (
                <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin" />
              ) : undefined
            }
          />
        </div>
      </div>

      {/* 3. Search Results Overlay (if search active) */}
      {searchQuery.trim().length > 0 && (
        <Card padding="md" className="border-purple-200 bg-purple-50/20 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center space-x-1.5">
              <Search className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Search Results for &ldquo;{searchQuery}&rdquo;</span>
            </h3>
            <span className="text-xs text-purple-700 font-semibold">
              {searchResults.length} {searchResults.length === 1 ? 'match' : 'matches'} found
            </span>
          </div>

          {searchResults.length === 0 && !isSearching && (
            <p className="text-xs text-gray-500 py-3 text-center">
              No lessons match your search criteria. Try a different topic or keyword.
            </p>
          )}

          <div className="space-y-2">
            {searchResults.map((result) => (
              <div
                key={result.id}
                onClick={() => navigate(`/learning/lessons/${result.id}`)}
                className="p-3 bg-white rounded-xl border border-purple-100 hover:border-purple-300 flex items-center justify-between cursor-pointer transition-colors shadow-2xs"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#6D28D9] flex items-center justify-center shrink-0">
                    {getLessonTypeIcon(result.type)}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-[#111827] truncate">
                      {result.title}
                    </h4>
                    <p className="text-[11px] text-gray-400">
                      {result.module?.title ? `${result.module.title} • ` : ''}
                      {result.durationMins || 20} mins
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  {result.isUnlocked === false ? (
                    <Badge variant="locked" size="sm" dot={false}>
                      <Lock className="w-2.5 h-2.5 mr-1 inline" />
                      <span>Locked — Complete prerequisite module first</span>
                    </Badge>
                  ) : (
                    <Badge variant={result.isCompleted ? 'achieved' : 'not_started'} size="sm">
                      {result.isCompleted ? 'Completed' : 'Open'}
                    </Badge>
                  )}
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 4. Tab 1: Curriculum Roadmap View */}
      {activeTab === 'roadmap' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">Curriculum Breakdown</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Select any lesson to access code walkthroughs, labs, video tutorials, and interactive rubrics.
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {isMentorOrAdmin && (
                <Badge variant="submitted" size="md">
                  Instructor Curriculum View
                </Badge>
              )}
              <span className="text-xs font-semibold text-gray-500 hidden sm:inline">
                {allModules.length} Modules in Sequence
              </span>
            </div>
          </div>

          <div className="space-y-3.5">
            {allModules.map((module, idx) => {
              const isExpanded = !!expandedModules[module.id];
              const moduleLessons = Array.isArray(module.lessons) ? module.lessons : [];
              const moduleMilestones = Array.isArray(module.milestones) ? module.milestones : [];
              const isCompleted =
                module.isCompleted ||
                (moduleLessons.length > 0 && module.completedLessons === moduleLessons.length);
              const inProgress = !isCompleted && (module.completedLessons || 0) > 0;

              // Check if prerequisite module is completed
              const isPrerequisiteMet =
                idx === 0 ||
                allModules.slice(0, idx).every((m) => {
                  const mLessons = Array.isArray(m.lessons) ? m.lessons : [];
                  return m.isCompleted || (mLessons.length > 0 && m.completedLessons === mLessons.length);
                });

              const isModuleLocked =
                module.isUnlocked === false ||
                (!isPrerequisiteMet && module.isUnlocked !== true);

              const prerequisiteTitle =
                module.prerequisiteModuleTitle ||
                (idx > 0 ? allModules[idx - 1]?.title : undefined) ||
                'prerequisite module';

              const badgeVariant = isCompleted ? 'achieved' : inProgress ? 'in_progress' : 'not_started';

              return (
                <Card
                  key={module.id}
                  padding="none"
                  className={`overflow-hidden transition-all duration-200 ${
                    isModuleLocked
                      ? 'border-gray-200 bg-gray-50/40 opacity-95'
                      : inProgress
                      ? 'border-purple-200 ring-1 ring-purple-100'
                      : 'border-gray-200/80'
                  }`}
                >
                  {/* Module Header Bar */}
                  <div
                    onClick={() => toggleModuleExpand(module.id)}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/70 transition-colors select-none"
                  >
                    <div className="flex items-start space-x-3.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 shadow-2xs ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isModuleLocked
                            ? 'bg-gray-100 text-gray-500 border border-gray-300'
                            : inProgress
                            ? 'bg-purple-50 text-[#6D28D9] border border-purple-200'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {isModuleLocked ? <Lock className="w-4 h-4 text-gray-500" /> : idx + 1}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-[#111827] truncate">
                            {module.title}
                          </h3>
                          {isModuleLocked ? (
                            <Badge variant="locked" size="sm" dot={false} className="bg-gray-100 text-gray-700 border-gray-300 font-bold">
                              <Lock className="w-3 h-3 mr-1 inline" />
                              <span>Locked — Complete prerequisite module first</span>
                            </Badge>
                          ) : (
                            <Badge variant={badgeVariant} size="sm">
                              {isCompleted ? 'Achieved' : inProgress ? 'In Progress' : 'Not Started'}
                            </Badge>
                          )}
                        </div>

                        {module.description && (
                          <p className="text-xs text-gray-500 line-clamp-1">{module.description}</p>
                        )}

                        {isModuleLocked && (
                          <div className="flex items-center space-x-1.5 text-[11px] text-gray-600 font-semibold bg-gray-100/90 px-2.5 py-0.5 rounded-md border border-gray-200 w-fit">
                            <Lock className="w-3 h-3 text-gray-400 shrink-0" />
                            <span>Complete prerequisite: {prerequisiteTitle}</span>
                          </div>
                        )}

                        <div className="flex items-center space-x-4 text-[11px] text-gray-400 font-medium pt-0.5">
                          <span className="flex items-center">
                            <Clock className="w-3.5 h-3.5 mr-1 text-gray-400" />
                            {module.durationMins || 45} mins
                          </span>
                          <span>&bull;</span>
                          <span>
                            {module.completedLessons || 0} of {moduleLessons.length} Lessons Finished
                          </span>
                          {moduleMilestones.length > 0 && (
                            <>
                              <span>&bull;</span>
                              <span className="flex items-center text-purple-700 font-semibold">
                                <Flag className="w-3 h-3 mr-1" />
                                {moduleMilestones.length} Milestone Deliverable
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Progress bar & Expand Icon */}
                    <div className="flex items-center space-x-4 self-end sm:self-auto shrink-0">
                      <div className="hidden sm:block w-32">
                        <ProgressBar
                          value={module.progressPercentage || 0}
                          color={isCompleted ? 'emerald' : 'purple'}
                          size="sm"
                        />
                      </div>
                      <button
                        type="button"
                        aria-label="Toggle module lessons"
                        className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5 text-gray-600" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Module Lessons & Milestones Content */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-[#F8FAFC]/50 p-4 sm:p-5 space-y-3">
                      {/* Lessons list */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                            Module Lessons ({moduleLessons.length})
                          </p>
                          {isMentorOrAdmin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setNewLessonModuleId(module.id);
                                setIsCreateModalOpen(true);
                              }}
                              className="text-xs font-bold text-[#6D28D9] hover:underline flex items-center space-x-1"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add Lesson</span>
                            </button>
                          )}
                        </div>

                        {moduleLessons.length === 0 && (
                          <p className="text-xs text-gray-400 italic py-2 px-1">
                            No lessons published in this module yet.
                          </p>
                        )}

                        {moduleLessons.map((lesson) => {
                          const isLessonLocked = isModuleLocked || lesson.isUnlocked === false;
                          const isLessonDone = !!lesson.isCompleted;
                          const isToggling = togglingLessonId === lesson.id;
                          const isBookmarked = !!lesson.isBookmarked;
                          const isBookmarking = bookmarkingId === lesson.id;

                          return (
                            <div
                              key={lesson.id}
                              className={`bg-white rounded-xl p-3 sm:p-3.5 border transition-colors shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                isLessonLocked
                                  ? 'border-gray-200/90 bg-gray-50/50'
                                  : 'border-gray-200/70 hover:border-purple-200'
                              }`}
                            >
                              <div className="flex items-center space-x-3 min-w-0">
                                {/* Completion checkmark button with loading spinner or lock (hidden for Mentors/Admins) */}
                                {!isMentorOrAdmin && (
                                  isLessonLocked ? (
                                    <button
                                      type="button"
                                      disabled={true}
                                      title="Locked — Complete prerequisite module first"
                                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed shadow-2xs"
                                    >
                                      <Lock className="w-3.5 h-3.5 text-gray-400" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isToggling}
                                      onClick={(e) => handleToggleLessonComplete(lesson, e, false)}
                                      title={isLessonDone ? 'Mark as incomplete' : 'Mark as complete'}
                                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all shrink-0 ${
                                        isLessonDone
                                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100 shadow-2xs'
                                          : 'border border-gray-300 text-transparent hover:border-[#6D28D9] hover:text-[#6D28D9]'
                                      } ${isToggling ? 'opacity-70 cursor-wait' : ''}`}
                                    >
                                      {isToggling ? (
                                        <Loader2 className="w-3.5 h-3.5 text-brand-purple animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="w-4 h-4 transition-transform active:scale-90" />
                                      )}
                                    </button>
                                  )
                                )}

                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="shrink-0">{getLessonTypeIcon(lesson.type)}</span>
                                    <h4
                                      className={`text-xs sm:text-sm font-semibold truncate ${
                                        isLessonDone
                                          ? 'text-gray-500 line-through'
                                          : isLessonLocked
                                          ? 'text-gray-600'
                                          : 'text-[#111827]'
                                      }`}
                                    >
                                      {lesson.title}
                                    </h4>
                                    {isLessonLocked && (
                                      <Badge variant="locked" size="sm" dot={false} className="bg-gray-100 text-gray-600 border-gray-300 font-medium">
                                        <Lock className="w-2.5 h-2.5 mr-1 inline" />
                                        <span>Locked — Complete prerequisite module first</span>
                                      </Badge>
                                    )}
                                    {lesson.isPublished === false && (
                                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                        Draft
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center space-x-3 text-[11px] text-gray-400 mt-0.5">
                                    <span className="capitalize">{lesson.type.toLowerCase()}</span>
                                    <span>&bull;</span>
                                    <span>{lesson.durationMins || 15} mins</span>
                                    {lesson.videoUrl && (
                                      <>
                                        <span>&bull;</span>
                                        <span className="text-blue-600 font-medium flex items-center space-x-0.5">
                                          <Video className="w-3 h-3 inline" />
                                          <span>Video</span>
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Right Actions: Bookmark icon + Start Lesson button */}
                              <div className="flex items-center space-x-2 self-end sm:self-auto shrink-0">
                                <button
                                  type="button"
                                  disabled={isBookmarking}
                                  onClick={(e) => handleToggleBookmark(lesson, e)}
                                  title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Lesson'}
                                  className={`p-2 rounded-lg border transition-all ${
                                    isBookmarked
                                      ? 'bg-purple-50 text-[#6D28D9] border-purple-200'
                                      : 'text-gray-400 hover:text-gray-600 border-gray-200 hover:bg-gray-50'
                                  }`}
                                >
                                  {isBookmarking ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6D28D9]" />
                                  ) : isBookmarked ? (
                                    <BookmarkCheck className="w-4 h-4 fill-[#6D28D9]" />
                                  ) : (
                                    <Bookmark className="w-4 h-4" />
                                  )}
                                </button>

                                <Button
                                  variant={isLessonDone ? 'ghost' : 'outline'}
                                  size="sm"
                                  onClick={() => navigate(`/learning/lessons/${lesson.id}`)}
                                  rightIcon={
                                    isLessonLocked ? (
                                      <Lock className="w-3 h-3 text-gray-400" />
                                    ) : (
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    )
                                  }
                                >
                                  {isLessonDone ? 'Review' : isLessonLocked ? 'View' : 'Start'}
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Linked Milestones sub-cards */}
                      {moduleMilestones.length > 0 && (
                        <div className="pt-2 space-y-2">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 px-1 flex items-center space-x-1">
                            <Flag className="w-3 h-3 text-[#6D28D9]" />
                            <span>Module Deliverable Milestone</span>
                          </p>

                          {moduleMilestones.map((milestone) => (
                            <div
                              key={milestone.id}
                              className="bg-purple-50/40 rounded-xl p-3.5 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                            >
                              <div className="flex items-start space-x-3">
                                <div className="w-7 h-7 rounded-lg bg-white text-[#6D28D9] border border-purple-200 flex items-center justify-center shrink-0 shadow-2xs">
                                  <Layers className="w-4 h-4" />
                                </div>
                                <div>
                                  <h4 className="text-xs sm:text-sm font-bold text-[#111827]">
                                    {milestone.title}
                                  </h4>
                                  {milestone.description && (
                                    <p className="text-xs text-gray-600 mt-0.5">
                                      {milestone.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => navigate('/milestones')}
                                className="self-end sm:self-auto shrink-0"
                              >
                                View Submission
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Tab 2: Bookmarked Lessons & Recent Activity View */}
      {activeTab === 'bookmarks' && (
        <div className="space-y-6">
          {/* Bookmarked Lessons Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#111827] flex items-center space-x-2">
                  <BookmarkCheck className="w-5 h-5 text-[#6D28D9]" />
                  <span>Bookmarked Reference Materials</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Your pinned lessons, architecture blueprints, and design tokens for quick recall.
                </p>
              </div>
              <Badge variant="in_progress" size="sm">
                {bookmarkedLessons.length} Saved
              </Badge>
            </div>

            {isLoadingBookmarks ? (
              <LoadingState type="skeletonList" count={2} />
            ) : bookmarkedLessons.length === 0 ? (
              <Card padding="md" className="text-center py-8">
                <Bookmark className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <h4 className="text-xs font-bold text-gray-700">No Bookmarked Lessons Yet</h4>
                <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                  Click the bookmark icon on any lesson row in the roadmap to pin it here for rapid access.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bookmarkedLessons.map((item) => (
                  <Card
                    key={item.id}
                    padding="sm"
                    className="hover:border-purple-200 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-purple-50 text-[#6D28D9] flex items-center justify-center shrink-0">
                        {getLessonTypeIcon(item.type)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-[#111827] truncate">{item.title}</h4>
                        <p className="text-[10px] text-gray-400">{item.durationMins || 20} mins read</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/learning/lessons/${item.id}`)}
                      >
                        Study
                      </Button>
                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmark(item, e)}
                        className="p-1.5 text-purple-600 hover:text-red-500 rounded-md"
                        title="Remove bookmark"
                      >
                        <BookmarkCheck className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Recent Learning Progress History */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <h3 className="text-base font-bold text-[#111827] flex items-center space-x-2">
              <History className="w-5 h-5 text-emerald-600" />
              <span>Recent Completion Stream</span>
            </h3>
            <p className="text-xs text-gray-500">
              Chronological log of lessons completed across your active track.
            </p>

            <div className="space-y-2">
              {allModules
                .flatMap((m) => (Array.isArray(m.lessons) ? m.lessons : []))
                .filter((l) => l.isCompleted)
                .slice(0, 5)
                .map((lesson) => (
                  <div
                    key={lesson.id}
                    className="p-3 bg-white rounded-xl border border-gray-200 flex items-center justify-between shadow-2xs"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-[#111827]">{lesson.title}</h4>
                        <p className="text-[10px] text-gray-400">Mastered &bull; Velocity Recorded</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/learning/lessons/${lesson.id}`)}
                    >
                      Review
                    </Button>
                  </div>
                ))}

              {allModules.flatMap((m) => (Array.isArray(m.lessons) ? m.lessons : [])).filter((l) => l.isCompleted).length === 0 && (
                <p className="text-xs text-gray-400 italic py-2">
                  No completed lessons logged yet. Complete lessons in your roadmap to populate your velocity stream.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. Mentor / Admin Create Lesson Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Author New Curriculum Lesson"
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsCreateModalOpen(false)}
              disabled={isCreatingLesson}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={isCreatingLesson}
              onClick={handleCreateLesson}
            >
              Publish Lesson
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateLesson} className="space-y-4">
          {createModalError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {createModalError}
            </div>
          )}

          <Select
            label="Target Module"
            value={newLessonModuleId}
            onChange={(e) => setNewLessonModuleId(e.target.value)}
            options={allModules.map((m) => ({ value: m.id, label: m.title }))}
            required
          />

          <Input
            label="Lesson Title"
            value={newLessonTitle}
            onChange={(e) => setNewLessonTitle(e.target.value)}
            placeholder="e.g. Implementing Token Governance in Tailwind & Code"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Lesson Type"
              value={newLessonType}
              onChange={(e) =>
                setNewLessonType(e.target.value as 'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ')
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
              value={newLessonDuration}
              onChange={(e) => setNewLessonDuration(e.target.value)}
            />
          </div>

          <Input
            label="Video Stream URL (Optional)"
            value={newLessonVideoUrl}
            onChange={(e) => setNewLessonVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or Loom embed"
            helperText="Supports YouTube, Vimeo, Loom, or direct video streams"
          />

          <Input
            label="Downloadable Attachment / Resource URL (Optional)"
            value={newLessonAttachmentUrl}
            onChange={(e) => setNewLessonAttachmentUrl(e.target.value)}
            placeholder="https://nvixion.io/docs/spec.pdf"
            helperText="Link to PDF specifications, starter repos, or lab starter kits"
          />

          <Textarea
            label="Lesson Body / Technical Instructions"
            value={newLessonContent}
            onChange={(e) => setNewLessonContent(e.target.value)}
            rows={5}
            placeholder="Detailed markdown or instructions, architectural rules, and rubrics..."
          />

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="publishCheckbox"
              checked={newLessonIsPublished}
              onChange={(e) => setNewLessonIsPublished(e.target.checked)}
              className="w-4 h-4 text-[#6D28D9] rounded border-gray-300 focus:ring-[#6D28D9]"
            />
            <label htmlFor="publishCheckbox" className="text-xs font-semibold text-gray-700 cursor-pointer">
              Publish immediately to enrolled interns (uncheck to save as draft)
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

export default LearningPage;
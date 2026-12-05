import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Badge } from '../../components/common';
import {
  User as UserIcon,
  Shield,
  GraduationCap,
  Globe,
  CheckCircle2,
  Edit3,
  Award,
  TrendingUp,
  Sparkles,
  ExternalLink,
  Plus,
  X,
  Zap,
} from 'lucide-react';
import { userService } from '../../services/user.service';
import { learningService, milestoneService, assessmentService } from '../../services';

const GithubIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`${className} fill-current`} viewBox="0 0 24 24">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
  </svg>
);

const LinkedinIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`${className} fill-current`} viewBox="0 0 24 24">
    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
  </svg>
);

const FigmaIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`${className} fill-current`} viewBox="0 0 24 24">
    <path d="M8 24c2.2 0 4-1.8 4-4v-4H8c-2.2 0-4 1.8-4 4s1.8 4 4 4zM4 12c0-2.2 1.8-4 4-4h4v8H8c-2.2 0-4-1.8-4-4zm8-12H8C5.8 0 4 1.8 4 4s1.8 4 4 4h4V0zm0 0h4c2.2 0 4 1.8 4 4s-1.8 4-4 4h-4V0zm0 8h4c2.2 0 4 1.8 4 4s-1.8 4-4 4h-4V8z" />
  </svg>
);

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(
    user?.bio ||
      "Junior Fellow specializing in high-frequency React 19 applications, virtualized data grids, and WebGL canvas pipelines. Focused on concurrent state scheduling, sub-16ms layout rendering, and declarative interface telemetry for telemetry-heavy mission critical control surfaces."
  );
  const [skills, setSkills] = useState<string[]>(
    user?.skills && user.skills.length > 0
      ? user.skills
      : ['React 19', 'TypeScript', 'INP Optimization', 'Zustand', 'Tailwind CSS', 'WAI-ARIA', 'Vitest']
  );
  const [newSkill, setNewSkill] = useState('');
  const [githubUrl, setGithubUrl] = useState(
    user?.portfolioLinks?.[0] || 'https://github.com/elena-rostova'
  );
  const [linkedinUrl, setLinkedinUrl] = useState(
    user?.portfolioLinks?.[1] || 'https://linkedin.com/in/elena-rostova'
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    user?.portfolioLinks?.[2] || 'https://rostova.dev'
  );
  const [figmaUrl, setFigmaUrl] = useState(
    user?.portfolioLinks?.[3] || 'https://figma.com/@elena_ux'
  );
  const [university, setUniversity] = useState("Stanford University • B.S. CS '26");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isMentorOrAdmin = user?.role === 'MENTOR' || user?.role === 'ADMIN';
  const isReviewer = user?.role === 'REVIEWER';
  const isStaff = isMentorOrAdmin || isReviewer;

  // Live metrics state
  const [lessonsDone, setLessonsDone] = useState<number>(0);
  const [lessonsTotal, setLessonsTotal] = useState<number>(0);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [milestonesDone, setMilestonesDone] = useState<number>(0);
  const [milestonesTotal, setMilestonesTotal] = useState<number>(0);
  const [pendingMilestoneReviews, setPendingMilestoneReviews] = useState<number>(0);
  const [pendingAssessmentReviews, setPendingAssessmentReviews] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const loadMetrics = async () => {
      if (isStaff) {
        const [mQueue, aQueue] = await Promise.all([
          milestoneService.getSubmissionsQueue().catch(() => []),
          assessmentService.getSubmissionsQueue().catch(() => []),
        ]);
        if (!isMounted) return;
        setPendingMilestoneReviews(Array.isArray(mQueue) ? mQueue.length : 0);
        setPendingAssessmentReviews(Array.isArray(aQueue) ? aQueue.length : 0);
      } else {
        const [prog, milestones] = await Promise.all([
          learningService.getMyProgress().catch(() => null),
          milestoneService.getMilestones().catch(() => []),
        ]);
        if (!isMounted) return;
        if (prog) {
          setLessonsDone(prog.completedLessons || 0);
          setLessonsTotal(prog.totalLessons || 0);
          setProgressPct(prog.progressPercentage || 0);
        }
        const safeMilestones = Array.isArray(milestones) ? milestones : [];
        setMilestonesTotal(safeMilestones.length);
        setMilestonesDone(
          safeMilestones.filter((m) => m.status === 'ACHIEVED' || m.completed).length
        );
      }
    };
    void loadMetrics();
    return () => {
      isMounted = false;
    };
  }, [isStaff]);

  const formatTrackLabel = (name?: string) => {
    if (name === 'UI_UX') return 'UI/UX Product Design';
    if (name === 'FRONTEND') return 'Frontend Engineering';
    if (name === 'BACKEND') return 'Backend Systems';
    return name;
  };

  const trackDisplay = (() => {
    if (!user?.track) return user?.role || 'Academy Member';
    if (typeof user.track === 'object') {
      return user.track.displayName || formatTrackLabel(user.track.name) || user?.role || 'Academy Member';
    }
    return formatTrackLabel(user.track) || user.track;
  })();

  const cohortDisplay = (() => {
    if (!user?.cohort) return 'Summer 2025 Sprint';
    if (typeof user.cohort === 'object') {
      return user.cohort.name;
    }
    return user.cohort;
  })();

  const mentorName = (() => {
    if (typeof user?.primaryMentor === 'object' && user.primaryMentor !== null) {
      return user.primaryMentor.fullName;
    }
    if (typeof user?.primaryMentor === 'string') {
      return user.primaryMentor;
    }
    return 'Unassigned';
  })();

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const portfolioLinks = [githubUrl, linkedinUrl, websiteUrl, figmaUrl].filter(Boolean);
      await userService.updateMe({
        bio,
        skills,
        portfolioLinks,
      });

      await refreshUser();
      setSaveSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Figma Frame 69:1519: Hero / Identity Banner Card (Level 1 Elevation) */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
        {/* Top Decorative Gradient Ribbon */}
        <div className="h-28 sm:h-32 bg-gradient-to-r from-brand-purple via-indigo-600 to-emerald-500 relative overflow-hidden">
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
          <div className="absolute top-3 right-4 flex items-center space-x-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md text-white border border-white/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              Live Telemetry Active
            </span>
          </div>
        </div>

        {/* Identity Row */}
        <div className="px-4 sm:px-6 lg:px-8 pb-6 -mt-12 sm:-mt-14 relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
              {/* Profile Avatar with Verified Ring */}
              <div className="relative">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-brand-purple to-indigo-900 text-white font-bold text-3xl flex items-center justify-center shadow-lg border-4 border-white overflow-hidden ring-4 ring-brand-purple/10">
                  {user?.fullName ? (
                    user.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()
                  ) : (
                    <UserIcon className="w-12 h-12" />
                  )}
                </div>
                <div
                  className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 text-white rounded-full border-2 border-white shadow"
                  title="Verified Fellow"
                >
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>

              {/* Name & Badges */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-neutral-dark tracking-tight">
                    {user?.fullName || 'Elena Rostova'}
                  </h1>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-purple/10 text-brand-purple border border-brand-purple/20">
                    {user?.role === 'MENTOR'
                      ? 'Principal Mentor'
                      : user?.role === 'ADMIN'
                      ? 'Academy Admin'
                      : user?.role === 'REVIEWER'
                      ? 'Defense Reviewer'
                      : 'Verified Fellow'}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {user?.isVerified ? 'Verified Account' : 'Pending Verification'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-brand-neutral-dark/80">{trackDisplay}</span>
                  <span>•</span>
                  <span>{cohortDisplay}</span>
                  {user?.email && (
                    <>
                      <span>•</span>
                      <span className="font-mono text-gray-400">{user.email}</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Banner Action Buttons */}
            <div className="flex items-center space-x-2.5 self-stretch sm:self-auto pt-2 sm:pt-0">
              <Button
                variant={isEditing ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
                className="flex-1 sm:flex-initial"
              >
                <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                {isEditing ? 'Live System View' : 'Toggle Edit Mode'}
              </Button>
            </div>
          </div>

          {/* Quick Metrics Telemetry Ribbon */}
          {isStaff ? (
            <div className="mt-6 pt-5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Assigned Track
                </p>
                <p className="text-sm sm:text-base font-extrabold text-brand-neutral-dark mt-0.5 truncate">
                  {trackDisplay}
                </p>
              </div>
              <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Pending Milestone Reviews
                </p>
                <p className="text-base sm:text-lg font-extrabold text-brand-purple mt-0.5">
                  {pendingMilestoneReviews}
                </p>
              </div>
              <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Pending Assessment Reviews
                </p>
                <p className="text-base sm:text-lg font-extrabold text-emerald-600 mt-0.5">
                  {pendingAssessmentReviews}
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50/40 rounded-xl p-3 border border-purple-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-purple">
                  Active Cohort
                </p>
                <p className="text-sm sm:text-base font-extrabold text-brand-neutral-dark mt-0.5 truncate">
                  {cohortDisplay}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6 pt-5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Lessons Completed
                </p>
                <p className="text-base sm:text-lg font-extrabold text-brand-neutral-dark mt-0.5">
                  {lessonsDone}{' '}
                  <span className="text-xs font-normal text-gray-400">/ {lessonsTotal} Total</span>
                </p>
              </div>
              <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Milestones Achieved
                </p>
                <p className="text-base sm:text-lg font-extrabold text-brand-neutral-dark mt-0.5">
                  {milestonesDone}{' '}
                  <span className="text-xs font-normal text-gray-400">/ {milestonesTotal} Total</span>
                </p>
              </div>
              <div className="bg-gray-50/80 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Track Mastery
                </p>
                <p className="text-base sm:text-lg font-extrabold text-brand-purple mt-0.5">
                  {progressPct}%
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50/40 rounded-xl p-3 border border-purple-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-purple">
                  Cohort Track
                </p>
                <p className="text-sm sm:text-base font-extrabold text-brand-neutral-dark mt-0.5 flex items-center truncate">
                  <TrendingUp className="w-4 h-4 mr-1 text-emerald-600 shrink-0" />
                  <span className="truncate">{trackDisplay}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center space-x-2 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Profile specifications and competency records updated successfully!</span>
        </div>
      )}

      {/* Figma 69:1597: Main Workspace Layout (Left Column 5 Cols + Right Column 7 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Figma 69:1598: LEFT COLUMN: Profile Readout & Verified Credentials (5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Executive Bio Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-neutral-dark flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-brand-purple" />
                Executive Bio
              </h3>
              <Badge variant="in_progress" size="sm">
                Active Track
              </Badge>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed mt-4 whitespace-pre-line">
              {bio}
            </p>

            <div className="mt-6 pt-5 border-t border-gray-100 space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Institutional Affiliation
                </p>
                <p className="text-sm font-semibold text-brand-neutral-dark mt-0.5 flex items-center">
                  <GraduationCap className="w-4 h-4 mr-1.5 text-gray-400 shrink-0" />
                  {university}
                </p>
              </div>

              {!isStaff && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Mentor Assignment
                  </p>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-sm font-semibold text-brand-neutral-dark flex items-center">
                      <Shield className="w-4 h-4 mr-1.5 text-brand-purple shrink-0" />
                      {mentorName}
                    </span>
                    <Badge variant="achieved" size="sm">
                      Assigned Lead
                    </Badge>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Core Competencies */}
          <Card className="p-6">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-neutral-dark pb-3 border-b border-gray-100">
              Core Competencies
            </h3>
            <div className="flex flex-wrap gap-2 mt-4">
              {skills.map((skill, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-50 border border-gray-200 text-brand-neutral-dark hover:border-brand-purple/40 transition-colors"
                >
                  {skill}
                </span>
              ))}
            </div>
          </Card>

          {/* Verified Endpoints */}
          <Card className="p-6">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-neutral-dark pb-3 border-b border-gray-100">
              Verified Endpoints
            </h3>
            <div className="space-y-2.5 mt-4">
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-gray-200 hover:border-brand-purple hover:bg-brand-purple/5 text-xs font-medium text-brand-neutral-dark group transition-colors"
                >
                  <span className="flex items-center truncate mr-2">
                    <GithubIcon className="w-4 h-4 mr-2 text-gray-600 shrink-0 group-hover:text-brand-purple" />
                    <span className="truncate">{githubUrl.replace(/^https?:\/\//, '')}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-brand-purple shrink-0" />
                </a>
              )}
              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50/40 text-xs font-medium text-brand-neutral-dark group transition-colors"
                >
                  <span className="flex items-center truncate mr-2">
                    <LinkedinIcon className="w-4 h-4 mr-2 text-blue-600 shrink-0" />
                    <span className="truncate">{linkedinUrl.replace(/^https?:\/\//, '')}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-600 shrink-0" />
                </a>
              )}
              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-gray-200 hover:border-brand-purple hover:bg-brand-purple/5 text-xs font-medium text-brand-neutral-dark group transition-colors"
                >
                  <span className="flex items-center truncate mr-2">
                    <Globe className="w-4 h-4 mr-2 text-gray-600 shrink-0 group-hover:text-brand-purple" />
                    <span className="truncate">{websiteUrl.replace(/^https?:\/\//, '')}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-brand-purple shrink-0" />
                </a>
              )}
              {figmaUrl && (
                <a
                  href={figmaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-gray-200 hover:border-purple-500 hover:bg-purple-50/40 text-xs font-medium text-brand-neutral-dark group transition-colors"
                >
                  <span className="flex items-center truncate mr-2">
                    <FigmaIcon className="w-4 h-4 mr-2 text-purple-600 shrink-0" />
                    <span className="truncate">{figmaUrl.replace(/^https?:\/\//, '')}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-purple-600 shrink-0" />
                </a>
              )}
            </div>
          </Card>

          {/* Milestone Recognitions */}
          <Card className="p-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-neutral-dark">
                Milestone Recognitions
              </h3>
              <span className="text-[11px] font-bold text-brand-purple">3 Badges Earned</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200/60 text-center">
                <div className="w-8 h-8 mx-auto rounded-lg bg-brand-purple text-white flex items-center justify-center shadow-sm mb-2">
                  <Zap className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-brand-neutral-dark leading-tight">
                  Sub-100ms INP Hero
                </p>
                <p className="text-[10px] text-gray-500 mt-1">Achieved M-04</p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/60 text-center">
                <div className="w-8 h-8 mx-auto rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-sm mb-2">
                  <Award className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-brand-neutral-dark leading-tight">
                  Concurrency Master
                </p>
                <p className="text-[10px] text-gray-500 mt-1">Achieved M-07</p>
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200/60 text-center">
                <div className="w-8 h-8 mx-auto rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm mb-2">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-brand-neutral-dark leading-tight">
                  Zero-Defect Code
                </p>
                <p className="text-[10px] text-gray-500 mt-1">Sprint Cycle 03</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Figma 69:1714: RIGHT COLUMN: Interactive Profile Edit Showcase Form (7 Columns) */}
        <div className="lg:col-span-7">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-gray-100 gap-2">
              <div>
                <h2 className="text-lg font-bold text-brand-neutral-dark">
                  Edit Profile Specifications
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Update fellow records, endpoint references, and competency credentials.
                </p>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                Sync Active
              </span>
            </div>

            <form onSubmit={handleSave} className="space-y-8 mt-6">
              {/* Section 1: Track & Bio Information */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-neutral-dark flex items-center">
                    <span className="w-5 h-5 rounded-full bg-brand-purple/10 text-brand-purple font-extrabold text-[11px] flex items-center justify-center mr-2">
                      1
                    </span>
                    Track & Bio Information
                  </h4>
                  <span className="text-[11px] text-gray-400">Markdown syntax supported</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Specialization Track *
                    </label>
                    <input
                      type="text"
                      disabled
                      value={trackDisplay}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-600 text-sm cursor-not-allowed font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Enrolled Cohort
                    </label>
                    <input
                      type="text"
                      disabled
                      value={`${cohortDisplay} (Assigned)`}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-600 text-sm cursor-not-allowed font-medium"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-gray-700">
                      Personal Fellow Bio *
                    </label>
                    <span className="text-[11px] text-gray-400 font-mono">
                      {bio.length} / 400
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={400}
                    placeholder="Enter summary of active frameworks, architectural focus, and engineering objectives..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple focus:border-transparent text-brand-neutral-dark placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* Section 2: Skills Matrix & Tags */}
              <div className="space-y-4 pt-6 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-neutral-dark flex items-center">
                    <span className="w-5 h-5 rounded-full bg-brand-purple/10 text-brand-purple font-extrabold text-[11px] flex items-center justify-center mr-2">
                      2
                    </span>
                    Skills Matrix & Tags
                  </h4>
                  <span className="text-[11px] text-gray-400">Click tag × to remove</span>
                </div>

                {/* Tag Pills */}
                <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-gray-50 border border-gray-200/80 min-h-[48px]">
                  {skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-white border border-gray-200 text-brand-neutral-dark shadow-xs"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="ml-1.5 text-gray-400 hover:text-red-500 focus:outline-none transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add Skill Row */}
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    placeholder="Enter skill name (e.g. GraphQL, WebGL, Docker)..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple placeholder:text-gray-400"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleAddSkill}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Skill
                  </Button>
                </div>
              </div>

              {/* Section 3: Portfolios & External Repositories */}
              <div className="space-y-4 pt-6 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-neutral-dark flex items-center">
                  <span className="w-5 h-5 rounded-full bg-brand-purple/10 text-brand-purple font-extrabold text-[11px] flex items-center justify-center mr-2">
                    3
                  </span>
                  Portfolios & External Repositories
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      GitHub Repository
                    </label>
                    <div className="relative">
                      <GithubIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                      <input
                        type="url"
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                        placeholder="https://github.com/..."
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      LinkedIn Profile
                    </label>
                    <div className="relative">
                      <LinkedinIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                      <input
                        type="url"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        placeholder="https://linkedin.com/in/..."
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Personal Portfolio Website
                    </label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                      <input
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple placeholder:text-gray-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Figma Profile / Workspace
                    </label>
                    <div className="relative">
                      <FigmaIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                      <input
                        type="url"
                        value={figmaUrl}
                        onChange={(e) => setFigmaUrl(e.target.value)}
                        placeholder="https://figma.com/@..."
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple placeholder:text-gray-400"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 4: Institutional Validation & Mentorship */}
              <div className="space-y-4 pt-6 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-neutral-dark flex items-center">
                  <span className="w-5 h-5 rounded-full bg-brand-purple/10 text-brand-purple font-extrabold text-[11px] flex items-center justify-center mr-2">
                    4
                  </span>
                  Institutional Validation & Mentorship
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      University Affiliation
                    </label>
                    <input
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="e.g. Stanford University • B.S. CS '26"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple placeholder:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Academic Email
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="email"
                        disabled
                        value={user?.email || 'erostova@stanford.edu'}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-600 text-sm cursor-not-allowed font-medium"
                      />
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        Verified
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2.5">
                    <Shield className="w-4 h-4 text-brand-purple shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-brand-neutral-dark">
                        Mentor Pairing: {mentorName}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        All institutional validations synchronized across active cohort cycles.
                      </p>
                    </div>
                  </div>
                  <Badge variant="achieved" size="sm">
                    Synced
                  </Badge>
                </div>
              </div>

              {/* Form Action Controls */}
              <div className="pt-6 border-t border-gray-100 flex items-center justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} isLoading={isSaving}>
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
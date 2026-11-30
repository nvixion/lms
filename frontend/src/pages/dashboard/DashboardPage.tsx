import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { learningService } from '../../services';
import type { ProgressOverview, LearningPath } from '../../types';
import {
  Sparkles,
  Play,
  FileText,
  Clock,
  TrendingUp,
  Calendar,
  Layers,
  CheckCircle2,
  Lock,
  UploadCloud,
  Star,
  MessageSquare,
  ChevronRight,
  Code2,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [progress, setProgress] = useState<ProgressOverview | null>(null);
  const [learningPaths, setLearningPaths] = useState<LearningPath[]>([]);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [deliverableFile, setDeliverableFile] = useState('');

  // Fetch live progress and learning paths
  useEffect(() => {
    let isMounted = true;
    const fetchDashboardData = async () => {
      try {
        const [prog, paths] = await Promise.all([
          learningService.getMyProgress().catch(() => null),
          learningService.getLearningPaths().catch(() => []),
        ]);
        if (isMounted) {
          if (prog) setProgress(prog);
          if (paths && paths.length > 0) setLearningPaths(paths);
        }
      } catch (err) {
        console.warn('Dashboard live progress sync offline, using local states:', err);
      }
    };

    void fetchDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Extract first name for hero banner
  const firstName = (() => {
    if (!user?.fullName) return 'Emmanuel';
    return user.fullName.split(' ')[0];
  })();

  const trackName = (() => {
    if (!user?.track) return progress?.track?.name || 'Product Design';
    if (typeof user.track === 'object') return user.track.displayName || user.track.name;
    return user.track;
  })();

  const cohortName = (() => {
    if (!user?.cohort) return progress?.cohort?.name || 'Cohort Delta';
    if (typeof user.cohort === 'object') return user.cohort.name;
    return user.cohort;
  })();

  const nextLessonId =
    progress?.nextLesson?.id ||
    learningPaths[0]?.nextLesson?.id ||
    learningPaths[0]?.modules?.[0]?.lessons?.[0]?.id;

  const velocityPercentage =
    progress?.progressPercentage !== undefined ? progress.progressPercentage : 68;

  const totalMilestonesCount =
    progress?.milestonesSummary?.totalMilestones !== undefined
      ? progress.milestonesSummary.totalMilestones
      : 12;

  const completedMilestonesCount =
    progress?.milestonesSummary?.achievedMilestones !== undefined
      ? progress.milestonesSummary.achievedMilestones
      : 8;

  const modulesData = learningPaths[0]?.modules || progress?.modules || [];
  const completedModulesCount =
    modulesData.length > 0
      ? modulesData.filter((m) => m.isCompleted).length
      : 3;
  const totalModulesCount = modulesData.length > 0 ? modulesData.length : 6;

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadSuccess(true);
    setTimeout(() => {
      setUploadSuccess(false);
      setIsUploadModalOpen(false);
    }, 1500);
  };

  const handleResumeClick = () => {
    if (nextLessonId) {
      navigate(`/learning/lessons/${nextLessonId}`);
    } else {
      navigate('/learning');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-[#111827] font-sans">
      {/* 2-Column Responsive Grid matching Figma */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: ~68% width (lg:col-span-8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Top Hero Banner (Purple Gradient Card) */}
          <div className="relative rounded-2xl p-6 sm:p-7 text-white bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#5B21B6] shadow-md overflow-hidden">
            {/* Background geometric accents */}
            <div className="absolute right-0 top-0 w-80 h-full bg-white/5 transform skew-x-12 pointer-events-none" />
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-purple-400/20 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-extrabold uppercase tracking-wider text-purple-100 border border-white/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Sprint Cycle 05 &bull; {cohortName}</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Welcome back, {firstName}! 🚀
                </h1>

                <p className="text-xs sm:text-sm text-purple-100/90 leading-relaxed">
                  Week 6 of your {trackName} internship. You have maintained a{' '}
                  <strong className="text-white font-bold">{velocityPercentage}%</strong> velocity score
                  across active deliverables.
                </p>
              </div>

              <button
                type="button"
                onClick={handleResumeClick}
                className="shrink-0 self-start sm:self-auto inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white text-[#6D28D9] font-bold text-xs shadow-sm hover:bg-gray-50 active:scale-95 transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-[#6D28D9]" />
                <span>Resume Module</span>
              </button>
            </div>
          </div>

          {/* 2. 4 KPI Metric Cards Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {/* Card 1: Active Deliverable */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  ACTIVE DELIVERABLE
                </span>
                <FileText className="w-3.5 h-3.5 text-purple-500" />
              </div>
              <div className="mt-2">
                <p className="font-extrabold text-sm text-[#111827] truncate">Design System Spec</p>
                <span className="inline-flex items-center space-x-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <span>In Progress</span>
                </span>
              </div>
            </div>

            {/* Card 2: Program Velocity */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  PROGRAM VELOCITY
                </span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="mt-2">
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-lg font-black text-[#111827]">{velocityPercentage}%</span>
                  <span className="text-[10px] text-gray-400 font-medium">
                    {completedMilestonesCount} of {totalMilestonesCount} Milestones
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div
                    className="bg-[#6D28D9] h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${velocityPercentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Next Sync Review */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  NEXT SYNC REVIEW
                </span>
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              </div>
              <div className="mt-2">
                <p className="font-extrabold text-xs text-[#111827]">Tomorrow, 14:00 GMT</p>
                <p className="text-[10px] text-gray-400 font-medium truncate mt-0.5">
                  Marcus Vance (Lead Staff)
                </p>
              </div>
            </div>

            {/* Card 4: Artifact Vault */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-gray-400">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  ARTIFACT VAULT
                </span>
                <Layers className="w-3.5 h-3.5 text-purple-600" />
              </div>
              <div className="mt-2">
                <p className="font-extrabold text-xs text-[#111827]">14 Submitted Total</p>
                <span className="inline-flex items-center space-x-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <span>2 in Grading Queue</span>
                </span>
              </div>
            </div>
          </div>

          {/* 3. Featured Lesson Card (TRACK 2 • MODULE 4) */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-100 shadow-2xs">
            <div className="flex items-center space-x-2 text-[11px] font-semibold text-gray-400 mb-2">
              <span className="text-[#6D28D9] font-bold uppercase tracking-wider">
                TRACK 2 &bull; MODULE 4
              </span>
              <span>&bull;</span>
              <span className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-gray-400" />
                <span>35 mins</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center space-x-1 text-purple-700 font-medium">
                <Sparkles className="w-3 h-3 text-purple-600" />
                <span>Hands-on Lab</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7 space-y-3">
                <h3 className="text-lg font-extrabold text-[#111827] leading-snug">
                  Implementing Token Governance in Figma &amp; Code
                </h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Learn how to map design token aliases across JSON architectures to Tailwind
                  config files and export variables straight into production components with zero
                  drift.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleResumeClick}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Continue Lesson</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/learning')}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-semibold transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-gray-500" />
                    <span>View Syllabus</span>
                  </button>
                </div>
              </div>

              {/* Thumbnail preview card */}
              <div className="md:col-span-5">
                <div className="rounded-xl overflow-hidden border border-gray-200 bg-[#0F172A] p-4 text-white relative shadow-sm group">
                  <div className="flex items-center justify-between text-[10px] text-gray-400 font-mono pb-2 border-b border-gray-800">
                    <span className="flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="w-2 h-2 rounded-full bg-yellow-500" />
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                    </span>
                    <span>tokens.config.json</span>
                  </div>

                  <div className="pt-3 font-mono text-[11px] text-purple-300 space-y-1">
                    <p className="text-gray-400">&#47;&#47; Token Architecture v2.4</p>
                    <p>
                      &quot;brand-purple&quot;: <span className="text-emerald-400">&quot;#6D28D9&quot;</span>,
                    </p>
                    <p>
                      &quot;elevation-card&quot;: <span className="text-cyan-400">&quot;0 2px 8px -2px&quot;</span>
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-gray-800 flex items-center justify-between text-[10px] text-gray-400">
                    <span className="px-2 py-0.5 rounded bg-purple-900/60 text-purple-200 font-semibold">
                      Token Architecture v2.4
                    </span>
                    <span className="text-emerald-400 font-bold">&bull; Live Sync</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Curriculum Roadmap & Milestones */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-gray-100">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400">
                  COHORT CURRICULUM
                </span>
                <h3 className="text-base font-extrabold text-[#111827]">
                  Curriculum Roadmap &amp; Milestones
                </h3>
              </div>
              <span className="text-xs font-semibold text-gray-500">
                {completedModulesCount} of {totalModulesCount} Modules Completed
              </span>
            </div>

            {/* Module 1 (Achieved) */}
            <div className="p-3.5 rounded-xl border border-gray-100 bg-[#F8FAFC]/60 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111827] truncate">
                    Module 1: Foundational Research &amp; User Journeys
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    Completed on May 15, 2025 &bull; Grade: 98%
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Achieved</span>
              </span>
            </div>

            {/* Module 2 (Achieved) */}
            <div className="p-3.5 rounded-xl border border-gray-100 bg-[#F8FAFC]/60 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111827] truncate">
                    Module 2: Wireframing &amp; Information Architecture
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    Completed on May 28, 2025 &bull; Grade: 95%
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Achieved</span>
              </span>
            </div>

            {/* Module 3 (ACTIVE FOCUS - Expanded) */}
            <div className="rounded-2xl border-2 border-purple-200 bg-purple-50/20 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                    ACTIVE FOCUS &bull; Due June 12
                  </span>
                  <h4 className="text-sm font-extrabold text-[#111827]">
                    Module 3: Visual Hierarchy &amp; Design Systems
                  </h4>
                </div>
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <span>In Progress</span>
                </span>
              </div>

              {/* Sub-cards: Milestones Breakdown */}
              <div className="space-y-2 pt-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                  MILESTONES BREAKDOWN
                </p>

                {/* Milestone 3.1 */}
                <div className="bg-white rounded-xl p-3 border border-gray-100 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        Milestone 3.1: Color Palettes &amp; WCAG AA Conformance
                      </p>
                      <p className="text-[10px] text-gray-400">
                        Validated by Auto-Accessibility Bot
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Achieved</span>
                  </span>
                </div>

                {/* Milestone 3.2 */}
                <div className="bg-white rounded-xl p-3 border border-gray-100 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        Milestone 3.2: Manrope Typography &amp; Spatial Baseline Hierarchy
                      </p>
                      <p className="text-[10px] text-gray-400">Approved by Mentor Marcus Vance</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Achieved</span>
                  </span>
                </div>

                {/* Milestone 3.3 */}
                <div className="bg-white rounded-xl p-3 border border-gray-100 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <Layers className="w-4 h-4 text-purple-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        Milestone 3.3: Interactive LMS Component Library in Figma
                      </p>
                      <p className="text-[10px] text-gray-400">Submitted yesterday at 18:40 GMT</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>Submitted</span>
                  </span>
                </div>

                {/* Milestone 3.4 (With Action Button) */}
                <div className="bg-white rounded-xl p-3.5 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <div className="w-4 h-4 rounded-full border-2 border-purple-500 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827]">
                        Milestone 3.4: Complete Intern Dashboard Prototype
                      </p>
                      <p className="text-[10px] text-gray-500">
                        Includes full design tokens, responsive cards, and live interactions
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsUploadModalOpen(true)}
                    className="self-end sm:self-auto shrink-0 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold shadow-xs transition-colors"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Upload Deliverable</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Module 4 (Locked) */}
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center justify-between gap-3 text-gray-400">
              <div className="flex items-center space-x-3 min-w-0">
                <Lock className="w-4 h-4 text-gray-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-600 truncate">
                    Module 4: Prototype Handoff &amp; Rubric Defense
                  </p>
                  <p className="text-[10px] text-gray-400 truncate">
                    Unlocks after Module 3 approval &bull; Final Capstone
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                &bull; Not Started
              </span>
            </div>
          </div>

          {/* 5. Active Deliverable Submissions Table */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#111827]">
                  Active Deliverable Submissions
                </h3>
                <p className="text-xs text-gray-400">
                  Track status of assets waiting for mentor evaluation
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/milestones')}
                className="text-xs font-bold text-[#6D28D9] hover:underline flex items-center space-x-1"
              >
                <span>View All 14 Artifacts</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Clean HTML Table matching Figma */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    <th className="py-2.5 font-bold">DELIVERABLE ITEM</th>
                    <th className="py-2.5 font-bold">FORMAT</th>
                    <th className="py-2.5 font-bold">VERSION</th>
                    <th className="py-2.5 font-bold">REVIEW STATUS</th>
                    <th className="py-2.5 font-bold text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  <tr>
                    <td className="py-3 font-semibold text-[#111827] flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-md bg-purple-50 text-[#6D28D9] flex items-center justify-center">
                        <Layers className="w-3.5 h-3.5" />
                      </div>
                      <span>LMS Component System.fig</span>
                    </td>
                    <td className="py-3 text-gray-500">Figma Community File</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-50 text-[#6D28D9]">
                        v2.3.0
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>Under Review</span>
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => alert('Opening inspect panel for LMS Component System.fig')}
                        className="text-[#6D28D9] hover:underline font-bold text-xs"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>

                  <tr>
                    <td className="py-3 font-semibold text-[#111827] flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Code2 className="w-3.5 h-3.5" />
                      </div>
                      <span>tokens.theme.json</span>
                    </td>
                    <td className="py-3 text-gray-500">JSON Schema Spec</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-50 text-[#6D28D9]">
                        v1.4.2
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        <span>Under Review</span>
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => alert('Opening inspect panel for tokens.theme.json')}
                        className="text-[#6D28D9] hover:underline font-bold text-xs"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ~32% width (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* 1. LATEST EVALUATION Card */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                LATEST EVALUATION
              </span>
              <span className="text-[11px] text-gray-400">2 hrs ago</span>
            </div>

            {/* Mentor Info */}
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#6D28D9] to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                MV
              </div>
              <div>
                <p className="font-bold text-[#111827] text-xs">Marcus Vance</p>
                <p className="text-[11px] text-gray-400">Design System Principal Mentor</p>
              </div>
            </div>

            {/* Rubric Score Box */}
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-gray-100">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-gray-500 font-semibold">Rubric Score</span>
                <span className="font-extrabold text-[#6D28D9] flex items-center space-x-1">
                  <Star className="w-3.5 h-3.5 fill-[#6D28D9] text-[#6D28D9]" />
                  <span>4.9 / 5.0</span>
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                <div className="bg-[#6D28D9] h-1.5 rounded-full" style={{ width: '98%' }} />
              </div>
            </div>

            {/* Mentor Quote */}
            <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100 text-xs italic text-gray-700 leading-relaxed">
              &ldquo;Elevate color ramp adherence for accessibility criteria in Raw/Hex. Her
              Manrope typographic scaling rules show a mature command over vertical rhythm and
              spatial cohesion.&rdquo;
            </div>

            <button
              type="button"
              onClick={() => alert('Viewing full evaluation rubric in thread view.')}
              className="w-full py-2.5 px-3 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-800 transition-colors flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5 text-gray-500" />
              <span>Open Full Rubric Thread</span>
            </button>
          </div>

          {/* 2. This Week's Deadlines Card */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-bold text-[#111827]">
                <Calendar className="w-4 h-4 text-[#6D28D9]" />
                <span>This Week&apos;s Deadlines</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                LIVE SPRINT
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {/* Event 1 */}
              <div className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-100 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold text-[#6D28D9] uppercase">TUE</span>
                  <span className="text-base font-black text-[#111827] leading-none">03</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="font-bold text-[#111827] truncate">Token Sync Critique</p>
                    <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded">
                      14:00 GMT
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">Marcus Vance (1-on-1 Review)</p>
                </div>
              </div>

              {/* Event 2 */}
              <div className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold text-amber-700 uppercase">FRI</span>
                  <span className="text-base font-black text-[#111827] leading-none">06</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="font-bold text-[#111827] truncate">Milestone 3.4</p>
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded">
                      23:59 GMT
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">Full Dashboard Prototype Submission</p>
                </div>
              </div>

              {/* Event 3 */}
              <div className="flex items-start space-x-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px] font-bold text-blue-700 uppercase">MON</span>
                  <span className="text-base font-black text-[#111827] leading-none">09</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="font-bold text-[#111827] truncate">Cohort Workshop</p>
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded">
                      16:00 GMT
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Module 4 Live Kickoff &amp; Defense Setup
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Cohort Activity Feed Card */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs space-y-4">
            <h4 className="font-bold text-xs text-[#111827]">Cohort Activity</h4>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-start space-x-3">
                <div className="w-7 h-7 rounded-full bg-blue-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  LC
                </div>
                <div>
                  <p className="text-gray-700 leading-snug">
                    <strong className="text-[#111827]">Liam Chen</strong> submitted Milestone 3.3:{' '}
                    <span className="text-[#6D28D9] font-medium">Figma Assets</span>
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">18 minutes ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  SA
                </div>
                <div>
                  <p className="text-gray-700 leading-snug">
                    <strong className="text-[#111827]">Sarah Al-Mansoor</strong> was awarded{' '}
                    <span className="text-emerald-700 font-bold">Achieved (5.0)</span> on UX
                    Research Synthesis
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">1 hour ago</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-7 h-7 rounded-full bg-purple-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  DP
                </div>
                <div>
                  <p className="text-gray-700 leading-snug">
                    <strong className="text-[#111827]">Dev Patel</strong> requested mentor feedback
                    on WCAG Contrast Tokens
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">2 hours ago</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => alert('Opening cohort chat channel #summer25-sprint')}
              className="w-full py-2.5 px-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-xs font-bold text-[#6D28D9] transition-colors flex items-center justify-center space-x-2"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Open Cohort Lounge (#summer25-sprint)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Upload Deliverable Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-xl border border-gray-100 relative">
            <h3 className="text-lg font-bold text-[#111827]">
              Submit Milestone 3.4 Deliverable
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Provide your Figma prototype link or GitHub pull request URL.
            </p>

            {uploadSuccess && (
              <div className="my-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Deliverable submitted to Review Queue successfully!</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Repository or Figma Live Link
                </label>
                <input
                  type="url"
                  value={deliverableFile}
                  onChange={(e) => setDeliverableFile(e.target.value)}
                  placeholder="https://www.figma.com/design/... or https://github.com/..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Deliverable Notes for Mentor
                </label>
                <textarea
                  rows={3}
                  placeholder="Summarize how your tokens are organized and which WCAG criteria were tested..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold shadow-xs"
                >
                  Confirm &amp; Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;

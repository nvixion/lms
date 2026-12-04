import React, { useState, useEffect, useCallback } from 'react';
import { growthService, userService } from '../../services';
import type {
  CompetencyAssessment,
  PersonalDevelopmentPlan,
  PdpGoal,
  User,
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
  ProgressBar,
  LoadingState,
  EmptyState,
  ErrorState,
} from '../../components/common';
import {
  TrendingUp,
  Target,
  Award,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  Zap,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/time';

const getProficiencyTier = (pct: number): { label: string; color: string } => {
  if (pct >= 85) return { label: 'Advanced / Master', color: 'text-purple-700 bg-purple-50 border-purple-200' };
  if (pct >= 65) return { label: 'Proficient', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  if (pct >= 40) return { label: 'Developing', color: 'text-blue-700 bg-blue-50 border-blue-200' };
  return { label: 'Foundational', color: 'text-amber-700 bg-amber-50 border-amber-200' };
};

export const GrowthPage: React.FC = () => {
  const { user } = useAuth();
  const isMentorOrAdmin = user?.role === 'MENTOR' || user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'COMPETENCY' | 'PDP'>('COMPETENCY');
  const [goalFilter, setGoalFilter] = useState<'ALL' | 'IN_PROGRESS' | 'COMPLETED' | 'PLANNED'>('ALL');
  const [goalSearchQuery, setGoalSearchQuery] = useState('');

  // Competency state
  const [competencies, setCompetencies] = useState<CompetencyAssessment[]>([]);
  const [isLoadingCompetencies, setIsLoadingCompetencies] = useState(true);
  const [competenciesError, setCompetenciesError] = useState('');

  // PDP state
  const [pdp, setPdp] = useState<PersonalDevelopmentPlan | null>(null);
  const [isLoadingPdp, setIsLoadingPdp] = useState(true);
  const [pdpError, setPdpError] = useState('');

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'celebrate' | 'info' } | null>(null);

  // Record Competency Modal state (Mentors / Admins)
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isSavingCompetency, setIsSavingCompetency] = useState(false);
  const [recordPeriod, setRecordPeriod] = useState('Month 1 Sprint Evaluation');
  const [recordSkills, setRecordSkills] = useState<{ skillName: string; score: number; maxScore: number }[]>([
    { skillName: 'Design Systems & Figma Tokens', score: 85, maxScore: 100 },
    { skillName: 'React & Component Architecture', score: 90, maxScore: 100 },
    { skillName: 'RESTful API & Contract Modeling', score: 80, maxScore: 100 },
  ]);
  const [menteesList, setMenteesList] = useState<User[]>([]);
  const [selectedMenteeId, setSelectedMenteeId] = useState('');
  const [recordError, setRecordError] = useState('');

  // Create / Edit PDP Modal state
  const [isPdpModalOpen, setIsPdpModalOpen] = useState(false);
  const [isSavingPdp, setIsSavingPdp] = useState(false);
  const [pdpTitle, setPdpTitle] = useState('Senior Systems Fellowship Growth Plan');
  const [pdpTargetRole, setPdpTargetRole] = useState('Production Design Technologist');
  const [pdpModalError, setPdpModalError] = useState('');

  // Add Goal Modal state
  const [isAddGoalModalOpen, setIsAddGoalModalOpen] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTargetDate, setNewGoalTargetDate] = useState('');
  const [newGoalNotes, setNewGoalNotes] = useState('');
  const [isSavingGoal, setIsSavingGoal] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadCompetencies = useCallback(async () => {
    setIsLoadingCompetencies(true);
    setCompetenciesError('');
    try {
      const data = await growthService.getMyCompetencies();
      setCompetencies(data);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setCompetenciesError(
        errObj.response?.data?.message || errObj.message || 'Failed to load competency scores.'
      );
    } finally {
      setIsLoadingCompetencies(false);
    }
  }, []);

  const loadPdp = useCallback(async () => {
    setIsLoadingPdp(true);
    setPdpError('');
    try {
      const data = await growthService.getMyPdp();
      setPdp(Array.isArray(data) ? (data[0] || null) : data);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setPdpError(
        errObj.response?.data?.message || errObj.message || 'Failed to load Personal Development Plan.'
      );
    } finally {
      setIsLoadingPdp(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const [compData, pdpData] = await Promise.all([
          growthService.getMyCompetencies().catch(() => []),
          growthService.getMyPdp().catch(() => null),
        ]);
        if (!isMounted) return;
        setCompetencies(compData);
        setPdp(Array.isArray(pdpData) ? (pdpData[0] || null) : pdpData);
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string };
        setCompetenciesError(errObj.message || 'Error loading growth data.');
      } finally {
        if (isMounted) {
          setIsLoadingCompetencies(false);
          setIsLoadingPdp(false);
        }
      }
    };
    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch mentees list if mentor or admin
  useEffect(() => {
    if (isMentorOrAdmin) {
      let isMounted = true;
      const fetchMentees = async () => {
        try {
          const users: User[] = await userService.listUsers();
          if (isMounted) {
            const internsOnly = users.filter((u: User) => u.role === 'INTERN');
            setMenteesList(internsOnly);
            if (internsOnly.length > 0) {
              setSelectedMenteeId(internsOnly[0].id);
            }
          }
        } catch {
          // Ignore
        }
      };
      void fetchMentees();
      return () => {
        isMounted = false;
      };
    }
  }, [isMentorOrAdmin]);

  // Handle Record Competency Assessment
  const handleSaveCompetency = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUserId = selectedMenteeId || user?.id;
    if (!targetUserId) {
      setRecordError('Target fellow intern must be selected.');
      return;
    }

    setIsSavingCompetency(true);
    setRecordError('');

    try {
      const totalScore = recordSkills.reduce((acc, s) => acc + s.score, 0);
      const totalMax = recordSkills.reduce((acc, s) => acc + s.maxScore, 0);
      const overall = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

      const created = await growthService.createCompetency({
        userId: targetUserId,
        periodLabel: recordPeriod.trim(),
        skills: recordSkills,
        overallScore: overall,
      });

      setCompetencies((prev) => [created, ...prev]);
      setToast({
        message: 'Competency assessment benchmark recorded!',
        type: 'success',
      });

      setIsRecordModalOpen(false);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setRecordError(
        errObj.response?.data?.message || errObj.message || 'Failed to record competency assessment.'
      );
    } finally {
      setIsSavingCompetency(false);
    }
  };

  // Handle Create PDP
  const handleSavePdp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdpTitle.trim() || !pdpTargetRole.trim()) {
      setPdpModalError('Title and Target Role are required.');
      return;
    }

    setIsSavingPdp(true);
    setPdpModalError('');

    try {
      const created = await growthService.createPdp({
        title: pdpTitle.trim(),
        targetRole: pdpTargetRole.trim(),
        goals: [],
      });

      setPdp(created);
      setToast({
        message: 'Personal Development Plan initialized!',
        type: 'celebrate',
      });
      setIsPdpModalOpen(false);
    } catch (err: unknown) {
      const errObj = err as { message?: string; response?: { data?: { message?: string } } };
      setPdpModalError(
        errObj.response?.data?.message || errObj.message || 'Failed to initialize PDP.'
      );
    } finally {
      setIsSavingPdp(false);
    }
  };

  // Handle Add Goal to PDP
  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdp || !newGoalTitle.trim()) return;

    setIsSavingGoal(true);
    try {
      const newGoal: PdpGoal = {
        id: `goal_${Date.now()}`,
        title: newGoalTitle.trim(),
        targetDate: newGoalTargetDate || undefined,
        notes: newGoalNotes.trim() || undefined,
        progress: 0,
        status: 'PLANNED',
      };

      const updatedGoals = [...(pdp.goals || []), newGoal];
      const updatedPdp = await growthService.updatePdp(pdp.id, {
        goals: updatedGoals,
      });

      setPdp(updatedPdp);
      setToast({
        message: 'New development milestone goal added to PDP.',
        type: 'success',
      });

      setIsAddGoalModalOpen(false);
      setNewGoalTitle('');
      setNewGoalTargetDate('');
      setNewGoalNotes('');
    } catch {
      setToast({
        message: 'Failed to add goal to development plan.',
        type: 'info',
      });
    } finally {
      setIsSavingGoal(false);
    }
  };

  // Handle Update Goal Progress Slider or Status
  const handleUpdateGoal = async (goalId: string, updates: Partial<PdpGoal>) => {
    if (!pdp) return;

    const updatedGoals = pdp.goals?.map((g) => {
      if (g.id !== goalId) return g;
      const merged = { ...g, ...updates };
      // Auto-update status if progress hits 100%
      if (merged.progress === 100) {
        merged.status = 'COMPLETED';
      } else if (merged.progress > 0 && merged.status === 'PLANNED') {
        merged.status = 'IN_PROGRESS';
      }
      return merged;
    });

    // Optimistic update
    setPdp({ ...pdp, goals: updatedGoals });

    try {
      await growthService.updatePdp(pdp.id, {
        goals: updatedGoals,
      });
    } catch {
      // Revert on failure
      await loadPdp();
    }
  };

  // Handle Delete Goal from PDP
  const handleDeleteGoal = async (goalId: string) => {
    if (!pdp) return;
    const updatedGoals = pdp.goals?.filter((g) => g.id !== goalId) || [];
    setPdp({ ...pdp, goals: updatedGoals });
    try {
      await growthService.updatePdp(pdp.id, {
        goals: updatedGoals,
      });
      setToast({
        message: 'Goal removed from Personal Development Plan.',
        type: 'info',
      });
    } catch {
      await loadPdp();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-[#111827]">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-[#111827]">Skills &amp; Development Plans</h1>
            <Badge variant="in_progress" size="sm">
              Kinetic Growth Engine
            </Badge>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Map professional engineering competencies, assess growth velocity, and track quarterly PDP goals.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {isMentorOrAdmin && activeTab === 'COMPETENCY' && (
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsRecordModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Record Evaluation
            </Button>
          )}

          {activeTab === 'PDP' && pdp && (
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsAddGoalModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Add Growth Goal
            </Button>
          )}
        </div>
      </div>

      {/* 2. Switcher Tabs */}
      <div className="flex items-center space-x-2 p-1 bg-gray-100 rounded-xl w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('COMPETENCY')}
          className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'COMPETENCY'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Competency &amp; Skill Trends</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PDP')}
          className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'PDP'
              ? 'bg-white text-[#6D28D9] shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Personal Development Plan (PDP)</span>
        </button>
      </div>

      {/* 3. Tab 1: Competency & Skill Radar View */}
      {activeTab === 'COMPETENCY' && (
        <div className="space-y-6">
          {/* Telemetry Summary Cards matching Figma 69:1063 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4 bg-white border border-gray-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Overall Competency Rating
              </p>
              <div className="flex items-baseline space-x-1.5 mt-1">
                <span className="text-2xl font-extrabold text-brand-neutral-dark">3.8</span>
                <span className="text-xs text-gray-400 font-semibold">/ 4.0</span>
              </div>
              <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-1" />
                Top 5th percentile across cohort
              </p>
            </Card>

            <Card className="p-4 bg-white border border-gray-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Verified Rubric Audits
              </p>
              <div className="flex items-baseline space-x-1.5 mt-1">
                <span className="text-2xl font-extrabold text-brand-purple">18</span>
                <span className="text-xs text-gray-400 font-semibold">evaluations</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Last calibrated 2 days ago by Lead Mentor
              </p>
            </Card>

            <Card className="p-4 bg-white border border-gray-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Quarterly Velocity
              </p>
              <div className="flex items-baseline space-x-1.5 mt-1">
                <span className="text-2xl font-extrabold text-emerald-600">+28%</span>
                <span className="text-xs text-gray-400 font-semibold">growth</span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Steady surge since Month 1 baseline
              </p>
            </Card>
          </div>

          {isLoadingCompetencies ? (
            <LoadingState type="skeletonCard" count={2} />
          ) : competenciesError ? (
            <ErrorState
              variant="card"
              title="Competency Records Unavailable"
              message={competenciesError}
              onRetry={loadCompetencies}
            />
          ) : competencies.length === 0 ? (
            <EmptyState
              title="No Competency Assessments Logged"
              description="Your mentor evaluations and technical competency reviews will be cataloged here at periodic checkpoints."
              actionLabel={isMentorOrAdmin ? 'Record First Assessment' : 'Refresh Scores'}
              onAction={isMentorOrAdmin ? () => setIsRecordModalOpen(true) : loadCompetencies}
            />
          ) : (
            <div className="space-y-5">
              {competencies.map((comp) => (
                <Card
                  key={comp.id}
                  padding="lg"
                  className="space-y-5 border-gray-200/80 hover:border-purple-200 transition-colors"
                >
                  {/* Evaluation Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <h3 className="text-base font-bold text-[#111827]">{comp.periodLabel}</h3>
                        <Badge variant="achieved" size="sm">
                          Verified Rubric
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-400">
                        Evaluated {formatRelativeTime(comp.createdAt)}
                        {comp.assessor?.fullName && ` by ${comp.assessor.fullName}`}
                      </p>
                    </div>

                    <div className="flex items-center space-x-3 bg-purple-50/60 px-4 py-2 rounded-xl border border-purple-100 shrink-0">
                      <Award className="w-5 h-5 text-[#6D28D9]" />
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-gray-500 block">
                          Overall Score
                        </span>
                        <span className="text-lg font-extrabold text-[#6D28D9]">
                          {comp.overallScore}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Skills Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {comp.skills?.map((skill, sIdx) => {
                      const pct = Math.round((skill.score / (skill.maxScore || 100)) * 100);
                      const tier = getProficiencyTier(pct);

                      return (
                        <div
                          key={sIdx}
                          className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-200 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-gray-800">{skill.skillName}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${tier.color}`}
                            >
                              {tier.label}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px] text-gray-500 font-semibold">
                              <span>Proficiency</span>
                              <span>
                                {skill.score} / {skill.maxScore} ({pct}%)
                              </span>
                            </div>
                            <ProgressBar
                              value={pct}
                              color={pct >= 75 ? 'purple' : pct >= 50 ? 'emerald' : 'amber'}
                              size="sm"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Tab 2: Personal Development Plan (PDP) View */}
      {activeTab === 'PDP' && (
        <div className="space-y-6">
          {isLoadingPdp ? (
            <LoadingState type="skeletonCard" count={2} />
          ) : pdpError ? (
            <ErrorState
              variant="card"
              title="Development Plan Unavailable"
              message={pdpError}
              onRetry={loadPdp}
            />
          ) : !pdp ? (
            <EmptyState
              title="No Development Plan Created Yet"
              description="A Personal Development Plan maps your high-leverage goals, architectural milestones, and leadership targets."
              actionLabel="Create My Development Plan"
              onAction={() => setIsPdpModalOpen(true)}
            />
          ) : (
            <div className="space-y-6">
              {/* PDP Overview Card */}
              <Card
                padding="lg"
                className="bg-gradient-to-r from-purple-900 to-indigo-900 text-white relative overflow-hidden"
              >
                <div className="relative z-10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Target Role: {pdp.targetRole}</span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsAddGoalModalOpen(true)}
                      className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                    >
                      Add Growth Goal
                    </Button>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold">{pdp.title}</h2>
                  <p className="text-xs text-purple-200">
                    Active PDP established {formatRelativeTime(pdp.createdAt)} &bull;{' '}
                    {pdp.goals?.length || 0} tracked goals in progress
                  </p>
                </div>
              </Card>

              {/* Figma Frame 117:7329: Filter & Search Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-gray-50/80 rounded-2xl border border-gray-200/80">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={goalSearchQuery}
                    onChange={(e) => setGoalSearchQuery(e.target.value)}
                    placeholder="Filter goals, tech stack, criteria..."
                    className="w-full px-3.5 py-2 pl-9 rounded-xl border border-gray-200 bg-white text-xs text-brand-neutral-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-purple"
                  />
                  <Target className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                </div>

                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setGoalFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                      goalFilter === 'ALL'
                        ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <span>All Goals</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-gray-100 text-gray-600">
                      {pdp.goals?.length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGoalFilter('IN_PROGRESS')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                      goalFilter === 'IN_PROGRESS'
                        ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <span>In Progress</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-100 text-blue-700">
                      {pdp.goals?.filter((g) => g.status === 'IN_PROGRESS' || (g.progress > 0 && g.progress < 100)).length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGoalFilter('COMPLETED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                      goalFilter === 'COMPLETED'
                        ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <span>Completed</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-700">
                      {pdp.goals?.filter((g) => g.status === 'COMPLETED' || g.progress === 100).length || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGoalFilter('PLANNED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                      goalFilter === 'PLANNED'
                        ? 'bg-white text-brand-purple shadow-xs border border-gray-200'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <span>Planned</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-gray-100 text-gray-600">
                      {pdp.goals?.filter((g) => g.status === 'PLANNED' && g.progress === 0).length || 0}
                    </span>
                  </button>
                </div>
              </div>

              {/* Goals List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#111827] flex items-center space-x-1.5">
                    <Zap className="w-4 h-4 text-[#6D28D9]" />
                    <span>Quarterly Development Goals &amp; Milestones</span>
                  </h3>
                  <span className="text-xs text-gray-500 font-semibold">
                    {pdp.goals?.filter((g) => g.status === 'COMPLETED' || g.progress === 100).length || 0} of{' '}
                    {pdp.goals?.length || 0} Completed
                  </span>
                </div>

                {(!pdp.goals || pdp.goals.length === 0) && (
                  <Card padding="md" className="text-center py-8">
                    <Target className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <h4 className="text-xs font-bold text-gray-700">No Development Goals Listed</h4>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                      Click the &ldquo;Add Growth Goal&rdquo; button above to define specific objectives, target completion dates, and study tasks.
                    </p>
                  </Card>
                )}

                <div className="space-y-4">
                  {pdp.goals
                    ?.filter((goal) => {
                      const isDone = goal.status === 'COMPLETED' || goal.progress === 100;
                      if (goalFilter === 'COMPLETED' && !isDone) return false;
                      if (goalFilter === 'IN_PROGRESS' && (isDone || goal.progress === 0)) return false;
                      if (goalFilter === 'PLANNED' && (isDone || goal.progress > 0)) return false;
                      if (goalSearchQuery.trim()) {
                        const q = goalSearchQuery.toLowerCase();
                        const matchesTitle = goal.title.toLowerCase().includes(q);
                        const matchesNotes = goal.notes?.toLowerCase().includes(q) || false;
                        if (!matchesTitle && !matchesNotes) return false;
                      }
                      return true;
                    })
                    .map((goal) => {
                      const isDone = goal.status === 'COMPLETED' || goal.progress === 100;

                      return (
                        <Card
                          key={goal.id}
                          padding="md"
                          className={`transition-all ${
                            isDone ? 'border-emerald-200 bg-emerald-50/20' : 'hover:border-purple-200'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-start space-x-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateGoal(goal.id, {
                                      status: isDone ? 'IN_PROGRESS' : 'COMPLETED',
                                      progress: isDone ? 50 : 100,
                                    })
                                  }
                                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border transition-all ${
                                    isDone
                                      ? 'bg-emerald-500 border-emerald-500 text-white'
                                      : 'border-gray-300 text-transparent hover:border-[#6D28D9]'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>

                                <div>
                                  <h4
                                    className={`text-sm font-bold ${
                                      isDone ? 'line-through text-gray-400' : 'text-[#111827]'
                                    }`}
                                  >
                                    {goal.title}
                                  </h4>
                                </div>
                              </div>

                              <div className="flex items-center space-x-3 self-end sm:self-auto shrink-0">
                                {goal.targetDate && (
                                  <span className="flex items-center text-xs text-gray-400 font-medium">
                                    <Calendar className="w-3 h-3 mr-1" />
                                    Target: {new Date(goal.targetDate).toLocaleDateString()}
                                  </span>
                                )}
                                <Badge
                                  variant={
                                    isDone
                                      ? 'achieved'
                                      : goal.status === 'IN_PROGRESS'
                                      ? 'in_progress'
                                      : 'not_started'
                                  }
                                  size="sm"
                                >
                                  {isDone
                                    ? 'Achieved'
                                    : goal.status === 'IN_PROGRESS'
                                    ? 'In Progress'
                                    : 'Not Started'}
                                </Badge>
                              </div>
                            </div>

                            {/* Success Measure & Verification Box (Figma 117:7304) */}
                            {goal.notes && (
                              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 mb-1">
                                  Success Measure &amp; Verification
                                </p>
                                <p className="text-xs text-gray-600 leading-relaxed">
                                  {goal.notes}
                                </p>
                              </div>
                            )}

                            {/* Progress Slider */}
                            <div className="space-y-1.5 pt-2 border-t border-gray-100">
                              <div className="flex justify-between text-xs font-semibold text-gray-600">
                                <span>Milestone Completion:</span>
                                <span className="text-[#6D28D9] font-bold">{goal.progress}%</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                value={goal.progress}
                                onChange={(e) =>
                                  handleUpdateGoal(goal.id, {
                                    progress: parseInt(e.target.value, 10) || 0,
                                  })
                                }
                                className="w-full accent-[#6D28D9] cursor-pointer"
                              />
                            </div>

                            {/* Card Footer Actions */}
                            <div className="flex items-center justify-between pt-1">
                              <div className="flex items-center space-x-1.5 text-[11px] text-gray-400">
                                <Sparkles className="w-3 h-3 text-brand-purple" />
                                <span>Mentor Checkpoint Scheduled</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteGoal(goal.id)}
                                className="text-xs text-red-500 hover:text-red-700 flex items-center space-x-1 font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Goal</span>
                              </button>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Mentor Record Competency Assessment Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        title="Record Competency Evaluation"
        size="lg"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsRecordModalOpen(false)}
              disabled={isSavingCompetency}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={isSavingCompetency}
              onClick={handleSaveCompetency}
            >
              Log Evaluation
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveCompetency} className="space-y-4">
          {recordError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {recordError}
            </div>
          )}

          {menteesList.length > 0 && (
            <Select
              label="Select Fellow Intern"
              value={selectedMenteeId}
              onChange={(e) => setSelectedMenteeId(e.target.value)}
              options={menteesList.map((m) => ({ value: m.id, label: m.fullName }))}
              required
            />
          )}

          <Input
            label="Evaluation Period Label"
            value={recordPeriod}
            onChange={(e) => setRecordPeriod(e.target.value)}
            placeholder="e.g. Month 1 Midpoint Technical Defense"
            required
          />

          {/* Dynamic Skills Rows */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700 uppercase">
                Evaluated Skill Dimensions
              </span>
              <button
                type="button"
                onClick={() =>
                  setRecordSkills((prev) => [
                    ...prev,
                    { skillName: '', score: 80, maxScore: 100 },
                  ])
                }
                className="text-xs font-bold text-[#6D28D9] hover:underline"
              >
                + Add Skill
              </button>
            </div>

            {recordSkills.map((skill, idx) => (
              <div key={idx} className="flex items-center space-x-2">
                <Input
                  placeholder="Skill Name (e.g. SQL Optimization)"
                  value={skill.skillName}
                  onChange={(e) => {
                    const name = e.target.value;
                    setRecordSkills((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, skillName: name } : s))
                    );
                  }}
                  className="flex-1"
                />
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={String(skill.score)}
                  onChange={(e) => {
                    const sc = parseInt(e.target.value, 10) || 0;
                    setRecordSkills((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, score: sc } : s))
                    );
                  }}
                  className="w-20 text-center font-bold"
                />
                <span className="text-xs text-gray-400 font-bold">/ 100</span>
                {recordSkills.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRecordSkills((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </form>
      </Modal>

      {/* 6. Create PDP Modal */}
      <Modal
        isOpen={isPdpModalOpen}
        onClose={() => setIsPdpModalOpen(false)}
        title="Initialize Personal Development Plan"
        size="md"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsPdpModalOpen(false)}
              disabled={isSavingPdp}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={isSavingPdp}
              onClick={handleSavePdp}
            >
              Save Plan
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSavePdp} className="space-y-4">
          {pdpModalError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {pdpModalError}
            </div>
          )}

          <Input
            label="Plan Title"
            value={pdpTitle}
            onChange={(e) => setPdpTitle(e.target.value)}
            placeholder="e.g. Full-Stack Systems Engineer 2025"
            required
          />

          <Input
            label="Target Career Role"
            value={pdpTargetRole}
            onChange={(e) => setPdpTargetRole(e.target.value)}
            placeholder="e.g. Senior Frontend Architect"
            required
          />
        </form>
      </Modal>

      {/* 7. Add Goal Modal */}
      <Modal
        isOpen={isAddGoalModalOpen}
        onClose={() => setIsAddGoalModalOpen(false)}
        title="Add Development Goal"
        size="md"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setIsAddGoalModalOpen(false)}
              disabled={isSavingGoal}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={isSavingGoal}
              onClick={handleAddGoal}
            >
              Add Goal
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddGoal} className="space-y-4">
          <Input
            label="Goal Objective"
            value={newGoalTitle}
            onChange={(e) => setNewGoalTitle(e.target.value)}
            placeholder="e.g. Master React Concurrency & Suspense streaming"
            required
          />

          <Input
            label="Target Date"
            type="date"
            value={newGoalTargetDate}
            onChange={(e) => setNewGoalTargetDate(e.target.value)}
          />

          <Textarea
            label="Implementation Notes & Milestones"
            value={newGoalNotes}
            onChange={(e) => setNewGoalNotes(e.target.value)}
            rows={3}
            placeholder="Key resources, book chapters, or code repositories to complete..."
          />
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

export default GrowthPage;
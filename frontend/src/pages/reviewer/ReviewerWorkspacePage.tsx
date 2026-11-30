import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert,
  Search,
  CheckCircle,
  Clock,
  ExternalLink,
  Award,
  Layers,
  GraduationCap,
  Sparkles,
  RefreshCw,
  FolderGit2,
  FileCode,
  Eye,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, Badge, Button, Input, Select, ProgressBar, Modal, LoadingState, EmptyState } from '../../components/common';
import { adminService } from '../../services';
import type { ReviewerOverviewData } from '../../types';

export const ReviewerWorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<ReviewerOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedIntern, setSelectedIntern] = useState<ReviewerOverviewData['interns'][0] | null>(null);

  const fetchOverview = async () => {
    setIsLoading(true);
    try {
      const overview = await adminService.getReviewerOverview();
      setData(overview);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    adminService
      .getReviewerOverview()
      .then((res) => {
        if (isMounted) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredInterns = useMemo(() => {
    if (!data?.interns) return [];
    return data.interns.filter((intern) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        intern.fullName.toLowerCase().includes(q) ||
        intern.email.toLowerCase().includes(q) ||
        (intern.latestDeliverable?.title || '').toLowerCase().includes(q);

      const trackName = intern.track?.name || '';
      const matchesTrack = trackFilter === 'ALL' || trackName === trackFilter;
      const matchesStatus = statusFilter === 'ALL' || intern.status === statusFilter;

      return matchesSearch && matchesTrack && matchesStatus;
    });
  }, [data, searchQuery, trackFilter, statusFilter]);

  if (isLoading || !data) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6">
        <LoadingState type="fullPage" message="Hydrating Evaluator Workspace and cohort deliverables..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-xs select-none">
      {/* 1. Persistent Evaluator Access Mode Advisory Bar (Figma frame 117:3617) */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-amber-500/30 relative overflow-hidden">
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/30">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <span className="font-extrabold uppercase tracking-wider text-amber-300 text-[10px]">
                Read-Only Access Mode: Evaluator Station
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-gray-200">
                Spring 2025 Cycle
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Reviewer Workspace &amp; Assessment Defense
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Curriculum deliverables, live repositories, and rubric criteria are scoped for objective defense evaluation without administrative edit or deletion privileges.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchOverview}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh Evaluator Feed
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/review-queue')}
              className="bg-[#6D28D9] hover:bg-[#5B21B6] text-white"
              leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
            >
              Open Active Review Queue
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Four Evaluator Summary KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Assigned Fellows</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#6D28D9] flex items-center justify-center">
              <GraduationCap className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{data.stats.totalInterns}</span>
            <span className="text-[11px] text-purple-700 font-semibold">3 Tracks Covered</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Weekly Active Rate</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{data.stats.activeWeeklyRate}%</span>
            <span className="text-[11px] text-emerald-600 font-semibold">High Velocity</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Milestones Achieved</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{data.stats.milestonesAchievedPct}%</span>
            <span className="text-[11px] text-indigo-600 font-semibold">On-schedule</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Assessment Average</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{data.stats.assessmentAvgPct}%</span>
            <span className="text-[11px] text-amber-600 font-semibold">Standard Rubric</span>
          </div>
        </Card>
      </div>

      {/* 3. Search and Filters */}
      <Card className="p-4 bg-white border border-gray-200">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fellow name, email, or deliverable keyword..."
              leftIcon={<Search className="w-4 h-4 text-gray-400" />}
            />
          </div>

          <div className="sm:col-span-3">
            <Select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Learning Tracks' },
                { value: 'UI_UX', label: 'UI/UX Product Design' },
                { value: 'FRONTEND', label: 'Frontend Engineering' },
                { value: 'BACKEND', label: 'Backend Distributed Systems' },
              ]}
            />
          </div>

          <div className="sm:col-span-3">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Performance Tiers' },
                { value: 'EXCELLING', label: 'Excelling (90%+ Avg)' },
                { value: 'ON_TRACK', label: 'On Track' },
                { value: 'AT_RISK', label: 'At Risk / Needs Defense' },
              ]}
            />
          </div>
        </div>
      </Card>

      {/* 4. Evaluator Intern Roster & Deliverables Audit Table */}
      <Card className="overflow-hidden p-0 border border-gray-200 shadow-xs bg-white">
        {filteredInterns.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<GraduationCap className="w-8 h-8 text-gray-400" />}
              title="No Fellows Found"
              description="No interns match your current evaluator filter criteria."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setTrackFilter('ALL');
                setStatusFilter('ALL');
              }}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Intern / Fellow</th>
                  <th className="py-3.5 px-4">Discipline &amp; Velocity</th>
                  <th className="py-3.5 px-4">Milestone Progress</th>
                  <th className="py-3.5 px-4">Assessment Avg</th>
                  <th className="py-3.5 px-4">Capstone Status</th>
                  <th className="py-3.5 px-4">Latest Deliverable</th>
                  <th className="py-3.5 px-4 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInterns.map((intern) => {
                  const initials = intern.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('');

                  const milestonePct = Math.round(
                    (intern.milestonesCompleted / (intern.totalMilestones || 12)) * 100
                  );

                  return (
                    <tr
                      key={intern.id}
                      onClick={() => setSelectedIntern(intern)}
                      className="hover:bg-purple-50/20 transition-colors cursor-pointer group"
                    >
                      {/* 1. Fellow info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#6D28D9] to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-[#111827] flex items-center space-x-1.5">
                              <span>{intern.fullName}</span>
                              <Badge
                                variant={
                                  intern.status === 'EXCELLING'
                                    ? 'achieved'
                                    : intern.status === 'AT_RISK'
                                    ? 'error'
                                    : 'in_progress'
                                }
                              >
                                {intern.status.replace(/_/g, ' ')}
                              </Badge>
                            </div>
                            <span className="text-[11px] text-gray-400">{intern.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Track & Velocity */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="font-bold text-gray-800 block">
                            {intern.track?.displayName || intern.track?.name}
                          </span>
                          <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] text-purple-700 bg-purple-50 font-bold px-1.5 py-0.2 rounded">
                              {intern.velocityScore}% Velocity
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 3. Milestones */}
                      <td className="py-3.5 px-4">
                        <div className="w-32 space-y-1">
                          <div className="flex justify-between text-[10px] text-gray-600 font-semibold">
                            <span>{milestonePct}%</span>
                            <span>
                              {intern.milestonesCompleted}/{intern.totalMilestones}
                            </span>
                          </div>
                          <ProgressBar
                            value={milestonePct}
                            size="sm"
                            color={milestonePct === 100 ? 'emerald' : 'purple'}
                          />
                        </div>
                      </td>

                      {/* 4. Assessment Average */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1.5">
                          <span className="font-extrabold text-sm text-gray-900">
                            {intern.averageScore}%
                          </span>
                          <span className="text-[10px] text-gray-400">
                            ({intern.assessmentsCompleted} passed)
                          </span>
                        </div>
                      </td>

                      {/* 5. Capstone */}
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            intern.capstoneStatus === 'APPROVED'
                              ? 'achieved'
                              : intern.capstoneStatus === 'UNDER_REVIEW'
                              ? 'under_review'
                              : intern.capstoneStatus === 'SUBMITTED'
                              ? 'submitted'
                              : 'not_started'
                          }
                        >
                          {intern.capstoneStatus.replace(/_/g, ' ')}
                        </Badge>
                      </td>

                      {/* 6. Latest Deliverable */}
                      <td className="py-3.5 px-4 max-w-xs">
                        {intern.latestDeliverable ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-[#111827] truncate block">
                              {intern.latestDeliverable.title}
                            </span>
                            <div className="flex items-center space-x-1 text-[10px] text-gray-400">
                              <Clock className="w-3 h-3" />
                              <span>{intern.latestDeliverable.submittedAt}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-[11px]">&mdash;</span>
                        )}
                      </td>

                      {/* 7. Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          className="p-1.5 text-gray-400 hover:text-[#6D28D9] hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                          title="Audit Fellow Artifacts"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* 5. Read-Only Artifact & Rubric Defense Modal */}
      {selectedIntern && (
        <Modal
          isOpen={!!selectedIntern}
          onClose={() => setSelectedIntern(null)}
          title={`Evaluator Audit: ${selectedIntern.fullName}`}
          size="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <span className="text-[11px] text-amber-700 font-semibold flex items-center space-x-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Read-Only Defense Audit Mode</span>
              </span>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedIntern(null)}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/review-queue')}
                  leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  Grade in Review Queue
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            {/* Header info card */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Discipline</span>
                <span className="font-bold text-gray-800">{selectedIntern.track?.displayName || selectedIntern.track?.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Velocity</span>
                <span className="font-bold text-[#6D28D9]">{selectedIntern.velocityScore}%</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Milestones</span>
                <span className="font-bold text-emerald-700">{selectedIntern.milestonesCompleted} of {selectedIntern.totalMilestones}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-bold block">Assessment Avg</span>
                <span className="font-bold text-indigo-700">{selectedIntern.averageScore}%</span>
              </div>
            </div>

            {/* Capstone Proposal Status */}
            <div>
              <span className="font-bold text-gray-700 uppercase tracking-wider text-[10px] block mb-1.5">
                Capstone Defense Proposal
              </span>
              <div className="p-3 rounded-xl border border-gray-200 bg-white flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#111827] block text-sm">
                    {selectedIntern.capstoneTitle || 'Autonomous Distributed Microservices & Performance Profiler'}
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Comprehensive full-stack architecture defense and live demonstration
                  </span>
                </div>
                <Badge variant={selectedIntern.capstoneStatus === 'APPROVED' ? 'achieved' : 'under_review'}>
                  {selectedIntern.capstoneStatus.replace(/_/g, ' ')}
                </Badge>
              </div>
            </div>

            {/* Latest Submitted Artifacts */}
            <div>
              <span className="font-bold text-gray-700 uppercase tracking-wider text-[10px] block mb-1.5">
                Submitted Technical Deliverables
              </span>
              <div className="space-y-2">
                <div className="p-3 rounded-xl border border-purple-100 bg-purple-50/40 flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <FolderGit2 className="w-4 h-4 text-[#6D28D9]" />
                    <div>
                      <span className="font-bold text-gray-800 block">
                        {selectedIntern.latestDeliverable?.title || 'Production Component Library & Design Tokens'}
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Submitted: {selectedIntern.latestDeliverable?.submittedAt || 'Today, 14:40 GMT'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-purple-700 bg-white font-bold px-2 py-0.5 rounded border border-purple-200">
                    Pull Request Verified
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-gray-200 bg-white flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <FileCode className="w-4 h-4 text-emerald-600" />
                    <div>
                      <span className="font-bold text-gray-800 block">
                        Automated Unit &amp; E2E Test Suite (Coverage: 94.2%)
                      </span>
                      <span className="text-[10px] text-gray-500">Playwright &amp; Vitest CI Artifact</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded">
                    Passing
                  </span>
                </div>
              </div>
            </div>

            {/* Rubric Criteria Evaluation Preview */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-[11px]">Evaluator Rubric Criteria Standard</span>
                <span className="text-[10px] text-slate-500">Total Weight: 100 pts</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
                  <span className="font-medium text-slate-700">1. Production Code Quality &amp; Clean Architecture</span>
                  <span className="font-bold text-emerald-600 flex items-center space-x-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>30 / 30 pts</span>
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
                  <span className="font-medium text-slate-700">2. Test Coverage &amp; Edge Case Resilience</span>
                  <span className="font-bold text-emerald-600 flex items-center space-x-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>25 / 25 pts</span>
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
                  <span className="font-medium text-slate-700">3. WCAG Accessibility &amp; Cross-Device Responsiveness</span>
                  <span className="font-bold text-emerald-600 flex items-center space-x-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>25 / 25 pts</span>
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
                  <span className="font-medium text-slate-700">4. Live Defense Walkthrough &amp; System Justification</span>
                  <span className="font-bold text-purple-700 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Defense Scheduled</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

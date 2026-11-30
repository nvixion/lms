import React, { useState, useEffect } from 'react';
import {
  Download,
  Printer,
  TrendingUp,
  Award,
  Users,
  CheckCircle,
  AlertTriangle,
  Layers,
  Sparkles,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { Card, Badge, Button, Select, ProgressBar, LoadingState } from '../../components/common';
import { adminService, cohortService } from '../../services';
import type { CohortReportSummary, Cohort } from '../../types';

export const ReportsPage: React.FC = () => {
  const [report, setReport] = useState<CohortReportSummary | null>(null);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [selectedCohortId, setSelectedCohortId] = useState<string>('cohort-2025-spring');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      adminService.getCohortReports(selectedCohortId),
      cohortService.getCohorts().catch(() => []),
    ])
      .then(([rep, coh]) => {
        if (!isMounted) return;
        setReport(rep);
        setCohorts(coh);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCohortId]);

  const handleExportCSV = () => {
    if (!report) return;
    adminService.exportCohortReportCsv(report);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  if (isLoading || !report) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6">
        <LoadingState type="fullPage" message="Compiling cohort analytics and velocity metrics..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 text-xs select-none print:p-0 print:space-y-4">
      {/* 1. Top Executive Report Header & Export Actions */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-lg border border-purple-800/40 print:bg-white print:text-black print:border-none print:p-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-purple-400/20 text-purple-200 text-[10px] font-bold border border-purple-400/30 print:hidden">
                Executive Reporting &amp; Gradebook
              </span>
              <span className="text-gray-300 font-medium text-[11px] flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{report.cycle}</span>
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white print:text-black">
              Cohort Performance &amp; Analytics
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed print:text-gray-600">
              Aggregated curriculum progression, rubric defense grades, and multi-track milestone completion metrics across the Academy.
            </p>
          </div>

          {/* Controls: Cohort Select, CSV, PDF Print */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
            <div className="w-48">
              <Select
                value={selectedCohortId}
                onChange={(e) => setSelectedCohortId(e.target.value)}
                options={[
                  { value: 'cohort-2025-spring', label: 'Spring 2025 Cohort' },
                  ...cohorts.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintPDF}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20"
              leftIcon={<Printer className="w-3.5 h-3.5" />}
            >
              Export PDF / Print
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExportCSV}
              leftIcon={<Download className="w-3.5 h-3.5" />}
              className="bg-[#6D28D9] hover:bg-[#5B21B6] text-white"
            >
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Top Metric KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Enrolled Fellows</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#6D28D9] flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{report.totalInterns}</span>
            <span className="text-[11px] text-emerald-600 font-semibold">{report.activeInterns} Active (96%)</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Cohort Velocity</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{report.avgProgress}%</span>
            <span className="text-[11px] text-emerald-600 font-semibold">On-track schedule</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Assessment Rubric Avg</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{report.avgAssessmentScore}%</span>
            <span className="text-[11px] text-purple-700 font-semibold">Systems grade</span>
          </div>
        </Card>

        <Card className="p-4 bg-white border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-500 uppercase">Milestones Completed</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-black text-gray-900">{report.milestoneCompletionRate}%</span>
            <span className="text-[11px] text-indigo-600 font-semibold">12 Core Deliverables</span>
          </div>
        </Card>
      </div>

      {/* 3. Cross-Track Performance Comparison Section */}
      <Card className="p-5 bg-white border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-extrabold text-sm text-[#111827] flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-[#6D28D9]" />
              <span>Cross-Track Discipline Velocity &amp; Benchmark</span>
            </h2>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Comparative completion rates and rubric scores across UI/UX, Frontend, and Backend engineering tracks.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {report.tracks.map((trk) => {
            const trackDisplayName =
              trk.trackName === 'UI_UX'
                ? 'UI/UX Product Design'
                : trk.trackName === 'FRONTEND'
                ? 'Frontend Engineering'
                : 'Backend Distributed Systems';

            return (
              <div
                key={trk.trackName}
                className="p-4 rounded-xl border border-gray-200 bg-[#F8FAFC] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-gray-900">{trackDisplayName}</span>
                  <Badge variant="in_progress">{trk.internCount} Fellows</Badge>
                </div>

                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-gray-600 mb-1">
                      <span>Curriculum Progression</span>
                      <span className="text-[#6D28D9] font-bold">{trk.avgProgress}%</span>
                    </div>
                    <ProgressBar value={trk.avgProgress} size="sm" color="purple" />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-gray-600 mb-1">
                      <span>Assessment Score Avg</span>
                      <span className="text-emerald-700 font-bold">{trk.avgAssessmentScore}%</span>
                    </div>
                    <ProgressBar value={trk.avgAssessmentScore} size="sm" color="emerald" />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-gray-600 mb-1">
                      <span>Milestones Achieved</span>
                      <span className="text-indigo-700 font-bold">{trk.milestoneCompletionRate}%</span>
                    </div>
                    <ProgressBar value={trk.milestoneCompletionRate} size="sm" color="purple" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 4. Leaderboard & At-Risk Intervention Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <Card className="p-5 bg-white border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <h3 className="font-extrabold text-sm text-[#111827]">
                High-Velocity Fellows &amp; Honors
              </h3>
            </div>
            <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
              90%+ Standard
            </span>
          </div>

          <div className="space-y-2.5">
            {report.topPerformers.map((performer, idx) => (
              <div
                key={performer.id}
                className="p-3 rounded-xl border border-gray-100 bg-[#F8FAFC] flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-7 h-7 rounded-full bg-purple-100 text-[#6D28D9] font-black flex items-center justify-center text-xs">
                    #{idx + 1}
                  </div>
                  <div>
                    <span className="font-bold text-[#111827] block">{performer.fullName}</span>
                    <span className="text-[10px] text-gray-500">
                      {performer.track} • {performer.milestonesCompleted} Milestones Passed
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-black text-sm text-emerald-700 block">{performer.score}%</span>
                  <span className="text-[10px] text-purple-700 font-semibold">{performer.velocity}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* At-Risk Interns */}
        <Card className="p-5 bg-white border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h3 className="font-extrabold text-sm text-[#111827]">
                At-Risk Fellows Requiring Intervention
              </h3>
            </div>
            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
              Needs Mentorship Action
            </span>
          </div>

          <div className="space-y-2.5">
            {report.atRiskInterns.map((risk) => (
              <div
                key={risk.id}
                className="p-3 rounded-xl border border-amber-200/80 bg-amber-50/30 flex items-center justify-between"
              >
                <div>
                  <span className="font-bold text-[#111827] block">{risk.fullName}</span>
                  <span className="text-[10px] text-amber-800 font-semibold">
                    {risk.track} • {risk.missedDeadlines} missed deadlines • Last active {risk.lastActive}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-rose-700 block">
                    {risk.progress}% Overall
                  </span>
                  <Button variant="outline" size="sm" className="mt-1 text-[10px] h-6 px-2">
                    Schedule 1:1
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 5. Executive Graduation & Capstone Clearance Standard */}
      <Card className="p-4 bg-emerald-50/50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-[#111827] text-xs">
              Spring 2025 Capstone Defense Eligibility Standard
            </h4>
            <p className="text-[11px] text-gray-600">
              Fellows require a minimum 80% aggregate assessment average and all 12 completed milestones to defend before the review board.
            </p>
          </div>
        </div>

        <div className="shrink-0 flex items-center space-x-2">
          <Badge variant="achieved">{report.capstoneDefenseRate}% Cohort Defense Clearance</Badge>
        </div>
      </Card>
    </div>
  );
};

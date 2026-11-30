import api from './api';
import type {
  Role,
  AuditLogEntry,
  AuditLogCategory,
  RolePermissionItem,
  CohortReportSummary,
  ReviewerOverviewData,
  UserWithStats,
} from '../types';

// Mock default audit logs aligned with Figma frame 69:1982
const DEFAULT_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-101',
    actorId: 'usr-adm-1',
    actorName: 'Dr. Rachel Vance',
    actorEmail: 'r.vance@nvixion.edu',
    actorRole: 'ADMIN',
    action: 'ROLE_PROMOTION',
    category: 'ROLE_CHANGES',
    targetEntity: 'Ayo-Oluwa Emmanuel (Intern)',
    targetId: 'usr-int-084',
    details: 'Upgraded role permissions from INTERN to REVIEWER for Spring Capstone Panel.',
    beforeState: { role: 'INTERN' },
    afterState: { role: 'REVIEWER' },
    ipAddress: '192.168.1.104',
    userAgent: 'Chrome 122.0.0 / macOS Sonoma',
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: 'log-102',
    actorId: 'usr-men-3',
    actorName: 'Marcus Vance',
    actorEmail: 'm.vance@nvixion.edu',
    actorRole: 'MENTOR',
    action: 'GRADE_OVERRIDE',
    category: 'GRADE_CHANGES',
    targetEntity: 'Milestone 3.3: Interactive LMS Component Library',
    targetId: 'ms-sub-303',
    details: 'Recalibrated design rubric score from 4.2 to 4.9 following live critique revision.',
    beforeState: { score: 4.2, status: 'CHANGES_REQUESTED' },
    afterState: { score: 4.9, status: 'APPROVED' },
    ipAddress: '10.0.4.15',
    userAgent: 'Brave 1.63 / Windows 11',
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
  },
  {
    id: 'log-103',
    actorId: 'usr-adm-2',
    actorName: 'System Security Controller',
    actorEmail: 'security@nvixion.edu',
    actorRole: 'ADMIN',
    action: 'SESSION_REVOCATION',
    category: 'SENSITIVE_ACTIVITY',
    targetEntity: 'Session Token #9822-sec',
    targetId: 'tok-9822',
    details: 'Terminated inactive OAuth session following multiple simultaneous device logins.',
    beforeState: { activeSessions: 3 },
    afterState: { activeSessions: 1 },
    ipAddress: '172.16.0.42',
    userAgent: 'Security Daemon v2.4',
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
  },
  {
    id: 'log-104',
    actorId: 'usr-adm-1',
    actorName: 'Dr. Rachel Vance',
    actorEmail: 'r.vance@nvixion.edu',
    actorRole: 'ADMIN',
    action: 'ASSESSMENT_DELETED',
    category: 'DELETIONS',
    targetEntity: 'Draft Quiz: Legacy Node.js v14 Benchmarks',
    targetId: 'asm-draft-04',
    details: 'Permanently deleted deprecated curriculum quiz module.',
    beforeState: { status: 'DRAFT', questionsCount: 5 },
    afterState: { status: 'DELETED' },
    ipAddress: '192.168.1.104',
    userAgent: 'Chrome 122.0.0 / macOS Sonoma',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  },
  {
    id: 'log-105',
    actorId: 'usr-men-1',
    actorName: 'Sarah Al-Mansoor',
    actorEmail: 's.almansoor@nvixion.edu',
    actorRole: 'MENTOR',
    action: 'RUBRIC_SCORE_COMMITTED',
    category: 'GRADE_CHANGES',
    targetEntity: 'Milestone 2.1: Wireframing & Information Architecture',
    targetId: 'ms-sub-201',
    details: 'Published formal evaluation (Grade: 98%) with 4 rubric feedback tags.',
    beforeState: { status: 'UNDER_REVIEW' },
    afterState: { status: 'APPROVED', score: 98 },
    ipAddress: '192.168.1.88',
    userAgent: 'Safari 17.2 / macOS Sonoma',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
  },
  {
    id: 'log-106',
    actorId: 'usr-adm-1',
    actorName: 'Dr. Rachel Vance',
    actorEmail: 'r.vance@nvixion.edu',
    actorRole: 'ADMIN',
    action: '2FA_ENFORCEMENT_POLICY',
    category: 'SENSITIVE_ACTIVITY',
    targetEntity: 'Spring 2025 Cohort Security Policy',
    targetId: 'pol-sec-2025',
    details: 'Updated global organization security policy to require mandatory WebAuthn/TOTP.',
    beforeState: { twoFactorRequired: false },
    afterState: { twoFactorRequired: true },
    ipAddress: '192.168.1.104',
    userAgent: 'Chrome 122.0.0 / macOS Sonoma',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
  },
];

// RBAC Matrix definitions based on backend/src/config/permissions.js
const RBAC_PERMISSION_MATRIX: RolePermissionItem[] = [
  {
    id: 'perm-1',
    category: 'Curriculum & Learning',
    permission: 'View Curriculum & Lessons',
    code: 'view:curriculum',
    description: 'Browse tracks, modules, lessons, and learning resources.',
    roles: { INTERN: true, MENTOR: true, REVIEWER: true, ADMIN: true },
  },
  {
    id: 'perm-2',
    category: 'Curriculum & Learning',
    permission: 'Complete Lessons & Progress',
    code: 'complete:lessons',
    description: 'Mark lessons as completed and track individual learning path progress.',
    roles: { INTERN: true, MENTOR: false, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-3',
    category: 'Curriculum & Learning',
    permission: 'Author & Manage Curriculum',
    code: 'manage:curriculum',
    description: 'Create, edit, version, and publish modules, lessons, and learning paths.',
    roles: { INTERN: false, MENTOR: true, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-4',
    category: 'Milestones & Submissions',
    permission: 'Submit Milestone Deliverables',
    code: 'submit:milestones',
    description: 'Upload repositories, Figma files, live links, and defense notes.',
    roles: { INTERN: true, MENTOR: false, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-5',
    category: 'Milestones & Submissions',
    permission: 'Grade & Review Milestones',
    code: 'review:milestones',
    description: 'Inspect deliverables, submit rubric scores, and approve or request changes.',
    roles: { INTERN: false, MENTOR: true, REVIEWER: true, ADMIN: true },
  },
  {
    id: 'perm-6',
    category: 'Milestones & Submissions',
    permission: 'Manage Milestones Definition',
    code: 'manage:milestones',
    description: 'Create, update, reorder, or delete milestone requirements.',
    roles: { INTERN: false, MENTOR: true, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-7',
    category: 'Capstones & Defense',
    permission: 'Submit Capstone Defense',
    code: 'submit:capstones',
    description: 'Submit capstone proposal, artifacts, architecture, and schedule defense.',
    roles: { INTERN: true, MENTOR: false, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-8',
    category: 'Capstones & Defense',
    permission: 'Review Capstone Deliverables',
    code: 'review:capstones',
    description: 'Participate in capstone evaluation defense panels and grade deliverables.',
    roles: { INTERN: false, MENTOR: true, REVIEWER: true, ADMIN: true },
  },
  {
    id: 'perm-9',
    category: 'Administration & System',
    permission: 'View User Directory',
    code: 'view:users',
    description: 'Browse users, mentor assignments, and profile metadata.',
    roles: { INTERN: false, MENTOR: true, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-10',
    category: 'Administration & System',
    permission: 'Manage Users & Roles',
    code: 'manage:users',
    description: 'Assign roles, change cohort/track enrollments, and verify accounts.',
    roles: { INTERN: false, MENTOR: false, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-11',
    category: 'Administration & System',
    permission: 'Security Audit Logs',
    code: 'view:audit_logs',
    description: 'Access complete tamper-evident audit logs of sensitive system operations.',
    roles: { INTERN: false, MENTOR: false, REVIEWER: false, ADMIN: true },
  },
  {
    id: 'perm-12',
    category: 'Administration & System',
    permission: 'Cohort Analytics & Reports',
    code: 'view:analytics',
    description: 'Export cohort gradebooks, track velocity charts, and executive CSV reports.',
    roles: { INTERN: false, MENTOR: true, REVIEWER: false, ADMIN: true },
  },
];

// Default Cohort Report Data
const DEFAULT_COHORT_REPORT: CohortReportSummary = {
  cohortId: 'cohort-2025-spring',
  cohortName: 'Spring 2025 Cohort Cycle',
  cycle: 'Executive Kinetic LMS • Spring 2025',
  totalInterns: 48,
  activeInterns: 46,
  avgProgress: 72,
  avgAssessmentScore: 89.4,
  milestoneCompletionRate: 84,
  capstoneDefenseRate: 65,
  tracks: [
    {
      trackName: 'UI_UX',
      internCount: 16,
      avgProgress: 78,
      avgAssessmentScore: 92.1,
      milestoneCompletionRate: 88,
    },
    {
      trackName: 'FRONTEND',
      internCount: 18,
      avgProgress: 71,
      avgAssessmentScore: 88.5,
      milestoneCompletionRate: 83,
    },
    {
      trackName: 'BACKEND',
      internCount: 14,
      avgProgress: 67,
      avgAssessmentScore: 87.6,
      milestoneCompletionRate: 81,
    },
  ],
  topPerformers: [
    {
      id: 'int-1',
      fullName: 'Ayo-Oluwa Emmanuel',
      track: 'UI_UX',
      score: 98,
      velocity: '94% Velocity',
      milestonesCompleted: 12,
    },
    {
      id: 'int-2',
      fullName: 'Sarah Al-Mansoor',
      track: 'FRONTEND',
      score: 96,
      velocity: '91% Velocity',
      milestonesCompleted: 11,
    },
    {
      id: 'int-3',
      fullName: 'Dev Patel',
      track: 'BACKEND',
      score: 94,
      velocity: '89% Velocity',
      milestonesCompleted: 11,
    },
    {
      id: 'int-4',
      fullName: 'Liam Chen',
      track: 'UI_UX',
      score: 93,
      velocity: '88% Velocity',
      milestonesCompleted: 10,
    },
  ],
  atRiskInterns: [
    {
      id: 'int-risk-1',
      fullName: 'Michael Torres',
      track: 'BACKEND',
      missedDeadlines: 2,
      lastActive: '3 days ago',
      progress: 42,
    },
    {
      id: 'int-risk-2',
      fullName: 'Chloe Dupont',
      track: 'FRONTEND',
      missedDeadlines: 1,
      lastActive: '4 days ago',
      progress: 51,
    },
  ],
};

// Default Reviewer Overview aligned with Figma frame 117:3617
const DEFAULT_REVIEWER_OVERVIEW: ReviewerOverviewData = {
  stats: {
    totalInterns: 48,
    activeWeeklyRate: 94,
    milestonesAchievedPct: 86,
    assessmentAvgPct: 91,
  },
  interns: [
    {
      id: 'rev-int-1',
      fullName: 'Ayo-Oluwa Emmanuel',
      email: 'a.emmanuel@nvixion.edu',
      track: {
        id: 'trk-1',
        name: 'UI_UX',
        description: 'Product Design & Design Systems',
        createdAt: '',
        updatedAt: '',
      },
      cohort: {
        id: 'coh-1',
        name: 'Spring 2025 Cohort',
        startDate: '2025-02-01',
        endDate: '2025-06-30',
        createdAt: '',
        updatedAt: '',
      },
      milestonesCompleted: 12,
      totalMilestones: 12,
      assessmentsCompleted: 6,
      totalAssessments: 6,
      averageScore: 98,
      capstoneStatus: 'UNDER_REVIEW',
      capstoneTitle: 'Systems-Grade Design System & Component Governance',
      velocityScore: 94,
      status: 'EXCELLING',
      latestDeliverable: {
        id: 'del-101',
        title: 'Milestone 3.3: Interactive LMS Component Library in Figma',
        submittedAt: 'Today, 14:40 GMT',
        status: 'SUBMITTED',
        type: 'MILESTONE',
      },
    },
    {
      id: 'rev-int-2',
      fullName: 'Sarah Al-Mansoor',
      email: 's.almansoor@nvixion.edu',
      track: {
        id: 'trk-2',
        name: 'FRONTEND',
        description: 'React, TypeScript & Web Performance',
        createdAt: '',
        updatedAt: '',
      },
      cohort: {
        id: 'coh-1',
        name: 'Spring 2025 Cohort',
        startDate: '2025-02-01',
        endDate: '2025-06-30',
        createdAt: '',
        updatedAt: '',
      },
      milestonesCompleted: 11,
      totalMilestones: 12,
      assessmentsCompleted: 6,
      totalAssessments: 6,
      averageScore: 96,
      capstoneStatus: 'APPROVED',
      capstoneTitle: 'High-Throughput Reactive Analytics Dashboard',
      velocityScore: 91,
      status: 'EXCELLING',
      latestDeliverable: {
        id: 'del-102',
        title: 'Milestone 4.2: End-to-End Automated Test Suite & CI/CD Pipeline',
        submittedAt: 'Yesterday, 18:20 GMT',
        status: 'UNDER_REVIEW',
        type: 'MILESTONE',
      },
    },
    {
      id: 'rev-int-3',
      fullName: 'Dev Patel',
      email: 'd.patel@nvixion.edu',
      track: {
        id: 'trk-3',
        name: 'BACKEND',
        description: 'Distributed Systems & Microservices',
        createdAt: '',
        updatedAt: '',
      },
      cohort: {
        id: 'coh-1',
        name: 'Spring 2025 Cohort',
        startDate: '2025-02-01',
        endDate: '2025-06-30',
        createdAt: '',
        updatedAt: '',
      },
      milestonesCompleted: 10,
      totalMilestones: 12,
      assessmentsCompleted: 5,
      totalAssessments: 6,
      averageScore: 92,
      capstoneStatus: 'SUBMITTED',
      capstoneTitle: 'High-Concurrency Rate-Limiter & Event Streaming Service',
      velocityScore: 88,
      status: 'ON_TRACK',
      latestDeliverable: {
        id: 'del-103',
        title: 'Milestone 3.4: Distributed Redis Cache & Invalidation Protocol',
        submittedAt: '2 days ago',
        status: 'SUBMITTED',
        type: 'MILESTONE',
      },
    },
    {
      id: 'rev-int-4',
      fullName: 'Liam Chen',
      email: 'l.chen@nvixion.edu',
      track: {
        id: 'trk-1',
        name: 'UI_UX',
        description: 'Product Design & Design Systems',
        createdAt: '',
        updatedAt: '',
      },
      cohort: {
        id: 'coh-1',
        name: 'Spring 2025 Cohort',
        startDate: '2025-02-01',
        endDate: '2025-06-30',
        createdAt: '',
        updatedAt: '',
      },
      milestonesCompleted: 10,
      totalMilestones: 12,
      assessmentsCompleted: 5,
      totalAssessments: 6,
      averageScore: 89,
      capstoneStatus: 'NOT_STARTED',
      capstoneTitle: 'Mobile Native Flow & Accessibility Guidelines',
      velocityScore: 85,
      status: 'ON_TRACK',
      latestDeliverable: {
        id: 'del-104',
        title: 'Milestone 3.1: WCAG 2.1 AAA Accessibility Token Spec',
        submittedAt: '3 days ago',
        status: 'CHANGES_REQUESTED',
        type: 'MILESTONE',
      },
    },
    {
      id: 'rev-int-5',
      fullName: 'Michael Torres',
      email: 'm.torres@nvixion.edu',
      track: {
        id: 'trk-3',
        name: 'BACKEND',
        description: 'Distributed Systems & Microservices',
        createdAt: '',
        updatedAt: '',
      },
      cohort: {
        id: 'coh-1',
        name: 'Spring 2025 Cohort',
        startDate: '2025-02-01',
        endDate: '2025-06-30',
        createdAt: '',
        updatedAt: '',
      },
      milestonesCompleted: 6,
      totalMilestones: 12,
      assessmentsCompleted: 3,
      totalAssessments: 6,
      averageScore: 74,
      capstoneStatus: 'NOT_STARTED',
      velocityScore: 62,
      status: 'AT_RISK',
      latestDeliverable: {
        id: 'del-105',
        title: 'Milestone 2.3: Database Migration & Index Optimization Plan',
        submittedAt: '5 days ago',
        status: 'SUBMITTED',
        type: 'MILESTONE',
      },
    },
  ],
};

export const adminService = {
  /**
   * Fetch audit logs
   * GET /api/audit-logs
   */
  async getAuditLogs(params?: {
    category?: AuditLogCategory;
    search?: string;
  }): Promise<AuditLogEntry[]> {
    try {
      const res = await api.get('/audit-logs', { params });
      const payload = res.data?.data || res.data;
      if (Array.isArray(payload) && payload.length > 0) {
        return payload;
      }
    } catch {
      // Fallback to mock logs if backend endpoint is not yet migrated
    }

    let logs = [...DEFAULT_AUDIT_LOGS];
    if (params?.category && params.category !== 'ALL') {
      logs = logs.filter((l) => l.category === params.category);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      logs = logs.filter(
        (l) =>
          l.actorName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.targetEntity.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q)
      );
    }
    return logs;
  },

  /**
   * Update user role (calls backend assign or update admin)
   * PATCH /api/users/:id/assign
   */
  async updateUserRole(userId: string, role: Role): Promise<UserWithStats> {
    try {
      const res = await api.patch(`/users/${userId}/assign`, { role });
      return res.data?.data || res.data;
    } catch {
      const resFallback = await api.patch(`/users/${userId}`, { role });
      return resFallback.data?.data || resFallback.data;
    }
  },

  /**
   * Get the RBAC permission matrix
   */
  getPermissionMatrix(): RolePermissionItem[] {
    return RBAC_PERMISSION_MATRIX;
  },

  /**
   * Fetch Cohort Reports & Analytics
   * GET /api/reports/cohorts
   */
  async getCohortReports(cohortId?: string): Promise<CohortReportSummary> {
    try {
      const res = await api.get('/reports/cohorts', { params: { cohortId } });
      const payload = res.data?.data || res.data;
      if (payload && payload.cohortId) {
        return payload;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_COHORT_REPORT;
  },

  /**
   * Export Cohort Report as CSV
   */
  exportCohortReportCsv(report: CohortReportSummary): void {
    const headers = [
      'Intern Name',
      'Track',
      'Milestones Completed',
      'Average Assessment Score',
      'Velocity Status',
    ];

    const rows = [
      ...report.topPerformers.map((p) => [
        `"${p.fullName}"`,
        `"${p.track}"`,
        p.milestonesCompleted,
        `${p.score}%`,
        `"${p.velocity}"`,
      ]),
      ...report.atRiskInterns.map((r) => [
        `"${r.fullName}"`,
        `"${r.track}"`,
        `${r.progress}% overall`,
        'Needs Review',
        `"At Risk (${r.missedDeadlines} missed deadlines)"`,
      ]),
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `nviXion_${report.cohortName.replace(/\s+/g, '_')}_Report.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  /**
   * Fetch Reviewer Cohort Overview
   * GET /api/reviewers/overview
   */
  async getReviewerOverview(params?: {
    trackId?: string;
    cohortId?: string;
  }): Promise<ReviewerOverviewData> {
    try {
      const res = await api.get('/reviewers/overview', { params });
      const payload = res.data?.data || res.data;
      if (payload && payload.stats) {
        return payload;
      }
    } catch {
      // Fallback
    }

    let interns = [...DEFAULT_REVIEWER_OVERVIEW.interns];
    if (params?.trackId) {
      interns = interns.filter((i) => i.track?.id === params.trackId || i.track?.name === params.trackId);
    }
    if (params?.cohortId) {
      interns = interns.filter((i) => i.cohort?.id === params.cohortId);
    }

    return {
      stats: DEFAULT_REVIEWER_OVERVIEW.stats,
      interns,
    };
  },
};

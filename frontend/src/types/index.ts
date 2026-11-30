export type Role = 'INTERN' | 'MENTOR' | 'ADMIN' | 'REVIEWER';
export type UserRole = Role;

export type TrackName = 'UI_UX' | 'FRONTEND' | 'BACKEND';

export interface Cohort {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Track {
  id: string;
  name: TrackName;
  displayName?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isVerified: boolean;
  bio?: string;
  avatarUrl?: string;
  skills?: string[];
  portfolioLinks?: string[];
  cohort?: Cohort | string;
  cohortId?: string;
  track?: Track | TrackName | string;
  trackId?: string;
  primaryMentor?: User | string;
  primaryMentorId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthDataPayload {
  user: User;
  accessToken: string;
  refreshToken?: string;
  tokens?: AuthTokens;
}

export interface AuthResponse {
  success?: boolean;
  message?: string;
  user?: User;
  accessToken?: string;
  refreshToken?: string;
  tokens?: AuthTokens;
  data?: AuthDataPayload;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  errors?: Record<string, string[]>;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// ----------------------------------------------------
// Curriculum, Lessons, Milestones & Progress Types
// ----------------------------------------------------

export type LessonType = 'READING' | 'VIDEO' | 'EXERCISE' | 'QUIZ' | string;

export type MilestoneStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ACHIEVED'
  | 'REVISION_REQUIRED';

export interface LessonVersion {
  version: string;
  updatedAt?: string;
  timestamp?: string;
  author?: string;
  notes?: string;
  changesSummary?: string;
}

export interface LessonComment {
  id: string;
  lessonId: string;
  userId?: string;
  user?: {
    id: string;
    fullName: string;
    role: Role;
    avatarUrl?: string;
  };
  author?: {
    id: string;
    fullName: string;
    role?: Role;
    avatarUrl?: string;
  };
  comment?: string;
  text?: string;
  createdAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  content?: string | null;
  richContent?: string | null;
  resourceUrl?: string | null;
  videoUrl?: string | null;
  attachmentUrl?: string | null;
  order: number;
  durationMins: number;
  type: LessonType;
  moduleId: string;
  version?: string;
  versionHistory?: LessonVersion[];
  isBookmarked?: boolean;
  isPublished?: boolean;
  module?: {
    id: string;
    title: string;
    order?: number;
    learningPathId?: string;
    learningPath?: {
      id: string;
      title: string;
      track?: Track;
    };
  };
  isCompleted?: boolean;
  completed?: boolean;
  isUnlocked?: boolean;
  prerequisiteModuleTitle?: string | null;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MilestoneReviewHistory {
  id: string;
  status: string;
  signOffStatus: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED' | string;
  score?: number | null;
  feedback?: string | null;
  reviewerName?: string;
  reviewerRole?: string;
  createdAt?: string;
  timestamp?: string;
}

export interface MilestoneSubmission {
  id: string;
  milestoneId: string;
  milestone?: {
    id: string;
    title: string;
    rubricCriteria?: string[];
    module?: any;
  };
  internId: string;
  intern?: {
    id: string;
    fullName: string;
    role?: Role;
    email?: string;
  };
  artifactUrl: string;
  repoUrl?: string | null;
  designUrl?: string | null;
  fileUrl?: string | null;
  notes?: string | null;
  version: string;
  status: MilestoneStatus;
  signOffStatus?: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  score?: number | null;
  feedback?: string | null;
  reviewerId?: string | null;
  reviewer?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  submittedAt: string;
  reviewedAt?: string | null;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string | null;
  order?: number;
  dueDate?: string | null;
  rubricCriteria?: string[];
  moduleId?: string;
  moduleTitle?: string;
  module?: {
    id: string;
    title: string;
  };
  status?: MilestoneStatus;
  signOffStatus?: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  completed?: boolean;
  score?: number | null;
  feedback?: string | null;
  repoUrl?: string | null;
  designUrl?: string | null;
  fileUrl?: string | null;
  artifactUrl?: string | null;
  submissions?: MilestoneSubmission[];
  mySubmission?: MilestoneSubmission | null;
  latestSubmission?: MilestoneSubmission | null;
  reviewHistory?: MilestoneReviewHistory[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Module {
  id: string;
  title: string;
  description?: string | null;
  order: number;
  durationMins: number;
  dueDate?: string | null;
  learningPathId: string;
  learningPathTitle?: string;
  lessons?: Lesson[];
  milestones?: Milestone[];
  totalLessons?: number;
  completedLessons?: number;
  progressPercentage?: number;
  isCompleted?: boolean;
  isUnlocked?: boolean;
  prerequisiteModuleId?: string | null;
  prerequisiteModuleTitle?: string | null;
  progress?: {
    totalLessons: number;
    completedLessons: number;
    progressPercentage: number;
    isCompleted: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface NextLessonInfo {
  id: string;
  title: string;
  order?: number;
  durationMins?: number;
  type?: string;
  moduleId?: string;
  moduleTitle?: string;
  learningPathId?: string;
}

export interface LearningPath {
  id: string;
  title: string;
  description?: string | null;
  trackId: string;
  track?: Track;
  cohortId?: string | null;
  cohort?: Cohort;
  modules?: Module[];
  totalModules?: number;
  completedModules?: number;
  totalLessons?: number;
  completedLessons?: number;
  progressPercentage?: number;
  completionPercentage?: number;
  nextLesson?: NextLessonInfo | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface LessonCompletionResponse {
  lessonId: string;
  isCompleted: boolean;
  completed: boolean;
  completedAt?: string | null;
  moduleProgress: {
    moduleId: string;
    totalLessons: number;
    completedLessons: number;
    progressPercentage: number;
    isCompleted: boolean;
  };
  learningPathProgress: {
    learningPathId: string;
    totalLessons: number;
    completedLessons: number;
    progressPercentage: number;
  };
}

export interface MilestonesSummary {
  totalMilestones: number;
  submittedMilestones: number;
  achievedMilestones: number;
  pendingReviewMilestones: number;
  milestones: Milestone[];
}

export interface ProgressOverview {
  user: User;
  track?: Track | null;
  cohort?: Cohort | null;
  totalLessons: number;
  completedLessons: number;
  progressPercentage: number;
  totalModules: number;
  completedModules: number;
  nextLesson?: NextLessonInfo | null;
  modules: Module[];
  milestonesSummary: MilestonesSummary;
}

// ----------------------------------------------------
// Notifications & Preferences Types
// ----------------------------------------------------

export type NotificationType =
  | 'MENTOR_FEEDBACK'
  | 'REVIEW_UPDATE'
  | 'OVERDUE_ASSESSMENT'
  | 'OVERDUE_MILESTONE'
  | 'UPCOMING_DEADLINE'
  | string;

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  linkUrl?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationPreferences {
  id?: string;
  userId?: string;
  mentorFeedback: boolean;
  reviewUpdates: boolean;
  overdueAssessments: boolean;
  overdueMilestones: boolean;
  upcomingDeadlines: boolean;
  emailDigest?: boolean;
}

export interface NotificationsListResponse {
  notifications: Notification[];
  unreadCount: number;
  total: number;
}

// ----------------------------------------------------
// Cohort & User Management Types
// ----------------------------------------------------

export interface CohortDetail extends Cohort {
  description?: string | null;
  membersCount?: number;
  internsCount?: number;
  mentorsCount?: number;
  reviewersCount?: number;
  averageProgressPercentage?: number;
  assignedTracks?: Track[];
  users?: User[];
  learningPaths?: LearningPath[];
}

export interface CreateCohortPayload {
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

export interface UpdateCohortPayload {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
}

export interface CsvEnrollmentRow {
  fullName: string;
  email: string;
  trackCode?: string;
  mentorEmail?: string;
}

export interface CsvEnrollmentResponse {
  cohortId: string;
  enrolledCount: number;
  createdUsers: number;
  updatedUsers: number;
  errors: Array<{ email: string; reason: string }>;
}

export interface AssignUserPayload {
  cohortId?: string | null;
  trackId?: string | null;
  primaryMentorId?: string | null;
  role?: Role;
}

export interface UserProgressStats {
  completedLessonsCount: number;
  totalTrackLessons: number;
  progressPercentage: number;
  totalMilestoneSubmissions: number;
  achievedMilestonesCount: number;
}

export interface UserWithStats extends User {
  progressStats?: UserProgressStats;
}

// ----------------------------------------------------
// Capstone Workspace & 5-Stage Workflow Types
// ----------------------------------------------------

export type CapstoneStage =
  | 'PRD_SIGNOFF'
  | 'DESIGN_REVIEW'
  | 'MVP_DEMO'
  | 'MIDPOINT_REVIEW'
  | 'FINAL_DEMO';

export type CapstoneReviewStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'CHANGES_REQUESTED'
  | 'APPROVED';

export interface CapstoneSprintPlan {
  sprint: number;
  goal: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PLANNED' | string;
  dueDate?: string;
}

export interface CapstoneDeliverable {
  id: string;
  title: string;
  url?: string | null;
  status: 'PENDING' | 'SUBMITTED' | 'APPROVED' | string;
  submittedAt?: string | null;
}

export interface CapstoneCheckpoint {
  id: string;
  title: string;
  date?: string;
  completed: boolean;
}

export interface CapstoneReview {
  id: string;
  capstoneId: string;
  stage: CapstoneStage;
  status: CapstoneReviewStatus;
  artifactUrl?: string | null;
  notes?: string | null;
  feedback?: string | null;
  score?: number | null;
  reviewerId?: string | null;
  reviewer?: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  } | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CapstoneProject {
  id: string;
  cohortId: string;
  title: string;
  projectScope: string;
  repoUrl?: string | null;
  figmaUrl?: string | null;
  liveDemoUrl?: string | null;
  sprintPlans?: CapstoneSprintPlan[];
  deliverables?: CapstoneDeliverable[];
  checkpoints?: CapstoneCheckpoint[];
  cohort?: Cohort;
  reviews?: CapstoneReview[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SubmitCapstoneStagePayload {
  artifactUrl: string;
  notes?: string;
}

export interface ReviewCapstoneStagePayload {
  status: CapstoneReviewStatus;
  feedback?: string;
  score?: number;
  notes?: string;
}

// ----------------------------------------------------
// Assessments, Quizzes & Rubrics Types
// ----------------------------------------------------

export type AssessmentType = 'QUIZ' | 'ASSIGNMENT';

export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';

export interface AssessmentQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  options: string[];
  correctAnswers?: string[];
  points: number;
}

export interface RubricCriterion {
  id: string;
  name: string;
  description?: string;
  maxScore: number;
}

export interface Assessment {
  id: string;
  title: string;
  description?: string;
  type: AssessmentType;
  instructions?: string | null;
  durationMinutes?: number | null;
  maxAttempts: number;
  allowLate: boolean;
  allowResubmit: boolean;
  randomizeQuestions?: boolean;
  dueDate?: string | null;
  deadline?: string | null;
  myLatestAttempt?: AssessmentAttempt | null;
  myAttemptsCount?: number;
  questions?: AssessmentQuestion[];
  rubricCriteria?: RubricCriterion[];
  isPublished: boolean;
  trackId?: string | null;
  moduleId?: string | null;
  track?: Track;
  module?: Module;
  createdAt?: string;
  updatedAt?: string;
}

export interface CriterionScore {
  criterionId: string;
  score: number;
  feedback?: string;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  userId: string;
  attemptNumber: number;
  answers?: Record<string, any>;
  fileUrl?: string | null;
  notes?: string | null;
  score?: number | null;
  maxScore?: number | null;
  pointsEarned?: number | null;
  totalPoints?: number | null;
  isLate: boolean;
  status: 'SUBMITTED' | 'GRADED' | 'REVISION_REQUIRED' | 'APPROVED' | 'CHANGES_REQUESTED' | string;
  criterionScores?: CriterionScore[];
  mentorFeedback?: string | null;
  reviewerId?: string | null;
  reviewer?: {
    id: string;
    fullName: string;
    role: Role;
  } | null;
  gradedAt?: string | null;
  createdAt: string;
  submittedAt?: string;
  assessment?: Assessment;
  user?: User;
}

// ----------------------------------------------------
// Competencies & Personal Development Plan (PDP) Types
// ----------------------------------------------------

export interface CompetencySkill {
  skillName: string;
  score: number;
  maxScore?: number;
}

export interface CompetencyAssessment {
  id: string;
  userId: string;
  assessorId: string;
  periodLabel: string;
  skills: CompetencySkill[];
  overallScore: number;
  createdAt: string;
  assessor?: {
    id: string;
    fullName: string;
    role: Role;
  };
  user?: User;
}

export interface PdpGoal {
  id: string;
  title: string;
  targetDate?: string;
  progress: number;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'NOT_STARTED' | string;
  notes?: string;
}

export interface PersonalDevelopmentPlan {
  id: string;
  userId: string;
  title: string;
  targetRole: string;
  goals: PdpGoal[];
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------
// System Security & Audit Logging Types
// ----------------------------------------------------

export type AuditLogCategory =
  | 'ALL'
  | 'ROLE_CHANGES'
  | 'GRADE_CHANGES'
  | 'DELETIONS'
  | 'SENSITIVE_ACTIVITY';

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: Role;
  actorAvatar?: string;
  action: string;
  category: AuditLogCategory;
  targetEntity: string;
  targetId?: string;
  details: string;
  beforeState?: string | Record<string, any>;
  afterState?: string | Record<string, any>;
  ipAddress: string;
  userAgent?: string;
  createdAt: string;
}

// ----------------------------------------------------
// RBAC Roles & Permissions Matrix Types
// ----------------------------------------------------

export interface RolePermissionItem {
  id: string;
  category: string;
  permission: string;
  code: string;
  description: string;
  roles: {
    INTERN: boolean;
    MENTOR: boolean;
    REVIEWER: boolean;
    ADMIN: boolean;
  };
}

// ----------------------------------------------------
// Cohort Performance & Reports Types
// ----------------------------------------------------

export interface TrackReportStat {
  trackName: string;
  internCount: number;
  avgProgress: number;
  avgAssessmentScore: number;
  milestoneCompletionRate: number;
}

export interface CohortReportSummary {
  cohortId: string;
  cohortName: string;
  cycle: string;
  totalInterns: number;
  activeInterns: number;
  avgProgress: number;
  avgAssessmentScore: number;
  milestoneCompletionRate: number;
  capstoneDefenseRate: number;
  tracks: TrackReportStat[];
  topPerformers: Array<{
    id: string;
    fullName: string;
    avatarUrl?: string;
    track: string;
    score: number;
    velocity: string;
    milestonesCompleted: number;
  }>;
  atRiskInterns: Array<{
    id: string;
    fullName: string;
    avatarUrl?: string;
    track: string;
    missedDeadlines: number;
    lastActive: string;
    progress: number;
  }>;
}

// ----------------------------------------------------
// Reviewer Workspace & Evaluator Types
// ----------------------------------------------------

export interface ReviewerOverviewData {
  stats: {
    totalInterns: number;
    activeWeeklyRate: number;
    milestonesAchievedPct: number;
    assessmentAvgPct: number;
  };
  interns: Array<{
    id: string;
    fullName: string;
    email: string;
    avatarUrl?: string;
    track: Track;
    cohort: Cohort;
    milestonesCompleted: number;
    totalMilestones: number;
    assessmentsCompleted: number;
    totalAssessments: number;
    averageScore: number;
    capstoneStatus: string;
    capstoneTitle?: string;
    velocityScore: number;
    status: 'ON_TRACK' | 'AT_RISK' | 'EXCELLING' | string;
    latestDeliverable?: {
      id: string;
      title: string;
      submittedAt: string;
      status: string;
      type: 'MILESTONE' | 'CAPSTONE' | 'ASSESSMENT';
    };
  }>;
}




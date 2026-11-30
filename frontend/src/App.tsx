import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './components/layout';
import { ProtectedRoute } from './components/common';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { EmailVerificationPage } from './pages/auth/EmailVerificationPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { LearningPage } from './pages/learning/LearningPage';
import { LessonDetailsPage } from './pages/learning/LessonDetailsPage';
import { MilestonesPage } from './pages/milestones/MilestonesPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { ReviewQueuePage } from './pages/review/ReviewQueuePage';
import { MenteesPage } from './pages/mentees/MenteesPage';
import { CohortsPage } from './pages/admin/CohortsPage';
import { UsersPage } from './pages/admin/UsersPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';
import { ReviewerWorkspacePage } from './pages/reviewer/ReviewerWorkspacePage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { CapstonePage } from './pages/capstone/CapstonePage';
import { AssessmentsPage } from './pages/assessments/AssessmentsPage';
import { GrowthPage } from './pages/growth/GrowthPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<EmailVerificationPage />} />

          {/* Protected Routes wrapped in MainLayout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/learning" element={<LearningPage />} />
              <Route path="/learning/lessons/:lessonId" element={<LessonDetailsPage />} />
              <Route path="/milestones" element={<MilestonesPage />} />
              <Route path="/assessments" element={<AssessmentsPage />} />
              <Route path="/growth" element={<GrowthPage />} />
              <Route path="/capstone" element={<CapstonePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />

              {/* Reviewer Workspace Route */}
              <Route
                path="/reviewer"
                element={
                  <ProtectedRoute allowedRoles={['REVIEWER', 'ADMIN']}>
                    <ReviewerWorkspacePage />
                  </ProtectedRoute>
                }
              />

              {/* Analytics & Reports Route */}
              <Route
                path="/reports"
                element={
                  <ProtectedRoute allowedRoles={['MENTOR', 'ADMIN']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />

              {/* Mentor / Reviewer / Admin Routes */}
              <Route
                path="/review-queue"
                element={
                  <ProtectedRoute allowedRoles={['MENTOR', 'REVIEWER', 'ADMIN']}>
                    <ReviewQueuePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mentees"
                element={
                  <ProtectedRoute allowedRoles={['MENTOR', 'ADMIN']}>
                    <MenteesPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin Exclusive Routes */}
              <Route
                path="/cohorts"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <CohortsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Route>

          {/* Catch-all redirect to Dashboard */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;

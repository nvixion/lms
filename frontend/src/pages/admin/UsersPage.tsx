import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  Badge,
  Button,
  Input,
  Select,
  Modal,
  ProgressBar,
  LoadingState,
  ErrorState,
} from '../../components/common';
import {
  UserPlus,
  Search,
  Filter,
  UserCheck,
  GraduationCap,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Check,
  X,
  Shield,
  Users,
} from 'lucide-react';
import { userService, cohortService, adminService } from '../../services';
import type { Role, UserWithStats, Cohort, Track, AssignUserPayload } from '../../types';

export const UsersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'DIRECTORY' | 'RBAC_MATRIX'>('DIRECTORY');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [usersList, setUsersList] = useState<UserWithStats[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [trackFilter, setTrackFilter] = useState('ALL');

  // Assign Modal state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [targetUser, setTargetUser] = useState<UserWithStats | null>(null);
  const [assignPayload, setAssignPayload] = useState<AssignUserPayload>({
    cohortId: '',
    trackId: '',
    primaryMentorId: '',
    role: 'INTERN',
  });
  const [isAssignSubmitting, setIsAssignSubmitting] = useState(false);
  const [assignError, setAssignError] = useState('');

  // Dismiss toast
  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const permissionsMatrix = useMemo(() => adminService.getPermissionMatrix(), []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [usersRes, cohortsRes, tracksRes] = await Promise.all([
        userService.listUsers().catch(() => []),
        cohortService.getCohorts().catch(() => []),
        userService.getTracks().catch(() => []),
      ]);

      setCohorts(cohortsRes);
      setTracks(tracksRes);

      if (usersRes && usersRes.length > 0) {
        setUsersList(usersRes);
      } else {
        // Fallback realistic user roster if database is fresh
        setUsersList([
          {
            id: 'u1',
            fullName: 'Ayooluwa Emmanuel',
            email: 'a.emmanuel@nvixion.edu',
            role: 'INTERN',
            isVerified: true,
            trackId: 't_frontend',
            track: 'FRONTEND',
            cohortId: 'c1',
            cohort: '2025 Summer Sprint',
            primaryMentor: 'Marcus Vance',
            primaryMentorId: 'u2',
            progressStats: {
              completedLessonsCount: 16,
              totalTrackLessons: 24,
              progressPercentage: 68,
              totalMilestoneSubmissions: 3,
              achievedMilestonesCount: 2,
            },
          },
          {
            id: 'u2',
            fullName: 'Marcus Vance',
            email: 'm.vance@nvixion.edu',
            role: 'MENTOR',
            isVerified: true,
            trackId: 't_design',
            track: 'UI_UX',
            cohortId: 'c1',
            cohort: '2025 Summer Sprint',
          },
          {
            id: 'u3',
            fullName: 'Dev Patel',
            email: 'd.patel@nvixion.edu',
            role: 'INTERN',
            isVerified: true,
            trackId: 't_backend',
            track: 'BACKEND',
            cohortId: 'c1',
            cohort: '2025 Summer Sprint',
            primaryMentor: 'Marcus Vance',
            primaryMentorId: 'u2',
            progressStats: {
              completedLessonsCount: 11,
              totalTrackLessons: 24,
              progressPercentage: 45,
              totalMilestoneSubmissions: 2,
              achievedMilestonesCount: 1,
            },
          },
          {
            id: 'u4',
            fullName: 'Sarah Al-Mansoor',
            email: 's.mansoor@nvixion.edu',
            role: 'INTERN',
            isVerified: true,
            trackId: 't_design',
            track: 'UI_UX',
            cohortId: 'c1',
            cohort: '2025 Summer Sprint',
            primaryMentor: 'Marcus Vance',
            primaryMentorId: 'u2',
            progressStats: {
              completedLessonsCount: 24,
              totalTrackLessons: 24,
              progressPercentage: 100,
              totalMilestoneSubmissions: 4,
              achievedMilestonesCount: 4,
            },
          },
          {
            id: 'u5',
            fullName: 'Dr. Katherine Bell',
            email: 'k.bell@nvixion.edu',
            role: 'REVIEWER',
            isVerified: true,
            cohortId: 'c1',
            cohort: '2025 Summer Sprint',
          },
          {
            id: 'u6',
            fullName: 'Louna Narch',
            email: 'l.narch@nvixion.edu',
            role: 'ADMIN',
            isVerified: true,
            cohort: 'Executive Leadership',
          },
        ]);
      }
    } catch (err: unknown) {
      const errObj = err as { message?: string };
      setErrorMessage(errObj.message || 'Failed to load user directory.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const [usersRes, cohortsRes, tracksRes] = await Promise.all([
          userService.listUsers().catch(() => []),
          cohortService.getCohorts().catch(() => []),
          userService.getTracks().catch(() => []),
        ]);
        if (!isMounted) return;

        setCohorts(cohortsRes);
        setTracks(tracksRes);

        if (usersRes && usersRes.length > 0) {
          setUsersList(usersRes);
        } else {
          setUsersList([
            {
              id: 'u1',
              fullName: 'Ayooluwa Emmanuel',
              email: 'a.emmanuel@nvixion.edu',
              role: 'INTERN',
              isVerified: true,
              trackId: 't_frontend',
              track: 'FRONTEND',
              cohortId: 'c1',
              cohort: '2025 Summer Sprint',
              primaryMentor: 'Marcus Vance',
              primaryMentorId: 'u2',
              progressStats: {
                completedLessonsCount: 16,
                totalTrackLessons: 24,
                progressPercentage: 68,
                totalMilestoneSubmissions: 3,
                achievedMilestonesCount: 2,
              },
            },
            {
              id: 'u2',
              fullName: 'Marcus Vance',
              email: 'm.vance@nvixion.edu',
              role: 'MENTOR',
              isVerified: true,
              trackId: 't_design',
              track: 'UI_UX',
              cohortId: 'c1',
              cohort: '2025 Summer Sprint',
            },
            {
              id: 'u3',
              fullName: 'Dev Patel',
              email: 'd.patel@nvixion.edu',
              role: 'INTERN',
              isVerified: true,
              trackId: 't_backend',
              track: 'BACKEND',
              cohortId: 'c1',
              cohort: '2025 Summer Sprint',
              primaryMentor: 'Marcus Vance',
              primaryMentorId: 'u2',
              progressStats: {
                completedLessonsCount: 11,
                totalTrackLessons: 24,
                progressPercentage: 45,
                totalMilestoneSubmissions: 2,
                achievedMilestonesCount: 1,
              },
            },
            {
              id: 'u4',
              fullName: 'Sarah Al-Mansoor',
              email: 's.mansoor@nvixion.edu',
              role: 'INTERN',
              isVerified: true,
              trackId: 't_design',
              track: 'UI_UX',
              cohortId: 'c1',
              cohort: '2025 Summer Sprint',
              primaryMentor: 'Marcus Vance',
              primaryMentorId: 'u2',
              progressStats: {
                completedLessonsCount: 24,
                totalTrackLessons: 24,
                progressPercentage: 100,
                totalMilestoneSubmissions: 4,
                achievedMilestonesCount: 4,
              },
            },
            {
              id: 'u5',
              fullName: 'Dr. Katherine Bell',
              email: 'k.bell@nvixion.edu',
              role: 'REVIEWER',
              isVerified: true,
              cohortId: 'c1',
              cohort: '2025 Summer Sprint',
            },
            {
              id: 'u6',
              fullName: 'Louna Narch',
              email: 'l.narch@nvixion.edu',
              role: 'ADMIN',
              isVerified: true,
              cohort: 'Executive Leadership',
            },
          ]);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string };
        setErrorMessage(errObj.message || 'Failed to load user directory.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filtered Users List
  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;

    const userTrackName =
      typeof u.track === 'object' && u.track !== null
        ? u.track.name
        : typeof u.track === 'string'
        ? u.track
        : '';
    const matchesTrack = trackFilter === 'ALL' || userTrackName === trackFilter;

    return matchesSearch && matchesRole && matchesTrack;
  });

  // Open Assign Modal
  const handleOpenAssignModal = (user: UserWithStats) => {
    setTargetUser(user);
    const existingCohortId =
      typeof user.cohort === 'object' && user.cohort !== null
        ? user.cohort.id
        : user.cohortId || '';

    const existingTrackId =
      typeof user.track === 'object' && user.track !== null
        ? user.track.id
        : user.trackId || (typeof user.track === 'string' ? user.track : '');

    const existingMentorId =
      typeof user.primaryMentor === 'object' && user.primaryMentor !== null
        ? user.primaryMentor.id
        : user.primaryMentorId || '';

    setAssignPayload({
      cohortId: existingCohortId,
      trackId: existingTrackId,
      primaryMentorId: existingMentorId,
      role: user.role,
    });
    setAssignError('');
    setIsAssignModalOpen(true);
  };

  // Submit Assign Modal
  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUser) return;
    setIsAssignSubmitting(true);
    setAssignError('');

    try {
      const updatedUser = await userService.assignUser(targetUser.id, {
        cohortId: assignPayload.cohortId || null,
        trackId: assignPayload.trackId || null,
        primaryMentorId: assignPayload.primaryMentorId || null,
        role: assignPayload.role,
      });

      // Update in local state
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, ...updatedUser } : u))
      );
      setIsAssignModalOpen(false);
      setToastMessage(`Assignment updated successfully for ${targetUser.fullName}.`);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setAssignError(
        errObj.response?.data?.message || errObj.message || 'Failed to update user assignment.'
      );
    } finally {
      setIsAssignSubmitting(false);
    }
  };

  // Quick Role Change via dropdown
  const handleQuickRoleChange = async (userId: string, newRole: Role) => {
    try {
      await adminService.updateUserRole(userId, newRole);
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      setToastMessage(`Platform role updated to ${newRole}.`);
    } catch {
      setToastMessage('Failed to update role. Please try again.');
    }
  };

  // List of mentors for pairing dropdown
  const mentorsList = usersList.filter((u) => u.role === 'MENTOR');

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <LoadingState type="fullPage" message="Hydrating intern roster and learning metrics..." />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <ErrorState
          title="User Directory Offline"
          message={errorMessage}
          onRetry={loadData}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto select-none text-xs">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-[#6D28D9] font-bold text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <Check className="w-4 h-4 text-[#6D28D9]" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-purple-400 hover:text-purple-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-2xl font-bold text-[#111827]">
              {activeTab === 'DIRECTORY'
                ? 'Intern Roster & Assignments'
                : 'Role-Based Access Control (RBAC) Matrix'}
            </h1>
            <Badge variant="error">Security Admin</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {activeTab === 'DIRECTORY'
              ? 'Assign students to learning tracks (UI/UX, Frontend, Backend), cohorts, and 1:1 primary mentors.'
              : 'Governance matrix defining capabilities, authoring rights, and security boundaries across the 4 platform roles.'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="primary" size="sm" leftIcon={<UserPlus className="w-4 h-4" />}>
            Invite User
          </Button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-gray-200 space-x-6">
        <button
          type="button"
          onClick={() => setActiveTab('DIRECTORY')}
          className={`pb-3 font-bold text-xs flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'DIRECTORY'
              ? 'border-[#6D28D9] text-[#6D28D9]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Directory &amp; Assignments</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-50 text-[#6D28D9]">
            {usersList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('RBAC_MATRIX')}
          className={`pb-3 font-bold text-xs flex items-center space-x-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'RBAC_MATRIX'
              ? 'border-[#6D28D9] text-[#6D28D9]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Roles &amp; Permissions Matrix</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 text-emerald-700">
            RBAC Active
          </span>
        </button>
      </div>

      {/* ---------------------------------------------------- */}
      {/* TAB 1: USER DIRECTORY & ASSIGNMENTS */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'DIRECTORY' && (
        <div className="space-y-6">
          {/* Filter and Search Bar */}
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <Input
                  placeholder="Search by student name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-4 h-4" />}
                />
              </div>

              <div className="sm:col-span-3">
                <Select
                  options={[
                    { value: 'ALL', label: 'All Platform Roles' },
                    { value: 'INTERN', label: 'Interns' },
                    { value: 'MENTOR', label: 'Mentors' },
                    { value: 'REVIEWER', label: 'Reviewers' },
                    { value: 'ADMIN', label: 'Administrators' },
                  ]}
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  leftIcon={<Filter className="w-4 h-4" />}
                />
              </div>

              <div className="sm:col-span-3">
                <Select
                  options={[
                    { value: 'ALL', label: 'All Tracks' },
                    { value: 'FRONTEND', label: 'Frontend Engineering' },
                    { value: 'UI_UX', label: 'UI/UX Product Design' },
                    { value: 'BACKEND', label: 'Backend Systems' },
                  ]}
                  value={trackFilter}
                  onChange={(e) => setTrackFilter(e.target.value)}
                  leftIcon={<GraduationCap className="w-4 h-4" />}
                />
              </div>
            </div>
          </Card>

          {/* Users Table */}
          <Card className="overflow-hidden p-0 border-gray-200 shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-gray-100 text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Intern / Fellow</th>
                    <th className="py-3 px-4">Role (Quick Edit)</th>
                    <th className="py-3 px-4">Assigned Track</th>
                    <th className="py-3 px-4">Cohort</th>
                    <th className="py-3 px-4">Primary Mentor</th>
                    <th className="py-3 px-4">Curriculum Velocity</th>
                    <th className="py-3 px-4 text-right">Assignment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-gray-400">
                        <Sparkles className="w-6 h-6 text-gray-300 mx-auto mb-2" />
                        <p className="font-semibold text-xs">No users matching search filters</p>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((userItem) => {
                      const trackDisplay = (() => {
                        if (!userItem.track) return 'Unassigned';
                        if (typeof userItem.track === 'object') {
                          return userItem.track.displayName || userItem.track.name;
                        }
                        return userItem.track;
                      })();

                      const cohortDisplay = (() => {
                        if (!userItem.cohort) return 'Unassigned';
                        if (typeof userItem.cohort === 'object') return userItem.cohort.name;
                        return userItem.cohort;
                      })();

                      const mentorDisplay = (() => {
                        if (!userItem.primaryMentor) return 'Unassigned';
                        if (typeof userItem.primaryMentor === 'object') {
                          return userItem.primaryMentor.fullName;
                        }
                        return userItem.primaryMentor;
                      })();

                      const progressPct = userItem.progressStats?.progressPercentage ?? 0;

                      return (
                        <tr key={userItem.id} className="hover:bg-gray-50/80 transition-colors">
                          {/* Name & Avatar */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#6D28D9] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                                {userItem.fullName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-[#111827] truncate">{userItem.fullName}</p>
                                <p className="text-[11px] text-gray-400 font-mono truncate">{userItem.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* Role Quick Selector */}
                          <td className="py-3.5 px-4">
                            <select
                              value={userItem.role}
                              onChange={(e) => handleQuickRoleChange(userItem.id, e.target.value as Role)}
                              className="text-[11px] font-bold py-1 px-2 rounded-lg border border-gray-200 bg-white text-gray-800 hover:border-purple-300 focus:outline-none focus:ring-1 focus:ring-[#6D28D9] cursor-pointer"
                              title="Update platform role immediately"
                            >
                              <option value="INTERN">INTERN</option>
                              <option value="MENTOR">MENTOR</option>
                              <option value="REVIEWER">REVIEWER</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          </td>

                          {/* Track */}
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-gray-700">{trackDisplay}</span>
                          </td>

                          {/* Cohort */}
                          <td className="py-3.5 px-4">
                            <span className="text-gray-500 font-medium">{cohortDisplay}</span>
                          </td>

                          {/* Mentor */}
                          <td className="py-3.5 px-4">
                            <span className="text-gray-600 font-medium">{mentorDisplay}</span>
                          </td>

                          {/* Progress */}
                          <td className="py-3.5 px-4">
                            {userItem.role === 'INTERN' && userItem.progressStats ? (
                              <div className="w-28 space-y-1">
                                <div className="flex justify-between text-[10px] text-gray-500 font-semibold">
                                  <span>{progressPct}%</span>
                                  <span>
                                    {userItem.progressStats.completedLessonsCount}/
                                    {userItem.progressStats.totalTrackLessons}
                                  </span>
                                </div>
                                <ProgressBar
                                  value={progressPct}
                                  size="sm"
                                  color={progressPct === 100 ? 'emerald' : 'purple'}
                                />
                              </div>
                            ) : (
                              <span className="text-gray-400 text-[11px]">&mdash;</span>
                            )}
                          </td>

                          {/* Action */}
                          <td className="py-3.5 px-4 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenAssignModal(userItem)}
                              leftIcon={<UserCheck className="w-3.5 h-3.5 text-[#6D28D9]" />}
                            >
                              Assign / Edit
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 2: RBAC ROLES & PERMISSIONS MATRIX */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'RBAC_MATRIX' && (
        <div className="space-y-6">
          {/* RBAC Header Advisory */}
          <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-[#111827] text-sm">
                  Role-Based Access Control (RBAC) Permission Matrix
                </h4>
                <p className="text-gray-600 text-xs mt-0.5 leading-relaxed">
                  System capabilities mapped across INTERN (Learner/Submitter), MENTOR (Coach/Grader), REVIEWER (Read-Only Defense Evaluator), and ADMIN (Executive Superuser).
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <span className="text-[11px] font-bold text-purple-700 bg-white px-3 py-1.5 rounded-xl border border-purple-200">
                Enforced by API Guards
              </span>
            </div>
          </div>

          {/* Matrix Table */}
          <Card className="overflow-hidden p-0 border border-gray-200 shadow-xs bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4 w-1/3">Capability &amp; Description</th>
                    <th className="py-3.5 px-4">Permission Code</th>
                    <th className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center space-x-1 font-bold text-[#6D28D9]">
                        <span>INTERN</span>
                      </div>
                    </th>
                    <th className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center space-x-1 font-bold text-blue-600">
                        <span>MENTOR</span>
                      </div>
                    </th>
                    <th className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center space-x-1 font-bold text-amber-600">
                        <span>REVIEWER</span>
                      </div>
                    </th>
                    <th className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center space-x-1 font-bold text-rose-600">
                        <span>ADMIN</span>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {permissionsMatrix.map((item) => (
                    <tr key={item.id} className="hover:bg-purple-50/20 transition-colors">
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-bold text-[#111827] block">{item.permission}</span>
                          <span className="text-[11px] text-gray-500 block leading-relaxed">
                            {item.description}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200">
                          {item.code}
                        </span>
                      </td>

                      {/* Intern */}
                      <td className="py-3.5 px-4 text-center">
                        {item.roles.INTERN ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <span className="text-gray-300 font-bold">&mdash;</span>
                        )}
                      </td>

                      {/* Mentor */}
                      <td className="py-3.5 px-4 text-center">
                        {item.roles.MENTOR ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <span className="text-gray-300 font-bold">&mdash;</span>
                        )}
                      </td>

                      {/* Reviewer */}
                      <td className="py-3.5 px-4 text-center">
                        {item.roles.REVIEWER ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <span className="text-gray-300 font-bold">&mdash;</span>
                        )}
                      </td>

                      {/* Admin */}
                      <td className="py-3.5 px-4 text-center">
                        {item.roles.ADMIN ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <span className="text-gray-300 font-bold">&mdash;</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}


      {/* ---------------------------------------------------- */}
      {/* Assign Mentor / Track / Cohort Modal */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Mentor, Track &amp; Cohort"
        description={`Update curriculum discipline and mentorship pairing for ${targetUser?.fullName}.`}
        footer={
          <div className="flex items-center justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAssignModalOpen(false)}
              disabled={isAssignSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleAssignSubmit}
              isLoading={isAssignSubmitting}
              leftIcon={<UserCheck className="w-4 h-4" />}
            >
              Save Assignment
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          {assignError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{assignError}</span>
            </div>
          )}

          {/* User Preview Summary */}
          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-gray-100 flex items-center justify-between">
            <div>
              <p className="font-bold text-[#111827] text-xs">{targetUser?.fullName}</p>
              <p className="text-[11px] text-gray-400 font-mono">{targetUser?.email}</p>
            </div>
            <Badge variant="submitted" size="sm">
              {targetUser?.role}
            </Badge>
          </div>

          {/* Select Track */}
          <Select
            label="Learning Track Discipline"
            options={[
              { value: '', label: 'Unassigned Track' },
              { value: 'FRONTEND', label: 'Frontend Engineering' },
              { value: 'UI_UX', label: 'UI/UX Product Design' },
              { value: 'BACKEND', label: 'Backend Systems' },
              ...tracks.map((t) => ({ value: t.id, label: t.displayName || t.name })),
            ]}
            value={assignPayload.trackId || ''}
            onChange={(e) => setAssignPayload({ ...assignPayload, trackId: e.target.value })}
            helperText="Assigns the required curriculum roadmap and interactive lessons."
          />

          {/* Select Cohort */}
          <Select
            label="Internship Cohort"
            options={[
              { value: '', label: 'Unassigned Cohort' },
              ...cohorts.map((c) => ({ value: c.id, label: c.name })),
            ]}
            value={assignPayload.cohortId || ''}
            onChange={(e) => setAssignPayload({ ...assignPayload, cohortId: e.target.value })}
            helperText="Associates intern deliverables with the cohort capstone schedule."
          />

          {/* Select Primary Mentor */}
          <Select
            label="Assigned Lead Mentor"
            options={[
              { value: '', label: 'None (Unassigned)' },
              ...mentorsList.map((m) => ({ value: m.id, label: `${m.fullName} (${m.email})` })),
            ]}
            value={assignPayload.primaryMentorId || ''}
            onChange={(e) => setAssignPayload({ ...assignPayload, primaryMentorId: e.target.value })}
            helperText="Mentor receives automated review queue notifications for this student."
          />

          {/* Select Role */}
          <Select
            label="Platform Role"
            options={[
              { value: 'INTERN', label: 'Intern' },
              { value: 'MENTOR', label: 'Mentor' },
              { value: 'REVIEWER', label: 'Reviewer' },
              { value: 'ADMIN', label: 'Administrator' },
            ]}
            value={assignPayload.role || 'INTERN'}
            onChange={(e) => setAssignPayload({ ...assignPayload, role: e.target.value as Role })}
          />
        </form>
      </Modal>
    </div>
  );
};

export default UsersPage;

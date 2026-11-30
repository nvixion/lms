import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  Layers,
  GraduationCap,
  Users,
  ShieldCheck,
  Building2,
  User as UserIcon,
  ChevronDown,
  CheckCircle2,
  X,
  PanelLeftClose,
  LogOut,
  Rocket,
  Bell,
  HelpCircle,
  TrendingUp,
  BarChart3,
  Eye,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import type { Role } from '../../types';
import { Badge, type BadgeVariant } from '../common/Badge';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItemConfig {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeVariant?: BadgeVariant;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);

  const cohortName = (() => {
    if (!user?.cohort) return '2025 Summer Sprint';
    if (typeof user.cohort === 'object') return user.cohort.name;
    return user.cohort;
  })();

  const currentRole: Role = user?.role || 'INTERN';

  // Dynamic navigation configuration based on role
  const getNavItemsForRole = (role: Role): NavItemConfig[] => {
    switch (role) {
      case 'INTERN':
        return [
          {
            name: 'Dashboard / Learning Path',
            path: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            name: 'My Curriculum',
            path: '/learning',
            icon: GraduationCap,
          },
          {
            name: 'Milestones & Rubrics',
            path: '/milestones',
            icon: Layers,
          },
          {
            name: 'Assessments & Quizzes',
            path: '/assessments',
            icon: HelpCircle,
          },
          {
            name: 'Skills & PDP',
            path: '/growth',
            icon: TrendingUp,
          },
          {
            name: 'Capstone Workspace',
            path: '/capstone',
            icon: Rocket,
          },
          {
            name: 'Notifications',
            path: '/notifications',
            icon: Bell,
          },
          {
            name: 'My Profile',
            path: '/profile',
            icon: UserIcon,
          },
        ];

      case 'MENTOR':
        return [
          {
            name: 'Mentor Dashboard',
            path: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            name: 'Review Queue',
            path: '/review-queue',
            icon: Clock,
            badge: 'Pending',
            badgeVariant: 'under_review',
          },
          {
            name: 'Cohort Mentees',
            path: '/mentees',
            icon: Users,
          },
          {
            name: 'Cohort Reports',
            path: '/reports',
            icon: BarChart3,
          },
          {
            name: 'Assessments & Rubrics',
            path: '/assessments',
            icon: HelpCircle,
          },
          {
            name: 'Skills & PDP',
            path: '/growth',
            icon: TrendingUp,
          },
          {
            name: 'Capstone Workspace',
            path: '/capstone',
            icon: Rocket,
          },
          {
            name: 'Curriculum Paths',
            path: '/learning',
            icon: GraduationCap,
          },
          {
            name: 'Milestones',
            path: '/milestones',
            icon: Layers,
          },
          {
            name: 'Notifications',
            path: '/notifications',
            icon: Bell,
          },
          {
            name: 'My Profile',
            path: '/profile',
            icon: UserIcon,
          },
        ];

      case 'REVIEWER':
        return [
          {
            name: 'Reviewer Workspace',
            path: '/reviewer',
            icon: Eye,
            badge: 'Evaluator',
            badgeVariant: 'achieved',
          },
          {
            name: 'Review Queue',
            path: '/review-queue',
            icon: Clock,
            badge: 'Active',
            badgeVariant: 'submitted',
          },
          {
            name: 'Intern Submissions',
            path: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            name: 'Assessments & Rubrics',
            path: '/assessments',
            icon: HelpCircle,
          },
          {
            name: 'Capstone Workspace',
            path: '/capstone',
            icon: Rocket,
          },
          {
            name: 'Rubrics & Milestones',
            path: '/milestones',
            icon: Layers,
          },
          {
            name: 'Curriculum Inspection',
            path: '/learning',
            icon: GraduationCap,
          },
          {
            name: 'Notifications',
            path: '/notifications',
            icon: Bell,
          },
          {
            name: 'My Profile',
            path: '/profile',
            icon: UserIcon,
          },
        ];

      case 'ADMIN':
        return [
          {
            name: 'Executive Dashboard',
            path: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            name: 'Analytics & Reports',
            path: '/reports',
            icon: BarChart3,
          },
          {
            name: 'Audit Logs',
            path: '/audit-logs',
            icon: Shield,
            badge: 'Live Vault',
            badgeVariant: 'submitted',
          },
          {
            name: 'Reviewer Station',
            path: '/reviewer',
            icon: Eye,
          },
          {
            name: 'Cohort Operations',
            path: '/cohorts',
            icon: Building2,
          },
          {
            name: 'User Directory & RBAC',
            path: '/users',
            icon: ShieldCheck,
          },
          {
            name: 'Assessments Management',
            path: '/assessments',
            icon: HelpCircle,
          },
          {
            name: 'Skills & PDP Analytics',
            path: '/growth',
            icon: TrendingUp,
          },
          {
            name: 'Capstone Workspace',
            path: '/capstone',
            icon: Rocket,
          },
          {
            name: 'Curriculum & Tracks',
            path: '/learning',
            icon: GraduationCap,
          },
          {
            name: 'Review Queue Audit',
            path: '/review-queue',
            icon: Clock,
          },
          {
            name: 'Milestone Catalog',
            path: '/milestones',
            icon: Layers,
          },
          {
            name: 'Notifications',
            path: '/notifications',
            icon: Bell,
          },
          {
            name: 'Admin Profile',
            path: '/profile',
            icon: UserIcon,
          },
        ];

      default:
        return [
          {
            name: 'Dashboard',
            path: '/dashboard',
            icon: LayoutDashboard,
          },
          {
            name: 'Learning',
            path: '/learning',
            icon: GraduationCap,
          },
          {
            name: 'Milestones',
            path: '/milestones',
            icon: Layers,
          },
          {
            name: 'Profile',
            path: '/profile',
            icon: UserIcon,
          },
        ];
    }
  };

  const navItems = getNavItemsForRole(currentRole);

  const getRoleBadgeVariant = (role: Role): BadgeVariant => {
    switch (role) {
      case 'INTERN':
        return 'submitted';
      case 'MENTOR':
        return 'in_progress';
      case 'REVIEWER':
        return 'under_review';
      case 'ADMIN':
        return 'error';
      default:
        return 'not_started';
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-white border-r border-gray-100 select-none text-xs">
      {/* Top Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center font-bold shadow-xs">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-base font-extrabold tracking-tight text-[#111827]">nviXion</span>
            <span className="text-base font-bold tracking-tight text-[#6D28D9]">Academy</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          aria-label="Toggle navigation"
        >
          <PanelLeftClose className="w-4 h-4 hidden md:block" />
          <X className="w-4 h-4 md:hidden" />
        </button>
      </div>

      {/* Role Pill Selector */}
      <div className="px-4 pt-4 pb-2 relative">
        <button
          type="button"
          onClick={() => setIsRoleDropdownOpen((prev) => !prev)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-gray-200 bg-[#F8FAFC] text-gray-700 hover:bg-gray-100 transition-colors text-xs font-semibold"
        >
          <span className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-[#6D28D9]" />
            <span className="text-gray-500 font-medium">Role:</span>
            <span className="text-[#111827] capitalize">{currentRole.toLowerCase()}</span>
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        </button>

        {isRoleDropdownOpen && (
          <div className="absolute left-4 right-4 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg p-1.5 z-30 space-y-0.5">
            {(['INTERN', 'MENTOR', 'REVIEWER', 'ADMIN'] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setIsRoleDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between capitalize ${
                  currentRole === r
                    ? 'bg-purple-50 text-[#6D28D9] font-bold'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span>{r.toLowerCase()}</span>
                {currentRole === r && <CheckCircle2 className="w-3.5 h-3.5 text-[#6D28D9]" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium transition-all ${
                  isActive
                    ? 'bg-[#6D28D9] text-white shadow-xs font-semibold'
                    : 'text-gray-600 hover:bg-[#F8FAFC] hover:text-[#111827]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center space-x-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-gray-400'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Pinned Bottom Card: Active Cohort & User Role Badge */}
      <div className="p-3 border-t border-gray-100 bg-[#F8FAFC]/50 space-y-2">
        {/* User Role Card */}
        <div className="p-2.5 rounded-xl border border-gray-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Session Identity
            </span>
            <Badge variant={getRoleBadgeVariant(currentRole)} size="sm">
              {currentRole}
            </Badge>
          </div>
          <p className="font-semibold text-[#111827] text-xs truncate">
            {user?.fullName || 'Academy Fellow'}
          </p>
          <p className="text-[10px] text-gray-400 truncate font-mono">
            {user?.email || 'authenticated'}
          </p>
        </div>

        {/* Active Cohort Pill */}
        <div className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between text-gray-500">
          <span className="text-[10px] font-medium text-gray-400 truncate">
            {cohortName}
          </span>
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 ml-1" />
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 px-3 py-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 text-[11px] font-semibold transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed 288px specification from Figma Breakpoint Architecture) */}
      <aside className="hidden md:block w-72 shrink-0 h-screen sticky top-0 z-20">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 backdrop-blur-2xs md:hidden"
          onClick={onClose}
        />
      )}

      {/* Mobile Drawer Panel */}
      <div
        className={`fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 md:hidden transition-transform duration-200 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {sidebarBody}
      </div>
    </>
  );
};

export default Sidebar;

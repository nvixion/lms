import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  HelpCircle,
  ChevronDown,
  Menu,
  LogOut,
  User as UserIcon,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { NotificationBell } from '../notifications/NotificationBell';

interface NavbarProps {
  onToggleMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileMenu }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName = user?.fullName || 'Academy Member';
  const roleName = user?.role || 'INTERN';
  const isStaff = roleName === 'MENTOR' || roleName === 'ADMIN' || roleName === 'REVIEWER';

  const formatTrackLabel = (name?: string) => {
    if (name === 'UI_UX') return 'UI/UX Product Design';
    if (name === 'FRONTEND') return 'Frontend Engineering';
    if (name === 'BACKEND') return 'Backend Systems';
    return name;
  };

  const trackDisplay = (() => {
    if (typeof user?.track === 'object' && user.track) {
      return user.track.displayName || formatTrackLabel(user.track.name) || 'Unassigned Track';
    }
    if (typeof user?.track === 'string' && user.track) {
      return formatTrackLabel(user.track) || user.track;
    }
    return 'Unassigned Track';
  })();

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white border-b border-gray-100 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Mobile Toggle & Global Search Bar */}
      <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0 max-w-xl">
        <button
          onClick={onToggleMobileMenu}
          className="md:hidden p-1.5 sm:p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search input matching Figma */}
        <div className="relative w-full max-w-[160px] sm:max-w-md min-w-0">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search lessons, submissions..."
            className="w-full pl-8 sm:pl-9 pr-3 sm:pr-4 py-1.5 sm:py-2 bg-[#F8FAFC] border border-gray-200/80 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:bg-white transition-all truncate"
          />
        </div>
      </div>

      {/* Right: Notification, Help & Profile Chip */}
      <div className="flex items-center space-x-1.5 sm:space-x-4 shrink-0">
        {/* Interactive Notification Bell */}
        <NotificationBell />

        {/* Help Question Icon */}
        <button
          type="button"
          className="hidden sm:flex p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
          aria-label="Help"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Profile Chip with Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className="flex items-center space-x-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-full sm:rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-colors"
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover shadow-2xs"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#6D28D9] to-[#7C3AED] text-white text-xs font-bold flex items-center justify-center shadow-2xs">
                {initials}
              </div>
            )}

            <div className="hidden sm:block text-left text-xs">
              <p className="font-bold text-[#111827] leading-tight truncate max-w-[130px]">
                {displayName}
              </p>
              <p className="text-[11px] text-gray-400 capitalize">
                {roleName.toLowerCase()}
              </p>
            </div>

            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>

          {/* User Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-xs font-bold text-[#111827] truncate">{displayName}</p>
                <p className="text-[11px] text-gray-400 truncate mt-0.5">
                  {user?.email || 'intern@nvixion.edu'}
                </p>
                <div className="mt-2 flex items-center space-x-1.5 text-[10px] uppercase font-bold text-[#6D28D9] bg-purple-50 px-2 py-0.5 rounded-md w-fit">
                  <Layers className="w-3 h-3" />
                  <span>{trackDisplay}</span>
                </div>
              </div>

              <div className="py-1 text-xs">
                <Link
                  to="/profile"
                  onClick={() => setIsDropdownOpen(false)}
                  className="flex items-center space-x-2.5 px-4 py-2 text-gray-700 hover:bg-[#F8FAFC] hover:text-[#6D28D9] transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-gray-400" />
                  <span>View Full Profile</span>
                </Link>
                {isStaff ? (
                  <Link
                    to="/reviewer"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center space-x-2.5 px-4 py-2 text-gray-700 hover:bg-[#F8FAFC] hover:text-[#6D28D9] transition-colors"
                  >
                    <GraduationCap className="w-4 h-4 text-gray-400" />
                    <span>Review Queue</span>
                  </Link>
                ) : (
                  <Link
                    to="/milestones"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center space-x-2.5 px-4 py-2 text-gray-700 hover:bg-[#F8FAFC] hover:text-[#6D28D9] transition-colors"
                  >
                    <GraduationCap className="w-4 h-4 text-gray-400" />
                    <span>My Deliverables</span>
                  </Link>
                )}
              </div>

              <div className="border-t border-gray-100 pt-1">
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2.5 w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;

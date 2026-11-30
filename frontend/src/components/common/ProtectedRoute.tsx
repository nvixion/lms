import React from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Loader2, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import type { Role } from '../../types';
import { Button } from './Button';
import { Card } from './Card';
import { Badge } from './Badge';
import { getRoleHomeRoute } from '../../utils/role';

export interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: Role[];
  redirectTo?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  redirectTo,
}) => {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-neutral-light p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-4 border-brand-purple/20 border-t-brand-purple animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-brand-purple animate-pulse" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-500 animate-pulse">
            Loading nvi<span className="text-brand-purple font-semibold">X</span>ion Academy...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role authorization if specified
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user?.role;
    const isAuthorized = userRole && allowedRoles.includes(userRole);

    if (!isAuthorized) {
      if (redirectTo) {
        return <Navigate to={redirectTo} replace />;
      }

      const homeRoute = getRoleHomeRoute(userRole);

      return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
          <Card className="max-w-md w-full text-center p-6 md:p-8 shadow-md border-gray-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 mb-4">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div className="inline-flex mb-2">
              <Badge variant="under_review">RBAC Security Policy</Badge>
            </div>

            <h2 className="text-xl font-bold text-brand-neutral-dark mb-2">
              Access Restricted
            </h2>

            <p className="text-xs text-gray-600 mb-4 leading-relaxed">
              This area is restricted to{' '}
              <strong className="text-brand-neutral-dark">
                {allowedRoles.join(', ')}
              </strong>{' '}
              personnel. You are currently signed in as an{' '}
              <span className="font-semibold text-brand-purple">
                {userRole || 'Intern'}
              </span>
              .
            </p>

            <div className="bg-gray-50 rounded-xl p-3 text-[11px] text-gray-500 mb-6 border border-gray-100">
              <p>Requested URL: <span className="font-mono text-gray-700">{location.pathname}</span></p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                onClick={() => navigate(homeRoute)}
                className="w-full sm:w-auto"
              >
                Go to Workspace
              </Button>

              <Button
                variant="outline"
                size="sm"
                leftIcon={<LogOut className="w-4 h-4" />}
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="w-full sm:w-auto text-gray-600"
              >
                Sign Out
              </Button>
            </div>
          </Card>
        </div>
      );
    }
  }

  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;

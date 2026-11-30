import type { Role } from '../types';

export const getRoleHomeRoute = (role?: Role | null): string => {
  switch (role) {
    case 'INTERN':
      return '/dashboard';
    case 'MENTOR':
    case 'REVIEWER':
      return '/review-queue';
    case 'ADMIN':
      return '/dashboard';
    default:
      return '/dashboard';
  }
};

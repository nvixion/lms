import React from 'react';
import { Loader2, GraduationCap } from 'lucide-react';

export type LoadingStateType = 'fullPage' | 'inline' | 'skeletonCard' | 'skeletonList';

export interface LoadingStateProps {
  type?: LoadingStateType;
  message?: string;
  count?: number;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  type = 'inline',
  message,
  count = 3,
  className = '',
}) => {
  // Full-page branded loading screen
  if (type === 'fullPage') {
    return (
      <div
        className={`min-h-[60vh] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div className="relative mb-5">
          <div className="w-16 h-16 rounded-2xl bg-purple-50 flex items-center justify-center border border-purple-100">
            <GraduationCap className="w-8 h-8 text-[#6D28D9] animate-pulse" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center">
            <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin" />
          </div>
        </div>
        <h4 className="text-sm font-bold text-[#111827]">
          nvi<span className="text-[#6D28D9]">X</span>ion Academy
        </h4>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          {message || 'Synchronizing learning modules and deliverables...'}
        </p>
      </div>
    );
  }

  // Inline subtle spinner
  if (type === 'inline') {
    return (
      <div
        className={`flex items-center justify-center space-x-2.5 py-6 text-xs text-gray-500 font-medium ${className}`}
      >
        <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin shrink-0" />
        <span>{message || 'Loading...'}</span>
      </div>
    );
  }

  // Skeleton Card Placeholders
  if (type === 'skeletonCard') {
    return (
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl p-5 border border-gray-100 shadow-2xs space-y-3.5 animate-pulse"
          >
            <div className="flex justify-between items-center">
              <div className="h-4 bg-gray-200 rounded-md w-1/3" />
              <div className="h-4 bg-gray-100 rounded-full w-16" />
            </div>
            <div className="h-5 bg-gray-200 rounded-md w-3/4" />
            <div className="space-y-1.5">
              <div className="h-3.5 bg-gray-100 rounded w-full" />
              <div className="h-3.5 bg-gray-100 rounded w-5/6" />
            </div>
            <div className="h-9 bg-gray-100 rounded-xl w-full mt-2" />
          </div>
        ))}
      </div>
    );
  }

  // Skeleton List Placeholders
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl p-4 border border-gray-100 flex items-center justify-between gap-4 animate-pulse"
        >
          <div className="flex items-center space-x-3 w-2/3">
            <div className="w-8 h-8 rounded-lg bg-gray-200 shrink-0" />
            <div className="space-y-1.5 w-full">
              <div className="h-4 bg-gray-200 rounded w-1/2" />
              <div className="h-3 bg-gray-100 rounded w-1/3" />
            </div>
          </div>
          <div className="h-6 bg-gray-100 rounded-full w-20 shrink-0" />
        </div>
      ))}
    </div>
  );
};

export default LoadingState;

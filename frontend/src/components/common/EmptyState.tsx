import React from 'react';
import { FolderOpen } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  action,
  className = '',
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-dashed border-gray-200 p-8 sm:p-12 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#6D28D9] flex items-center justify-center mb-4 border border-purple-100 shadow-2xs">
        {icon || <FolderOpen className="w-7 h-7" />}
      </div>

      <h3 className="text-base sm:text-lg font-bold text-[#111827]">{title}</h3>
      {description && (
        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-sm leading-relaxed">
          {description}
        </p>
      )}

      {(action || (actionLabel && onAction)) && (
        <div className="mt-5 flex items-center justify-center space-x-3">
          {action || (
            <Button variant="primary" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;

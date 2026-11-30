import React from 'react';

export type BadgeVariant =
  | 'achieved'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'not_started'
  | 'error'
  | 'locked';

export interface BadgeProps {
  variant?: BadgeVariant;
  children?: React.ReactNode;
  dot?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'in_progress',
  children,
  dot = true,
  size = 'sm',
  className = '',
}) => {
  const variantStyles = {
    achieved: {
      wrapper: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      defaultLabel: 'Achieved',
    },
    in_progress: {
      wrapper: 'bg-blue-50 text-blue-700 border-blue-200',
      dot: 'bg-blue-500',
      defaultLabel: 'In Progress',
    },
    submitted: {
      wrapper: 'bg-purple-50 text-purple-700 border-purple-200',
      dot: 'bg-[#6D28D9]',
      defaultLabel: 'Submitted',
    },
    under_review: {
      wrapper: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      defaultLabel: 'Under Review',
    },
    not_started: {
      wrapper: 'bg-slate-100 text-slate-600 border-slate-200',
      dot: 'bg-slate-400',
      defaultLabel: 'Not Started',
    },
    error: {
      wrapper: 'bg-red-50 text-red-700 border-red-200',
      dot: 'bg-red-500',
      defaultLabel: 'Failed',
    },
    locked: {
      wrapper: 'bg-gray-100 text-gray-500 border-gray-300',
      dot: 'bg-gray-400',
      defaultLabel: 'Locked',
    },
  }[variant];

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 space-x-1',
    md: 'text-xs px-2.5 py-1 space-x-1.5',
  }[size];

  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border shadow-2xs leading-none select-none ${variantStyles.wrapper} ${sizeStyles} ${className}`}
    >
      {dot && (
        <span
          className={`${dotSize} rounded-full shrink-0 ${variantStyles.dot}`}
          aria-hidden="true"
        />
      )}
      <span className="truncate">{children || variantStyles.defaultLabel}</span>
    </span>
  );
};

export default Badge;

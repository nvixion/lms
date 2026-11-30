import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  title,
  subtitle,
  action,
  hoverable = false,
  padding = 'md',
}) => {
  const paddingStyles = {
    none: 'p-0',
    sm: 'p-3 sm:p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  }[padding];

  const hoverStyles = hoverable
    ? 'transition-all duration-200 hover:shadow-md hover:border-gray-200 hover:-translate-y-0.5'
    : '';

  return (
    <div
      className={`bg-white rounded-2xl border border-gray-100 shadow-2xs ${paddingStyles} ${hoverStyles} ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="flex items-start justify-between gap-4 mb-4 pb-1">
          <div className="min-w-0">
            {title && (
              <h3 className="text-base sm:text-lg font-bold text-[#111827] tracking-tight truncate">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0 flex items-center space-x-2">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};

export default Card;

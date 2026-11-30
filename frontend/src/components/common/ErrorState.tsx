import React from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  message: string;
  title?: string;
  variant?: 'banner' | 'card';
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message,
  title,
  variant = 'banner',
  onRetry,
  retryLabel = 'Try Again',
  onDismiss,
  className = '',
}) => {
  if (variant === 'banner') {
    return (
      <div
        className={`p-3.5 sm:p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start justify-between gap-3 shadow-2xs ${className}`}
        role="alert"
      >
        <div className="flex items-start space-x-2.5 min-w-0">
          <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            {title && <p className="font-bold text-red-900 leading-snug">{title}</p>}
            <p className="leading-relaxed text-red-700">{message}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {onRetry && (
            <button
              onClick={onRetry}
              className="text-xs font-bold text-red-700 hover:text-red-900 underline flex items-center space-x-1"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              <span>{retryLabel}</span>
            </button>
          )}
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="p-1 text-red-500 hover:text-red-800 rounded-lg hover:bg-red-100 transition-colors"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-2xl border border-red-100 p-8 sm:p-10 text-center flex flex-col items-center justify-center shadow-2xs ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4 border border-red-100">
        <AlertCircle className="w-7 h-7" />
      </div>

      <h3 className="text-base sm:text-lg font-bold text-[#111827]">
        {title || 'Something went wrong'}
      </h3>
      <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-sm leading-relaxed">{message}</p>

      {onRetry && (
        <div className="mt-5">
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ErrorState;

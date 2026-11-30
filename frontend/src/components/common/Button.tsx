import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-98';

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-xs sm:text-sm gap-2',
    lg: 'px-5 py-2.5 sm:py-3 text-sm sm:text-base gap-2.5',
  }[size];

  const variantStyles = {
    primary:
      'bg-[#6D28D9] text-white hover:bg-[#5B21B6] focus:ring-[#6D28D9] shadow-xs hover:shadow-sm',
    secondary:
      'bg-purple-50 text-[#6D28D9] hover:bg-purple-100 focus:ring-[#6D28D9] border border-purple-100',
    outline:
      'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:text-[#111827] focus:ring-[#6D28D9] shadow-2xs',
    ghost:
      'text-gray-600 hover:bg-gray-100 hover:text-[#111827] focus:ring-[#6D28D9]',
    danger:
      'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 shadow-xs hover:shadow-sm',
  }[variant];

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${widthStyle} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{children}</span>
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="shrink-0 flex items-center">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};

export default Button;

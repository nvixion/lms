import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  showPasswordToggle?: boolean;
  fullWidth?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      leftIcon,
      rightIcon,
      showPasswordToggle,
      fullWidth = true,
      type = 'text',
      id,
      name,
      disabled,
      className = '',
      ...rest
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id || name || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    const isPasswordField = type === 'password';
    const effectiveType = isPasswordField && showPassword ? 'text' : type;
    const shouldShowToggle = showPasswordToggle ?? isPasswordField;

    return (
      <div className={`${fullWidth ? 'w-full' : 'inline-block'}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold text-gray-700 mb-1.5"
          >
            {label}
            {rest.required && <span className="text-rose-500 ml-1">*</span>}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            name={name}
            type={effectiveType}
            disabled={disabled}
            className={`
              w-full text-xs text-brand-neutral-dark placeholder-gray-400
              bg-[#F8FAFC] border rounded-xl transition-all duration-150
              py-2.5 px-3.5
              ${leftIcon ? 'pl-10' : ''}
              ${rightIcon || shouldShowToggle ? 'pr-10' : ''}
              ${
                error
                  ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 focus:bg-white'
                  : 'border-gray-200 hover:border-gray-300 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#6D28D9]/20 focus:bg-white'
              }
              ${disabled ? 'opacity-60 bg-gray-100 cursor-not-allowed select-none' : ''}
              ${className}
            `}
            {...rest}
          />

          {shouldShowToggle && !disabled && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}

          {rightIcon && !shouldShowToggle && (
            <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-gray-400">
              {rightIcon}
            </div>
          )}
        </div>

        {error ? (
          <p className="mt-1.5 text-xs text-rose-600 flex items-center space-x-1 animate-fadeIn">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p className="mt-1.5 text-[11px] text-gray-500">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;

import React, { forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  showCharacterCount?: boolean;
  characterCount?: number;
  fullWidth?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      helperText,
      error,
      showCharacterCount,
      characterCount,
      fullWidth = true,
      rows = 4,
      id,
      name,
      disabled,
      maxLength,
      value,
      className = '',
      ...rest
    },
    ref
  ) => {
    const textareaId = id || name || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    const currentCount =
      characterCount !== undefined
        ? characterCount
        : typeof value === 'string'
        ? value.length
        : 0;

    const displayCount = showCharacterCount ?? (maxLength !== undefined);

    return (
      <div className={`${fullWidth ? 'w-full' : 'inline-block'}`}>
        <div className="flex items-center justify-between mb-1.5">
          {label && (
            <label
              htmlFor={textareaId}
              className="block text-xs font-semibold text-gray-700"
            >
              {label}
              {rest.required && <span className="text-rose-500 ml-1">*</span>}
            </label>
          )}

          {displayCount && (
            <span className="text-[11px] text-gray-400 font-mono">
              {currentCount}
              {maxLength ? ` / ${maxLength}` : ''}
            </span>
          )}
        </div>

        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            name={name}
            rows={rows}
            maxLength={maxLength}
            disabled={disabled}
            value={value}
            className={`
              w-full text-xs text-brand-neutral-dark placeholder-gray-400
              bg-[#F8FAFC] border rounded-xl transition-all duration-150
              py-2.5 px-3.5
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

Textarea.displayName = 'Textarea';
export default Textarea;

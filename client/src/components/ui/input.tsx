import * as React from 'react';
import { cn } from '../../utils/format';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-xl border border-[#D9CEBC] bg-white px-3.5 py-2 text-sm text-[#243B2A] placeholder:text-[#76533A]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#596B36] focus-visible:border-[#596B36] disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[88px] w-full rounded-xl border border-[#D9CEBC] bg-white px-3.5 py-2.5 text-sm text-[#243B2A] placeholder:text-[#76533A]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#596B36] disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

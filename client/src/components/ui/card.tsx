import * as React from 'react';
import { cn } from '../../utils/format';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-white/60 bg-white/60 backdrop-blur-lg text-[#243B2A] shadow-[0_8px_32px_-4px_rgba(36,59,42,0.14)]',
        className
      )}
      {...props}
    />
  );
}

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-[#EAE0D0]/70', className)}
      {...props}
    />
  );
}

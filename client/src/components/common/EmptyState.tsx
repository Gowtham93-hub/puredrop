import React from 'react';
import { Button } from '../ui/button';

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D5C8B5] bg-white/70 p-12 text-center flex flex-col items-center justify-center space-y-3">
      <div className="h-14 w-14 rounded-full bg-[#F4ECE0] text-[#76533A] flex items-center justify-center">
        {icon}
      </div>
      <h3 className="font-display text-2xl font-bold text-[#243B2A]">{title}</h3>
      <p className="text-sm text-[#76533A] max-w-md">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

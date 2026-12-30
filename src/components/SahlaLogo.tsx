import React, { useId } from 'react';

interface SahlaLogoProps {
  compact?: boolean;
}

export const SahlaLogo: React.FC<SahlaLogoProps> = ({ compact = false }) => {
  const gradId = useId();

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="55%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill={`url(#${gradId})`} />
        <path
          d="M16 7.5L18.4 13.6L24.5 16L18.4 18.4L16 24.5L13.6 18.4L7.5 16L13.6 13.6L16 7.5Z"
          fill="#ffffff"
          fillOpacity="0.96"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-tight text-slate-900 dark:text-white">
          SAHLA AI
        </span>
      )}
    </span>
  );
};

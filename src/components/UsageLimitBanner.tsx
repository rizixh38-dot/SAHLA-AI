import React from 'react';
import { Clock } from 'lucide-react';
import type { TranslationStrings } from '../lib/i18n';

interface UsageLimitBannerProps {
  t: TranslationStrings;
  dailyLimit: number;
  onOpenSettings?: () => void;
}

export const UsageLimitBanner: React.FC<UsageLimitBannerProps> = ({
  t,
  dailyLimit,
  onOpenSettings,
}) => {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 text-amber-800 dark:text-amber-200">
        <Clock className="w-4 h-4 mt-0.5 shrink-0" />
        <div className="text-sm leading-relaxed">
          <p className="font-medium">{t.limitReachedTitle}</p>
          <p className="text-xs opacity-90 mt-0.5">
            {t.limitReachedBody.replace('{limit}', String(dailyLimit))}
          </p>
        </div>
      </div>
      {onOpenSettings && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="self-start sm:self-center shrink-0 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          {t.navSettings}
        </button>
      )}
    </div>
  );
};

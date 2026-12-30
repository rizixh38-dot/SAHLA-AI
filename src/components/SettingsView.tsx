import React from 'react';
import { LogIn, LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { TranslationStrings } from '../lib/i18n';
import { SUPPORTED_RESPONSE_LANGUAGES, UI_LANGUAGE_OPTIONS } from '../lib/language';
import type { DailyUsageState, ResponseLanguage, UiLanguage, UserPreferences } from '../lib/types';

interface SettingsViewProps {
  t: TranslationStrings;
  user: User | null;
  preferences: UserPreferences;
  usage: DailyUsageState;
  conversationCount: number;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onRequestClearAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  t,
  user,
  preferences,
  usage,
  conversationCount,
  onUpdatePreferences,
  onSignIn,
  onSignOut,
  onRequestClearAll,
}) => {
  const percent = Math.min(100, Math.round((usage.count / Math.max(1, usage.limit)) * 100));

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 lg:pb-12 space-y-6 animate-sahla-in">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {t.settingsTitle}
        </h1>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-400">
          {t.settingsSubtitle}
        </p>
      </header>

      {/* Account & Plan */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {user ? t.signedInAs : t.guestMode}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 truncate">
              {user ? `${user.displayName || ''} ${user.email ? `· ${user.email}` : ''}` : t.guestSyncHint}
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.signOut}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl sahla-gradient-bg px-4 py-2 text-sm font-medium text-white hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.signInGoogle}</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06]">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-slate-900 dark:text-white">
              {t.dailyUsage} · {t.planFree}
            </span>
            <span className="font-mono-num text-slate-600 dark:text-slate-300">
              {usage.count}/{usage.limit}
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full sahla-gradient-bg transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {usage.count} {t.requestsToday} · {t.resetsDaily}
          </p>
        </div>
      </section>

      {/* Languages */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-5 sm:p-6 space-y-5">
        <div>
          <label htmlFor="pref-ui-lang" className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
            {t.uiLanguage}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {UI_LANGUAGE_OPTIONS.map((opt) => {
              const selected = preferences.uiLanguage === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onUpdatePreferences({ uiLanguage: opt.code as UiLanguage })}
                  className={`min-h-[42px] rounded-xl px-3 py-2 text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'sahla-gradient-bg border-transparent text-white'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] text-slate-700 dark:text-slate-200 hover:border-violet-400/50'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06]">
          <label htmlFor="pref-resp-lang" className="block text-sm font-medium text-slate-900 dark:text-white mb-2">
            {t.responseLanguage}
          </label>
          <select
            id="pref-resp-lang"
            value={preferences.responseLanguage}
            onChange={(e) => onUpdatePreferences({ responseLanguage: e.target.value as ResponseLanguage })}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            {SUPPORTED_RESPONSE_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label} ({lang.nativeLabel})
              </option>
            ))}
          </select>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">{t.autoDetectLabel}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.autoDetectDesc}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.autoDetect}
            aria-label={t.autoDetectLabel}
            onClick={() => onUpdatePreferences({ autoDetect: !preferences.autoDetect })}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              preferences.autoDetect ? 'bg-violet-600' : 'bg-slate-300 dark:bg-white/15'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                preferences.autoDetect
                  ? 'translate-x-6 rtl:-translate-x-6'
                  : 'translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Appearance */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-5 sm:p-6">
        <p className="text-sm font-medium text-slate-900 dark:text-white mb-3">{t.appearance}</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onUpdatePreferences({ theme: 'dark' })}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
              preferences.theme === 'dark'
                ? 'sahla-gradient-bg border-transparent text-white'
                : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>{t.darkMode}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdatePreferences({ theme: 'light' })}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
              preferences.theme === 'light'
                ? 'sahla-gradient-bg border-transparent text-white'
                : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>{t.lightMode}</span>
          </button>
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-5 sm:p-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-white">{t.recentConversations}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
            {conversationCount} saved
          </p>
        </div>
        <button
          type="button"
          disabled={conversationCount === 0}
          onClick={onRequestClearAll}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 px-4 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <Trash2 className="w-4 h-4" />
          <span>{t.clearAllHistory}</span>
        </button>
      </section>
    </div>
  );
};

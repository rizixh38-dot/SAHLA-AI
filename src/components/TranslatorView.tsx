import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { requestTranslation } from '../lib/api';
import type { TranslationStrings } from '../lib/i18n';
import { getTextDirection, SUPPORTED_RESPONSE_LANGUAGES } from '../lib/language';
import type { DailyUsageState } from '../lib/types';
import { UsageLimitBanner } from './UsageLimitBanner';

interface TranslatorViewProps {
  t: TranslationStrings;
  uid: string | null;
  remainingToday: number;
  dailyLimit: number;
  onUsageUpdate: (usage: DailyUsageState) => void;
  onContinueInChat: (prompt: string) => void;
  onOpenSettings?: () => void;
}

const TARGET_LANGUAGES = SUPPORTED_RESPONSE_LANGUAGES.filter((l) => l.code !== 'auto');

const TONES = [
  { id: 'natural', label: 'Natural' },
  { id: 'formal', label: 'Formal' },
  { id: 'casual', label: 'Casual' },
  { id: 'business', label: 'Business' },
  { id: 'literal', label: 'Literal' },
];

export const TranslatorView: React.FC<TranslatorViewProps> = ({
  t,
  uid,
  remainingToday,
  dailyLimit,
  onUsageUpdate,
  onContinueInChat,
  onOpenSettings,
}) => {
  const limitReached = remainingToday <= 0;
  const [sourceLanguage, setSourceLanguage] = useState<string>('auto');
  const [targetLanguage, setTargetLanguage] = useState<string>('ar');
  const [tone, setTone] = useState<string>('natural');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState('');
  const [detectedCode, setDetectedCode] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const handleSwap = () => {
    const nextSource = targetLanguage;
    const nextTarget = sourceLanguage === 'auto' ? (detectedCode && detectedCode !== 'auto' ? detectedCode : 'en') : sourceLanguage;
    setSourceLanguage(nextSource);
    setTargetLanguage(nextTarget);
    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
      setDetectedLanguage('');
      setDetectedCode('');
      setNotes('');
    }
  };

  const handleTranslate = async () => {
    const text = sourceText.trim();
    if (!text || isLoading || limitReached) return;
    setIsLoading(true);
    setError(null);

    try {
      const result = await requestTranslation({
        text,
        sourceLanguage,
        targetLanguage,
        tone,
        uid,
        onUsage: onUsageUpdate,
      });
      setTranslatedText(result.translatedText);
      setDetectedLanguage(result.detectedLanguage);
      setDetectedCode(result.detectedLanguageCode);
      setNotes(result.notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (!translatedText) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'SAHLA AI Translation', text: translatedText });
      } else {
        await navigator.clipboard.writeText(translatedText);
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      // user canceled
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 lg:pb-12 space-y-6 animate-sahla-in">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {t.translatorTitle}
        </h1>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-400">
          {t.translatorSubtitle}
        </p>
      </header>

      {limitReached && (
        <UsageLimitBanner t={t} dailyLimit={dailyLimit} onOpenSettings={onOpenSettings} />
      )}

      {/* Controls Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 flex items-center gap-2 min-w-0">
          <div className="flex-1 min-w-0">
            <label htmlFor="trans-source" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              {t.sourceLanguage}
            </label>
            <select
              id="trans-source"
              value={sourceLanguage}
              onChange={(e) => setSourceLanguage(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            >
              {SUPPORTED_RESPONSE_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label={t.swapLanguages}
            className="mt-5 min-h-[42px] min-w-[42px] shrink-0 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] text-slate-600 dark:text-slate-300 hover:text-violet-500 hover:border-violet-400/50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0">
            <label htmlFor="trans-target" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              {t.targetLanguage}
            </label>
            <select
              id="trans-target"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            >
              {TARGET_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:w-40 shrink-0">
          <label htmlFor="trans-tone" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            {t.toneLabel}
          </label>
          <select
            id="trans-tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#171726] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          >
            {TONES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dual Pane Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {detectedLanguage ? `${t.detectedSource}: ${detectedLanguage}` : t.sourceLanguage}
            </span>
            <span className="text-xs font-mono-num text-slate-400">
              {sourceText.length}/12000
            </span>
          </div>
          <label htmlFor="trans-input" className="sr-only">
            {t.sourcePlaceholder}
          </label>
          <textarea
            id="trans-input"
            value={sourceText}
            maxLength={12000}
            dir={sourceText ? getTextDirection(sourceText) : undefined}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder={t.sourcePlaceholder}
            className="flex-1 min-h-[220px] resize-none bg-transparent text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none leading-relaxed"
          />
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setSourceText('');
                setTranslatedText('');
                setDetectedLanguage('');
                setDetectedCode('');
                setNotes('');
                setError(null);
              }}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!sourceText.trim() || isLoading || limitReached}
              onClick={() => void handleTranslate()}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl sahla-gradient-bg px-5 py-2 text-sm font-medium text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isLoading ? t.translating : t.translateAction}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#0d0d17] p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {TARGET_LANGUAGES.find((l) => l.code === targetLanguage)?.label || t.targetLanguage}
            </span>
          </div>
          <div
            dir={getTextDirection(targetLanguage)}
            className="flex-1 min-h-[220px] text-[15px] leading-relaxed whitespace-pre-wrap break-words"
          >
            {isLoading ? (
              <div className="space-y-3 pt-2 animate-pulse">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-white/10" />
              </div>
            ) : translatedText ? (
              <p className="text-slate-900 dark:text-slate-100">{translatedText}</p>
            ) : (
              <p className="text-slate-400 dark:text-slate-500">{t.translationPlaceholder}</p>
            )}
          </div>
          {notes && !isLoading && (
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/70 dark:border-white/[0.06] pt-2.5">
              {notes}
            </p>
          )}
          {translatedText && !isLoading && (
            <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t.copied : t.copy}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                {shared ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{shared ? t.shared : t.share}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onContinueInChat(
                    `Review and refine this translation (${detectedLanguage || sourceLanguage} → ${targetLanguage}):\n\nOriginal:\n${sourceText}\n\nTranslation:\n${translatedText}`,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-violet-600 dark:text-violet-300 hover:bg-violet-500/10 transition-colors cursor-pointer ms-auto"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t.openInChat}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 flex items-center gap-2.5 text-sm text-rose-700 dark:text-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

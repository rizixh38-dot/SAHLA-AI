import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { requestToolGeneration } from '../lib/api';
import type { TranslationStrings } from '../lib/i18n';
import { detectTextLanguage, getTextDirection } from '../lib/language';
import type { DailyUsageState, ResponseLanguage, ToolId } from '../lib/types';
import { MarkdownMessage } from './MarkdownMessage';
import { UsageLimitBanner } from './UsageLimitBanner';

type StudioToolId = Exclude<ToolId, 'chat' | 'translator'>;

interface ToolOptionGroup {
  key: string;
  label: string;
  choices: Array<{ value: string; label: string }>;
  defaultValue: string;
}

const TOOL_OPTIONS_CONFIG: Record<StudioToolId, ToolOptionGroup[]> = {
  writer: [
    {
      key: 'format',
      label: 'Format',
      defaultValue: 'email',
      choices: [
        { value: 'email', label: 'Email' },
        { value: 'message', label: 'Message' },
        { value: 'advertisement', label: 'Advertisement' },
        { value: 'product description', label: 'Description' },
        { value: 'creative story', label: 'Creative' },
      ],
    },
    {
      key: 'tone',
      label: 'Tone',
      defaultValue: 'professional',
      choices: [
        { value: 'professional', label: 'Professional' },
        { value: 'friendly', label: 'Friendly' },
        { value: 'persuasive', label: 'Persuasive' },
        { value: 'concise', label: 'Concise' },
        { value: 'warm', label: 'Warm' },
      ],
    },
    {
      key: 'length',
      label: 'Length',
      defaultValue: 'medium',
      choices: [
        { value: 'short', label: 'Short' },
        { value: 'medium', label: 'Medium' },
        { value: 'detailed', label: 'Detailed' },
      ],
    },
  ],
  learning: [
    {
      key: 'level',
      label: 'Level',
      defaultValue: 'intermediate',
      choices: [
        { value: 'beginner', label: 'Beginner' },
        { value: 'intermediate', label: 'Intermediate' },
        { value: 'advanced', label: 'Advanced' },
      ],
    },
    {
      key: 'mode',
      label: 'Mode',
      defaultValue: 'explain',
      choices: [
        { value: 'explain', label: 'Explain Concept' },
        { value: 'practice dialogue', label: 'Language Practice' },
        { value: 'quiz me', label: 'Quick Quiz' },
      ],
    },
  ],
  ideas: [
    {
      key: 'category',
      label: 'Focus',
      defaultValue: 'business',
      choices: [
        { value: 'business', label: 'Business' },
        { value: 'creative', label: 'Creative' },
        { value: 'project plan', label: 'Project Plan' },
        { value: 'content', label: 'Content' },
      ],
    },
    {
      key: 'count',
      label: 'Ideas',
      defaultValue: '5',
      choices: [
        { value: '3', label: '3' },
        { value: '5', label: '5' },
        { value: '8', label: '8' },
      ],
    },
  ],
  summarizer: [
    {
      key: 'style',
      label: 'Style',
      defaultValue: 'bullets',
      choices: [
        { value: 'bullets', label: 'Key Bullets' },
        { value: 'paragraph', label: 'Executive Summary' },
        { value: 'action items', label: 'Action Items' },
      ],
    },
  ],
  rewriter: [
    {
      key: 'tone',
      label: 'Tone',
      defaultValue: 'professional',
      choices: [
        { value: 'professional', label: 'Professional' },
        { value: 'casual', label: 'Casual' },
        { value: 'confident', label: 'Confident' },
        { value: 'simple', label: 'Simple' },
        { value: 'empathetic', label: 'Empathetic' },
      ],
    },
    {
      key: 'goal',
      label: 'Focus',
      defaultValue: 'clarity',
      choices: [
        { value: 'clarity', label: 'Clarity' },
        { value: 'shorter', label: 'Make Shorter' },
        { value: 'polished', label: 'Polish Grammar' },
      ],
    },
  ],
  explainer: [
    {
      key: 'audience',
      label: 'Audience',
      defaultValue: 'beginner',
      choices: [
        { value: 'child (age 10)', label: 'Like I’m 10' },
        { value: 'beginner', label: 'Beginner' },
        { value: 'student', label: 'Student' },
        { value: 'executive', label: 'Executive' },
      ],
    },
  ],
};

const ALL_STUDIO_TOOLS: StudioToolId[] = [
  'writer',
  'learning',
  'ideas',
  'summarizer',
  'rewriter',
  'explainer',
];

interface ToolStudioViewProps {
  t: TranslationStrings;
  tool: StudioToolId;
  responseLanguage: ResponseLanguage;
  autoDetect: boolean;
  uid: string | null;
  remainingToday: number;
  dailyLimit: number;
  onSelectTool: (tool: StudioToolId) => void;
  onUsageUpdate: (usage: DailyUsageState) => void;
  onContinueInChat: (prompt: string) => void;
  onOpenSettings?: () => void;
}

export const ToolStudioView: React.FC<ToolStudioViewProps> = ({
  t,
  tool,
  responseLanguage,
  autoDetect,
  uid,
  remainingToday,
  dailyLimit,
  onSelectTool,
  onUsageUpdate,
  onContinueInChat,
  onOpenSettings,
}) => {
  const limitReached = remainingToday <= 0;
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState<Record<string, string>>({});
  const [result, setResult] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const optionGroups = TOOL_OPTIONS_CONFIG[tool];
  const toolInfo = t.tools[tool];

  useEffect(() => {
    const defaults: Record<string, string> = {};
    TOOL_OPTIONS_CONFIG[tool].forEach((group) => {
      defaults[group.key] = group.defaultValue;
    });
    setOptions(defaults);
    setResult('');
    setError(null);
  }, [tool]);

  const handleGenerate = async () => {
    const cleaned = prompt.trim();
    if (!cleaned || isLoading || limitReached) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await requestToolGeneration({
        tool,
        prompt: cleaned,
        responseLanguage,
        autoDetect,
        options,
        uid,
        onUsage: onUsageUpdate,
      });
      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate output right now.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (!result) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: `SAHLA AI — ${toolInfo.name}`, text: result });
      } else {
        await navigator.clipboard.writeText(result);
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      // user canceled
    }
  };

  const detectedResultLang = result ? detectTextLanguage(result) : 'en';

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 lg:pb-12 space-y-6 animate-sahla-in">
      {/* Modular tool switcher tabs */}
      <nav aria-label="AI Tools" className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ALL_STUDIO_TOOLS.map((id) => {
          const active = id === tool;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTool(id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'sahla-gradient-bg text-white'
                  : 'border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.tools[id].name}
            </button>
          );
        })}
      </nav>

      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {toolInfo.name}
        </h1>
        <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600 dark:text-slate-400">
          {toolInfo.shortDesc}
        </p>
      </header>

      {limitReached && (
        <UsageLimitBanner t={t} dailyLimit={dailyLimit} onOpenSettings={onOpenSettings} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Input panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-5 space-y-4">
          <div className="space-y-3">
            {optionGroups.map((group) => (
              <div key={group.key}>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  {group.label}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {group.choices.map((choice) => {
                    const selected = (options[group.key] || group.defaultValue) === choice.value;
                    return (
                      <button
                        key={choice.value}
                        type="button"
                        onClick={() => setOptions((prev) => ({ ...prev, [group.key]: choice.value }))}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                        }`}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="tool-prompt-input" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              {t.writerPromptLabel}
            </label>
            <textarea
              id="tool-prompt-input"
              rows={6}
              maxLength={12000}
              value={prompt}
              dir={prompt ? getTextDirection(prompt) : undefined}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={toolInfo.promptPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0d0d17] p-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-violet-500 leading-relaxed resize-y"
            />
          </div>

          <button
            type="button"
            disabled={!prompt.trim() || isLoading || limitReached}
            onClick={() => void handleGenerate()}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl sahla-gradient-bg px-5 py-2.5 text-sm font-medium text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-95 transition-opacity"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isLoading ? t.generating : toolInfo.ctaLabel}</span>
          </button>
        </div>

        {/* Output panel */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] p-5 min-h-[340px] flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-white/[0.06]">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.outputLabel}</span>
            {result && !isLoading && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.copied : t.copy}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  {shared ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{shared ? t.shared : t.share}</span>
                </button>
                <button
                  type="button"
                  disabled={limitReached || isLoading}
                  onClick={() => void handleGenerate()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.regenerate}</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1">
            {isLoading ? (
              <div className="space-y-3 pt-2 animate-pulse">
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
              </div>
            ) : error ? (
              <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            ) : result ? (
              <MarkdownMessage content={result} language={detectedResultLang} />
            ) : (
              <p className="text-sm text-slate-400 dark:text-slate-500 py-8">
                {t.resultPlaceholder}
              </p>
            )}
          </div>

          {result && !isLoading && (
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex justify-end">
              <button
                type="button"
                onClick={() => onContinueInChat(`Follow up on this ${toolInfo.name} output:\n\n${result}`)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-violet-600 dark:text-violet-300 hover:bg-violet-500/10 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t.openInChat}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

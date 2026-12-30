import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  FileText,
  Languages,
  Lightbulb,
  MessageSquare,
  PenLine,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { TranslationStrings } from '../lib/i18n';
import { getTextDirection } from '../lib/language';
import type { ConversationRecord, ToolId } from '../lib/types';
import { UsageLimitBanner } from './UsageLimitBanner';

interface HomeViewProps {
  t: TranslationStrings;
  uiLanguage: string;
  isSignedIn: boolean;
  conversations: ConversationRecord[];
  remainingToday: number;
  dailyLimit: number;
  onStartChat: (prompt: string) => void;
  onSelectTool: (tool: ToolId) => void;
  onOpenConversation: (conv: ConversationRecord) => void;
  onDeleteConversation: (conv: ConversationRecord) => void;
  onSignIn: () => void;
  onOpenSettings?: () => void;
}

const TOOL_ICON_MAP: Record<ToolId, React.ComponentType<{ className?: string }>> = {
  chat: MessageSquare,
  translator: Languages,
  writer: PenLine,
  learning: BookOpen,
  ideas: Lightbulb,
  summarizer: FileText,
  rewriter: RefreshCw,
  explainer: Sparkles,
};

const TOOL_ORDER: ToolId[] = [
  'chat',
  'translator',
  'writer',
  'learning',
  'ideas',
  'summarizer',
  'rewriter',
  'explainer',
];

const QUICK_PROMPTS: Record<string, string[]> = {
  en: [
    'Draft a welcome email for international clients',
    'Explain quantum computing with an everyday analogy',
    'Give me 5 bilingual app ideas for students',
  ],
  ar: [
    'اكتب رسالة ترحيب احترافية للعملاء الجدد',
    'اشرح الذكاء الاصطناعي التوليدي بمثال بسيط',
    'اقترح 5 أفكار مشاريع رقمية مربحة',
  ],
  fr: [
    'Rédige un e-mail de bienvenue pour des clients',
    'Explique l’informatique quantique simplement',
    'Propose 5 idées de projets éducatifs',
  ],
  es: [
    'Redacta un correo de bienvenida para clientes',
    'Explica la computación cuántica de forma simple',
    'Dame 5 ideas de proyectos digitales útiles',
  ],
};

export const HomeView: React.FC<HomeViewProps> = ({
  t,
  uiLanguage,
  isSignedIn,
  conversations,
  remainingToday,
  dailyLimit,
  onStartChat,
  onSelectTool,
  onOpenConversation,
  onDeleteConversation,
  onSignIn,
  onOpenSettings,
}) => {
  const [prompt, setPrompt] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const prompts = QUICK_PROMPTS[uiLanguage] || QUICK_PROMPTS.en;
  const recent = conversations.slice(0, 6);
  const limitReached = remainingToday <= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned || limitReached) return;
    setPrompt('');
    onStartChat(cleaned);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 lg:pb-12 pt-4 sm:pt-6 space-y-10 animate-sahla-in">
      {/* Hero & Main AI Composer */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0c0c15] px-5 py-10 sm:px-10 sm:py-14">
        {/* Background artwork in dark mode, clean soft wash in light mode */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {!heroImgFailed && (
            <img
              src="/src/assets/images/sahla_hero_prism_1798643615886.jpg"
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="hidden dark:block w-full h-full object-cover object-top opacity-75"
            />
          )}
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-b from-[#090910]/35 via-[#090910]/70 to-[#090910]" />
          <div className="block dark:hidden absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.12)_0%,_rgba(59,130,246,0.06)_38%,_transparent_72%)]" />
        </div>

        <div className="relative z-10 max-w-2xl mx-auto text-center">
          <p className="text-[13px] font-medium tracking-wide text-violet-600 dark:text-violet-300">
            {t.tagline}
          </p>
          <h1
            className="mt-3 font-display font-semibold tracking-tight text-slate-950 dark:text-white leading-[1.08]"
            style={{ fontSize: 'clamp(2rem, 4.4vw, 3.25rem)', textWrap: 'balance' }}
          >
            {t.welcomeTitle}
          </h1>
          <p className="mt-4 text-[15px] sm:text-base text-slate-600 dark:text-slate-300/90 leading-relaxed max-w-xl mx-auto">
            {t.welcomeSubtitle}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 text-start space-y-3">
            {limitReached && (
              <UsageLimitBanner t={t} dailyLimit={dailyLimit} onOpenSettings={onOpenSettings} />
            )}
            <label htmlFor="home-chat-input" className="sr-only">
              {t.askAnythingPlaceholder}
            </label>
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.14] bg-white/95 dark:bg-[#12121f]/90 backdrop-blur-md p-2 shadow-sm focus-within:border-violet-500/70 focus-within:ring-2 focus-within:ring-violet-500/20 transition-all">
              <div className="flex items-end gap-2">
                <textarea
                  id="home-chat-input"
                  rows={2}
                  value={prompt}
                  disabled={limitReached}
                  dir={prompt ? getTextDirection(prompt) : undefined}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  placeholder={limitReached ? t.limitReachedTitle : t.askAnythingPlaceholder}
                  className="flex-1 resize-none bg-transparent px-3 py-2 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none leading-relaxed max-h-40 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!prompt.trim() || limitReached}
                  aria-label={t.send}
                  className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl sahla-gradient-bg text-white flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 active:scale-95 transition-all"
                >
                  <ArrowUp className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between px-3 pb-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Arabic · English · Français · Español</span>
                <span className="font-mono-num">
                  {remainingToday}/{dailyLimit} left
                </span>
              </div>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {prompts.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={limitReached}
                onClick={() => onStartChat(sample)}
                className="text-xs text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300 border border-slate-200 dark:border-white/10 hover:border-violet-400/50 bg-slate-50/80 dark:bg-white/[0.03] px-3 py-2 rounded-lg transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Tools Grid */}
      <section aria-labelledby="popular-tools-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2 id="popular-tools-heading" className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {t.popularTools}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {t.viewAllTools}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {TOOL_ORDER.map((toolId) => {
            const Icon = TOOL_ICON_MAP[toolId];
            const info = t.tools[toolId];
            const isPrimary = toolId === 'chat' || toolId === 'translator' || toolId === 'writer';

            return (
              <button
                key={toolId}
                type="button"
                onClick={() => onSelectTool(toolId)}
                className="group text-start rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] hover:border-violet-500/45 dark:hover:border-violet-400/40 p-5 transition-all cursor-pointer flex flex-col justify-between min-h-[144px]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isPrimary
                          ? 'sahla-gradient-bg text-white'
                          : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-violet-500 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-transform" />
                  </div>
                  <h3 className="mt-4 font-display text-[15px] font-semibold text-slate-900 dark:text-white">
                    {info.name}
                  </h3>
                  <p className="mt-1.5 text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {info.shortDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Conversations */}
      <section aria-labelledby="recent-conversations-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 id="recent-conversations-heading" className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {t.recentConversations}
          </h2>
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="text-xs font-medium text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
            >
              {t.signInGoogle}
            </button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] px-6 py-9 text-center">
            <p className="font-display text-[15px] font-medium text-slate-800 dark:text-slate-200">
              {t.noConversationsYet}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.startFirstConversation}
            </p>
            {!isSignedIn && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {t.guestSyncHint}
              </p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07] rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] overflow-hidden">
            {recent.map((conv) => (
              <div
                key={conv.id}
                className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenConversation(conv)}
                  className="flex-1 min-w-0 text-start cursor-pointer"
                >
                  <p
                    dir={getTextDirection(conv.language)}
                    className="text-sm font-medium text-slate-900 dark:text-white truncate"
                  >
                    {conv.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                    <span>{t.tools[conv.tool]?.name || conv.tool}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-mono-num">{conv.messageCount}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{conv.lastMessagePreview || '—'}</span>
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv)}
                  aria-label={`${t.delete} ${conv.title}`}
                  className="min-h-[38px] min-w-[38px] shrink-0 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

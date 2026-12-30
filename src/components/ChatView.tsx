import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  Share2,
  Square,
  Trash2,
} from 'lucide-react';
import type { TranslationStrings } from '../lib/i18n';
import { getTextDirection } from '../lib/language';
import type { ChatMessage, ConversationRecord } from '../lib/types';
import { MarkdownMessage } from './MarkdownMessage';
import { SahlaLogo } from './SahlaLogo';
import { UsageLimitBanner } from './UsageLimitBanner';

interface ChatViewProps {
  t: TranslationStrings;
  conversation: ConversationRecord | null;
  messages: ChatMessage[];
  isStreaming: boolean;
  streamingText: string;
  errorMessage: string | null;
  remainingToday: number;
  dailyLimit: number;
  onSendMessage: (content: string) => void;
  onStopStreaming: () => void;
  onRegenerate: () => void;
  onDeleteConversation: () => void;
  onRetryLast: () => void;
  onOpenSettings?: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  t,
  conversation,
  messages,
  isStreaming,
  streamingText,
  errorMessage,
  remainingToday,
  dailyLimit,
  onSendMessage,
  onStopStreaming,
  onRegenerate,
  onDeleteConversation,
  onRetryLast,
  onOpenSettings,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, streamingText, isStreaming]);

  const limitReached = remainingToday <= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned || isStreaming || limitReached) return;
    setInput('');
    onSendMessage(cleaned);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShare = async (id: string, text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'SAHLA AI', text });
      } else {
        await navigator.clipboard.writeText(text);
      }
      setSharedId(id);
      window.setTimeout(() => setSharedId(null), 1800);
    } catch {
      // user canceled share
    }
  };

  const lastAssistantIndex = [...messages].reverse().findIndex((m) => m.role === 'assistant');
  const lastAssistantActualIdx = lastAssistantIndex === -1 ? -1 : messages.length - 1 - lastAssistantIndex;

  return (
    <div className="flex flex-col h-[calc(100dvh-56px)] lg:h-[calc(100dvh-64px)] max-w-4xl mx-auto w-full px-4 sm:px-6">
      {/* Subtle conversation toolbar */}
      {conversation && (
        <div className="flex items-center justify-between gap-3 py-3 border-b border-slate-200 dark:border-white/[0.07]">
          <div className="min-w-0">
            <h2
              dir={getTextDirection(conversation.language)}
              className="font-display text-[15px] font-semibold text-slate-900 dark:text-white truncate"
            >
              {conversation.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span>{t.tools[conversation.tool]?.name || conversation.tool}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono-num">{messages.length}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onDeleteConversation}
            aria-label={t.delete}
            className="min-h-[38px] min-w-[38px] shrink-0 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto py-6 space-y-6">
        {messages.length === 0 && !isStreaming ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <SahlaLogo compact />
            <h2 className="mt-4 font-display text-2xl font-semibold text-slate-900 dark:text-white">
              {t.chatEmptyTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md">
              {t.chatEmptySubtitle}
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const dir = getTextDirection(msg.language || 'en');
            const isLastAssistant = idx === lastAssistantActualIdx && !isStreaming;

            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-sahla-in`}
              >
                {isUser ? (
                  <div
                    dir={dir}
                    className="max-w-[85%] sm:max-w-[75%] rounded-2xl sahla-gradient-bg px-4 py-3 text-[15px] text-white leading-relaxed whitespace-pre-wrap break-words"
                  >
                    {msg.content}
                  </div>
                ) : (
                  <div className="w-full max-w-[96%] sm:max-w-[88%]">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 shrink-0">
                        <SahlaLogo compact />
                      </div>
                      <div className="flex-1 min-w-0 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] px-4 py-3.5 sm:px-5 sm:py-4">
                        <MarkdownMessage content={msg.content} language={msg.language} />
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === msg.id ? t.copied : t.copy}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShare(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            {sharedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                            <span>{sharedId === msg.id ? t.shared : t.share}</span>
                          </button>
                          {isLastAssistant && (
                            <button
                              type="button"
                              disabled={limitReached || isStreaming}
                              onClick={onRegenerate}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{t.regenerate}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {isStreaming && (
          <div className="flex justify-start animate-sahla-in">
            <div className="w-full max-w-[96%] sm:max-w-[88%] flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <SahlaLogo compact />
              </div>
              <div className="flex-1 min-w-0 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#11111c] px-4 py-3.5 sm:px-5 sm:py-4">
                {streamingText ? (
                  <MarkdownMessage content={streamingText} language={getTextDirection(streamingText) === 'rtl' ? 'ar' : 'en'} />
                ) : (
                  <div className="flex items-center gap-2 py-1" aria-label="Generating response">
                    <span className="h-2 w-2 rounded-full bg-violet-500 animate-bounce [animation-delay:0ms]" />
                    <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:120ms]" />
                    <span className="h-2 w-2 rounded-full bg-blue-500 animate-bounce [animation-delay:240ms]" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3.5 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={onRetryLast}
              className="shrink-0 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.tryAgain}
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="pb-20 lg:pb-5 pt-2 shrink-0 space-y-2.5">
        {limitReached && (
          <UsageLimitBanner t={t} dailyLimit={dailyLimit} onOpenSettings={onOpenSettings} />
        )}
        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-[#12121f] p-2 focus-within:border-violet-500/70 focus-within:ring-2 focus-within:ring-violet-500/20 transition-all">
          <div className="flex items-end gap-2">
            <label htmlFor="chat-composer" className="sr-only">
              {t.askAnythingPlaceholder}
            </label>
            <textarea
              id="chat-composer"
              rows={1}
              value={input}
              disabled={limitReached}
              dir={input ? getTextDirection(input) : undefined}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={limitReached ? t.limitReachedTitle : t.askAnythingPlaceholder}
              className="flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none max-h-36 disabled:opacity-60"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                aria-label={t.stop}
                className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() || limitReached}
                aria-label={t.send}
                className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl sahla-gradient-bg text-white flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 active:scale-95 transition-all"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{t.planFree}</span>
          <span className="font-mono-num">
            {remainingToday}/{dailyLimit} left
          </span>
        </div>
      </form>
    </div>
  );
};

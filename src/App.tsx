import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Grid2X2,
  Home,
  Languages,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PenLine,
  Plus,
  Settings,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { ChatView } from './components/ChatView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { HomeView } from './components/HomeView';
import { SahlaLogo } from './components/SahlaLogo';
import { SettingsView } from './components/SettingsView';
import { ToolStudioView } from './components/ToolStudioView';
import { TranslatorView } from './components/TranslatorView';
import { auth, googleProvider } from './firebase';
import { fetchServerUsage, streamChatCompletion } from './lib/api';
import { TRANSLATIONS } from './lib/i18n';
import {
  deriveConversationTitle,
  detectTextLanguage,
  generateSafeId,
  getTextDirection,
  getTodayDateKey,
  sanitizePreview,
} from './lib/language';
import {
  clearAllLocalHistory,
  createRemoteConversation,
  createRemoteMessage,
  deleteAllRemoteConversations,
  deleteLocalConversation,
  deleteRemoteConversation,
  ensureUserProfile,
  fetchRemoteConversations,
  fetchRemoteMessages,
  fetchRemoteUsage,
  incrementRemoteUsage,
  loadLocalConversations,
  loadLocalMessages,
  loadLocalPreferences,
  loadLocalUsage,
  saveLocalConversations,
  saveLocalMessages,
  saveLocalPreferences,
  saveLocalUsage,
  updateRemoteConversation,
  updateRemotePreferences,
} from './lib/storage';
import {
  FREE_DAILY_LIMIT,
  type ChatMessage,
  type ConversationRecord,
  type DailyUsageState,
  type ToolId,
  type UiLanguage,
  type UserPreferences,
} from './lib/types';

type ActiveRoute = 'home' | 'chat' | 'translator' | 'writer' | 'tools' | 'settings';
type StudioToolId = Exclude<ToolId, 'chat' | 'translator'>;

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(() => loadLocalPreferences());
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  const [activeStudioTool, setActiveStudioTool] = useState<StudioToolId>('writer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [conversations, setConversations] = useState<ConversationRecord[]>(() => loadLocalConversations());
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [usage, setUsage] = useState<DailyUsageState>(() => loadLocalUsage());
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [confirmDeleteConv, setConfirmDeleteConv] = useState<ConversationRecord | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const lastPromptRef = useRef<string | null>(null);

  const t = TRANSLATIONS[preferences.uiLanguage] || TRANSLATIONS.en;
  const uiDir = getTextDirection(preferences.uiLanguage);

  // Sync <html> lang, dir, and dark class
  useEffect(() => {
    const html = document.documentElement;
    html.lang = preferences.uiLanguage;
    html.dir = uiDir;
    if (preferences.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [preferences.uiLanguage, preferences.theme, uiDir]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load synced user data when auth becomes ready
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const loadData = async () => {
      if (user) {
        try {
          const remotePrefs = await ensureUserProfile(user.uid, loadLocalPreferences());
          const [remoteConvs, remoteUsage] = await Promise.all([
            fetchRemoteConversations(user.uid),
            fetchRemoteUsage(user.uid),
          ]);
          if (cancelled) return;
          setPreferences(remotePrefs);
          saveLocalPreferences(remotePrefs);
          setConversations(remoteConvs);
          setUsage(remoteUsage);
          setActiveConvId(null);
          setMessages([]);
        } catch (err) {
          console.error('Failed to sync signed-in user data:', err);
        }
      } else {
        const localConvs = loadLocalConversations();
        const localUsage = loadLocalUsage();
        const serverUsage = await fetchServerUsage(null);
        if (cancelled) return;
        setConversations(localConvs);
        const mergedCount = Math.max(localUsage.count, serverUsage?.count || 0);
        setUsage({
          dateKey: getTodayDateKey(),
          count: Math.min(FREE_DAILY_LIMIT, mergedCount),
          limit: FREE_DAILY_LIMIT,
        });
      }
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleUsageUpdate = useCallback((nextUsage: DailyUsageState) => {
    setUsage(nextUsage);
    saveLocalUsage(nextUsage);
  }, []);

  const handleUpdatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next: UserPreferences = { ...prev, ...patch, plan: 'free' };
        saveLocalPreferences(next);
        if (user) {
          void updateRemotePreferences(user.uid, next).catch((err) =>
            console.error('Preference sync failed:', err),
          );
        }
        return next;
      });
    },
    [user],
  );

  const handleSignIn = useCallback(async () => {
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-in error:', err);
      setAuthNotice('Sign-in was canceled or blocked. You can continue using SAHLA AI locally.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setActiveConvId(null);
      setMessages([]);
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  }, []);

  const handleSelectTool = useCallback((tool: ToolId) => {
    setMobileMenuOpen(false);
    setChatError(null);
    if (tool === 'chat') {
      setActiveRoute('chat');
    } else if (tool === 'translator') {
      setActiveRoute('translator');
    } else if (tool === 'writer') {
      setActiveStudioTool('writer');
      setActiveRoute('writer');
    } else {
      setActiveStudioTool(tool);
      setActiveRoute('tools');
    }
  }, []);

  const handleNewChat = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setStreamingText('');
    setChatError(null);
    setActiveConvId(null);
    setMessages([]);
    setActiveRoute('chat');
    setMobileMenuOpen(false);
  }, []);

  const handleOpenConversation = useCallback(
    async (conv: ConversationRecord) => {
      abortRef.current?.abort();
      setIsStreaming(false);
      setStreamingText('');
      setChatError(null);
      setActiveConvId(conv.id);
      setActiveRoute('chat');
      setMobileMenuOpen(false);

      if (user) {
        try {
          const remoteMsgs = await fetchRemoteMessages(user.uid, conv.id);
          setMessages(remoteMsgs);
        } catch (err) {
          console.error('Failed to load conversation messages:', err);
          setChatError('Unable to load messages for this conversation.');
        }
      } else {
        setMessages(loadLocalMessages(conv.id));
      }
    },
    [user],
  );

  const persistConversationAndMessage = useCallback(
    async (conv: ConversationRecord, msg: ChatMessage, isNewConv: boolean) => {
      if (user) {
        if (isNewConv) {
          await createRemoteConversation(user.uid, conv);
        } else {
          await updateRemoteConversation(user.uid, conv.id, {
            title: conv.title,
            language: conv.language,
            lastMessagePreview: conv.lastMessagePreview,
            messageCount: conv.messageCount,
          });
        }
        await createRemoteMessage(user.uid, msg);
      } else {
        const localConvs = loadLocalConversations();
        const existingIdx = localConvs.findIndex((c) => c.id === conv.id);
        if (existingIdx >= 0) {
          localConvs[existingIdx] = conv;
        } else {
          localConvs.unshift(conv);
        }
        localConvs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        saveLocalConversations(localConvs);

        const localMsgs = loadLocalMessages(conv.id);
        saveLocalMessages(conv.id, [...localMsgs, msg]);
      }
    },
    [user],
  );

  const runChatTurn = useCallback(
    async (promptText: string, existingHistory: ChatMessage[], targetConvId: string | null, isRegenerate = false) => {
      const cleaned = promptText.trim();
      if (!cleaned) return;

      lastPromptRef.current = cleaned;
      setChatError(null);
      setActiveRoute('chat');

      const detectedLang = detectTextLanguage(cleaned);
      const nowIso = new Date().toISOString();

      let convId = targetConvId;
      let isNewConv = false;
      let convRecord = convId ? conversations.find((c) => c.id === convId) || null : null;

      if (!convId || !convRecord) {
        convId = generateSafeId('conv');
        isNewConv = true;
        convRecord = {
          id: convId,
          title: deriveConversationTitle(cleaned),
          tool: 'chat',
          language: detectedLang,
          lastMessagePreview: sanitizePreview(cleaned),
          messageCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setActiveConvId(convId);
      }

      let historyForRequest = existingHistory;
      if (!isRegenerate) {
        const userMsg: ChatMessage = {
          id: generateSafeId('msg'),
          conversationId: convId,
          role: 'user',
          content: cleaned,
          language: detectedLang,
          tool: 'chat',
          createdAt: nowIso,
        };
        historyForRequest = [...existingHistory, userMsg];
        setMessages(historyForRequest);

        const updatedConvAfterUser: ConversationRecord = {
          ...convRecord,
          language: detectedLang,
          lastMessagePreview: sanitizePreview(cleaned),
          messageCount: historyForRequest.length,
          updatedAt: nowIso,
        };
        convRecord = updatedConvAfterUser;

        setConversations((prev) => {
          const rest = prev.filter((c) => c.id !== updatedConvAfterUser.id);
          return [updatedConvAfterUser, ...rest];
        });

        try {
          await persistConversationAndMessage(updatedConvAfterUser, userMsg, isNewConv);
          isNewConv = false;
        } catch (err) {
          console.error('Failed to persist user message:', err);
        }
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      setStreamingText('');

      let accumulated = '';
      try {
        accumulated = await streamChatCompletion({
          messages: historyForRequest.map((m) => ({ role: m.role, content: m.content })),
          responseLanguage: preferences.responseLanguage,
          autoDetect: preferences.autoDetect,
          tool: 'chat',
          uid: user?.uid || null,
          signal: controller.signal,
          onDelta: (delta) => {
            setStreamingText((prev) => prev + delta);
          },
          onUsage: (serverUsage) => {
            handleUsageUpdate(serverUsage);
          },
        });

        const finalText = accumulated.trim();
        if (finalText) {
          const assistantLang = detectTextLanguage(finalText);
          const assistantIso = new Date().toISOString();
          const assistantMsg: ChatMessage = {
            id: generateSafeId('msg'),
            conversationId: convId,
            role: 'assistant',
            content: finalText,
            language: assistantLang,
            tool: 'chat',
            createdAt: assistantIso,
          };

          const finalMessages = [...historyForRequest, assistantMsg];
          setMessages(finalMessages);

          const updatedConvAfterAi: ConversationRecord = {
            ...convRecord,
            lastMessagePreview: sanitizePreview(finalText),
            messageCount: finalMessages.length,
            updatedAt: assistantIso,
          };

          setConversations((prev) => {
            const rest = prev.filter((c) => c.id !== updatedConvAfterAi.id);
            return [updatedConvAfterAi, ...rest];
          });

          try {
            await persistConversationAndMessage(updatedConvAfterAi, assistantMsg, false);
            if (user) {
              const nextUsage = await incrementRemoteUsage(user.uid);
              handleUsageUpdate(nextUsage);
            }
          } catch (err) {
            console.error('Failed to persist assistant message:', err);
          }
        }
      } catch (err) {
        if (controller.signal.aborted) {
          // User stopped generation
        } else {
          setChatError(err instanceof Error ? err.message : 'Unable to reach SAHLA AI right now.');
        }
      } finally {
        setIsStreaming(false);
        setStreamingText('');
        abortRef.current = null;
      }
    },
    [conversations, handleUsageUpdate, persistConversationAndMessage, preferences.autoDetect, preferences.responseLanguage, user],
  );

  const handleStartChatWithPrompt = useCallback(
    (prompt: string) => {
      void runChatTurn(prompt, [], null, false);
    },
    [runChatTurn],
  );

  const handleSendInActiveChat = useCallback(
    (content: string) => {
      void runChatTurn(content, messages, activeConvId, false);
    },
    [activeConvId, messages, runChatTurn],
  );

  const handleRegenerate = useCallback(() => {
    if (isStreaming || messages.length === 0) return;
    let lastUserIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;
    const baseHistory = messages.slice(0, lastUserIdx + 1);
    setMessages(baseHistory);
    void runChatTurn(messages[lastUserIdx].content, baseHistory, activeConvId, true);
  }, [activeConvId, isStreaming, messages, runChatTurn]);

  const handleRetryLast = useCallback(() => {
    if (!lastPromptRef.current) return;
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === 'user') {
      void runChatTurn(lastMsg.content, messages, activeConvId, true);
    } else {
      void runChatTurn(lastPromptRef.current, messages, activeConvId, false);
    }
  }, [activeConvId, messages, runChatTurn]);

  const handleConfirmDeleteConversation = useCallback(async () => {
    const target = confirmDeleteConv;
    setConfirmDeleteConv(null);
    if (!target) return;

    setConversations((prev) => prev.filter((c) => c.id !== target.id));
    if (activeConvId === target.id) {
      setActiveConvId(null);
      setMessages([]);
      if (activeRoute === 'chat') setActiveRoute('home');
    }

    if (user) {
      try {
        await deleteRemoteConversation(user.uid, target.id);
      } catch (err) {
        console.error('Failed to delete remote conversation:', err);
      }
    } else {
      deleteLocalConversation(target.id);
    }
  }, [activeConvId, activeRoute, confirmDeleteConv, user]);

  const handleConfirmClearAll = useCallback(async () => {
    setConfirmClearAll(false);
    setConversations([]);
    setActiveConvId(null);
    setMessages([]);
    if (user) {
      try {
        await deleteAllRemoteConversations(user.uid);
      } catch (err) {
        console.error('Failed to clear all conversations:', err);
      }
    } else {
      clearAllLocalHistory();
    }
  }, [user]);

  const remainingToday = Math.max(0, usage.limit - usage.count);
  const activeConversation = activeConvId ? conversations.find((c) => c.id === activeConvId) || null : null;

  const navItems: Array<{ id: ActiveRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'chat', label: t.navChat, icon: MessageSquare },
    { id: 'translator', label: t.navTranslator, icon: Languages },
    { id: 'writer', label: t.navWriter, icon: PenLine },
    { id: 'tools', label: t.navTools, icon: Grid2X2 },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const mobileTabs: Array<{ id: ActiveRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'chat', label: t.navChat, icon: MessageSquare },
    { id: 'translator', label: t.navTranslator, icon: Languages },
    { id: 'tools', label: t.navTools, icon: Grid2X2 },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 h-16 flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.06] shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveRoute('home');
            setMobileMenuOpen(false);
          }}
          className="cursor-pointer focus:outline-none"
        >
          <SahlaLogo />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={t.menuClose}
          className="lg:hidden min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl sahla-gradient-bg px-4 py-2 text-sm font-medium text-white hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.newChat}</span>
        </button>
      </div>

      <nav aria-label="Main navigation" className="px-3 space-y-0.5 shrink-0">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'writer') setActiveStudioTool('writer');
                if (item.id === 'tools' && activeStudioTool === 'writer') setActiveStudioTool('learning');
                setActiveRoute(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full min-h-[40px] flex items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-violet-500/12 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Recent Conversations */}
      <div className="mt-5 px-3 flex-1 min-h-0 flex flex-col">
        <p className="px-2 pb-2 text-[11px] font-medium text-slate-400 dark:text-slate-500">
          {t.recentConversations}
        </p>
        <div className="flex-1 overflow-y-auto space-y-0.5 pe-1">
          {conversations.length === 0 ? (
            <p className="px-2 py-3 text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
              {t.noConversationsYet}
            </p>
          ) : (
            conversations.slice(0, 20).map((conv) => {
              const isSelected = conv.id === activeConvId && activeRoute === 'chat';
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                    isSelected
                      ? 'bg-slate-200/70 dark:bg-white/[0.08]'
                      : 'hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void handleOpenConversation(conv)}
                    dir={getTextDirection(conv.language)}
                    className="flex-1 min-w-0 text-start text-[13px] text-slate-700 dark:text-slate-300 truncate cursor-pointer py-0.5"
                  >
                    {conv.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteConv(conv)}
                    aria-label={`${t.delete} ${conv.title}`}
                    className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 p-1 rounded text-slate-400 hover:text-rose-500 transition-all cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer quota & account */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.06] space-y-3 shrink-0">
        <div className="px-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t.planFree}</span>
            <span className="font-mono-num">
              {usage.count}/{usage.limit} used
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full sahla-gradient-bg transition-all duration-300"
              style={{ width: `${Math.min(100, (usage.count / Math.max(1, usage.limit)) * 100)}%` }}
            />
          </div>
        </div>

        {user ? (
          <div className="flex items-center justify-between gap-2 px-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                {user.displayName || user.email}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label={t.signOut}
              className="min-h-[34px] min-w-[34px] rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleSignIn()}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-violet-400/50 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{t.signInGoogle}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex bg-[#f6f7fb] dark:bg-[#090910] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[264px] shrink-0 border-e border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#0c0c15] sticky top-0 h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label={t.menuClose}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm cursor-default"
          />
          <aside className="relative z-10 w-[280px] max-w-[84vw] h-full bg-white dark:bg-[#0c0c15] border-e border-slate-200 dark:border-white/[0.08] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar (<= 56px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.06] bg-[#f6f7fb]/90 dark:bg-[#090910]/85 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t.menuOpen}
              className="lg:hidden min-h-[40px] min-w-[40px] -ms-2 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-white/5 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <SahlaLogo />
            </div>
            <span className="hidden lg:inline text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              {activeRoute === 'home' && t.navHome}
              {activeRoute === 'chat' && t.navChat}
              {activeRoute === 'translator' && t.translatorTitle}
              {activeRoute === 'writer' && t.writerTitle}
              {activeRoute === 'tools' && t.tools[activeStudioTool].name}
              {activeRoute === 'settings' && t.settingsTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="header-ui-lang" className="sr-only">
              {t.uiLanguage}
            </label>
            <select
              id="header-ui-lang"
              value={preferences.uiLanguage}
              onChange={(e) => handleUpdatePreferences({ uiLanguage: e.target.value as UiLanguage })}
              className="min-h-[36px] rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131320] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              <option value="en">EN</option>
              <option value="ar">العربية</option>
              <option value="fr">FR</option>
              <option value="es">ES</option>
            </select>

            <button
              type="button"
              onClick={() => handleUpdatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })}
              aria-label={preferences.theme === 'dark' ? t.lightMode : t.darkMode}
              className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131320] text-slate-700 dark:text-slate-200 hover:border-violet-400/50 flex items-center justify-center transition-colors cursor-pointer"
            >
              {preferences.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {authNotice && (
          <div className="px-4 sm:px-6 pt-3">
            <div className="max-w-5xl mx-auto rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice(null)}
                aria-label="Dismiss notice"
                className="p-1 cursor-pointer hover:opacity-75"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0">
          {activeRoute === 'home' && (
            <HomeView
              t={t}
              uiLanguage={preferences.uiLanguage}
              isSignedIn={Boolean(user)}
              conversations={conversations}
              remainingToday={remainingToday}
              dailyLimit={usage.limit}
              onStartChat={handleStartChatWithPrompt}
              onSelectTool={handleSelectTool}
              onOpenConversation={(conv) => void handleOpenConversation(conv)}
              onDeleteConversation={(conv) => setConfirmDeleteConv(conv)}
              onSignIn={() => void handleSignIn()}
              onOpenSettings={() => setActiveRoute('settings')}
            />
          )}

          {activeRoute === 'chat' && (
            <ChatView
              t={t}
              conversation={activeConversation}
              messages={messages}
              isStreaming={isStreaming}
              streamingText={streamingText}
              errorMessage={chatError}
              remainingToday={remainingToday}
              dailyLimit={usage.limit}
              onSendMessage={handleSendInActiveChat}
              onStopStreaming={() => abortRef.current?.abort()}
              onRegenerate={handleRegenerate}
              onDeleteConversation={() => {
                if (activeConversation) setConfirmDeleteConv(activeConversation);
              }}
              onRetryLast={handleRetryLast}
              onOpenSettings={() => setActiveRoute('settings')}
            />
          )}

          {activeRoute === 'translator' && (
            <TranslatorView
              t={t}
              uid={user?.uid || null}
              remainingToday={remainingToday}
              dailyLimit={usage.limit}
              onUsageUpdate={handleUsageUpdate}
              onContinueInChat={handleStartChatWithPrompt}
              onOpenSettings={() => setActiveRoute('settings')}
            />
          )}

          {(activeRoute === 'writer' || activeRoute === 'tools') && (
            <ToolStudioView
              t={t}
              tool={activeRoute === 'writer' ? 'writer' : activeStudioTool}
              responseLanguage={preferences.responseLanguage}
              autoDetect={preferences.autoDetect}
              uid={user?.uid || null}
              remainingToday={remainingToday}
              dailyLimit={usage.limit}
              onSelectTool={(toolId) => {
                setActiveStudioTool(toolId);
                setActiveRoute(toolId === 'writer' ? 'writer' : 'tools');
              }}
              onUsageUpdate={handleUsageUpdate}
              onContinueInChat={handleStartChatWithPrompt}
              onOpenSettings={() => setActiveRoute('settings')}
            />
          )}

          {activeRoute === 'settings' && (
            <SettingsView
              t={t}
              user={user}
              preferences={preferences}
              usage={usage}
              conversationCount={conversations.length}
              onUpdatePreferences={handleUpdatePreferences}
              onSignIn={() => void handleSignIn()}
              onSignOut={() => void handleSignOut()}
              onRequestClearAll={() => setConfirmClearAll(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (60px high; header 56px + bottom 60px = 116px / 844px = 13.7% <= 15% cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] pb-safe bg-white/92 dark:bg-[#0c0c15]/92 backdrop-blur-md border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-5"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.id || (tab.id === 'tools' && activeRoute === 'writer');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'tools' && activeRoute !== 'tools') setActiveStudioTool('learning');
                setActiveRoute(tab.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-violet-600 dark:text-violet-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[68px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Confirm Single Delete */}
      <ConfirmDialog
        open={Boolean(confirmDeleteConv)}
        title={t.deleteConfirmTitle}
        body={t.deleteConfirmBody}
        confirmLabel={t.confirmDelete}
        cancelLabel={t.cancel}
        onCancel={() => setConfirmDeleteConv(null)}
        onConfirm={() => void handleConfirmDeleteConversation()}
      />

      {/* Confirm Clear All */}
      <ConfirmDialog
        open={confirmClearAll}
        title={t.clearAllHistory}
        body={t.deleteConfirmBody}
        confirmLabel={t.confirmDelete}
        cancelLabel={t.cancel}
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => void handleConfirmClearAll()}
      />
    </div>
  );
}

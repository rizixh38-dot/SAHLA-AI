export type ToolId =
  | 'chat'
  | 'translator'
  | 'writer'
  | 'learning'
  | 'ideas'
  | 'summarizer'
  | 'rewriter'
  | 'explainer';

export type UiLanguage = 'en' | 'ar' | 'fr' | 'es';

export type ResponseLanguage =
  | 'auto'
  | 'en'
  | 'ar'
  | 'fr'
  | 'es'
  | 'de'
  | 'pt'
  | 'it'
  | 'tr'
  | 'zh'
  | 'ja'
  | 'hi';

export type ThemeMode = 'dark' | 'light';

export type PlanTier = 'free';

export const FREE_DAILY_LIMIT = 30;
export const MAX_TITLE_LENGTH = 160;
export const MAX_PREVIEW_LENGTH = 240;
export const MAX_MESSAGE_LENGTH = 32000;
export const MAX_DISPLAY_NAME_LENGTH = 120;
export const MAX_ID_LENGTH = 128;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_KEY_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  language: string;
  tool: ToolId;
  createdAt: string;
}

export interface ConversationRecord {
  id: string;
  title: string;
  tool: ToolId;
  language: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  uiLanguage: UiLanguage;
  responseLanguage: ResponseLanguage;
  autoDetect: boolean;
  theme: ThemeMode;
  plan: PlanTier;
}

export interface DailyUsageState {
  dateKey: string;
  count: number;
  limit: number;
  remaining?: number;
  resetAt?: string;
}

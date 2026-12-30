import type { ResponseLanguage, UiLanguage } from './types';

export interface LanguageOption {
  code: ResponseLanguage;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_RESPONSE_LANGUAGES: LanguageOption[] = [
  { code: 'auto', label: 'Auto-detect', nativeLabel: 'Auto', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', dir: 'ltr' },
  { code: 'it', label: 'Italian', nativeLabel: 'Italiano', dir: 'ltr' },
  { code: 'tr', label: 'Turkish', nativeLabel: 'Türkçe', dir: 'ltr' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', dir: 'ltr' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', dir: 'ltr' },
];

export const UI_LANGUAGE_OPTIONS: Array<{ code: UiLanguage; label: string; nativeLabel: string; dir: 'ltr' | 'rtl' }> = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' },
];

export function getTextDirection(lang: string): 'ltr' | 'rtl' {
  return lang.toLowerCase().startsWith('ar') ? 'rtl' : 'ltr';
}

/**
 * Lightweight client-side script/keyword heuristic used strictly for UI metadata
 * (RTL alignment and display preview) before the AI backend returns full detection.
 */
export function detectTextLanguage(text: string): string {
  const sample = text.trim();
  if (!sample) return 'en';

  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(sample)) {
    return 'ar';
  }
  if (/[\u4E00-\u9FFF]/.test(sample)) {
    return 'zh';
  }
  if (/[\u3040-\u30FF]/.test(sample)) {
    return 'ja';
  }
  if (/[\u0900-\u097F]/.test(sample)) {
    return 'hi';
  }

  const lower = ` ${sample.toLowerCase()} `;
  const frenchHits = [' le ', ' la ', ' les ', ' des ', ' une ', ' dans ', ' pour ', ' avec ', ' bonjour ', ' merci ', ' suis '].filter((w) =>
    lower.includes(w),
  ).length;
  const spanishHits = [' el ', ' la ', ' los ', ' las ', ' una ', ' para ', ' con ', ' hola ', ' gracias ', ' por ', ' estoy '].filter((w) =>
    lower.includes(w),
  ).length;
  const englishHits = [' the ', ' and ', ' for ', ' with ', ' this ', ' that ', ' hello ', ' please ', ' what ', ' how ', ' you '].filter((w) =>
    lower.includes(w),
  ).length;

  if (frenchHits > spanishHits && frenchHits > englishHits && frenchHits >= 1) return 'fr';
  if (spanishHits > frenchHits && spanishHits > englishHits && spanishHits >= 1) return 'es';
  if (/[àâçéèêëîïôùûüÿœ]/i.test(sample) && spanishHits === 0) return 'fr';
  if (/[áéíóúñ¿¡]/i.test(sample) && frenchHits === 0) return 'es';

  return 'en';
}

export function deriveConversationTitle(firstPrompt: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Conversation';
  if (cleaned.length <= 56) return cleaned;
  return `${cleaned.slice(0, 53).trim()}...`;
}

export function getTodayDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function generateSafeId(prefix = 'id'): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizePreview(content: string, maxLen = 140): string {
  const compact = content.replace(/[#*_`>]/g, '').replace(/\s+/g, ' ').trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen - 3).trim()}...`;
}

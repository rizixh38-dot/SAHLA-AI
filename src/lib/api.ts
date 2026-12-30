import type { DailyUsageState, ResponseLanguage, ToolId } from './types';

export interface StreamChatParams {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  responseLanguage: ResponseLanguage;
  autoDetect: boolean;
  tool?: ToolId;
  options?: Record<string, string>;
  uid?: string | null;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
  onUsage?: (usage: DailyUsageState) => void;
}

export interface TranslateResult {
  detectedLanguage: string;
  detectedLanguageCode: string;
  translatedText: string;
  notes: string;
  usage: DailyUsageState;
}

export interface ToolResult {
  result: string;
  tool: ToolId;
  usage: DailyUsageState;
}

function buildHeaders(uid?: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (uid && /^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
    headers['x-sahla-uid'] = uid;
  }
  return headers;
}

export async function fetchServerUsage(uid?: string | null): Promise<DailyUsageState | null> {
  try {
    const res = await fetch('/api/usage', { headers: buildHeaders(uid) });
    if (!res.ok) return null;
    return (await res.json()) as DailyUsageState;
  } catch {
    return null;
  }
}

export interface ApiErrorPayload {
  error?: string;
  code?: string;
  usage?: DailyUsageState;
}

export class ApiError extends Error {
  code?: string;
  usage?: DailyUsageState;

  constructor(message: string, code?: string, usage?: DailyUsageState) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.usage = usage;
  }
}

export async function streamChatCompletion(params: StreamChatParams): Promise<string> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: buildHeaders(params.uid),
    signal: params.signal,
    body: JSON.stringify({
      messages: params.messages,
      responseLanguage: params.responseLanguage,
      autoDetect: params.autoDetect,
      tool: params.tool || 'chat',
      options: params.options || {},
    }),
  });

  if (!response.ok) {
    let errorMsg = 'Unable to connect to SAHLA AI right now.';
    let errorCode: string | undefined;
    let errorUsage: DailyUsageState | undefined;
    try {
      const data = (await response.json()) as ApiErrorPayload;
      if (data.error) errorMsg = data.error;
      if (data.code) errorCode = data.code;
      if (data.usage) {
        errorUsage = data.usage;
        params.onUsage?.(data.usage);
      }
    } catch {
      // keep fallback message
    }
    throw new ApiError(errorMsg, errorCode, errorUsage);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Streaming response is not available in this browser.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() || '';

    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      let event: { type?: string; text?: string; error?: string; code?: string; usage?: DailyUsageState };
      try {
        event = JSON.parse(jsonStr) as typeof event;
      } catch {
        continue;
      }
      if (event.type === 'meta' && event.usage && params.onUsage) {
        params.onUsage(event.usage);
      } else if (event.type === 'delta' && event.text) {
        fullText += event.text;
        params.onDelta(event.text);
      } else if (event.type === 'done' && event.usage && params.onUsage) {
        params.onUsage(event.usage);
      } else if (event.type === 'error') {
        if (event.usage && params.onUsage) {
          params.onUsage(event.usage);
        }
        throw new ApiError(event.error || 'The AI request failed.', event.code, event.usage);
      }
    }
  }

  return fullText;
}

export async function requestTranslation(params: {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
  tone: string;
  uid?: string | null;
  onUsage?: (usage: DailyUsageState) => void;
}): Promise<TranslateResult> {
  const response = await fetch('/api/ai/translate', {
    method: 'POST',
    headers: buildHeaders(params.uid),
    body: JSON.stringify({
      text: params.text,
      sourceLanguage: params.sourceLanguage,
      targetLanguage: params.targetLanguage,
      tone: params.tone,
    }),
  });

  const data = (await response.json()) as TranslateResult & ApiErrorPayload;
  if (data.usage && params.onUsage) {
    params.onUsage(data.usage);
  }
  if (!response.ok) {
    throw new ApiError(data.error || 'Translation failed. Please try again.', data.code, data.usage);
  }
  return data;
}

export async function requestToolGeneration(params: {
  tool: Exclude<ToolId, 'translator'>;
  prompt: string;
  responseLanguage: ResponseLanguage;
  autoDetect: boolean;
  options: Record<string, string>;
  uid?: string | null;
  onUsage?: (usage: DailyUsageState) => void;
}): Promise<ToolResult> {
  const response = await fetch('/api/ai/tool', {
    method: 'POST',
    headers: buildHeaders(params.uid),
    body: JSON.stringify({
      tool: params.tool,
      prompt: params.prompt,
      responseLanguage: params.responseLanguage,
      autoDetect: params.autoDetect,
      options: params.options,
    }),
  });

  const data = (await response.json()) as ToolResult & ApiErrorPayload;
  if (data.usage && params.onUsage) {
    params.onUsage(data.usage);
  }
  if (!response.ok) {
    throw new ApiError(data.error || 'Generation failed. Please try again.', data.code, data.usage);
  }
  return data;
}

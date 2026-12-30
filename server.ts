import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const DEFAULT_MODEL = 'gemini-helium';
const FREE_DAILY_LIMIT = 30;
const MAX_INPUT_CHARS = 12000;
const MAX_HISTORY_TURNS = 24;

const ALLOWED_RESPONSE_LANGUAGES = new Map<string, string>([
  ['auto', 'Auto-detect'],
  ['en', 'English'],
  ['ar', 'Arabic'],
  ['fr', 'French'],
  ['es', 'Spanish'],
  ['de', 'German'],
  ['pt', 'Portuguese'],
  ['it', 'Italian'],
  ['tr', 'Turkish'],
  ['zh', 'Chinese (Simplified)'],
  ['ja', 'Japanese'],
  ['hi', 'Hindi'],
]);

const ALLOWED_TOOLS = new Set([
  'chat',
  'translator',
  'writer',
  'learning',
  'ideas',
  'summarizer',
  'rewriter',
  'explainer',
]);

const ALLOWED_TOOL_OPTIONS: Record<string, Record<string, Set<string>>> = {
  writer: {
    format: new Set(['email', 'message', 'advertisement', 'product description', 'creative story']),
    tone: new Set(['professional', 'friendly', 'persuasive', 'concise', 'warm']),
    length: new Set(['short', 'medium', 'detailed']),
  },
  learning: {
    level: new Set(['beginner', 'intermediate', 'advanced']),
    mode: new Set(['explain', 'practice dialogue', 'quiz me']),
  },
  ideas: {
    category: new Set(['business', 'creative', 'project plan', 'content']),
    count: new Set(['3', '5', '8']),
  },
  summarizer: {
    style: new Set(['bullets', 'paragraph', 'action items']),
  },
  rewriter: {
    tone: new Set(['professional', 'casual', 'confident', 'simple', 'empathetic']),
    goal: new Set(['clarity', 'shorter', 'polished']),
  },
  explainer: {
    audience: new Set(['child (age 10)', 'beginner', 'student', 'executive']),
  },
};

const ALLOWED_TRANSLATE_TONES = new Set(['natural', 'formal', 'casual', 'business', 'literal']);

interface UsageEntry {
  dateKey: string;
  count: number;
}

interface UsageStatus {
  dateKey: string;
  count: number;
  limit: number;
  remaining: number;
  resetAt: string;
}

// Per-client daily quota map (in-memory safeguard synced with Firestore on the client)
const dailyUsageStore = new Map<string, UsageEntry>();

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getNextUtcMidnightIso(): string {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}

function getClientKey(req: Request): string {
  const userHeader = req.headers['x-sahla-uid'];
  if (typeof userHeader === 'string' && /^[a-zA-Z0-9_-]{4,128}$/.test(userHeader)) {
    return `uid:${userHeader}`;
  }
  const forwarded = req.headers['x-forwarded-for'];
  const ip = typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim()
    : (req.socket.remoteAddress || 'unknown');
  return `ip:${ip}`;
}

function buildUsageStatus(count: number): UsageStatus {
  const clamped = Math.max(0, Math.min(FREE_DAILY_LIMIT, count));
  return {
    dateKey: getUtcDateKey(),
    count: clamped,
    limit: FREE_DAILY_LIMIT,
    remaining: Math.max(0, FREE_DAILY_LIMIT - clamped),
    resetAt: getNextUtcMidnightIso(),
  };
}

function checkAndIncrementUsage(clientKey: string): { allowed: boolean } & UsageStatus {
  const today = getUtcDateKey();
  const current = dailyUsageStore.get(clientKey);
  const count = current && current.dateKey === today ? current.count : 0;
  if (count >= FREE_DAILY_LIMIT) {
    return { allowed: false, ...buildUsageStatus(count) };
  }
  const nextCount = count + 1;
  dailyUsageStore.set(clientKey, { dateKey: today, count: nextCount });
  return { allowed: true, ...buildUsageStatus(nextCount) };
}

function refundUsage(clientKey: string): UsageStatus {
  const today = getUtcDateKey();
  const current = dailyUsageStore.get(clientKey);
  if (!current || current.dateKey !== today || current.count <= 0) {
    return buildUsageStatus(0);
  }
  const nextCount = current.count - 1;
  dailyUsageStore.set(clientKey, { dateKey: today, count: nextCount });
  return buildUsageStatus(nextCount);
}

function getUsageStatus(clientKey: string): UsageStatus {
  const today = getUtcDateKey();
  const current = dailyUsageStore.get(clientKey);
  const count = current && current.dateKey === today ? current.count : 0;
  return buildUsageStatus(count);
}

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function resolveLanguageInstruction(responseLanguage: string, autoDetect: boolean): string {
  if (responseLanguage && responseLanguage !== 'auto' && ALLOWED_RESPONSE_LANGUAGES.has(responseLanguage)) {
    const label = ALLOWED_RESPONSE_LANGUAGES.get(responseLanguage)!;
    return `Always write your response in ${label}, even if the user writes in a different language, unless the user explicitly asks to translate or switch languages inside the prompt.`;
  }
  if (autoDetect) {
    return 'Automatically detect the language of the user message and respond naturally in that exact same language (for example Arabic in natural Modern Standard Arabic, English in English, French in French, Spanish in Spanish, or any other language the user uses).';
  }
  return 'Respond clearly in English unless the user writes in another language.';
}

function buildToolSystemInstruction(
  tool: string,
  responseLanguage: string,
  autoDetect: boolean,
  options: Record<string, string>,
): string {
  const langRule = resolveLanguageInstruction(responseLanguage, autoDetect);
  const base = `You are SAHLA AI ("Your World. Your Language. Your AI."), a sharp, helpful, multilingual assistant. Be clear, accurate, and well-structured using light Markdown (short paragraphs, bullet lists, bold headings when helpful). Never invent fake facts or pretend you performed external actions you did not perform. ${langRule}`;

  switch (tool) {
    case 'writer': {
      const format = options.format || 'email';
      const tone = options.tone || 'professional';
      const length = options.length || 'medium';
      return `${base} You are acting as an expert multilingual writer. Craft a polished ${format} in a ${tone} tone at ${length} length. Provide only the ready-to-use piece first, without unnecessary meta commentary.`;
    }
    case 'learning': {
      const level = options.level || 'intermediate';
      const mode = options.mode || 'explain';
      return `${base} You are acting as an encouraging multilingual tutor. Learner level: ${level}. Mode: ${mode}. Teach clearly with concise examples, step-by-step reasoning, and a brief quick-check question or practice prompt at the end.`;
    }
    case 'ideas': {
      const category = options.category || 'business';
      const count = options.count || '5';
      return `${base} You are acting as a practical creative strategist. Generate ${count} original, concrete ${category} ideas tailored to the user's goal. For each idea, provide a crisp title, core concept, target audience, and one actionable first step.`;
    }
    case 'summarizer': {
      const style = options.style || 'bullets';
      return `${base} You are acting as an executive summarizer. Distill the user's text faithfully without inventing details. Format: ${style}. Highlight the main takeaway first, followed by the key points and any concrete action items or conclusions.`;
    }
    case 'rewriter': {
      const tone = options.tone || 'professional';
      const goal = options.goal || 'clarity';
      return `${base} You are acting as a precision editor. Rewrite the user's text to sound ${tone} with a primary focus on ${goal}. Preserve the core meaning and key facts. Output the rewritten text cleanly, optionally followed by a very brief 1-line summary of the main change.`;
    }
    case 'explainer': {
      const audience = options.audience || 'beginner';
      return `${base} You are acting as a master educator who makes complex subjects effortless. Explain the topic for a ${audience} audience using a crisp plain-language definition, an everyday analogy, how it works in 3 simple steps, and a short takeaway.`;
    }
    default:
      return base;
  }
}

function mapGeminiError(error: unknown): { status: number; message: string; code: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('api key')) {
    return {
      status: 401,
      code: 'API_KEY_INVALID',
      message: 'The AI service credentials are missing or invalid. Please check your configured API key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'The AI service is temporarily rate-limited or out of quota. Please wait a moment and try again.',
    };
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'The AI request timed out. Please retry with a shorter prompt.',
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: 'SAHLA AI could not reach the AI model right now. Please try again shortly.',
  };
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeOptions(tool: string, raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const allowMap = ALLOWED_TOOL_OPTIONS[tool];
  if (!allowMap) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const allowedValues = allowMap[k];
    if (allowedValues && typeof v === 'string') {
      const cleaned = v.trim();
      if (allowedValues.has(cleaned)) {
        result[k] = cleaned;
      }
    }
  }
  return result;
}

function extractJsonObject(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch) return fencedMatch[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Basic security headers compatible with iframe embedding
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiReady = Boolean(createAiClient());
    res.json({
      status: 'ok',
      aiConfigured: aiReady,
      dailyLimit: FREE_DAILY_LIMIT,
      tools: Array.from(ALLOWED_TOOLS),
    });
  });

  app.get('/api/usage', (req: Request, res: Response) => {
    const usage = getUsageStatus(getClientKey(req));
    res.json(usage);
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI backend key is not configured yet. Please configure GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body as {
      messages?: Array<{ role?: unknown; content?: unknown }>;
      responseLanguage?: unknown;
      autoDetect?: unknown;
      tool?: unknown;
      options?: unknown;
    };

    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const cleanedMessages = rawMessages
      .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: sanitizeString(m.content, MAX_INPUT_CHARS),
      }))
      .filter((m) => m.content.length > 0)
      .slice(-MAX_HISTORY_TURNS);

    if (cleanedMessages.length === 0 || cleanedMessages[cleanedMessages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Please enter a message before sending.', code: 'INVALID_INPUT' });
      return;
    }

    const clientKey = getClientKey(req);
    const usage = checkAndIncrementUsage(clientKey);
    if (!usage.allowed) {
      res.status(429).json({
        error: `Daily limit reached (${usage.limit} requests per day on the Free plan). Your quota resets at midnight UTC.`,
        code: 'DAILY_LIMIT_REACHED',
        usage,
      });
      return;
    }

    const responseLanguage = sanitizeString(body.responseLanguage, 16) || 'auto';
    const autoDetect = body.autoDetect !== false;
    const rawTool = sanitizeString(body.tool, 24) || 'chat';
    const tool = ALLOWED_TOOLS.has(rawTool) ? rawTool : 'chat';
    const options = sanitizeOptions(tool, body.options);
    const systemInstruction = buildToolSystemInstruction(tool, responseLanguage, autoDetect, options);

    const inputSteps = cleanedMessages.map((msg) => {
      if (msg.role === 'user') {
        return {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: msg.content }],
        };
      }
      return {
        type: 'model_output' as const,
        content: [{ type: 'text' as const, text: msg.content }],
      };
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const writeEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      writeEvent({ type: 'meta', usage });

      const stream = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: inputSteps.length === 1 ? cleanedMessages[0].content : inputSteps,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      });

      let fullText = '';
      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          fullText += event.delta.text;
          writeEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!fullText.trim()) {
        const refunded = refundUsage(clientKey);
        writeEvent({
          type: 'error',
          error: 'The AI returned an empty response. Your daily quota was not charged. Please try rephrasing your prompt.',
          code: 'EMPTY_RESPONSE',
          usage: refunded,
        });
      } else {
        writeEvent({ type: 'done', usage });
      }
    } catch (error) {
      const refunded = refundUsage(clientKey);
      const mapped = mapGeminiError(error);
      console.error('SAHLA chat error:', error);
      writeEvent({ type: 'error', error: mapped.message, code: mapped.code, usage: refunded });
    } finally {
      res.end();
    }
  });

  app.post('/api/ai/translate', async (req: Request, res: Response) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI backend key is not configured yet. Please configure GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body as {
      text?: unknown;
      sourceLanguage?: unknown;
      targetLanguage?: unknown;
      tone?: unknown;
    };

    const text = sanitizeString(body?.text, MAX_INPUT_CHARS);
    const sourceLanguage = sanitizeString(body?.sourceLanguage, 16) || 'auto';
    const targetLanguage = sanitizeString(body?.targetLanguage, 16) || 'en';
    const rawTone = sanitizeString(body?.tone, 32) || 'natural';
    const tone = ALLOWED_TRANSLATE_TONES.has(rawTone) ? rawTone : 'natural';

    if (!text) {
      res.status(400).json({ error: 'Please enter text to translate.', code: 'INVALID_INPUT' });
      return;
    }
    if (!ALLOWED_RESPONSE_LANGUAGES.has(targetLanguage) || targetLanguage === 'auto') {
      res.status(400).json({ error: 'Please select a valid target language.', code: 'INVALID_LANGUAGE' });
      return;
    }

    const clientKey = getClientKey(req);
    const usage = checkAndIncrementUsage(clientKey);
    if (!usage.allowed) {
      res.status(429).json({
        error: `Daily limit reached (${usage.limit} requests per day on the Free plan). Translation is paused until midnight UTC.`,
        code: 'DAILY_LIMIT_REACHED',
        usage,
      });
      return;
    }

    const targetLabel = ALLOWED_RESPONSE_LANGUAGES.get(targetLanguage)!;
    const sourceLabel = sourceLanguage === 'auto'
      ? 'Automatically detect the source language'
      : `Source language hint: ${ALLOWED_RESPONSE_LANGUAGES.get(sourceLanguage) || sourceLanguage}`;

    try {
      const interaction = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: `${sourceLabel}\nTarget language: ${targetLabel}\nStyle/Tone: ${tone}\n\nText to translate:\n${text}`,
        system_instruction:
          'You are SAHLA AI Translator, an expert human-quality multilingual translator. Preserve nuance, idioms, punctuation, and formatting faithfully. Identify the exact source language of the input text. Respond strictly using the requested JSON schema.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedLanguage: { type: 'string', description: 'Human-readable name of the detected source language in English.' },
              detectedLanguageCode: { type: 'string', description: 'Short ISO 639-1 code such as ar, en, fr, es.' },
              translatedText: { type: 'string', description: 'The complete translated text in the target language.' },
              notes: { type: 'string', description: 'Optional brief cultural or tone note (1 sentence max, or empty string).' },
            },
            required: ['detectedLanguage', 'detectedLanguageCode', 'translatedText', 'notes'],
          },
        },
        store: false,
      });

      const rawJson = extractJsonObject(interaction.output_text || '');
      const parsed = JSON.parse(rawJson) as {
        detectedLanguage?: string;
        detectedLanguageCode?: string;
        translatedText?: string;
        notes?: string;
      };

      if (!parsed.translatedText || !parsed.translatedText.trim()) {
        const refunded = refundUsage(clientKey);
        res.status(502).json({
          error: 'The AI returned an empty translation. Your daily quota was not charged. Please try again.',
          code: 'EMPTY_RESPONSE',
          usage: refunded,
        });
        return;
      }

      res.json({
        detectedLanguage: parsed.detectedLanguage || 'Unknown',
        detectedLanguageCode: parsed.detectedLanguageCode || 'auto',
        translatedText: parsed.translatedText,
        notes: parsed.notes || '',
        usage,
      });
    } catch (error) {
      const refunded = refundUsage(clientKey);
      const mapped = mapGeminiError(error);
      console.error('SAHLA translate error:', error);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code, usage: refunded });
    }
  });

  app.post('/api/ai/tool', async (req: Request, res: Response) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI backend key is not configured yet. Please configure GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body as {
      tool?: unknown;
      prompt?: unknown;
      responseLanguage?: unknown;
      autoDetect?: unknown;
      options?: unknown;
    };

    const rawTool = sanitizeString(body?.tool, 24);
    const tool = ALLOWED_TOOLS.has(rawTool) ? rawTool : '';
    const prompt = sanitizeString(body?.prompt, MAX_INPUT_CHARS);

    if (!tool || tool === 'translator') {
      res.status(400).json({ error: 'Unsupported tool requested.', code: 'INVALID_TOOL' });
      return;
    }
    if (!prompt) {
      res.status(400).json({ error: 'Please provide input text or instructions.', code: 'INVALID_INPUT' });
      return;
    }

    const clientKey = getClientKey(req);
    const usage = checkAndIncrementUsage(clientKey);
    if (!usage.allowed) {
      res.status(429).json({
        error: `Daily limit reached (${usage.limit} requests per day on the Free plan). This tool is paused until midnight UTC.`,
        code: 'DAILY_LIMIT_REACHED',
        usage,
      });
      return;
    }

    const responseLanguage = sanitizeString(body.responseLanguage, 16) || 'auto';
    const autoDetect = body.autoDetect !== false;
    const options = sanitizeOptions(tool, body.options);
    const systemInstruction = buildToolSystemInstruction(tool, responseLanguage, autoDetect, options);

    try {
      const interaction = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const resultText = interaction.output_text?.trim() || '';
      if (!resultText) {
        const refunded = refundUsage(clientKey);
        res.status(502).json({
          error: 'The AI returned an empty response. Your daily quota was not charged. Please try again.',
          code: 'EMPTY_RESPONSE',
          usage: refunded,
        });
        return;
      }

      res.json({ result: resultText, tool, usage });
    } catch (error) {
      const refunded = refundUsage(clientKey);
      const mapped = mapGeminiError(error);
      console.error(`SAHLA tool (${tool}) error:`, error);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code, usage: refunded });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAHLA AI server listening on http://localhost:${PORT}`);
  });
}

void startServer();

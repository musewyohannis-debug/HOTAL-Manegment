import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth as AdminAuth } from 'firebase-admin/auth';
import { GEMINI_MODELS } from './src/config/models.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseServerOptions(): { port: number; host: string } {
  let cliPort: number | null = null;
  let cliHost: string | null = null;

  for (let i = 2; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg === '--port' && process.argv[i + 1]) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0) cliPort = parsed;
      i += 1;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice(7));
      if (Number.isInteger(parsed) && parsed > 0) cliPort = parsed;
    } else if (arg === '--host' && process.argv[i + 1]) {
      cliHost = process.argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--host=')) {
      cliHost = arg.slice(7);
    }
  }

  const envPort = Number(process.env.PORT || 3000);
  const port = cliPort ?? (Number.isInteger(envPort) && envPort > 0 ? envPort : 3000);
  const host = cliHost || process.env.HOST || '0.0.0.0';
  return { port, host };
}

const { port: PORT, host: HOST } = parseServerOptions();
const IS_PROD = process.env.NODE_ENV === 'production';

const MAX_MESSAGE_CHARS = 800;
const MAX_HISTORY_TURNS = 14;
const MAX_TTS_CHARS = 1500;
const MAX_AUDIO_BASE64_CHARS = 4_500_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const ALLOWED_LANGUAGES = new Set(['en', 'am', 'om']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
]);

const ipRequestTimestamps = new Map<string, number[]>();

function getClientIp(req: Request): string {
  return req.ip || 'unknown';
}

function apiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  if (ipRequestTimestamps.size > 1000) {
    for (const [key, list] of ipRequestTimestamps.entries()) {
      const fresh = list.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        ipRequestTimestamps.delete(key);
      } else {
        ipRequestTimestamps.set(key, fresh);
      }
    }
  }

  const timestamps = (ipRequestTimestamps.get(ip) || []).filter(
    (ts) => ts > windowStart
  );

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many requests. Please wait a moment before trying again.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  timestamps.push(now);
  ipRequestTimestamps.set(ip, timestamps);
  next();
}

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

let cachedFirebaseConfig: FirebaseAppletConfig | null = null;
function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  try {
    const clientCfgSource = fs.readFileSync(
      path.resolve(__dirname, 'src/config/firebase.ts'),
      'utf8'
    );
    const projectIdMatch = clientCfgSource.match(/projectId:\s*['"]([^'"]+)['"]/);
    if (projectIdMatch?.[1]) {
      cachedFirebaseConfig = {
        projectId: projectIdMatch[1],
        firestoreDatabaseId: '(default)',
      };
      return cachedFirebaseConfig;
    }
  } catch {
    // Fall back to firebase-applet-config.json
  }
  try {
    const raw = fs.readFileSync(
      path.resolve(__dirname, 'firebase-applet-config.json'),
      'utf8'
    );
    cachedFirebaseConfig = JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    cachedFirebaseConfig = {};
  }
  return cachedFirebaseConfig;
}

function getFirebaseAdminAuth(): AdminAuth | null {
  const cfg = loadFirebaseAppletConfig();
  if (!cfg.projectId || cfg.projectId === 'remixed-project-id') {
    return null;
  }
  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({ projectId: cfg.projectId });
  return getAuth(app);
}

async function verifyAdminCaller(
  req: Request
): Promise<
  | { ok: true; uid: string }
  | { ok: false; status: number; code: string; error: string }
> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      error: 'Administrator sign-in token is required.',
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      error: 'Administrator sign-in token is missing.',
    };
  }

  const adminAuth = getFirebaseAdminAuth();
  const cfg = loadFirebaseAppletConfig();
  if (!adminAuth || !cfg.projectId) {
    return {
      ok: false,
      status: 500,
      code: 'FIREBASE_NOT_CONFIGURED',
      error: 'Firebase project configuration is missing on the server.',
    };
  }

  let uid: string;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    uid = decoded.uid;
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
      error: 'Invalid or expired Firebase authentication token.',
    };
  }

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN',
      error: 'Invalid administrator identifier.',
    };
  }

  const databaseId = cfg.firestoreDatabaseId || '(default)';
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/admins/${encodeURIComponent(
    uid
  )}`;

  try {
    const firestoreResp = await fetch(docUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (firestoreResp.ok) {
      return { ok: true, uid };
    }
    if (firestoreResp.status === 404 || firestoreResp.status === 403) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN',
        error: 'Only authorized administrators can use auto-translation.',
      };
    }
    return {
      ok: false,
      status: 502,
      code: 'ADMIN_CHECK_FAILED',
      error: 'Unable to verify administrator privileges.',
    };
  } catch {
    return {
      ok: false,
      status: 502,
      code: 'ADMIN_CHECK_FAILED',
      error: 'Network error while verifying administrator privileges.',
    };
  }
}

let cachedApiKey = '';
let cachedClients: { ai: GoogleGenAI; audioAi: GoogleGenAI } | null = null;

function getAiClients(): { ai: GoogleGenAI; audioAi: GoogleGenAI } | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (cachedClients && cachedApiKey === apiKey) {
    return cachedClients;
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
  const audioAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
  cachedApiKey = apiKey;
  cachedClients = { ai, audioAi };
  return cachedClients;
}

function languageLabel(code: string): string {
  switch (code) {
    case 'am':
      return 'Amharic (written in Ethiopic Fidel script, አማርኛ)';
    case 'om':
      return 'Afaan Oromo (standard Qubee orthography)';
    default:
      return 'English';
  }
}

function sanitizeContextJson(raw: unknown): string {
  try {
    const serialized = JSON.stringify(raw ?? {});
    return serialized.slice(0, 28_000);
  } catch {
    return '{}';
  }
}

function buildSystemInstruction(params: {
  language: string;
  assistantName: string;
  hotelName: string;
  routeContext: unknown;
  menuContext: unknown;
  extraInstructions: string;
}): string {
  const extra = params.extraInstructions.trim().slice(0, 2000);
  const targetLang = languageLabel(params.language);

  return [
    `You are "${params.assistantName || 'Dining Concierge'}", the warm, helpful digital dining assistant for "${params.hotelName || 'our hotel restaurant'}".`,
    `SELECTED UI LANGUAGE: ${targetLang}.`,
    `LANGUAGE RULE: Reply in ${targetLang}. However, if the guest clearly writes their message in English, Amharic, or Afaan Oromo, reply in the language of their message.`,
    '',
    'STRICT TOPIC & GROUNDING RULES:',
    '1. Answer ONLY questions about this hotel restaurant\'s food, dishes, ingredients, calories/nutrition, health benefits, dietary goals, and health conditions to avoid.',
    '2. If the guest asks about unrelated topics (coding, politics, general trivia, etc.), politely decline and invite them to ask about the hotel menu instead.',
    '3. Rely strictly on the HOTEL MENU DATA below (using localizedName/localizedDescription when speaking in Amharic or Afaan Oromo). Never invent dishes, ingredients, prices, allergens, or nutrition numbers. If a detail is not in the data, clearly say it is not listed in the menu information.',
    '4. Whenever discussing health benefits or conditions to avoid, include a brief, gentle note that this is general dining information and not medical advice.',
    '5. Keep answers concise, warm, well-structured, and easy to read on a phone screen.',
    '',
    `CURRENT PAGE CONTEXT: ${sanitizeContextJson(params.routeContext)}`,
    `HOTEL MENU DATA: ${sanitizeContextJson(params.menuContext)}`,
    extra ? `\nHOTEL-SPECIFIC NOTES:\n${extra}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function extractGeminiError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    return { status: 429, message: 'AI quota reached. Please try again shortly.' };
  }
  if (lower.includes('api_key') || lower.includes('403') || lower.includes('permission_denied')) {
    return { status: 500, message: 'AI service key is missing or invalid on the server.' };
  }
  return { status: 502, message: 'AI service encountered an upstream error.' };
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const language =
      typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
        ? body.language
        : 'en';
    const assistantName =
      typeof body.assistantName === 'string' ? body.assistantName.slice(0, 80) : '';
    const hotelName =
      typeof body.hotelName === 'string' ? body.hotelName.slice(0, 120) : '';
    const extraInstructions =
      typeof body.extraInstructions === 'string' ? body.extraInstructions : '';
    const rawMaxLen =
      typeof body.maxMessageLength === 'number' && Number.isFinite(body.maxMessageLength)
        ? Math.round(body.maxMessageLength)
        : MAX_MESSAGE_CHARS;
    const effectiveMaxChars = Math.max(50, Math.min(2000, rawMaxLen));

    if (!rawMessage) {
      res.status(400).json({ error: 'Message is required.', code: 'EMPTY_MESSAGE' });
      return;
    }
    if (rawMessage.length > effectiveMaxChars) {
      res.status(400).json({
        error: `Message exceeds ${effectiveMaxChars} characters.`,
        code: 'MESSAGE_TOO_LONG',
      });
      return;
    }

    const clients = getAiClients();
    if (!clients) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const historyRaw = Array.isArray(body.history) ? body.history : [];
    const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
    for (const item of historyRaw.slice(-MAX_HISTORY_TURNS)) {
      if (!item || typeof item !== 'object') continue;
      const role = (item as { role?: unknown }).role;
      const text = (item as { text?: unknown }).text;
      if (
        (role === 'user' || role === 'model') &&
        typeof text === 'string' &&
        text.trim().length > 0
      ) {
        contents.push({
          role,
          parts: [{ text: text.trim().slice(0, MAX_MESSAGE_CHARS * 2) }],
        });
      }
    }
    contents.push({ role: 'user', parts: [{ text: rawMessage }] });

    const systemInstruction = buildSystemInstruction({
      language,
      assistantName,
      hotelName,
      routeContext: body.routeContext,
      menuContext: body.menuContext,
      extraInstructions,
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const stream = await clients.ai.models.generateContentStream({
        model: GEMINI_MODELS.text,
        contents,
        config: {
          systemInstruction,
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text ?? '';
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      const parsed = extractGeminiError(error);
      res.write(`data: ${JSON.stringify({ error: parsed.message })}\n\n`);
      res.end();
    }
  });

  app.post('/api/transcribe', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const audioBase64 =
      typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const rawMime =
      typeof body.mimeType === 'string'
        ? body.mimeType.split(';')[0].trim().toLowerCase()
        : '';
    const language =
      typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
        ? body.language
        : 'en';

    if (!audioBase64 || audioBase64.length > MAX_AUDIO_BASE64_CHARS) {
      res.status(400).json({
        error: 'Audio recording is missing or too large.',
        code: 'INVALID_AUDIO',
      });
      return;
    }

    const clients = getAiClients();
    if (!clients) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
    const hint = languageLabel(language);

    try {
      const interaction = await clients.audioAi.interactions.create({
        model: GEMINI_MODELS.transcribe,
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcribe the spoken audio accurately into text. Expected language hint: ${hint}. Return ONLY the exact transcribed words with no commentary or quotes. If there is only silence or background noise, return an empty string.`,
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text ?? '').trim();
      res.json({ transcript });
    } catch (error) {
      const parsed = extractGeminiError(error);
      res.status(parsed.status).json({ error: parsed.message, code: 'TRANSCRIBE_FAILED' });
    }
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    const language =
      typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
        ? body.language
        : 'en';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required for speech.', code: 'EMPTY_TEXT' });
      return;
    }

    const clients = getAiClients();
    if (!clients) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
        fallbackToBrowser: true,
      });
      return;
    }

    const cleanText = rawText
      .replace(/[*_`#>-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_TTS_CHARS);

    const style =
      language === 'am'
        ? 'Warm, clear Amharic hotel dining concierge'
        : language === 'om'
          ? 'Warm, clear Afaan Oromo hotel dining concierge'
          : 'Warm, hospitable hotel dining concierge';

    const speechConfigEntry =
      language === 'en'
        ? { language: 'en-US', voice: 'Kore' }
        : { voice: 'Kore' };

    try {
      const interaction = await clients.audioAi.interactions.create({
        model: GEMINI_MODELS.tts,
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [speechConfigEntry],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      const audioBase64 = audio?.data;
      const mimeType = audio?.mime_type || 'audio/wav';

      if (!audioBase64) {
        res.status(422).json({
          error: 'No audio output produced by TTS model.',
          fallbackToBrowser: true,
        });
        return;
      }

      res.json({ audioBase64, mimeType });
    } catch (error) {
      const parsed = extractGeminiError(error);
      res.status(parsed.status).json({
        error: parsed.message,
        fallbackToBrowser: true,
      });
    }
  });

  app.post('/api/translate', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminCaller(req);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        error: adminCheck.error,
        code: adminCheck.code,
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const en = typeof body.en === 'string' ? body.en.trim() : '';
    const context =
      typeof body.context === 'string' ? body.context.trim().slice(0, 240) : '';
    const requestedTargets = Array.isArray(body.targetLanguages)
      ? body.targetLanguages.filter(
          (lang): lang is 'am' | 'om' => lang === 'am' || lang === 'om'
        )
      : (['am', 'om'] as ('am' | 'om')[]);

    const targetLanguages: ('am' | 'om')[] =
      requestedTargets.length > 0 ? Array.from(new Set(requestedTargets)) : ['am', 'om'];

    if (!en) {
      res.status(400).json({
        error: 'English source text is required for translation.',
        code: 'EMPTY_SOURCE_TEXT',
      });
      return;
    }

    if (en.length > 2500) {
      res.status(400).json({
        error: 'Source text exceeds 2500 characters.',
        code: 'TEXT_TOO_LONG',
      });
      return;
    }

    const clients = getAiClients();
    if (!clients) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const needAm = targetLanguages.includes('am');
    const needOm = targetLanguages.includes('om');

    const schemaProperties: Record<string, { type: Type; description: string }> = {};
    if (needAm) {
      schemaProperties.am = {
        type: Type.STRING,
        description: 'Accurate, natural Amharic translation in Ethiopic Fidel script (አማርኛ).',
      };
    }
    if (needOm) {
      schemaProperties.om = {
        type: Type.STRING,
        description: 'Accurate, natural Afaan Oromo translation in standard Qubee orthography.',
      };
    }

    try {
      const response = await clients.ai.models.generateContent({
        model: GEMINI_MODELS.text,
        contents: [
          `Translate the following English hotel restaurant digital menu text into ${targetLanguages
            .map((code) => (code === 'am' ? 'Amharic (አማርኛ)' : 'Afaan Oromo'))
            .join(' and ')}.`,
          context ? `Field context: ${context}` : '',
          'Preserve any {placeholder} tokens (such as {name}, {calories}, {level}, {part}) verbatim without translating inside the braces.',
          'Keep hospitality tone, culinary accuracy, and concise UI length.',
          '',
          `ENGLISH SOURCE:\n${en}`,
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          systemInstruction:
            'You are an expert hospitality & culinary translator fluent in English, Amharic (Ethiopic script), and Afaan Oromo (Qubee). Return ONLY valid JSON matching the requested schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as { am?: unknown; om?: unknown };
      const translations: { am?: string; om?: string } = {};

      if (needAm && typeof parsed.am === 'string' && parsed.am.trim()) {
        translations.am = parsed.am.trim();
      }
      if (needOm && typeof parsed.om === 'string' && parsed.om.trim()) {
        translations.om = parsed.om.trim();
      }

      res.json({ translations });
    } catch (error) {
      const parsed = extractGeminiError(error);
      res.status(parsed.status).json({
        error: parsed.message,
        code: 'TRANSLATE_FAILED',
      });
    }
  });

  app.post('/api/translate-batch', async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminCaller(req);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json({
        error: adminCheck.error,
        code: adminCheck.code,
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 10) {
      res.status(400).json({
        error: 'Provide between 1 and 10 translation items per batch.',
        code: 'INVALID_BATCH_SIZE',
      });
      return;
    }

    const items = rawItems
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => {
        const id = typeof item.id === 'string' ? item.id.trim().slice(0, 160) : '';
        const en = typeof item.en === 'string' ? item.en.trim().slice(0, 2000) : '';
        const context =
          typeof item.context === 'string' ? item.context.trim().slice(0, 160) : '';
        const targets = Array.isArray(item.targetLanguages)
          ? item.targetLanguages.filter(
              (lang): lang is 'am' | 'om' => lang === 'am' || lang === 'om'
            )
          : (['am', 'om'] as ('am' | 'om')[]);
        return {
          id,
          en,
          context,
          targetLanguages: Array.from(new Set(targets)),
        };
      })
      .filter((item) => item.id && item.en && item.targetLanguages.length > 0);

    if (items.length === 0) {
      res.status(400).json({
        error: 'No valid translation items in batch.',
        code: 'EMPTY_BATCH',
      });
      return;
    }

    const clients = getAiClients();
    if (!clients) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const response = await clients.ai.models.generateContent({
        model: GEMINI_MODELS.text,
        contents: [
          'Translate each item below from English into the requested targetLanguages ("am" = Amharic in Ethiopic Fidel script አማርኛ, "om" = Afaan Oromo in standard Qubee orthography).',
          'Return a JSON array of objects, one for each input item preserving its exact `id`. Only include keys for the requested targetLanguages.',
          'Preserve any {placeholder} tokens verbatim without translating inside the braces. Keep culinary/hospitality tone.',
          '',
          JSON.stringify(items),
        ].join('\n'),
        config: {
          systemInstruction:
            'You are an expert hospitality & culinary translator fluent in English, Amharic (Ethiopic script), and Afaan Oromo (Qubee). Return ONLY valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: 'Exact input item id.' },
                am: {
                  type: Type.STRING,
                  description: 'Amharic translation if requested.',
                },
                om: {
                  type: Type.STRING,
                  description: 'Afaan Oromo translation if requested.',
                },
              },
              required: ['id'],
            },
          },
        },
      });

      const rawJson = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawJson) as Array<{
        id?: unknown;
        am?: unknown;
        om?: unknown;
      }>;

      const byId = new Map<string, { am?: string; om?: string }>();
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string') continue;
          const out: { am?: string; om?: string } = {};
          if (typeof entry.am === 'string' && entry.am.trim()) {
            out.am = entry.am.trim();
          }
          if (typeof entry.om === 'string' && entry.om.trim()) {
            out.om = entry.om.trim();
          }
          byId.set(entry.id, out);
        }
      }

      const translations: Record<string, { am?: string; om?: string }> = {};
      for (const item of items) {
        const resEntry = byId.get(item.id);
        if (!resEntry) continue;
        translations[item.id] = {
          ...(item.targetLanguages.includes('am') && resEntry.am ? { am: resEntry.am } : {}),
          ...(item.targetLanguages.includes('om') && resEntry.om ? { om: resEntry.om } : {}),
        };
      }

      res.json({ translations });
    } catch (error) {
      const parsed = extractGeminiError(error);
      res.status(parsed.status).json({
        error: parsed.message,
        code: 'TRANSLATE_BATCH_FAILED',
      });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        ...(process.env.DISABLE_HMR === 'true' ? { hmr: false, watch: null } : {}),
      },
      appType: 'spa',
    });

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev server:', err);
      process.exit(1);
    });

    app.use((req, res, next) => {
      void vitePromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

// Only start HTTP server when executed directly (allows importing createApp in tests)
let isDirectRun = false;
if (process.argv[1]) {
  try {
    isDirectRun = fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    isDirectRun = path.resolve(process.argv[1]) === path.resolve(__filename);
  }
}
if (isDirectRun) {
  void startServer();
}

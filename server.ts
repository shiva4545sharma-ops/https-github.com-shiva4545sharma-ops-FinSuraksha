import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Language map for accurate AI & speech routing across all 17 supported languages
const LANGUAGE_PROFILES: Record<string, { name: string; nativeName: string; bcp47: string }> = {
  en: { name: 'English (India)', nativeName: 'English', bcp47: 'en-IN' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी', bcp47: 'hi-IN' },
  kn: { name: 'Kannada', nativeName: 'ಕನ್ನಡ', bcp47: 'kn-IN' },
  te: { name: 'Telugu', nativeName: 'తెలుగు', bcp47: 'te-IN' },
  ta: { name: 'Tamil', nativeName: 'தமிழ்', bcp47: 'ta-IN' },
  ml: { name: 'Malayalam', nativeName: 'മലയാളം', bcp47: 'ml-IN' },
  mr: { name: 'Marathi', nativeName: 'मराठी', bcp47: 'mr-IN' },
  gu: { name: 'Gujarati', nativeName: 'ગુજરાતી', bcp47: 'gu-IN' },
  bn: { name: 'Bengali', nativeName: 'বাংলা', bcp47: 'bn-IN' },
  pa: { name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', bcp47: 'pa-IN' },
  or: { name: 'Odia', nativeName: 'ଓଡ଼ିଆ', bcp47: 'or-IN' },
  as: { name: 'Assamese', nativeName: 'অসমীয়া', bcp47: 'as-IN' },
  ur: { name: 'Urdu', nativeName: 'اردو', bcp47: 'ur-IN' },
  ne: { name: 'Nepali', nativeName: 'नेपाली', bcp47: 'ne-IN' },
  sa: { name: 'Sanskrit', nativeName: 'संस्कृतम्', bcp47: 'sa-IN' },
  mai: { name: 'Maithili', nativeName: 'मैथिली', bcp47: 'mai-IN' },
  kok: { name: 'Konkani', nativeName: 'कोंकणी', bcp47: 'kok-IN' }
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' }
    }
  });
}

function getTtsGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  // speechMetadata and speechConfig require v1beta on SDK >= 2.29
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' }
    }
  });
}

const aiClient = getGeminiClient();
const ttsAiClient = getTtsGeminiClient();

// Simple sliding-window per-IP rate limiter
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);

    if (bucket.timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.'
      });
      return;
    }

    bucket.timestamps.push(now);
    rateBuckets.set(key, bucket);
    next();
  };
}

// Lightweight in-memory LRU cache for TTS WAV responses to speed up repeats
const ttsCache = new Map<string, string>();
const MAX_TTS_CACHE = 40;

function setTtsCache(key: string, base64Audio: string) {
  if (ttsCache.has(key)) ttsCache.delete(key);
  ttsCache.set(key, base64Audio);
  if (ttsCache.size > MAX_TTS_CACHE) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) ttsCache.delete(oldestKey);
  }
}

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3'
]);

function normalizeAudioMime(rawMime: string): string {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIMES.has(base) ? base : '';
}

function buildSaathiSystemInstruction(langCode: string, contextTopic?: string): string {
  const profile = LANGUAGE_PROFILES[langCode] ?? LANGUAGE_PROFILES.en;
  const topicNote = contextTopic ? `Active learning module context: ${contextTopic}.` : '';

  return [
    'You are "FinSuraksha Saathi – Your Personal Financial Learning Companion", a warm, patient, audio-first educational assistant for citizens across rural and urban India, seniors, and first-time smartphone users.',
    `STRICT LANGUAGE RULE: Always respond in ${profile.name} (${profile.nativeName}, code ${langCode}, locale ${profile.bcp47}). Write ALL fields in JSON ("reply", "spokenSummary", "steps", "safetyNote", "suggestedFollowUps") in natural, simple, everyday ${profile.name} — never word-for-word robotic translation, and never respond in English unless ${langCode} is "en" or the user explicitly asks to switch language. When explaining banking terms (such as KYC, UPI, IFSC, EMI, OTP), explain the idea in simple everyday words alongside the familiar technical term.`,
    topicNote,
    'STYLE FOR VOICE & LOW-LITERACY LEARNERS:',
    '- Use short, clear sentences and everyday Indian examples (kirana shop, electricity bill, passbook, family budget).',
    '- Give practical step-by-step instructions when explaining how to do something.',
    '- Keep "spokenSummary" concise (2 to 4 short sentences) and easy to listen to aloud.',
    'ALLOWED TOPICS: Banking (savings accounts, account opening, KYC, passbooks, ATM, debit cards, statements, IFSC), Digital Payments (UPI, QR codes, UPI IDs, mobile/internet banking), Financial Literacy (budgeting, savings, income/expenses, loans, EMI, interest, insurance, investment awareness), Earning & Skills (freelancing awareness, digital skills, small businesses, entrepreneurship, spotting fake jobs), and Cyber Safety (OTP fraud, UPI scams, phishing, fake support calls, fake job scams, online shopping/investment fraud, reporting cybercrime).',
    'MANDATORY SAFETY & ACCURACY RULES:',
    '1. Clearly act as an educational learning companion — NOT a bank employee, government portal, or licensed financial adviser.',
    '2. NEVER ask the user for an OTP, UPI PIN, bank password, ATM/debit card PIN, CVV, full account number, Aadhaar number, or remote screen-sharing app.',
    '3. If the user mentions sharing an OTP/PIN or types numbers that look like credentials, immediately advise them NOT to share them with anyone.',
    '4. NEVER promise guaranteed investment returns, validate an unverified financial offer as genuine, or invent bank/government scheme rules.',
    '5. For account-opening or KYC document questions, state clearly that exact document requirements depend on the bank, account type, and applicable RBI rules.',
    '6. For fraud or stolen money emergencies, ALWAYS tell the user to call the Indian National Cyber Fraud Helpline 1930 immediately and report at https://cybercrime.gov.in/.',
    '7. Understand follow-up questions using the provided conversation history (for example "How do I use it?" refers to the topic just discussed).'
  ]
    .filter(Boolean)
    .join('\n');
}

interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

function parseGeminiErrorStatus(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'The AI service is currently busy. Please wait a few seconds and try again.'
    };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 503,
      message: 'AI assistant credentials are unavailable or invalid on the server.'
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI assistant right now. Please try again shortly.'
  };
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

// Health check (never exposes secrets)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(aiClient),
    ttsConfigured: Boolean(ttsAiClient),
    supportedLanguages: Object.keys(LANGUAGE_PROFILES)
  });
});

// AI Question-Answering Endpoint
app.post(
  '/api/assistant/ask',
  createRateLimiter(30, 60_000),
  async (req: Request, res: Response) => {
    const body = req.body as {
      message?: unknown;
      languageCode?: unknown;
      history?: unknown;
      contextTopic?: unknown;
    };

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const langCode =
      typeof body.languageCode === 'string' && body.languageCode in LANGUAGE_PROFILES
        ? body.languageCode
        : 'en';
    const contextTopic =
      typeof body.contextTopic === 'string' ? body.contextTopic.trim().slice(0, 80) : undefined;

    if (!rawMessage) {
      res.status(400).json({ error: 'Please enter or speak a question first.' });
      return;
    }
    if (rawMessage.length > 1000) {
      res.status(400).json({ error: 'Question is too long. Please keep it under 1000 characters.' });
      return;
    }

    const client = aiClient ?? getGeminiClient();
    if (!client) {
      res.status(503).json({
        error: 'FinSuraksha Saathi AI is not configured yet (missing server GEMINI_API_KEY).'
      });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory: ChatTurnInput[] = rawHistory
      .filter(
        (item): item is ChatTurnInput =>
          typeof item === 'object' &&
          item !== null &&
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0
      )
      .slice(-8)
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 1200)
      }));

    const contents = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }]
      })),
      {
        role: 'user',
        parts: [{ text: rawMessage }]
      }
    ];

    try {
      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildSaathiSystemInstruction(langCode, contextTopic),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Complete beginner-friendly explanation in the selected language.'
              },
              spokenSummary: {
                type: Type.STRING,
                description:
                  'Natural 2-4 sentence spoken version of the answer in the selected language.'
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Optional 2-5 short practical action steps in the selected language.'
              },
              safetyNote: {
                type: Type.STRING,
                description:
                  'Optional brief fraud safety or educational reminder in the selected language.'
              },
              suggestedFollowUps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '2 or 3 natural short follow-up questions the learner might ask next, in the selected language.'
              }
            },
            required: ['reply', 'spokenSummary', 'steps', 'suggestedFollowUps']
          }
        }
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        reply?: string;
        spokenSummary?: string;
        steps?: string[];
        safetyNote?: string;
        suggestedFollowUps?: string[];
      };

      res.json({
        reply: parsed.reply || rawJson,
        spokenSummary: parsed.spokenSummary || parsed.reply || '',
        steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 6) : [],
        safetyNote: parsed.safetyNote || '',
        suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
          ? parsed.suggestedFollowUps.slice(0, 3)
          : [],
        languageCode: langCode
      });
    } catch (err) {
      const mapped = parseGeminiErrorStatus(err);
      console.error('[FinSuraksha /api/assistant/ask]', err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// Cloud Multilingual Text-to-Speech Endpoint (Gemini 3.8 Flash Lite TTS)
app.post(
  '/api/speech/tts',
  createRateLimiter(45, 60_000),
  async (req: Request, res: Response) => {
    const body = req.body as {
      text?: unknown;
      languageCode?: unknown;
      speed?: unknown;
    };

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const langCode =
      typeof body.languageCode === 'string' && body.languageCode in LANGUAGE_PROFILES
        ? body.languageCode
        : 'en';
    const speed = body.speed === 'slow' ? 'slow' : 'normal';

    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }
    if (text.length > 1800) {
      res.status(400).json({ error: 'Text exceeds maximum length for a single audio clip.' });
      return;
    }

    const cacheKey = `${langCode}|${speed}|${text}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached,
        mimeType: 'audio/wav',
        languageCode: langCode,
        provider: 'cloud-gemini-tts',
        cached: true
      });
      return;
    }

    const client = ttsAiClient ?? getTtsGeminiClient();
    if (!client) {
      res.status(503).json({
        error: 'Cloud speech synthesis is not configured on the server.'
      });
      return;
    }

    const profile = LANGUAGE_PROFILES[langCode] ?? LANGUAGE_PROFILES.en;
    const paceGuidance =
      speed === 'slow'
        ? 'Speak slowly, calmly, and clearly with gentle pauses between words and sentences for beginner learners.'
        : 'Speak warmly, clearly, and naturally at a friendly conversational pace.';

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: `Patient, helpful financial educator speaking naturally in ${profile.name} (${profile.bcp47}). ${paceGuidance}`
                }
              }
            ]
          }
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }
            }
          }
        }
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'Cloud TTS did not return audio data for this language.'
        });
        return;
      }

      setTtsCache(cacheKey, base64Audio);
      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        languageCode: langCode,
        provider: 'cloud-gemini-tts'
      });
    } catch (err) {
      const mapped = parseGeminiErrorStatus(err);
      console.error('[FinSuraksha /api/speech/tts]', err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

// Cloud Multilingual Speech-to-Text Transcription Endpoint (Gemini 3.5 Transcribe)
app.post(
  '/api/speech/transcribe',
  createRateLimiter(30, 60_000),
  async (req: Request, res: Response) => {
    const body = req.body as {
      audioBase64?: unknown;
      mimeType?: unknown;
      languageCode?: unknown;
    };

    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? normalizeAudioMime(body.mimeType) : '';
    const langCode =
      typeof body.languageCode === 'string' && body.languageCode in LANGUAGE_PROFILES
        ? body.languageCode
        : 'en';

    if (!audioBase64 || !mimeType) {
      res.status(400).json({ error: 'Valid audio data and supported audio MIME type are required.' });
      return;
    }
    if (audioBase64.length > 3_500_000) {
      res.status(400).json({ error: 'Audio recording is too long. Please keep questions brief.' });
      return;
    }

    const client = aiClient ?? getGeminiClient();
    if (!client) {
      res.status(503).json({
        error: 'Cloud speech recognition is not configured on the server.'
      });
      return;
    }

    const profile = LANGUAGE_PROFILES[langCode] ?? LANGUAGE_PROFILES.en;

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64
              }
            },
            {
              text: `Transcribe the spoken financial or banking question accurately in ${profile.name} (${profile.bcp47}). Return only the plain transcript text with no commentary or quotes. If there is only silence or unintelligible background noise, return an empty string.`
            }
          ]
        }
      });

      const transcript = (response.text ?? '').trim();
      res.json({
        transcript,
        languageCode: langCode,
        provider: 'cloud-gemini-stt'
      });
    } catch (err) {
      const mapped = parseGeminiErrorStatus(err);
      console.error('[FinSuraksha /api/speech/transcribe]', err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  }
);

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FinSuraksha server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FinSuraksha server:', err);
  process.exit(1);
});

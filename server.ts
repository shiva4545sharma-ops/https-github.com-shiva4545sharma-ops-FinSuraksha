import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { mountCyberAlertsRoutes } from './server/cyberAlertsBackend.ts';
import { mountUserAuthRoutes } from './server/userAuthBackend.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Language map for accurate AI & speech routing across all 22 Eighth Schedule languages + English (23 total)
const LANGUAGE_PROFILES: Record<string, { name: string; nativeName: string; bcp47: string }> = {
  en: { name: 'English (India)', nativeName: 'English', bcp47: 'en-IN' },
  as: { name: 'Assamese', nativeName: 'অসমীয়া', bcp47: 'as-IN' },
  bn: { name: 'Bengali', nativeName: 'বাংলা', bcp47: 'bn-IN' },
  brx: { name: 'Bodo', nativeName: 'बड़ो', bcp47: 'brx-IN' },
  doi: { name: 'Dogri', nativeName: 'डोगरी', bcp47: 'doi-IN' },
  gu: { name: 'Gujarati', nativeName: 'ગુજરાતી', bcp47: 'gu-IN' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी', bcp47: 'hi-IN' },
  kn: { name: 'Kannada', nativeName: 'ಕನ್ನಡ', bcp47: 'kn-IN' },
  ks: { name: 'Kashmiri', nativeName: 'کٲشُر', bcp47: 'ks-IN' },
  kok: { name: 'Konkani', nativeName: 'कोंकणी', bcp47: 'kok-IN' },
  mai: { name: 'Maithili', nativeName: 'मैथिली', bcp47: 'mai-IN' },
  ml: { name: 'Malayalam', nativeName: 'മലയാളം', bcp47: 'ml-IN' },
  mni: { name: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', bcp47: 'mni-IN' },
  mr: { name: 'Marathi', nativeName: 'मराठी', bcp47: 'mr-IN' },
  ne: { name: 'Nepali', nativeName: 'नेपाली', bcp47: 'ne-IN' },
  or: { name: 'Odia', nativeName: 'ଓଡ଼ିଆ', bcp47: 'or-IN' },
  pa: { name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', bcp47: 'pa-IN' },
  sa: { name: 'Sanskrit', nativeName: 'संस्कृतम्', bcp47: 'sa-IN' },
  sat: { name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', bcp47: 'sat-IN' },
  sd: { name: 'Sindhi', nativeName: 'سنڌي', bcp47: 'sd-IN' },
  ta: { name: 'Tamil', nativeName: 'தமிழ்', bcp47: 'ta-IN' },
  te: { name: 'Telugu', nativeName: 'తెలుగు', bcp47: 'te-IN' },
  ur: { name: 'Urdu', nativeName: 'اردو', bcp47: 'ur-IN' }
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

function normalizeGeminiTtsAudio(
  base64Audio: string,
  sourceMimeType: string
): { audioBase64: string; mimeType: string } {
  if (/wav/i.test(sourceMimeType)) {
    return { audioBase64: base64Audio, mimeType: 'audio/wav' };
  }

  // Gemini speech generation commonly returns raw 16-bit PCM, not a WAV
  // container. Wrap PCM bytes with a valid RIFF/WAVE header before playback.
  if (/pcm|l16/i.test(sourceMimeType) || !sourceMimeType) {
    const sampleRate = Number(sourceMimeType.match(/rate=(\\d+)/i)?.[1]) || 24000;
    const channels = 1;
    const bitsPerSample = 16;
    const pcm = Buffer.from(base64Audio, 'base64');
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + pcm.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * channels * bitsPerSample / 8, 28);
    header.writeUInt16LE(channels * bitsPerSample / 8, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(pcm.length, 40);
    return {
      audioBase64: Buffer.concat([header, pcm]).toString('base64'),
      mimeType: 'audio/wav'
    };
  }

  throw new Error(`Unsupported Gemini audio format: ${sourceMimeType}`);
}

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

function buildSaathiSystemInstruction(
  langCode: string,
  contextTopic?: string,
  learningLevel?: string
): string {
  const profile = LANGUAGE_PROFILES[langCode] ?? LANGUAGE_PROFILES.en;
  const topicNote = contextTopic ? `Active learning module context: ${contextTopic}.` : '';
  const levelNote =
    learningLevel === 'advanced'
      ? 'Learner level: Advanced — include structured reasoning, risk comparisons, and official regulatory context.'
      : learningLevel === 'intermediate'
        ? 'Learner level: Intermediate — balance practical steps with clear banking and digital safety terms.'
        : 'Learner level: Beginner — use very simple everyday language, short sentences, and concrete Indian examples.';

  return [
    'You are "FinSuraksha Saathi – Your Financial Learning Guide", a warm, patient, audio-first educational assistant for citizens across rural and urban India, seniors, and first-time smartphone users.',
    `STRICT LANGUAGE RULE: Always respond in ${profile.name} (${profile.nativeName}, code ${langCode}, locale ${profile.bcp47}). Write ALL fields in JSON ("reply", "spokenSummary", "steps", "safetyNote", "suggestedFollowUps") in natural, simple, everyday ${profile.name} — never word-for-word robotic translation, and never respond in English unless ${langCode} is "en" or the user explicitly asks to switch language. When explaining banking terms (such as KYC, UPI, IFSC, EMI, OTP), explain the idea in simple everyday words alongside the familiar technical term.`,
    topicNote,
    levelNote,
    'STYLE FOR VOICE & LOW-LITERACY LEARNERS:',
    '- Use short, clear sentences and everyday Indian examples (kirana shop, electricity bill, passbook, family budget).',
    '- Give practical step-by-step instructions when explaining how to do something.',
    '- Keep "spokenSummary" concise (2 to 4 short sentences) and easy to listen to aloud.',
    'ALLOWED TOPICS: Banking (savings accounts, account opening, KYC, passbooks, ATM, debit cards, statements, IFSC), Digital Payments (UPI, QR codes, UPI IDs, mobile/internet banking), Financial Literacy (budgeting, savings, income/expenses, loans, EMI, interest, insurance, investment awareness), Earning & Skills (freelancing awareness, digital skills, small businesses, entrepreneurship, spotting fake jobs), and Cyber Safety (OTP fraud, UPI scams, phishing, fake support calls, fake job scams, online shopping/investment fraud, reporting cybercrime).',
    'MANDATORY SAFETY & ACCURACY RULES:',
    '1. Clearly act as an educational learning companion — NOT a bank employee, government portal, or certified financial adviser.',
    '2. NEVER ask the user for an OTP, UPI PIN, bank password, ATM/debit card PIN, CVV, full account number, Aadhaar number, bank statements, or remote screen-sharing app.',
    '3. If the user mentions sharing an OTP/PIN or types numbers that look like credentials, immediately advise them NOT to share them with anyone.',
    '4. NEVER promise guaranteed income or investment returns, validate an unverified financial offer as genuine, or fabricate government schemes or bank policies.',
    '5. Explain when information may vary by bank, account type, location, or applicable RBI rules.',
    '6. Prefer official sources (RBI https://www.rbi.org.in/, NPCI https://www.npci.org.in/, SEBI https://investor.sebi.gov.in/, Sanchar Saathi https://sancharsaathi.gov.in/, CERT-In https://www.cert-in.org.in/) and clearly state uncertainty when unsure.',
    '7. For fraud or stolen money emergencies, ALWAYS tell the user to call the Indian National Cyber Fraud Helpline 1930 immediately and report at https://cybercrime.gov.in/.',
    '8. Do not make financial decisions on behalf of users.',
    '9. Understand follow-up questions using the provided conversation history (for example "How do I use it?" refers to the topic just discussed).'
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
app.disable('x-powered-by');
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  if (IS_PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
app.use(express.json({ limit: '1mb' }));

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
      learningLevel?: unknown;
    };

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    const langCode =
      typeof body.languageCode === 'string' && body.languageCode in LANGUAGE_PROFILES
        ? body.languageCode
        : 'en';
    const contextTopic =
      typeof body.contextTopic === 'string' ? body.contextTopic.trim().slice(0, 80) : undefined;
    const learningLevel =
      body.learningLevel === 'intermediate' || body.learningLevel === 'advanced'
        ? body.learningLevel
        : 'beginner';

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
          systemInstruction: buildSaathiSystemInstruction(langCode, contextTopic, learningLevel),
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

// On-demand AI translation for lesson content (titles, explanations and quiz text).
app.post(
  '/api/learning/translate',
  createRateLimiter(60, 60_000),
  async (req: Request, res: Response) => {
    const body = req.body as { texts?: unknown; languageCode?: unknown };
    const langCode =
      typeof body.languageCode === 'string' && body.languageCode in LANGUAGE_PROFILES
        ? body.languageCode
        : 'en';
    const texts = Array.isArray(body.texts)
      ? body.texts.filter((item): item is string => typeof item === 'string').slice(0, 40)
      : [];

    if (texts.length === 0 || texts.length > 40 || texts.some((item) => item.length > 2500)) {
      res.status(400).json({ error: 'Please provide up to 40 lesson text items, each under 2,500 characters.' });
      return;
    }
    if (langCode === 'en') {
      res.json({ translations: texts, languageCode: langCode });
      return;
    }

    const client = aiClient ?? getGeminiClient();
    if (!client) {
      res.status(503).json({ error: 'Regional lesson translation is unavailable because the server AI key is not configured.' });
      return;
    }

    const profile = LANGUAGE_PROFILES[langCode];
    try {
      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [{
              text: JSON.stringify({
                targetLanguage: profile.name,
                nativeName: profile.nativeName,
                texts
              })
            }]
          }
        ],
        config: {
          systemInstruction: [
            'You translate financial-literacy learning material for FinSuraksha.',
            `Translate every item into natural, simple, learner-friendly ${profile.name} (${profile.nativeName}).`,
            'Preserve the original meaning, safety warnings, numbers, official names, and order.',
            'Do not translate standard abbreviations such as UPI, OTP, PIN, KYC, EMI when keeping them is clearer; explain them naturally in the target language.',
            'Do not leave full sentences in English. Return exactly one translated string for every input string.',
            'Return only JSON matching the requested schema.'
          ].join(' '),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translations: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['translations']
          }
        }
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as { translations?: unknown };
      if (
        !Array.isArray(parsed.translations) ||
        parsed.translations.length !== texts.length ||
        !parsed.translations.every((item) => typeof item === 'string' && item.trim())
      ) {
        res.status(502).json({ error: 'AI returned an incomplete translation. Please try again.' });
        return;
      }
      res.json({ translations: parsed.translations, languageCode: langCode });
    } catch (err) {
      const mapped = parseGeminiErrorStatus(err);
      console.error('[FinSuraksha /api/learning/translate]', err);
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

      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = audioData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'Cloud TTS did not return audio data for this language.'
        });
        return;
      }

      const normalizedAudio = normalizeGeminiTtsAudio(
        base64Audio,
        audioData?.mimeType || ''
      );
      setTtsCache(cacheKey, normalizedAudio.audioBase64);
      res.json({
        ...normalizedAudio,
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

// ---------------------------------------------------------------------------
// Phase 4: Video Learning Centre CMS & Authenticated Admin Management
// ---------------------------------------------------------------------------

const DATA_DIR = path.resolve(__dirname, 'data');
const CMS_VIDEOS_FILE = path.join(DATA_DIR, 'cms-videos.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const VALID_CMS_CATEGORIES = new Set([
  'banking-basics',
  'open-bank-account',
  'atm-card-safety',
  'upi-digital-payments',
  'online-banking-safety',
  'cyber-fraud-awareness',
  'financial-literacy',
  'saving-budgeting',
  'digital-skills-career',
  'government-awareness'
]);

const VALID_CMS_LANGUAGES = new Set(['en', 'hi', 'kn', 'te', 'ta', 'ml', 'mr', 'or']);
const VALID_YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_YOUTUBE_HOSTS_SERVER = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com'
]);

function extractYouTubeIdServer(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 300) return null;
  if (/[<>"'`\s]/.test(trimmed) && !trimmed.startsWith('http')) {
    return null;
  }
  if (VALID_YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS_SERVER.has(host)) {
    return null;
  }
  let candidate: string | null = null;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/embed/')) {
    candidate = parsed.pathname.slice('/embed/'.length).split('/')[0] ?? null;
  } else if (parsed.pathname.startsWith('/shorts/')) {
    candidate = parsed.pathname.slice('/shorts/'.length).split('/')[0] ?? null;
  }
  return candidate && VALID_YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
}

function isSafeHttpUrlServer(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeCmsText(input: unknown, maxLen = 4000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function normalizeLanguageArray(input: unknown, fallback: string[]): string[] {
  if (!Array.isArray(input)) return fallback;
  const filtered = Array.from(
    new Set(
      input
        .filter((x): x is string => typeof x === 'string' && VALID_CMS_LANGUAGES.has(x))
    )
  );
  return filtered.length > 0 ? filtered : fallback;
}

interface CmsLocalizedPayload {
  title: string;
  shortDesc: string;
  narrationScript: string;
  captions: string[];
  transcript: string;
  quiz: { q: string; options: string[]; correct: number; explanation: string }[];
}

interface CmsVideoRecord {
  id: string;
  category: string;
  format: 'video' | 'animation';
  provider: 'youtube' | 'animation';
  youtubeVideoId?: string;
  duration: string;
  difficulty: 'beginner' | 'intermediate';
  isBeginnerRecommended: boolean;
  sourceName: string;
  sourceUrl: string;
  originalLanguage: string;
  supportedExplanationLanguages: string[];
  officialSubtitlesLanguages: string[];
  status: 'published' | 'draft';
  relatedPage: string;
  isCustomCms: true;
  updatedAt: string;
  localized: Record<string, CmsLocalizedPayload>;
}

interface CmsBuiltInOverride {
  status?: 'published' | 'draft';
  category?: string;
  difficulty?: 'beginner' | 'intermediate';
  isBeginnerRecommended?: boolean;
  duration?: string;
  originalLanguage?: string;
  supportedExplanationLanguages?: string[];
  officialSubtitlesLanguages?: string[];
  localized?: Record<string, Partial<CmsLocalizedPayload>>;
  updatedAt: string;
}

interface CmsStoreState {
  customEntries: CmsVideoRecord[];
  builtInOverrides: Record<string, CmsBuiltInOverride>;
}

interface AdminAuthStored {
  salt: string;
  hash: string;
  createdAt: string;
}

let memoryCmsStore: CmsStoreState = { customEntries: [], builtInOverrides: {} };
let memoryAdminAuth: AdminAuthStored | null = null;

function ensureSafeDataFile(filePath: string) {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(`${DATA_DIR}${path.sep}`)) {
    throw new Error('Invalid storage path outside data directory.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readCmsStore(): CmsStoreState {
  try {
    ensureSafeDataFile(CMS_VIDEOS_FILE);
    if (fs.existsSync(CMS_VIDEOS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CMS_VIDEOS_FILE, 'utf8')) as Partial<CmsStoreState>;
      memoryCmsStore = {
        customEntries: Array.isArray(parsed.customEntries) ? parsed.customEntries : [],
        builtInOverrides:
          parsed.builtInOverrides && typeof parsed.builtInOverrides === 'object'
            ? parsed.builtInOverrides
            : {}
      };
    }
  } catch {
    // Fallback to in-memory store
  }
  return memoryCmsStore;
}

function writeCmsStore(nextState: CmsStoreState) {
  memoryCmsStore = nextState;
  try {
    ensureSafeDataFile(CMS_VIDEOS_FILE);
    fs.writeFileSync(CMS_VIDEOS_FILE, JSON.stringify(nextState, null, 2), 'utf8');
  } catch (err) {
    console.warn('[FinSuraksha CMS] Could not persist to disk, holding in memory:', err);
  }
}

function readAdminAuth(): AdminAuthStored | null {
  if (memoryAdminAuth) return memoryAdminAuth;
  try {
    ensureSafeDataFile(ADMIN_AUTH_FILE);
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as Partial<AdminAuthStored>;
      if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
        memoryAdminAuth = {
          salt: parsed.salt,
          hash: parsed.hash,
          createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString()
        };
      }
    }
  } catch {
    // Ignore disk read failure
  }
  return memoryAdminAuth;
}

function writeAdminAuth(authRecord: AdminAuthStored) {
  memoryAdminAuth = authRecord;
  try {
    ensureSafeDataFile(ADMIN_AUTH_FILE);
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(authRecord, null, 2), 'utf8');
  } catch (err) {
    console.warn('[FinSuraksha Admin] Could not persist auth file, holding in memory:', err);
  }
}

function hashPasscodeScrypt(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64).toString('hex');
}

function timingSafeEqualsHex(hexA: string, hexB: string): boolean {
  const bufA = Buffer.from(hexA, 'hex');
  const bufB = Buffer.from(hexB, 'hex');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const ADMIN_SESSION_TTL_MS = 4 * 60 * 60 * 1000;

function getAdminSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  if (IS_PROD) return '';
  // Local development fallback only. Configure ADMIN_SESSION_SECRET in production.
  return process.env.ADMIN_SESSION_SECRET || 'local-development-only-change-this-secret';
}

function signAdminPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function createAdminSession(): { token: string; expiresAt: number } {
  const secret = getAdminSessionSecret();
  if (!secret) throw new Error('ADMIN_SESSION_SECRET must be configured with at least 32 characters.');
  const expiresAt = Date.now() + ADMIN_SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ exp: expiresAt, scope: 'admin' })).toString('base64url');
  const token = `${payload}.${signAdminPayload(payload, secret)}`;
  return { token, expiresAt };
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  return token || null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const secret = getAdminSessionSecret();
  if (!secret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = signAdminPayload(payload, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: unknown; scope?: unknown };
    return decoded.scope === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Admin sign-in is required for this action.' });
    return;
  }
  next();
}

function getRelatedPageForCategory(category: string): string {
  switch (category) {
    case 'banking-basics':
    case 'open-bank-account':
    case 'atm-card-safety':
      return 'banking';
    case 'upi-digital-payments':
      return 'digital-payments';
    case 'online-banking-safety':
    case 'cyber-fraud-awareness':
      return 'cyber-safety';
    case 'financial-literacy':
    case 'saving-budgeting':
      return 'financial-literacy';
    case 'digital-skills-career':
      return 'learn-to-earn';
    case 'government-awareness':
      return 'about';
    default:
      return 'banking';
  }
}

function sanitizeLocalizedMapInput(raw: unknown): Record<string, Partial<CmsLocalizedPayload>> {
  const out: Record<string, Partial<CmsLocalizedPayload>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const record = raw as Record<string, unknown>;
  for (const [lang, val] of Object.entries(record)) {
    if (!VALID_CMS_LANGUAGES.has(lang) || !val || typeof val !== 'object') continue;
    const v = val as Record<string, unknown>;
    const captions = Array.isArray(v.captions)
      ? v.captions
          .map((c) => sanitizeCmsText(c, 300))
          .filter(Boolean)
          .slice(0, 12)
      : undefined;
    const quiz = Array.isArray(v.quiz)
      ? v.quiz
          .filter(
            (q): q is { q: unknown; options: unknown; correct: unknown; explanation: unknown } =>
              typeof q === 'object' && q !== null
          )
          .map((q) => {
            const opts = Array.isArray(q.options)
              ? q.options.map((o) => sanitizeCmsText(o, 220)).filter(Boolean).slice(0, 4)
              : [];
            const correctIdx =
              typeof q.correct === 'number' &&
              Number.isInteger(q.correct) &&
              q.correct >= 0 &&
              q.correct < opts.length
                ? q.correct
                : 0;
            return {
              q: sanitizeCmsText(q.q, 300),
              options: opts,
              correct: correctIdx,
              explanation: sanitizeCmsText(q.explanation, 500)
            };
          })
          .filter((item) => item.q && item.options.length >= 2)
          .slice(0, 5)
      : undefined;

    out[lang] = {
      ...(typeof v.title === 'string' && sanitizeCmsText(v.title, 180)
        ? { title: sanitizeCmsText(v.title, 180) }
        : {}),
      ...(typeof v.shortDesc === 'string' && sanitizeCmsText(v.shortDesc, 500)
        ? { shortDesc: sanitizeCmsText(v.shortDesc, 500) }
        : {}),
      ...(typeof v.narrationScript === 'string' && sanitizeCmsText(v.narrationScript, 2000)
        ? { narrationScript: sanitizeCmsText(v.narrationScript, 2000) }
        : {}),
      ...(captions ? { captions } : {}),
      ...(typeof v.transcript === 'string' && sanitizeCmsText(v.transcript, 3000)
        ? { transcript: sanitizeCmsText(v.transcript, 3000) }
        : {}),
      ...(quiz && quiz.length > 0 ? { quiz } : {})
    };
  }
  return out;
}

// Public Admin Status
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
  if (envPasscode) {
    res.json({ isConfigured: true, canClaimFirstRun: false, mode: 'env' });
    return;
  }
  const stored = readAdminAuth();
  if (stored) {
    res.json({ isConfigured: true, canClaimFirstRun: false, mode: 'local-setup' });
    return;
  }
  res.json({ isConfigured: false, canClaimFirstRun: true, mode: 'unclaimed' });
});

// First-run admin setup is intentionally disabled on production deployments.
// Set ADMIN_PASSCODE and ADMIN_SESSION_SECRET in Vercel project environment variables.
app.post(
  '/api/admin/setup',
  createRateLimiter(5, 15 * 60_000),
  (_req: Request, res: Response) => {
    if (IS_PROD) {
      res.status(403).json({
        error: 'Public first-run admin setup is disabled. Configure the admin credentials securely in the hosting environment.'
      });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (envPasscode || readAdminAuth()) {
      res.status(409).json({ error: 'Admin passcode is already configured. Please sign in.' });
      return;
    }
    res.status(410).json({ error: 'Local first-run setup has been retired. Configure ADMIN_PASSCODE and ADMIN_SESSION_SECRET.' });
  }
);

// Admin Sign In
app.post(
  '/api/admin/login',
  createRateLimiter(10, 15 * 60_000),
  (req: Request, res: Response) => {
    const body = req.body as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the admin passcode.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    let valid = false;

    if (envPasscode) {
      const digestInput = crypto.createHash('sha256').update(passcode).digest('hex');
      const digestEnv = crypto.createHash('sha256').update(envPasscode).digest('hex');
      valid = timingSafeEqualsHex(digestInput, digestEnv);
    } else {
      const stored = readAdminAuth();
      if (!stored) {
        res.status(409).json({
          error: 'No admin passcode configured yet. Complete first-run setup first.'
        });
        return;
      }
      const computed = hashPasscodeScrypt(passcode, stored.salt);
      valid = timingSafeEqualsHex(computed, stored.hash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin passcode.' });
      return;
    }

    if (!getAdminSessionSecret()) {
      res.status(503).json({ error: 'Admin authentication is not configured securely. Set ADMIN_SESSION_SECRET to a random value of at least 32 characters.' });
      return;
    }

    const session = createAdminSession();
    res.json({
      token: session.token,
      expiresAt: session.expiresAt
    });
  }
);

// Admin Sign Out
app.post('/api/admin/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) adminSessions.delete(token);
  res.json({ ok: true });
});

// Public Published Video Feed (CMS custom entries + built-in overrides)
app.get('/api/videos', (_req: Request, res: Response) => {
  const store = readCmsStore();
  const publishedCustom = store.customEntries.filter((entry) => entry.status === 'published');
  res.json({
    customEntries: publishedCustom,
    builtInOverrides: store.builtInOverrides
  });
});

// Admin Full Video Feed (includes drafts)
app.get('/api/admin/videos', requireAdminAuth, (_req: Request, res: Response) => {
  const store = readCmsStore();
  res.json({
    customEntries: store.customEntries,
    builtInOverrides: store.builtInOverrides
  });
});

// Admin Create Video Entry
app.post('/api/admin/videos', requireAdminAuth, (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  if (!VALID_CMS_CATEGORIES.has(category)) {
    res.status(400).json({ error: 'Please select a valid learning category.' });
    return;
  }

  const youtubeInput = typeof body.youtubeInput === 'string' ? body.youtubeInput.trim() : '';
  const youtubeId = extractYouTubeIdServer(youtubeInput);
  if (!youtubeId) {
    res.status(400).json({
      error:
        'Please provide a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...) or 11-character video ID. Untrusted links or scripts are blocked.'
    });
    return;
  }

  const sourceName = sanitizeCmsText(body.sourceName, 120) || 'Verified Educational Channel';
  const rawSourceUrl = typeof body.sourceUrl === 'string' ? body.sourceUrl.trim() : '';
  const sourceUrl = rawSourceUrl || `https://www.youtube.com/watch?v=${youtubeId}`;
  if (!isSafeHttpUrlServer(sourceUrl)) {
    res.status(400).json({ error: 'Source URL must start with https:// or http://.' });
    return;
  }

  const titleEn = sanitizeCmsText(body.title, 180);
  const shortDescEn = sanitizeCmsText(body.shortDesc, 500);
  if (!titleEn || !shortDescEn) {
    res.status(400).json({ error: 'Video title and short description are required.' });
    return;
  }

  const narrationEn =
    sanitizeCmsText(body.narrationScript, 2000) ||
    `${titleEn}. ${shortDescEn}`;
  const captionsEn = Array.isArray(body.captions)
    ? body.captions.map((c) => sanitizeCmsText(c, 300)).filter(Boolean).slice(0, 12)
    : sanitizeCmsText(body.captionsText, 2000)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12);
  const transcriptEn = sanitizeCmsText(body.transcript, 3000) || narrationEn;

  const originalLanguage =
    typeof body.originalLanguage === 'string' && VALID_CMS_LANGUAGES.has(body.originalLanguage)
      ? body.originalLanguage
      : 'en';
  const supportedExplanationLanguages = normalizeLanguageArray(
    body.supportedExplanationLanguages,
    ['en', 'hi', 'kn', 'te', 'ta', 'ml']
  );
  const officialSubtitlesLanguages = normalizeLanguageArray(
    body.officialSubtitlesLanguages,
    [originalLanguage]
  );

  const difficulty = body.difficulty === 'intermediate' ? 'intermediate' : 'beginner';
  const isBeginnerRecommended = Boolean(body.isBeginnerRecommended ?? difficulty === 'beginner');
  const status = body.status === 'draft' ? 'draft' : 'published';
  const duration = sanitizeCmsText(body.duration, 40) || '3 min';
  const relatedPage =
    typeof body.relatedPage === 'string' &&
    ['banking', 'digital-payments', 'financial-literacy', 'cyber-safety', 'learn-to-earn', 'about'].includes(
      body.relatedPage
    )
      ? body.relatedPage
      : getRelatedPageForCategory(category);

  const regionalOverrides = sanitizeLocalizedMapInput(body.localized);
  const defaultQuiz = [
    {
      q: `What is the main learning point of "${titleEn}"?`,
      options: [
        shortDescEn,
        'Sharing secret PINs or OTPs with unknown callers',
        'Ignoring safety instructions on unknown links'
      ],
      correct: 0,
      explanation: `${shortDescEn} Always verify financial guidance through trusted banking and official channels.`
    },
    {
      q: 'If you receive an urgent call demanding your OTP or UPI PIN after watching a video, what should you do?',
      options: [
        'Share the digits quickly',
        'Refuse immediately and verify only through your official bank app or branch',
        'Install a screen-sharing app'
      ],
      correct: 1,
      explanation: 'Banks and RBI never ask for your PIN, OTP, or password. Disconnect and report scams on 1930.'
    },
    {
      q: 'What should you do if an online video promises guaranteed high returns or free prize transfers?',
      options: [
        'Transfer a small verification fee first',
        'Treat it as suspicious and check SEBI or official bank channels',
        'Forward your Aadhaar photo on chat'
      ],
      correct: 1,
      explanation: 'Never pay upfront fees or share identity documents with unverified online offers.'
    }
  ];

  const enPayload: CmsLocalizedPayload = {
    title: titleEn,
    shortDesc: shortDescEn,
    narrationScript: narrationEn,
    captions: captionsEn.length > 0 ? captionsEn : [shortDescEn],
    transcript: transcriptEn,
    quiz:
      regionalOverrides.en?.quiz && regionalOverrides.en.quiz.length > 0
        ? regionalOverrides.en.quiz
        : defaultQuiz
  };

  const localized: Record<string, CmsLocalizedPayload> = { en: enPayload };
  for (const lang of ['hi', 'kn', 'te', 'ta', 'ml']) {
    const ov = regionalOverrides[lang];
    if (ov && (ov.title || ov.shortDesc || ov.narrationScript || ov.captions || ov.transcript)) {
      localized[lang] = {
        title: ov.title || enPayload.title,
        shortDesc: ov.shortDesc || enPayload.shortDesc,
        narrationScript: ov.narrationScript || ov.shortDesc || enPayload.narrationScript,
        captions: ov.captions && ov.captions.length > 0 ? ov.captions : enPayload.captions,
        transcript: ov.transcript || ov.narrationScript || enPayload.transcript,
        quiz: ov.quiz && ov.quiz.length > 0 ? ov.quiz : enPayload.quiz
      };
    }
  }

  const newRecord: CmsVideoRecord = {
    id: `cms-${crypto.randomUUID().slice(0, 8)}`,
    category,
    format: 'video',
    provider: 'youtube',
    youtubeVideoId: youtubeId,
    duration,
    difficulty,
    isBeginnerRecommended,
    sourceName,
    sourceUrl,
    originalLanguage,
    supportedExplanationLanguages,
    officialSubtitlesLanguages,
    status,
    relatedPage,
    isCustomCms: true,
    updatedAt: new Date().toISOString(),
    localized
  };

  const store = readCmsStore();
  store.customEntries.unshift(newRecord);
  writeCmsStore(store);

  res.status(201).json({ entry: newRecord });
});

// Admin Update Custom Video OR Built-In Video Override
app.put('/api/admin/videos/:id', requireAdminAuth, (req: Request, res: Response) => {
  const id = sanitizeCmsText(req.params.id, 80);
  if (!id) {
    res.status(400).json({ error: 'Invalid video ID.' });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const store = readCmsStore();
  const customIdx = store.customEntries.findIndex((item) => item.id === id);

  if (customIdx >= 0) {
    const existing = store.customEntries[customIdx];
    let youtubeId = existing.youtubeVideoId;
    if (typeof body.youtubeInput === 'string' && body.youtubeInput.trim()) {
      const parsedId = extractYouTubeIdServer(body.youtubeInput);
      if (!parsedId) {
        res.status(400).json({ error: 'Invalid YouTube URL or 11-character video ID.' });
        return;
      }
      youtubeId = parsedId;
    }

    const rawSourceUrl = typeof body.sourceUrl === 'string' ? body.sourceUrl.trim() : '';
    if (rawSourceUrl && !isSafeHttpUrlServer(rawSourceUrl)) {
      res.status(400).json({ error: 'Source URL must use https:// or http://.' });
      return;
    }

    const category =
      typeof body.category === 'string' && VALID_CMS_CATEGORIES.has(body.category)
        ? body.category
        : existing.category;
    const originalLanguage =
      typeof body.originalLanguage === 'string' && VALID_CMS_LANGUAGES.has(body.originalLanguage)
        ? body.originalLanguage
        : existing.originalLanguage;

    const regionalOverrides = sanitizeLocalizedMapInput(body.localized);
    const titleEn = sanitizeCmsText(body.title, 180) || existing.localized.en.title;
    const shortDescEn = sanitizeCmsText(body.shortDesc, 500) || existing.localized.en.shortDesc;
    const narrationEn =
      sanitizeCmsText(body.narrationScript, 2000) || existing.localized.en.narrationScript;
    const captionsEn = Array.isArray(body.captions)
      ? body.captions.map((c) => sanitizeCmsText(c, 300)).filter(Boolean).slice(0, 12)
      : typeof body.captionsText === 'string'
        ? sanitizeCmsText(body.captionsText, 2000)
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12)
        : existing.localized.en.captions;
    const transcriptEn =
      sanitizeCmsText(body.transcript, 3000) || existing.localized.en.transcript;

    const nextLocalized: Record<string, CmsLocalizedPayload> = {
      ...existing.localized,
      en: {
        title: titleEn,
        shortDesc: shortDescEn,
        narrationScript: narrationEn,
        captions: captionsEn.length > 0 ? captionsEn : existing.localized.en.captions,
        transcript: transcriptEn,
        quiz: existing.localized.en.quiz
      }
    };

    for (const [lang, ov] of Object.entries(regionalOverrides)) {
      const prevLang = existing.localized[lang] ?? nextLocalized.en;
      nextLocalized[lang] = {
        title: ov.title || prevLang.title,
        shortDesc: ov.shortDesc || prevLang.shortDesc,
        narrationScript: ov.narrationScript || prevLang.narrationScript,
        captions: ov.captions && ov.captions.length > 0 ? ov.captions : prevLang.captions,
        transcript: ov.transcript || prevLang.transcript,
        quiz: ov.quiz && ov.quiz.length > 0 ? ov.quiz : prevLang.quiz
      };
    }

    const updated: CmsVideoRecord = {
      ...existing,
      category,
      youtubeVideoId: youtubeId,
      duration: sanitizeCmsText(body.duration, 40) || existing.duration,
      difficulty: body.difficulty === 'intermediate' ? 'intermediate' : body.difficulty === 'beginner' ? 'beginner' : existing.difficulty,
      isBeginnerRecommended:
        typeof body.isBeginnerRecommended === 'boolean'
          ? body.isBeginnerRecommended
          : existing.isBeginnerRecommended,
      sourceName: sanitizeCmsText(body.sourceName, 120) || existing.sourceName,
      sourceUrl: rawSourceUrl || existing.sourceUrl,
      originalLanguage,
      supportedExplanationLanguages: normalizeLanguageArray(
        body.supportedExplanationLanguages,
        existing.supportedExplanationLanguages
      ),
      officialSubtitlesLanguages: normalizeLanguageArray(
        body.officialSubtitlesLanguages,
        existing.officialSubtitlesLanguages
      ),
      status: body.status === 'draft' ? 'draft' : body.status === 'published' ? 'published' : existing.status,
      updatedAt: new Date().toISOString(),
      localized: nextLocalized
    };

    store.customEntries[customIdx] = updated;
    writeCmsStore(store);
    res.json({ entry: updated });
    return;
  }

  // Built-in catalog override
  const prevOverride = store.builtInOverrides[id] ?? { updatedAt: new Date().toISOString() };
  const regionalOverrides = sanitizeLocalizedMapInput(body.localized);
  const enDirect: Partial<CmsLocalizedPayload> = {};
  if (typeof body.title === 'string' && sanitizeCmsText(body.title, 180)) {
    enDirect.title = sanitizeCmsText(body.title, 180);
  }
  if (typeof body.shortDesc === 'string' && sanitizeCmsText(body.shortDesc, 500)) {
    enDirect.shortDesc = sanitizeCmsText(body.shortDesc, 500);
  }
  if (typeof body.narrationScript === 'string' && sanitizeCmsText(body.narrationScript, 2000)) {
    enDirect.narrationScript = sanitizeCmsText(body.narrationScript, 2000);
  }
  if (typeof body.captionsText === 'string') {
    const caps = sanitizeCmsText(body.captionsText, 2000)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (caps.length > 0) enDirect.captions = caps;
  } else if (Array.isArray(body.captions)) {
    const caps = body.captions.map((c) => sanitizeCmsText(c, 300)).filter(Boolean).slice(0, 12);
    if (caps.length > 0) enDirect.captions = caps;
  }
  if (typeof body.transcript === 'string' && sanitizeCmsText(body.transcript, 3000)) {
    enDirect.transcript = sanitizeCmsText(body.transcript, 3000);
  }

  const mergedLocalized: Record<string, Partial<CmsLocalizedPayload>> = {
    ...(prevOverride.localized ?? {}),
    ...regionalOverrides
  };
  if (Object.keys(enDirect).length > 0) {
    mergedLocalized.en = { ...(mergedLocalized.en ?? {}), ...enDirect };
  }

  const nextOverride: CmsBuiltInOverride = {
    ...prevOverride,
    ...(typeof body.category === 'string' && VALID_CMS_CATEGORIES.has(body.category)
      ? { category: body.category }
      : {}),
    ...(body.difficulty === 'beginner' || body.difficulty === 'intermediate'
      ? { difficulty: body.difficulty }
      : {}),
    ...(typeof body.isBeginnerRecommended === 'boolean'
      ? { isBeginnerRecommended: body.isBeginnerRecommended }
      : {}),
    ...(typeof body.duration === 'string' && sanitizeCmsText(body.duration, 40)
      ? { duration: sanitizeCmsText(body.duration, 40) }
      : {}),
    ...(typeof body.originalLanguage === 'string' && VALID_CMS_LANGUAGES.has(body.originalLanguage)
      ? { originalLanguage: body.originalLanguage }
      : {}),
    ...(Array.isArray(body.supportedExplanationLanguages)
      ? {
          supportedExplanationLanguages: normalizeLanguageArray(
            body.supportedExplanationLanguages,
            ['en']
          )
        }
      : {}),
    ...(Array.isArray(body.officialSubtitlesLanguages)
      ? {
          officialSubtitlesLanguages: normalizeLanguageArray(
            body.officialSubtitlesLanguages,
            ['en']
          )
        }
      : {}),
    ...(body.status === 'published' || body.status === 'draft' ? { status: body.status } : {}),
    localized: mergedLocalized,
    updatedAt: new Date().toISOString()
  };

  store.builtInOverrides[id] = nextOverride;
  writeCmsStore(store);
  res.json({ overrideId: id, override: nextOverride });
});

// Admin Publish / Unpublish Toggle
app.patch('/api/admin/videos/:id/publish', requireAdminAuth, (req: Request, res: Response) => {
  const id = sanitizeCmsText(req.params.id, 80);
  const body = req.body as { status?: unknown };
  const nextStatus = body.status === 'draft' ? 'draft' : 'published';

  const store = readCmsStore();
  const customIdx = store.customEntries.findIndex((item) => item.id === id);
  if (customIdx >= 0) {
    store.customEntries[customIdx] = {
      ...store.customEntries[customIdx],
      status: nextStatus,
      updatedAt: new Date().toISOString()
    };
    writeCmsStore(store);
    res.json({ id, status: nextStatus });
    return;
  }

  const prev = store.builtInOverrides[id] ?? { updatedAt: new Date().toISOString() };
  store.builtInOverrides[id] = {
    ...prev,
    status: nextStatus,
    updatedAt: new Date().toISOString()
  };
  writeCmsStore(store);
  res.json({ id, status: nextStatus });
});

// Admin Delete Custom Video (or Clear Override on Built-in Video)
app.delete('/api/admin/videos/:id', requireAdminAuth, (req: Request, res: Response) => {
  const id = sanitizeCmsText(req.params.id, 80);
  const store = readCmsStore();
  const customIdx = store.customEntries.findIndex((item) => item.id === id);
  if (customIdx >= 0) {
    store.customEntries.splice(customIdx, 1);
    writeCmsStore(store);
    res.json({ ok: true, deletedId: id });
    return;
  }

  if (store.builtInOverrides[id]) {
    delete store.builtInOverrides[id];
    writeCmsStore(store);
    res.json({ ok: true, clearedOverrideId: id });
    return;
  }

  res.status(404).json({ error: 'Custom video entry not found. Use Unpublish to hide built-in lessons.' });
});

mountCyberAlertsRoutes(app, DATA_DIR, requireAdminAuth, createRateLimiter);
mountUserAuthRoutes(app, DATA_DIR, new Set(Object.keys(LANGUAGE_PROFILES)), createRateLimiter);

// Export the Express app for Vercel's serverless function entry point.
export default app;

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

if (!process.env.VERCEL) {
  startServer().catch((err) => {
  console.error('Failed to start FinSuraksha server:', err);
    process.exit(1);
  });
}

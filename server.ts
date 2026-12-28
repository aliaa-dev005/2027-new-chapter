import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini client for text, JSON parsing, reports, goal generation, and coaching
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

// Dedicated v1beta client for audio transcription (gemini-3.5-transcribe)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

// Fastest lightweight Flash model supported on the Interactions API for snappy replies
const FAST_AI_MODEL = 'gemini-3.5-flash-lite';

function getHeaderKey(req: express.Request, headerName: string): string {
  const raw = req.headers[headerName];
  const val = Array.isArray(raw) ? raw[0] : typeof raw === 'string' ? raw : '';
  return val.trim();
}

function getGeminiKey(req: express.Request): string {
  return getHeaderKey(req, 'x-gemini-api-key') || process.env.GEMINI_API_KEY?.trim() || '';
}

function getGroqKey(req: express.Request): string {
  return getHeaderKey(req, 'x-groq-api-key') || process.env.GROQ_API_KEY?.trim() || '';
}

function getGeminiClient(req: express.Request): GoogleGenAI {
  const userKey = getHeaderKey(req, 'x-gemini-api-key');
  if (userKey) {
    return new GoogleGenAI({
      apiKey: userKey,
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    });
  }
  return ai;
}

function getGeminiAudioClient(req: express.Request): GoogleGenAI {
  const userKey = getHeaderKey(req, 'x-gemini-api-key');
  if (userKey) {
    return new GoogleGenAI({
      apiKey: userKey,
      apiVersion: 'v1beta',
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    });
  }
  return audioAi;
}

const MISSING_GEMINI_MSG = 'Please add your free Gemini API key in Settings → AI Settings.';

function buildProfessionDirective(professions?: unknown): string {
  const list = Array.isArray(professions)
    ? professions.map((p) => String(p || '').trim()).filter(Boolean)
    : typeof professions === 'string' && professions.trim()
      ? [professions.trim()]
      : [];
  if (list.length === 0) return '';
  return `User roles/fields: ${list.join(', ')}. Tailor examples, analogies, pacing, and encouragement naturally to fit these roles.`;
}

function getMimeExtension(mimeType: string): string {
  if (mimeType.includes('webm')) return 'webm';
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('mp4') || mimeType.includes('m4a')) return 'm4a';
  if (mimeType.includes('wav')) return 'wav';
  if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return 'mp3';
  return 'webm';
}

function buildGenderDirective(
  gender?: string,
  userName?: string,
  language = 'ar',
  arabicTone: 'msa' | 'eg' = 'eg'
): string {
  const safeName = typeof userName === 'string' && userName.trim() ? userName.trim() : '';
  if (language === 'ar') {
    const toneNote =
      arabicTone === 'msa'
        ? 'TONE: Use eloquent, warm, modern standard Arabic (العربية الفصحى الراقية البسيطة). Avoid Egyptian slang.'
        : 'TONE: Use friendly, warm, slightly witty Egyptian Arabic (العامية المصرية اللطيفة).';
    if (gender === 'female') {
      return `${toneNote} Address the user STRICTLY using feminine Arabic grammar (مؤنث), e.g., "أنتِ", "عملتِ", "أخذتِ", "جاهزة", "بطلة", "قولي لي", "يا ${safeName || 'جميلة'}". Never use masculine forms.`;
    }
    return `${toneNote} Address the user STRICTLY using masculine Arabic grammar (مذكر), e.g., "أنت", "عملت", "أخذت", "جاهز", "بطل", "قل لي", "يا ${safeName || 'بطل'}".`;
  }
  return safeName ? `The user's name is ${safeName}. Address them warmly by name when natural.` : '';
}

function safeJsonParse<T>(raw: string | undefined | null, fallback: T): T {
  const text = (raw ?? '').trim();
  if (!text) return fallback;
  const unfenced = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(unfenced.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function normalizeArabicTone(tone: unknown): 'msa' | 'eg' {
  return tone === 'msa' ? 'msa' : 'eg';
}

function extractApiError(err: unknown): {status: number; message: string} {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {status: 403, message: 'API key permission denied. Please check your key in Settings → AI Settings.'};
  }
  if (raw.includes('400') && raw.includes('API_KEY_INVALID')) {
    return {status: 400, message: 'Invalid API key. Please check your key in Settings → AI Settings.'};
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {status: 429, message: 'Rate limit reached. Please wait a moment and try again.'};
  }
  return {status: 500, message: raw || 'Server error while contacting AI service.'};
}

const DAILY_AI_LIMIT = Math.max(1, Number(process.env.DAILY_AI_LIMIT) || 2);
const aiUsageByVisitor = new Map<string, {day: string; count: number}>();
let lastPrunedDay = '';

function getCurrentUtcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function pruneStaleUsage(today: string) {
  if (lastPrunedDay === today && aiUsageByVisitor.size < 5000) return;
  for (const [key, entry] of aiUsageByVisitor.entries()) {
    if (entry.day !== today) {
      aiUsageByVisitor.delete(key);
    }
  }
  lastPrunedDay = today;
}

function getVisitorKey(req: express.Request): string {
  // Relies on Express `trust proxy` configuration rather than trusting raw X-Forwarded-For headers
  return (req.ip || req.socket.remoteAddress || 'unknown').trim();
}

function getVisitorQuota(req: express.Request) {
  const today = getCurrentUtcDay();
  pruneStaleUsage(today);
  const key = getVisitorKey(req);
  const existing = aiUsageByVisitor.get(key);
  const used = existing && existing.day === today ? existing.count : 0;
  return {
    key,
    today,
    used,
    remaining: Math.max(0, DAILY_AI_LIMIT - used),
  };
}

function buildRateLimitMessage(language?: string, gender?: string): string {
  if (language === 'en') {
    return `You've used your ${DAILY_AI_LIMIT} free AI trial requests ✨ Connect your free Gemini API key in Settings → AI Settings for unlimited use 💛`;
  }
  if (gender === 'female') {
    return `خلصتِ محاولتيكِ التجريبيتين (${DAILY_AI_LIMIT} طلبات) ✨ عشان الـ AI يشتغل معاكي بلا حدود، وصّلي مفتاح Gemini API المجاني من الإعدادات ⚙️ 💛`;
  }
  return `خلصت محاولتيك التجريبيتين (${DAILY_AI_LIMIT} طلبات) ✨ عشان الـ AI يشتغل معاك بلا حدود، وصّل مفتاح Gemini API المجاني من الإعدادات ⚙️ 💛`;
}

function enforceDailyAiLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (getHeaderKey(req, 'x-gemini-api-key')) {
    next();
    return;
  }
  const quota = getVisitorQuota(req);
  const tomorrow = new Date();
  tomorrow.setUTCHours(24, 0, 0, 0);

  res.setHeader('X-RateLimit-Limit', String(DAILY_AI_LIMIT));
  res.setHeader('X-RateLimit-Reset', tomorrow.toISOString());

  if (quota.used >= DAILY_AI_LIMIT) {
    res.setHeader('X-RateLimit-Remaining', '0');
    const language = req.body?.language === 'en' ? 'en' : 'ar';
    const gender = req.body?.gender === 'male' ? 'male' : 'female';
    res.status(429).json({
      error: buildRateLimitMessage(language, gender),
      rateLimited: true,
      limit: DAILY_AI_LIMIT,
      remaining: 0,
    });
    return;
  }

  const nextUsed = quota.used + 1;
  aiUsageByVisitor.set(quota.key, {day: quota.today, count: nextUsed});
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, DAILY_AI_LIMIT - nextUsed)));
  next();
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '18mb'}));

  app.get('/api/health', (req, res) => {
    const quota = getVisitorQuota(req);
    const hasGroq = Boolean(getGroqKey(req));
    const hasUserGeminiKey = Boolean(getHeaderKey(req, 'x-gemini-api-key'));
    res.json({
      ok: true,
      whisperEngine: hasGroq ? 'groq-whisper' : 'gemini-transcribe',
      pipeline: hasGroq ? 'groq-whisper+gemini-flash' : 'gemini-audio+gemini-flash',
      dailyLimit: DAILY_AI_LIMIT,
      remainingToday: quota.remaining,
      hasUserGeminiKey,
    });
  });

  // 1. Voice-to-Text: Groq Whisper when GROQ_API_KEY is available, else Gemini 3.5 Transcribe
  // Plus lightweight Egyptian Arabic phonetic typo cleanup via Gemini Flash
  const cleanupEgyptianTranscript = async (req: express.Request, raw: string, language?: string): Promise<string> => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length < 2 || !getGeminiKey(req)) return trimmed;
    const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
    if (language === 'en' && !hasArabic) return trimmed;
    if (!hasArabic) return trimmed;
    try {
      const cleanup = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        input: `You are a minimal Arabic speech-to-text typo fixer. Fix ONLY obvious phonetic/spelling errors in Egyptian Arabic (for example: "بسمك" -> "باسمك", "شربط" -> "شربت", "مذاكرا" -> "مذاكرة", "عشاان" -> "عشان"). Do NOT rewrite sentences, do NOT convert Egyptian Arabic to formal Arabic (Fusha), do NOT translate English words, and do NOT add explanations or quotes. Keep the user's exact words and natural dialect. If nothing needs fixing, return the exact input.\n\nText:\n${trimmed}`,
        store: false,
      });
      const cleaned = (cleanup.output_text ?? '').trim().replace(/^["«“]|["»”]$/g, '').trim();
      // Guardrail: only accept cleanup if length stays reasonably close to original
      if (cleaned && cleaned.length <= trimmed.length * 1.45 + 12) {
        return cleaned;
      }
      return trimmed;
    } catch {
      return trimmed;
    }
  };

  app.post('/api/voice/transcribe', enforceDailyAiLimit, async (req, res) => {
    try {
      const {audioBase64, mimeType = 'audio/webm', language} = req.body ?? {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({error: 'Missing audioBase64 payload.'});
        return;
      }

      const groqKey = getGroqKey(req);
      const geminiKey = getGeminiKey(req);
      if (groqKey) {
        const audioBuffer = Buffer.from(audioBase64, 'base64');
        const ext = getMimeExtension(mimeType);
        const formData = new FormData();
        const blob = new Blob([audioBuffer], {type: mimeType});
        formData.append('file', blob, `recording.${ext}`);
        formData.append('model', 'whisper-large-v3-turbo');
        formData.append('response_format', 'json');
        formData.append('prompt', 'Egyptian Arabic (العامية المصرية) and English mixed speech. 2027: A New Chapter.');
        if (language === 'ar' || language === 'en') {
          formData.append('language', language);
        }

        const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
          method: 'POST',
          headers: {Authorization: `Bearer ${groqKey}`},
          body: formData,
        });

        if (groqRes.ok) {
          const data = (await groqRes.json()) as {text?: string};
          const transcript = (data.text ?? '').trim();
          if (transcript || !geminiKey) {
            const polished = await cleanupEgyptianTranscript(req, transcript, language);
            res.json({text: polished, engine: 'groq-whisper'});
            return;
          }
        }
        if (!geminiKey) {
          const errText = await groqRes.text();
          res.status(groqRes.status).json({error: errText || 'Groq Whisper failed.'});
          return;
        }
      }

      if (!geminiKey) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }

      const interaction = await getGeminiAudioClient(req).interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType.split(';')[0] || 'audio/webm',
          },
          {
            type: 'text',
            text: 'Transcribe this audio accurately in its original language (Egyptian Arabic, Modern Standard Arabic, English, or mixed Arabic-English). Return only the transcribed text without extra commentary.',
          },
        ],
        store: false,
      });

      const rawText = (interaction.output_text ?? '').trim();
      const polished = await cleanupEgyptianTranscript(req, rawText, language);

      res.json({
        text: polished,
        engine: 'gemini-transcribe',
      });
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 2. Smart Voice/Text Parser (gender-aware)
  app.post('/api/voice/parse', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        text,
        todayISO,
        language = 'ar',
        arabicTone = 'eg',
        restMode = false,
        gender = 'female',
        userName = '',
        customHabits = [],
      } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({error: 'Missing text input.'});
        return;
      }

      const refDate = typeof todayISO === 'string' ? todayISO : new Date().toISOString().slice(0, 10);
      const tone = normalizeArabicTone(arabicTone);
      const genderNote = buildGenderDirective(gender, userName, language, tone);
      const toneNote = restMode
        ? gender === 'female'
          ? 'The user is currently in Rest Mode (low energy / vacation / cycle care day). Make your reply extra gentle, warm, validating, and never pressuring.'
          : 'The user is currently in Rest Mode (low energy / vacation / recovery day). Make your reply extra gentle, warm, validating, and never pressuring.'
        : 'Be joyful, witty, warm, and encouraging like a friendly Egyptian buddy (when writing Arabic, use soft natural Egyptian dialect mixed with clarity).';
      const customHabitsList = Array.isArray(customHabits)
        ? customHabits
            .slice(0, 20)
            .map((h: {id?: string; name?: string; unit?: string}) => `- id="${h.id}" name="${h.name}" unit="${h.unit || 'time'}"`)
            .join('\n')
        : '';

      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `Fast multi-action logger for "2027: A New Chapter". Today=${refDate}. ${genderNote} ${toneNote}
Language: ${language === 'ar' ? 'Arabic (warm Egyptian)' : 'English'}.
Extract ALL items mentioned at once:
- events: compute YYYY-MM-DD; set isRecurring+daysOfWeek (0=Sun..6=Sat) if weekly repeating.
- studyLog: {subject, hours, notes}.
- meals: estimate realistic macros {name, calories, protein, carbs, fat}.
- habitUpdates: waterGlasses, quranPages, steps (~3000 per 30min walk), matching customHabits:
${customHabitsList || '(none)'}
- mood: joyful|calm|focused|tired|stressed|proud|sad + moodEmoji.
- detectedStrength: only true when a real strength with proof is described.
- journalReflection: only genuine personal thoughts, feelings, or general reflections ("" if input is strictly habit/event/study/meal/strength logs).
Do NOT generate a journal summary.`,
        input: text.trim(),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              kind: {type: 'string', enum: ['journal', 'schedule', 'study', 'nutrition', 'mixed']},
              mood: {type: 'string', enum: ['joyful', 'calm', 'focused', 'tired', 'stressed', 'proud', 'sad']},
              moodEmoji: {type: 'string'},
              reply: {type: 'string'},
              journalReflection: {type: 'string'},
              habitUpdates: {
                type: 'object',
                properties: {
                  waterGlasses: {type: 'number'},
                  quranPages: {type: 'number'},
                  steps: {type: 'number'},
                  customHabits: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: {type: 'string'},
                        amount: {type: 'number'},
                      },
                      required: ['id', 'amount'],
                    },
                  },
                },
                required: ['waterGlasses', 'quranPages', 'steps', 'customHabits'],
              },
              detectedStrength: {
                type: 'object',
                properties: {
                  detected: {type: 'boolean'},
                  strength: {type: 'string'},
                  emoji: {type: 'string'},
                  evidence: {type: 'string'},
                },
                required: ['detected', 'strength', 'emoji', 'evidence'],
              },
              events: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: {type: 'string'},
                    date: {type: 'string'},
                    time: {type: 'string'},
                    category: {type: 'string', enum: ['exam', 'workout', 'appointment', 'study', 'personal']},
                    isRecurring: {type: 'boolean'},
                    daysOfWeek: {type: 'array', items: {type: 'number'}},
                  },
                  required: ['title', 'date', 'time', 'category', 'isRecurring', 'daysOfWeek'],
                },
              },
              studyLog: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    subject: {type: 'string'},
                    hours: {type: 'number'},
                    notes: {type: 'string'},
                  },
                  required: ['subject', 'hours'],
                },
              },
              meals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: {type: 'string'},
                    calories: {type: 'number'},
                    protein: {type: 'number'},
                    carbs: {type: 'number'},
                    fat: {type: 'number'},
                  },
                  required: ['name', 'calories', 'protein', 'carbs', 'fat'],
                },
              },
            },
            required: ['kind', 'mood', 'moodEmoji', 'reply', 'journalReflection', 'habitUpdates', 'detectedStrength', 'events', 'studyLog', 'meals'],
          },
        },
      });

      res.json(safeJsonParse<Record<string, unknown>>(interaction.output_text, {}));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 2b. On-Demand Journal Entry AI Summary ("لخّص بالـ AI ✨")
  app.post('/api/journal/summarize', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {text = '', language = 'ar', arabicTone = 'eg', gender = 'female', userName = ''} = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({error: 'Missing journal text.'});
        return;
      }
      const genderNote = buildGenderDirective(gender, userName, language, arabicTone);
      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `${genderNote} Summarize this diary entry warmly in 1–2 short sentences. ${language === 'ar' ? (arabicTone === 'msa' ? 'Modern Standard Arabic.' : 'Natural Egyptian Arabic.') : 'English.'} Return only the summary text.`,
        input: text.trim().slice(0, 4000),
        store: false,
      });
      res.json({summary: (interaction.output_text ?? '').trim()});
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 3. Automated End-of-Month AI Report (gender-aware)
  app.post('/api/reports/monthly', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        monthLabel,
        language = 'ar',
        arabicTone = 'eg',
        entries = [],
        freezeExcuses = [],
        habitFruits = [],
        badHabitSlips = [],
        completedExperiences = [],
        habitTrials = [],
        habitStats = {},
        studyHours = 0,
        restMode = false,
        gender = 'female',
        userName = '',
      } = req.body ?? {};

      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const promptPayload = JSON.stringify({
        monthLabel,
        habitStats,
        studyHours,
        entries: Array.isArray(entries) ? entries.slice(-60) : [],
        freezeExcuses: Array.isArray(freezeExcuses) ? freezeExcuses.slice(-20) : [],
        habitFruits: Array.isArray(habitFruits) ? habitFruits.slice(-30) : [],
        badHabitSlips: Array.isArray(badHabitSlips) ? badHabitSlips.slice(-30) : [],
        completedExperiences: Array.isArray(completedExperiences) ? completedExperiences.slice(-30) : [],
        habitTrials: Array.isArray(habitTrials) ? habitTrials.slice(-20) : [],
      });

      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are the joyful monthly reflection writer inside "2027: A New Chapter".
${genderNote}
Synthesize the user's real journal entries, voice notes, study hours, habit completions, Weekly "Habit Fruits" (ثمار العادة — positive benefits the user noticed from sticking to habits), Completed "Try Something New" Challenges & Enjoyment Ratings (سجل التجارب الجديدة), 7-Day Habit Trials (تجارب العادات الجديدة), streak freeze excuses, and any compassionate bad-habit slip-up triggers into a warm, celebratory, honest End-of-Month Report in ${language === 'ar' ? 'Arabic (soft, graceful, warm tone)' : 'English'}.
Spotlight the Habit Fruits in "celebration" or "overallProgress". Include standout completed new experiences and adopted 7-day habit trials in "keyExperiences" and "skillsLearned" (honoring the user's actual ratings and notes). If there are slip-up triggers, note gentle pattern insights and encouraging advice in "gentleTakeawayFromExcuses" without shaming.
${restMode ? 'Keep the tone extra compassionate and gentle.' : ''}
Never invent fake events that contradict the data.`,
        input: `Create the monthly report from this data:\n${promptPayload}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: {type: 'string'},
              celebration: {type: 'string'},
              keyExperiences: {type: 'array', items: {type: 'string'}},
              skillsLearned: {type: 'array', items: {type: 'string'}},
              overallProgress: {type: 'string'},
              gentleTakeawayFromExcuses: {type: 'string'},
              nextMonthTip: {type: 'string'},
            },
            required: [
              'title',
              'celebration',
              'keyExperiences',
              'skillsLearned',
              'overallProgress',
              'gentleTakeawayFromExcuses',
              'nextMonthTip',
            ],
          },
        },
      });

      res.json(safeJsonParse<Record<string, unknown>>(interaction.output_text, {}));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 3b. AI Challenge Generator ("جرّب حاجة جديدة")
  app.post('/api/challenges/generate', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        timeframe = 'daily',
        category = 'surprise',
        mood = '',
        energyAvg = 3,
        lowEnergy = false,
        compass = {},
        recentTitles = [],
        language = 'ar',
        arabicTone = 'eg',
        gender = 'female',
        userName = '',
      } = req.body ?? {};

      const genderNote = buildGenderDirective(gender, userName, language, arabicTone);
      const safeTimeframe =
        timeframe === 'monthly' ? 'monthly' : timeframe === 'weekly' ? 'weekly' : 'daily';
      const safeCategory = ['creativity', 'movement', 'calm', 'learning', 'surprise'].includes(category)
        ? category
        : 'surprise';

      const promptContext = JSON.stringify({
        timeframe: safeTimeframe,
        category: safeCategory,
        currentMood: mood || 'neutral',
        energyAverageOutOf5: Number(energyAvg) || 3,
        lowEnergyMode: Boolean(lowEnergy),
        personalCompass: compass || {},
        avoidRepeatingTitles: Array.isArray(recentTitles) ? recentTitles.slice(-15) : [],
      });

      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are a playful, warm curiosity coach inside "2027: A New Chapter".
${genderNote}
Generate ONE fresh, fun, doable, LOW-PRESSURE mini-challenge in ${language === 'ar' ? (arabicTone === 'msa' ? 'eloquent, warm Modern Standard Arabic' : 'soft, warm, playful Egyptian Arabic') : 'warm, playful English'}.
Rules:
- Timeframe "${safeTimeframe}":
  - If "daily": tiny, achievable today in 5 to 25 minutes.
  - If "weekly": enjoyable small experiment spread across 2–7 days this week.
  - If "monthly": inspiring, joyful month-long project broken down into gentle, doable steps.
- Category "${safeCategory}":
  - creativity (إبداع), movement (حركة), calm (هدوء), learning (تعلم), or surprise (pick something unexpectedly delightful!).
- Tailor it thoughtfully to the user's current mood, energy level, and Personal Compass interests/values/skills.
- If lowEnergyMode is true or energyAverageOutOf5 <= 2.5, keep it extra cozy, restorative, and effortless.
- Never repeat anything in avoidRepeatingTitles.
- Do NOT ask follow-up questions; just inspire them clearly.
- "emoji": exactly ONE fitting emoji.
- "durationHint": short label like "10 دقائق" or "3 أيام" / "15 mins".`,
        input: `Suggest a mini-challenge using this context:\n${promptContext}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: {type: 'string'},
              emoji: {type: 'string'},
              description: {type: 'string'},
              durationHint: {type: 'string'},
              resolvedCategory: {
                type: 'string',
                enum: ['creativity', 'movement', 'calm', 'learning', 'surprise'],
              },
            },
            required: ['title', 'emoji', 'description', 'durationHint', 'resolvedCategory'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(interaction.output_text, {});
      res.json({
        title: String(parsed.title || (language === 'ar' ? 'تجربة جديدة صغيرة' : 'Tiny new experiment')),
        emoji: String(parsed.emoji || '🎲'),
        description: String(parsed.description || ''),
        durationHint: String(
          parsed.durationHint ||
            (safeTimeframe === 'monthly'
              ? language === 'ar'
                ? 'هذا الشهر'
                : 'This month'
              : safeTimeframe === 'weekly'
                ? language === 'ar'
                  ? 'هذا الأسبوع'
                  : 'This week'
                : language === 'ar'
                  ? '15 دقيقة'
                  : '15 mins')
        ),
        category: safeCategory === 'surprise' ? (parsed.resolvedCategory || 'surprise') : safeCategory,
        timeframe: safeTimeframe,
      });
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 3b-2. Smart Podcast Recommender ("بودكاست على مقاسك")
  app.post('/api/podcasts/recommend', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        interests = '',
        mood = '',
        podcastLang = 'both',
        compass = {},
        language = 'ar',
        arabicTone = 'eg',
        gender = 'female',
        userName = '',
      } = req.body ?? {};

      const genderNote = buildGenderDirective(gender, userName, language, arabicTone);
      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are a thoughtful podcast curator inside "2027: A New Chapter".
${genderNote}
Suggest 3 REAL, well-known, genuinely loved podcast shows and real episode topics/titles matching the user's interests, mood, and Personal Compass.
Language preference for recommended podcasts: "${podcastLang}" ("ar" = Arabic podcasts like فنجان, ساندوتش ورقي, أباجورة, تنفس, وعي, بودكاست بترولي, etc.; "en" = English podcasts like Huberman Lab, Hidden Brain, On Purpose, The Mel Robbins Podcast, Deep Dive, Freakonomics, etc.; "both" = a warm mix of Arabic & English).
Explain briefly why each recommendation fits the user right now in ${language === 'ar' ? (arabicTone === 'msa' ? 'Modern Standard Arabic' : 'Egyptian Arabic') : 'English'}.
Do NOT invent fake URLs.`,
        input: `Curate 3 podcasts for:\n${JSON.stringify({interests, mood, compass})}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    showTitle: {type: 'string'},
                    episodeTitle: {type: 'string'},
                    host: {type: 'string'},
                    language: {type: 'string', enum: ['ar', 'en']},
                    reason: {type: 'string'},
                    duration: {type: 'string'},
                  },
                  required: ['showTitle', 'episodeTitle', 'language', 'reason'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = safeJsonParse<{
        items?: Array<{
          showTitle?: string;
          episodeTitle?: string;
          host?: string;
          language?: string;
          reason?: string;
          duration?: string;
        }>;
      }>(interaction.output_text, {items: []});
      const items = (Array.isArray(parsed.items) ? parsed.items : []).slice(0, 3).map(
        (it, i: number) => {
          const show = String(it.showTitle || 'Podcast');
          const ep = String(it.episodeTitle || '');
          const q = encodeURIComponent(`${show} ${ep}`.trim());
          return {
            id: `pod-${Date.now()}-${i}`,
            showTitle: show,
            episodeTitle: ep,
            host: it.host ? String(it.host) : '',
            language: it.language === 'en' ? 'en' : 'ar',
            reason: String(it.reason || ''),
            duration: it.duration ? String(it.duration) : '',
            searchUrl: `https://www.youtube.com/results?search_query=${q}`,
          };
        }
      );

      res.json({items});
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 3c. Smart Pattern Insights ("اكتشافات ذكية عنكِ")
  app.post('/api/insights/patterns', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        language = 'ar',
        arabicTone = 'eg',
        gender = 'female',
        userName = '',
        dailyRecords = [],
        studyHoursByDate = {},
        computedStats = [],
      } = req.body ?? {};

      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are a sharp, data-driven personal analytics specialist inside "2027: A New Chapter".
${genderNote}
Analyze the user's REAL logged daily records, study hours, and pre-computed statistical correlations (computedStats).
Rules:
- Lead with CONCRETE cause-and-effect numbers and percentages directly supported by the data (e.g., "أيام شربك لأكتر من 2 لتر مية، معدل إنجاز مذاكرتك بيزيد بنسبة +38%" or "أكتر سبب عطل عاداتك هو ضغط الدراسة بنسبة 60%").
- Avoid vague generic motivational fluff.
- Write strictly in ${language === 'ar' ? (normalizeArabicTone(arabicTone) === 'msa' ? 'clear Modern Standard Arabic' : 'natural Egyptian Arabic') : 'English'}.
- NEVER invent fake numbers that contradict dailyRecords or computedStats. If data has fewer than 3 days, clearly state that more logged days will unlock stronger correlation percentages.
- Do NOT ask follow-up questions.`,
        input: JSON.stringify({
          dailyRecords: Array.isArray(dailyRecords) ? dailyRecords.slice(-45) : [],
          studyHoursByDate,
          computedStats: Array.isArray(computedStats) ? computedStats.slice(0, 8) : [],
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: {type: 'string'},
              insights: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    emoji: {type: 'string'},
                    title: {type: 'string'},
                    detail: {type: 'string'},
                  },
                  required: ['emoji', 'title', 'detail'],
                },
              },
            },
            required: ['headline', 'insights'],
          },
        },
      });

      res.json(safeJsonParse(interaction.output_text, {headline: '', insights: []}));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 4. AI Goal-to-Habits Generator ("حول الهدف لعادات بالذكاء الاصطناعي")
  app.post('/api/goals/generate-habits', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {goal, language = 'ar', arabicTone = 'eg', gender = 'female', userName = '', pace = 'medium'} = req.body ?? {};
      if (!goal || typeof goal !== 'string' || !goal.trim()) {
        res.status(400).json({error: 'Missing goal text.'});
        return;
      }

      const paceLabel =
        pace === 'calm'
          ? 'CALM / GENTLE pace (مستوى همة هادية: very tiny, effortless daily steps so the user never feels overwhelmed)'
          : pace === 'high'
            ? 'HIGH / AMBITIOUS pace (مستوى همة عالية: energizing, ambitious yet healthy daily steps for rapid progress)'
            : 'MEDIUM / BALANCED pace (مستوى همة متوسطة: realistic, sustainable steady progress)';

      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are an encouraging habit designer inside "2027: A New Chapter".
${genderNote}
Requested Pace Level: ${paceLabel}.
Break down the user's broad goal into 3 to 5 tiny, joyful, concrete, realistic daily or weekly habits matched strictly to the requested pace.
For EVERY habit, provide BOTH:
- target (Normal-Day target matching the requested pace, integer 1..10)
- lowEnergyTarget (Low-Energy / Hard-Day gentle minimum target, integer 1..target, ALWAYS smaller than or equal to target so the user keeps their streak even on tough days, e.g. 5 mins instead of 20, 1 page instead of 4, 1 glass instead of 8).
Return clean JSON with an encouraging "encouragement" sentence and a "habits" array containing:
- nameAr (short warm Arabic habit name)
- nameEn (short English habit name)
- emoji (single fitting emoji)
- target (integer 1..10, normal day target)
- lowEnergyTarget (integer 1..target, low-energy/hard day minimum target)
- unitAr (e.g. "دقيقة", "جلسة", "صفحة", "كوب", "مرة")
- unitEn (e.g. "min", "session", "page", "glass", "time")
- frequency ("daily" or "weekly")
- progressStyle ("ring", "fill", or "glow")`,
        input: `Goal: ${goal.trim()}\nPace: ${pace}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              encouragement: {type: 'string'},
              habits: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    nameAr: {type: 'string'},
                    nameEn: {type: 'string'},
                    emoji: {type: 'string'},
                    target: {type: 'number'},
                    lowEnergyTarget: {type: 'number'},
                    unitAr: {type: 'string'},
                    unitEn: {type: 'string'},
                    frequency: {type: 'string', enum: ['daily', 'weekly']},
                    progressStyle: {type: 'string', enum: ['ring', 'fill', 'glow']},
                  },
                  required: ['nameAr', 'nameEn', 'emoji', 'target', 'lowEnergyTarget', 'unitAr', 'unitEn', 'frequency', 'progressStyle'],
                },
              },
            },
            required: ['encouragement', 'habits'],
          },
        },
      });

      res.json(safeJsonParse(interaction.output_text, {encouragement: '', habits: []}));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 5. Extract Visual Study Corner checklist goals from pasted NotebookLM notes
  app.post('/api/coach/extract-study-goals', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {title = '', content = '', language = 'ar', arabicTone = 'eg', gender = 'female', userName = ''} = req.body ?? {};
      if (!content || typeof content !== 'string' || !content.trim()) {
        res.status(400).json({error: 'Missing NotebookLM notes content.'});
        return;
      }
      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are the Study Coach inside "2027: A New Chapter".
${genderNote}
Turn these imported NotebookLM study notes into 4 to 6 crisp, actionable study session checklist tasks in ${language === 'ar' ? 'Arabic' : 'English'}. Keep each item short (under 10 words) and concrete.`,
        input: `Title: ${String(title)}\n\nNotes:\n${content.slice(0, 6000)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              tasks: {type: 'array', items: {type: 'string'}},
            },
            required: ['tasks'],
          },
        },
      });
      res.json(safeJsonParse(interaction.output_text, {tasks: []}));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 6. Nutrition App Sync (Screenshot Vision or Pasted Summary from MyFitnessPal, Lose It, Yazio)
  app.post('/api/nutrition/extract-screenshot', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {imageBase64, mimeType = 'image/jpeg', textSummary = '', language = 'ar', arabicTone = 'eg', gender = 'female', userName = ''} = req.body ?? {};
      if ((!imageBase64 || typeof imageBase64 !== 'string') && (!textSummary || typeof textSummary !== 'string')) {
        res.status(400).json({error: 'Provide either a screenshot image or pasted calorie log text.'});
        return;
      }

      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const blocks: Array<{type: 'image'; mime_type: string; data: string} | {type: 'text'; text: string}> = [];
      if (imageBase64 && typeof imageBase64 === 'string') {
        blocks.push({
          type: 'image',
          mime_type: String(mimeType || 'image/jpeg').split(';')[0],
          data: imageBase64,
        });
      }
      blocks.push({
        type: 'text',
        text: textSummary
          ? `Extract nutrition entries or daily total from this calorie tracking app log:\n${textSummary.slice(0, 4000)}`
          : 'Extract the nutrition entries or daily total (calories, protein, carbs, fat) shown in this calorie tracking app screenshot (e.g., MyFitnessPal, Lose It, Yazio).',
      });

      const interaction = await getGeminiClient(req).interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are a Nutrition Sync parser inside "2027: A New Chapter".
${genderNote}
Extract the app name (if visible, e.g. "MyFitnessPal", "Lose It", "Yazio"), and return either the individual meals listed OR one concise summary entry representing the daily total shown (mode: "replace_total" if the screenshot/text shows a daily total summary, or "append" if listing specific extra meals).
Write the confirmation "summary" message in ${language === 'ar' ? 'Arabic (warm friendly tone)' : 'English'}.`,
        input: blocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              appName: {type: 'string'},
              mode: {type: 'string', enum: ['replace_total', 'append']},
              summary: {type: 'string'},
              meals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: {type: 'string'},
                    calories: {type: 'number'},
                    protein: {type: 'number'},
                    carbs: {type: 'number'},
                    fat: {type: 'number'},
                  },
                  required: ['name', 'calories', 'protein', 'carbs', 'fat'],
                },
              },
            },
            required: ['appName', 'mode', 'summary', 'meals'],
          },
        },
      });
      res.json(safeJsonParse(interaction.output_text, {appName: '', mode: 'append', summary: '', meals: []}));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 7. "The Coacher" (Specialized AI Notebooks, gender-aware + NotebookLM context + calorie total sync)
  app.post('/api/coach/chat', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        coachType = 'study',
        customInstruction = '',
        coachName = 'Coach',
        messages = [],
        notebookContext = '',
        language = 'ar',
        arabicTone = 'eg',
        restMode = false,
        gender = 'female',
        userName = '',
        professions = [],
      } = req.body ?? {};

      const recent = Array.isArray(messages) ? messages.slice(-16) : [];
      if (recent.length === 0) {
        res.status(400).json({error: 'Missing chat messages.'});
        return;
      }

      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const roleNote = buildProfessionDirective(professions);
      const langDirective =
        language === 'ar'
          ? 'Reply in clear, friendly Arabic (soft Egyptian touch when fitting).'
          : 'Reply in clear, friendly English.';
      const restDirective = restMode
        ? gender === 'female'
          ? 'The user is in Rest Mode (low energy / cycle care day). Keep steps small, gentle, and reassuring.'
          : 'The user is in Rest Mode (low energy / recovery day). Keep steps small, gentle, and reassuring.'
        : '';

      const coachClient = getGeminiClient(req);

      if (coachType === 'nutrition') {
        const transcript = recent
          .map((m: {role: string; content: string}) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.content}`)
          .join('\n');

        const interaction = await coachClient.interactions.create({
          model: FAST_AI_MODEL,
          system_instruction: `You are ${coachName}, a friendly, non-judgmental Nutrition & Calorie Coach inside "2027: A New Chapter".
${genderNote} ${roleNote}
Handle BOTH:
1. Direct natural meal descriptions (estimate calories, protein, carbs, fat -> set "syncMode": "append").
2. Quick app total syncs like "MyFitnessPal total: 1400 kcal, 90g protein" or "إجمالي اليوم 1500 سعرة و 100 جرام بروتين" (extract the total as a meal item named after the app/total -> set "syncMode": "replace_total").
If no food or calorie number is mentioned, return an empty "meals" array.
${langDirective} ${restDirective}`,
          input: transcript,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                reply: {type: 'string'},
                syncMode: {type: 'string', enum: ['append', 'replace_total']},
                meals: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: {type: 'string'},
                      calories: {type: 'number'},
                      protein: {type: 'number'},
                      carbs: {type: 'number'},
                      fat: {type: 'number'},
                    },
                    required: ['name', 'calories', 'protein', 'carbs', 'fat'],
                  },
                },
              },
              required: ['reply', 'syncMode', 'meals'],
            },
          },
        });

        res.json(safeJsonParse(interaction.output_text, {reply: '', syncMode: 'append', meals: []}));
        return;
      }

      const notebookBlock =
        coachType === 'study' && typeof notebookContext === 'string' && notebookContext.trim()
          ? `\n\nThe user imported the following personal study notes / summaries from Google NotebookLM. Ground your explanations, summaries, and quizzes directly in these notes when relevant:\n${notebookContext.slice(0, 8000)}`
          : '';

      const basePersona: Record<string, string> = {
        study:
          'You are the Study Coach (كوتش الدراسة) inside "2027: A New Chapter". Explain complex topics simply with clear analogies, create crisp bullet summaries, and quiz the user interactively when asked.',
        language:
          'You are the Language Coach (كوتش اللغات) inside "2027: A New Chapter". Act as a joyful conversation partner, gently correct grammar mistakes with brief explanations, and introduce 1-2 useful vocabulary words or phrases per reply.',
        custom: customInstruction || `You are ${coachName}, a specialized supportive AI coach inside "2027: A New Chapter".`,
      };

      const systemInstruction = `${basePersona[coachType] || basePersona.custom}\n${genderNote}\n${roleNote}\n${langDirective}\n${restDirective}${notebookBlock}\nFormat cleanly with short paragraphs and bullet points so it is easy to scan on mobile.`;

      const interactionInput = recent.map((m: {role: string; content: string}) => ({
        type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{type: 'text' as const, text: String(m.content || '')}],
      }));

      const interaction = await coachClient.interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: systemInstruction,
        input: interactionInput,
        store: false,
      });

      res.json({reply: interaction.output_text?.trim() || '', meals: [], syncMode: 'append'});
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 8. AI-Assisted Vision Board goal refinement & milestone imagery suggestions
  app.post('/api/vision/assist', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {goal = '', language = 'ar', arabicTone = 'eg', gender = 'female', userName = ''} = req.body ?? {};
      const cleanGoal = String(goal || '').trim();
      if (!cleanGoal) {
        res.status(400).json({error: 'Goal text is required.'});
        return;
      }
      const client = getGeminiClient(req);
      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const langNote = language === 'ar'
        ? 'Respond in crisp, inspiring Arabic.'
        : 'Respond in crisp, inspiring English.';
      const interaction = await client.interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You help users transform vague dreams into concrete, measurable Vision Board goals.
${genderNote} ${langNote}
Return JSON with:
- "refinedGoal": a clear, motivating goal title
- "metric": a specific measurable target (number + timeframe)
- "milestones": array of exactly 3 short actionable checkpoints
- "emoji": 1 fitting emoji
- "imageQuery": concise 3-4 word English keyword for finding matching imagery (e.g. "cozy sunlit home library")
- "color": a soft pastel hex tint suitable for a sticky card (e.g. "#FEF3C7", "#DBEAFE", "#FCE7F3", "#DCFCE7", "#EDE9FE")`,
        input: cleanGoal,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              refinedGoal: {type: 'string'},
              metric: {type: 'string'},
              milestones: {type: 'array', items: {type: 'string'}},
              emoji: {type: 'string'},
              imageQuery: {type: 'string'},
              color: {type: 'string'},
            },
            required: ['refinedGoal', 'metric', 'milestones', 'emoji', 'imageQuery', 'color'],
          },
        },
      });
      res.json(safeJsonParse(interaction.output_text, {
        refinedGoal: cleanGoal,
        metric: language === 'ar' ? 'خطوة أسبوعية قابلة للقياس' : '1 measurable weekly milestone',
        milestones: [],
        emoji: '✨',
        imageQuery: 'minimal aesthetic dream goal',
        color: '#EDE9FE',
      }));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 9. Predict cumulative impact of a habit at 1 week, 2 weeks, 1 month, and 1 year
  app.post('/api/habits/predict-impact', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        habitName = '',
        target = 1,
        unit = '',
        language = 'ar',
        arabicTone = 'eg',
        gender = 'female',
        userName = '',
      } = req.body ?? {};
      const cleanName = String(habitName || '').trim();
      if (!cleanName) {
        res.status(400).json({error: 'Habit name is required.'});
        return;
      }
      const client = getGeminiClient(req);
      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const langNote = language === 'ar'
        ? 'Write short, concrete, encouraging Arabic sentences (max 15 words each).'
        : 'Write short, concrete, encouraging English sentences (max 15 words each).';
      const interaction = await client.interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You predict the realistic cumulative compounding impact of sticking to a daily habit.
${genderNote} ${langNote}
Calculate exact total volume where helpful (e.g. 7x, 14x, 30x, 365x) plus one tangible real-life benefit for each timeframe.`,
        input: `Habit: ${cleanName}\nDaily target: ${target} ${unit}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              week1: {type: 'string'},
              week2: {type: 'string'},
              month1: {type: 'string'},
              year1: {type: 'string'},
            },
            required: ['week1', 'week2', 'month1', 'year1'],
          },
        },
      });
      res.json(safeJsonParse(interaction.output_text, {
        week1: '',
        week2: '',
        month1: '',
        year1: '',
      }));
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 10. Generate comprehensive tailored final revision plan once syllabus is finished
  app.post('/api/syllabus/revision-plan', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {
        subject = '',
        daysLeft = 7,
        lessons = [],
        resources = [],
        language = 'ar',
        arabicTone = 'eg',
        gender = 'female',
        userName = '',
      } = req.body ?? {};
      const client = getGeminiClient(req);
      const genderNote = buildGenderDirective(gender, userName, language, normalizeArabicTone(arabicTone));
      const langNote = language === 'ar'
        ? 'Format a clean, motivating Arabic revision schedule using clear days and bullet points.'
        : 'Format a clean, motivating English revision schedule using clear days and bullet points.';
      const interaction = await client.interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You are an expert study strategist creating a tailored Comprehensive Final Revision Plan after the student finished 100% of a subject's syllabus.
${genderNote} ${langNote}
Reference the user's attached lesson notes, summaries, and saved resources directly. Include active recall, spaced mock testing, and weak-point drills.`,
        input: JSON.stringify({subject, daysLeft, lessons, resources}).slice(0, 9000),
        store: false,
      });
      res.json({plan: interaction.output_text?.trim() || ''});
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  // 11. Brain Dump auto-sorter (Do Today / Next Week / Journal Thoughts)
  app.post('/api/brain-dump/sort', enforceDailyAiLimit, async (req, res) => {
    try {
      if (!getGeminiKey(req)) {
        res.status(500).json({error: MISSING_GEMINI_MSG});
        return;
      }
      const {text = '', language = 'ar', arabicTone = 'eg', gender = 'female'} = req.body ?? {};
      const clean = String(text || '').trim();
      if (!clean) {
        res.status(400).json({error: 'Text is required.'});
        return;
      }
      const client = getGeminiClient(req);
      const langDesc = language === 'ar' ? (arabicTone === 'msa' ? 'Modern Standard Arabic' : 'warm Egyptian Arabic') : 'English';
      const genderHint = gender === 'female' ? 'female user' : 'male user';
      const interaction = await client.interactions.create({
        model: FAST_AI_MODEL,
        system_instruction: `You sort a messy brain dump from a ${genderHint} into strictly valid JSON (no markdown fences) in ${langDesc}.
Return ONLY:
{
  "doToday": ["short actionable task 1", "..."],
  "nextWeek": ["task that can wait until next week", "..."],
  "journalThoughts": "warm short paragraph keeping worries, feelings, and reflections for today's journal"
}
Rules: keep tasks concise (3-8 words), infer urgency gently, put emotional reflections into journalThoughts.`,
        input: clean.slice(0, 4000),
        store: false,
      });
      const raw = (interaction.output_text || '').trim();
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const first = cleaned.indexOf('{');
      const last = cleaned.lastIndexOf('}');
      if (first === -1 || last === -1) {
        res.json({doToday: [], nextWeek: [], journalThoughts: clean});
        return;
      }
      const parsed = JSON.parse(cleaned.slice(first, last + 1));
      res.json({
        doToday: Array.isArray(parsed.doToday) ? parsed.doToday.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 8) : [],
        nextWeek: Array.isArray(parsed.nextWeek) ? parsed.nextWeek.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 8) : [],
        journalThoughts: typeof parsed.journalThoughts === 'string' ? parsed.journalThoughts.trim() : '',
      });
    } catch (err) {
      const {status, message} = extractApiError(err);
      res.status(status).json({error: message});
    }
  });

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 unconditionally runs transport.connect() inside /@vite/client even when
    // server.hmr and server.ws are false, which opens a failing WebSocket behind proxies.
    // Serve Vite's transformed client with only the WebSocket auto-connect neutralized so
    // updateStyle, removeStyle, injectQuery, createHotContext, and ErrorOverlay keep working.
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.path !== '/@vite/client') {
        next();
        return;
      }
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace('console.debug("[vite] connecting...");', '')
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return;'
          );
        res
          .status(200)
          .type('application/javascript')
          .setHeader('Cache-Control', 'no-cache')
          .send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`2027: A New Chapter server running at http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

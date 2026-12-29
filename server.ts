import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini clients (module scope)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_AUDIO_MIME = new Set([
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
]);

function normalizeMimeType(raw: string): string {
  const base = raw.split(';')[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIME.has(raw.trim().toLowerCase())) {
    return base === 'audio/mp3' ? 'audio/mpeg' : base;
  }
  if (ALLOWED_AUDIO_MIME.has(base)) {
    return base === 'audio/mp3' ? 'audio/mpeg' : base;
  }
  return 'audio/webm';
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('API key not valid') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 503,
      message: 'مفتاح خدمة الذكاء الاصطناعي غير مضبوط أو غير صالح. يرجى التحقق من لوحة Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429') || raw.toLowerCase().includes('quota')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الاستخدام الحالي لخدمة الذكاء الاصطناعي مؤقتاً. حاول مرة أخرى بعد قليل.',
    };
  }
  return {
    status: 500,
    message: 'تعذر معالجة طلبك بالذكاء الاصطناعي الآن. يرجى المحاولة مرة أخرى.',
  };
}

function getArabicTimeLabel(hour24: number): string {
  const clamped = Math.max(0, Math.min(23, Math.round(hour24)));
  if (clamped === 0) return '12 منتصف الليل';
  if (clamped < 12) return `${clamped} صباحاً`;
  if (clamped === 12) return '12 ظهراً';
  return `${clamped - 12} مساءً`;
}

const app = express();
app.use(express.json({ limit: '12mb' }));

let cachedIntroWav: Buffer | null = null;
let pendingIntroPromise: Promise<Buffer> | null = null;

async function getOrCreateIntroAudio(): Promise<Buffer> {
  if (cachedIntroWav) return cachedIntroWav;
  if (pendingIntroPromise) return pendingIntroPromise;

  pendingIntroPromise = (async () => {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: 'AboTalib',
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Soft-spoken, calm, warm, gentle, quiet studio signature voice',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: 'Zephyr',
          },
        ],
      },
      store: false,
    });

    const b64 = interaction.output_audio?.data;
    if (!b64) {
      throw new Error('Empty audio output from TTS model');
    }
    const buffer = Buffer.from(b64, 'base64');
    cachedIntroWav = buffer;
    return buffer;
  })();

  try {
    return await pendingIntroPromise;
  } finally {
    pendingIntroPromise = null;
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.get('/api/ai/intro-audio', async (_req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'خدمة الصوت غير مهيأة حالياً.' });
      return;
    }
    const wavBuffer = await getOrCreateIntroAudio();
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(wavBuffer);
  } catch (err) {
    console.error('Intro TTS error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مهيأة حالياً. تحقق من مفتاح GEMINI_API_KEY في لوحة Secrets.',
      });
      return;
    }

    const body = req.body as { audioBase64?: unknown; mimeType?: unknown };
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const mimeRaw = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';

    if (!audioBase64 || audioBase64.length < 16) {
      res.status(400).json({ error: 'لم يتم استلام تسجيل صوتي صالح.' });
      return;
    }
    if (audioBase64.length > 10_000_000) {
      res.status(413).json({ error: 'حجم التسجيل الصوتي كبير جداً. حاول تسجيلاً أقصر.' });
      return;
    }

    const mimeType = normalizeMimeType(mimeRaw);
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: 'حوّل هذا التسجيل الصوتي باللغة العربية (لهجة مصرية أو فصحى أو خليجية) إلى نص عربي دقيق وواضح بدون إضافات أو تعليقات.',
        },
      ],
      store: false,
    });

    const transcript = (interaction.output_text ?? '').trim();
    if (!transcript) {
      res.status(422).json({ error: 'لم أتمكن من سماع كلام واضح في التسجيل. حاول التحدث بصوت أوضح.' });
      return;
    }

    res.json({ transcript });
  } catch (err) {
    console.error('Transcription error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/schedule', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مهيأة حالياً. تحقق من مفتاح GEMINI_API_KEY في لوحة Secrets.',
      });
      return;
    }

    const body = req.body as {
      text?: unknown;
      currentHour?: unknown;
      gradeLevel?: unknown;
    };

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const currentHour = typeof body.currentHour === 'number' && Number.isFinite(body.currentHour)
      ? Math.max(0, Math.min(23, Math.round(body.currentHour)))
      : 16;
    const gradeLevel = typeof body.gradeLevel === 'string' && body.gradeLevel.trim()
      ? body.gradeLevel.trim().slice(0, 60)
      : 'طالب ثانوي';

    if (!text) {
      res.status(400).json({ error: 'يرجى كتابة أو نطق المهام أو الدروس التي تريد تنظيمها.' });
      return;
    }
    if (text.length > 2000) {
      res.status(400).json({ error: 'النص أطول من الحد المسموح (2000 حرف).' });
      return;
    }

    const systemInstruction = `أنت مساعد ذكي اسمه Rafiq AI مخصص لطلاب المرحلة الثانوية (${gradeLevel}) لتنظيم وقتهم ومذاكرتهم.
مهمتك: تحليل كلام الطالب العربي (فصحى أو عامية مثل المصرية/الخليجية/الشامية) وتحويله إلى قائمة مهام ودروس منظمة ومرتبة حسب الأولوية والوقت المناسب.
قواعد صارمة:
1. استخرج كل مهمة أو درس أو مراجعة أو واجب ذكره الطالب.
2. حدد الأولوية: "high" للواجبات العاجلة أو الامتحانات القريبة أو المواد الصعبة، "medium" للمراجعات والدروس الأساسية، "low" للأنشطة الخفيفة أو المخطط لها لاحقاً.
3. حدد الفترة الزمنية timeframe: "today" لليوم، "tomorrow" لبكرة/غداً، "week" لهذا الأسبوع أو ما بعد غد.
4. اختر ساعة مناسبة hour24 (0 إلى 23). الساعة الحالية هي ${currentHour}:00. إذا لم يذكر الطالب وقتاً، وزّع مهام اليوم بدءاً من بعد الساعة الحالية بفاصل منطقي.
5. اختر اسم المادة بالعربية بدقة مثل: الأحياء، الكيمياء، الفيزياء، الرياضيات، الإنجليزية، العربية، التاريخ، الجغرافيا، الفلسفة، الحاسب، أو عام.
6. أضف نصيحة مذاكرة عملية قصيرة ومشجعة في notes (بحد أقصى 12 كلمة).
7. أجب بصيغة JSON مطابقة للمخطط تماماً دون أي نص خارجي.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `كلام الطالب:\n${text}`,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'ملخص عربي مختصر وودي للجدول الذي تم تنظيمه (جملة واحدة).',
            },
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string', description: 'عنوان قصير وواضح للمهمة بالعربية' },
                  subject: { type: 'string', description: 'اسم المادة الدراسية بالعربية' },
                  hour24: { type: 'integer', description: 'ساعة التنفيذ بنظام 24 ساعة من 0 إلى 23' },
                  durationMinutes: { type: 'integer', description: 'المدة المقدرة بالدقائق من 15 إلى 180' },
                  priority: { type: 'string', enum: ['high', 'medium', 'low'] },
                  timeframe: { type: 'string', enum: ['today', 'tomorrow', 'week'] },
                  notes: { type: 'string', description: 'نصيحة مذاكرة قصيرة للمهمة' },
                },
                required: ['title', 'subject', 'hour24', 'durationMinutes', 'priority', 'timeframe', 'notes'],
              },
            },
          },
          required: ['summary', 'tasks'],
        },
      },
      store: false,
    });

    const rawText = (interaction.output_text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'لم يتمكن الذكاء الاصطناعي من إنشاء الجدول. حاول صياغة المهام بشكل أوضح.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      summary?: string;
      tasks?: Array<{
        title?: string;
        subject?: string;
        hour24?: number;
        durationMinutes?: number;
        priority?: string;
        timeframe?: string;
        notes?: string;
      }>;
    };

    const cleanTasks = (Array.isArray(parsed.tasks) ? parsed.tasks : [])
      .slice(0, 12)
      .map((item, idx) => {
        const title = String(item.title ?? '').trim().slice(0, 140);
        const subject = String(item.subject ?? 'عام').trim().slice(0, 40) || 'عام';
        const hour24 = typeof item.hour24 === 'number' && Number.isFinite(item.hour24)
          ? Math.max(0, Math.min(23, Math.round(item.hour24)))
          : Math.min(22, currentHour + 1 + idx);
        const durationMinutes = typeof item.durationMinutes === 'number' && Number.isFinite(item.durationMinutes)
          ? Math.max(5, Math.min(360, Math.round(item.durationMinutes)))
          : 45;
        const priority = item.priority === 'high' || item.priority === 'medium' || item.priority === 'low'
          ? item.priority
          : 'medium';
        const timeframe = item.timeframe === 'today' || item.timeframe === 'tomorrow' || item.timeframe === 'week'
          ? item.timeframe
          : 'today';
        const notes = String(item.notes ?? '').trim().slice(0, 500);

        return {
          title,
          subject,
          hour24,
          timeLabel: getArabicTimeLabel(hour24),
          durationMinutes,
          priority,
          timeframe,
          notes,
        };
      })
      .filter((t) => t.title.length > 0);

    if (cleanTasks.length === 0) {
      res.status(422).json({ error: 'لم أجد مهاماً واضحة في النص. جرب مثلاً: واجب الأحياء الساعة 5 ومراجعة الإنجليزي بكره.' });
      return;
    }

    res.json({
      summary: String(parsed.summary ?? `تم تنظيم ${cleanTasks.length} مهام بنجاح حسب الأولوية.`).slice(0, 220),
      tasks: cleanTasks,
    });
  } catch (err) {
    console.error('Schedule error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rafiq AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Rafiq AI server:', err);
  process.exit(1);
});

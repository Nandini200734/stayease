import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '4mb' }));

const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
const ai = hasGeminiKey
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const MatchRequestSchema = z.object({
  lostReport: z.object({
    id: z.string().min(1).max(128),
    itemName: z.string().min(1).max(120),
    category: z.string().min(1).max(60),
    color: z.string().max(60).optional().default(''),
    brand: z.string().max(80).optional().default(''),
    description: z.string().max(1000),
    lastLocation: z.string().max(120),
    lostDate: z.string().max(40),
  }),
  foundItems: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        itemCode: z.string().max(40),
        name: z.string().min(1).max(120),
        category: z.string().min(1).max(60),
        color: z.string().max(60).optional().default(''),
        brand: z.string().max(80).optional().default(''),
        location: z.string().max(120),
        foundDate: z.string().max(40),
        description: z.string().max(1000),
      })
    )
    .max(50),
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: hasGeminiKey,
    service: 'StayEase API',
  });
});

app.post('/api/lost-found/match', async (req, res) => {
  const parsed = MatchRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid match request payload', details: parsed.error.flatten() });
    return;
  }

  const { lostReport, foundItems } = parsed.data;
  if (foundItems.length === 0) {
    res.json({ matches: [], note: 'No found items are currently in storage to compare against.' });
    return;
  }

  if (!ai) {
    res.status(503).json({
      error:
        'Gemini AI matching requires GEMINI_API_KEY to be configured in Settings > Secrets. Add your key to enable AI-assisted Lost & Found matching.',
    });
    return;
  }

  try {
    const prompt = [
      'Compare this customer lost-item report against the hotel staff found-item inventory.',
      'Score each plausible candidate from 0 to 100 based on category, visual/material description, color, brand, location proximity, and date alignment.',
      'Only return candidates with confidence >= 35. Label every match strictly as a possible match, never confirmed ownership.',
      '',
      `LOST REPORT: ${JSON.stringify(lostReport)}`,
      `FOUND ITEMS: ${JSON.stringify(foundItems)}`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are StayEase Smart Lost & Found Matching Assistant. Return accurate JSON matching results comparing item attributes objectively without claiming ownership.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  foundItemId: { type: 'string' },
                  confidence: { type: 'number' },
                  reasoning: { type: 'string' },
                  matchedSignals: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['foundItemId', 'confidence', 'reasoning', 'matchedSignals'],
              },
            },
          },
          required: ['matches'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{"matches":[]}';
    const data = JSON.parse(raw) as {
      matches?: Array<{
        foundItemId: string;
        confidence: number;
        reasoning: string;
        matchedSignals: string[];
      }>;
    };

    const validIds = new Set(foundItems.map((f) => f.id));
    const safeMatches = (data.matches ?? [])
      .filter((m) => validIds.has(m.foundItemId))
      .map((m) => ({
        foundItemId: m.foundItemId,
        confidence: Math.round(Math.max(0, Math.min(100, Number(m.confidence) || 0))),
        reasoning: String(m.reasoning || 'Attribute overlap detected — admin verification required.').slice(0, 600),
        matchedSignals: Array.isArray(m.matchedSignals)
          ? m.matchedSignals.slice(0, 6).map((s) => String(s).slice(0, 80))
          : [],
      }))
      .sort((a, b) => b.confidence - a.confidence);

    res.json({ matches: safeMatches, model: 'gemini-helium' });
  } catch (err) {
    console.error('Gemini Lost & Found match error:', err);
    const message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
      res.status(502).json({
        error: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: `Unable to complete AI matching right now: ${message}`,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StayEase server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StayEase server:', err);
  process.exit(1);
});

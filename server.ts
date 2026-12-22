import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Optional server-side high-thinking Study Strategist endpoint
  // Uses gemini-4-carbon with ThinkingLevel.HIGH and intentionally omits maxOutputTokens.
  app.post('/api/ai/strategist', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'Study Strategist is unavailable because no GEMINI_API_KEY is configured on the server. All offline StudyNest features work normally.',
      });
      return;
    }

    const { question, academicContext } = req.body ?? {};
    if (typeof question !== 'string' || question.trim().length === 0) {
      res.status(400).json({ error: 'Please provide a valid planning question.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction =
        'You are StudyNest’s calm, practical academic strategist. Help the student build realistic, balanced weekly study plans and prioritize chapters. ALWAYS express every clock time in 12-hour AM/PM format (e.g., 6:00 AM, 7:30 PM, 9:00 PM). Never schedule independent study over Sleep, Breakfast, Lunch/Shower/Prayer, Rest, Prayer/Snacks, Teacher Sessions (Saturday/Monday/Tuesday 7:30 PM–8:30 PM), or Online Classes (Saturday/Monday/Tuesday 9:00 PM–11:00 PM). Keep your response clear, concise, and actionable.';

      const userPrompt = `Student question:\n${question.trim()}\n\nCurrent StudyNest snapshot:\n${JSON.stringify(
        academicContext ?? {},
        null,
        2
      )}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-carbon',
        input: userPrompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: ThinkingLevel.HIGH.toLowerCase() as 'high',
        },
        store: false,
      });

      const answer = interaction.output_text ?? '';
      const thoughtChunks: string[] = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'thought' && Array.isArray(step.summary)) {
          const text = step.summary
            .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('');
          if (text) thoughtChunks.push(text);
        }
      }

      res.json({
        answer,
        thoughtSummary: thoughtChunks.join('\n\n') || null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error.';
      if (msg.includes('403') || msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('api_key')) {
        res.status(403).json({
          error: 'API key permission error. Please verify your key in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('429') || msg.toLowerCase().includes('exhausted') || msg.toLowerCase().includes('quota')) {
        res.status(429).json({
          error:
            'Quota exceeded for the deep-reasoning model. Select a billing-enabled key in Settings > Secrets to use Study Strategist.',
        });
        return;
      }
      res.status(500).json({ error: msg });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyNest server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StudyNest server:', err);
  process.exit(1);
});

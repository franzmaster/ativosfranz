import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const CACHE_TTL_MS = 2 * 60 * 1000;

interface GroundingSource {
  title: string;
  url: string;
}

interface NewsHeadline {
  title: string;
  source: string;
  publishedAt: string;
  summary: string;
  impact: 'Positivo' | 'Neutro' | 'Negativo';
}

interface NewsPayload {
  symbol: string;
  name: string;
  scope: 'asset' | 'market';
  summary: string;
  sentiment: 'Alta' | 'Neutro' | 'Baixa';
  headlines: NewsHeadline[];
  sources: GroundingSource[];
  searchQueries: string[];
  updatedAt: string;
}

const newsCache = new Map<string, { expiresAt: number; payload: NewsPayload }>();

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeImpact(val: unknown): 'Positivo' | 'Neutro' | 'Negativo' {
  const s = String(val ?? '').toLowerCase();
  if (s.includes('pos') || s.includes('alt') || s.includes('bull')) {
    return 'Positivo';
  }
  if (s.includes('neg') || s.includes('baix') || s.includes('bear')) {
    return 'Negativo';
  }
  return 'Neutro';
}

function normalizeSentiment(val: unknown): 'Alta' | 'Neutro' | 'Baixa' {
  const s = String(val ?? '').toLowerCase();
  if (s.includes('alt') || s.includes('pos') || s.includes('bull')) {
    return 'Alta';
  }
  if (s.includes('baix') || s.includes('neg') || s.includes('bear')) {
    return 'Baixa';
  }
  return 'Neutro';
}

function parseGroundedNewsText(rawText: string): {
  summary: string;
  sentiment: 'Alta' | 'Neutro' | 'Baixa';
  headlines: NewsHeadline[];
} {
  const trimmed = rawText.trim();
  const jsonBlockMatch =
    trimmed.match(/```json\s*([\s\S]*?)```/i) ||
    trimmed.match(/(\{[\s\S]*\})/);

  if (jsonBlockMatch) {
    try {
      const parsed = JSON.parse(jsonBlockMatch[1]) as {
        summary?: unknown;
        sentiment?: unknown;
        headlines?: Array<{
          title?: unknown;
          source?: unknown;
          publishedAt?: unknown;
          summary?: unknown;
          impact?: unknown;
        }>;
      };

      const headlines: NewsHeadline[] = Array.isArray(parsed.headlines)
        ? parsed.headlines
            .filter((h) => h && typeof h.title === 'string' && h.title.trim())
            .slice(0, 6)
            .map((h) => ({
              title: String(h.title).trim(),
              source: String(h.source || 'Mercado Financeiro').trim(),
              publishedAt: String(h.publishedAt || 'Recente').trim(),
              summary: String(h.summary || '').trim(),
              impact: normalizeImpact(h.impact),
            }))
        : [];

      if (typeof parsed.summary === 'string' && parsed.summary.trim()) {
        return {
          summary: parsed.summary.trim(),
          sentiment: normalizeSentiment(parsed.sentiment),
          headlines,
        };
      }
    } catch {
      // Fall back to clean text rendering below
    }
  }

  return {
    summary: trimmed.replace(/```[\s\S]*?```/g, '').trim(),
    sentiment: 'Neutro',
    headlines: [],
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json());

  app.post('/api/news', async (req, res) => {
    const body = req.body as {
      symbol?: unknown;
      name?: unknown;
      category?: unknown;
      scope?: unknown;
      forceRefresh?: unknown;
    };

    const symbol = String(body?.symbol || 'BTC/USD').trim().slice(0, 32);
    const name = String(body?.name || 'Bitcoin').trim().slice(0, 80);
    const category = String(body?.category || 'Cripto').trim().slice(0, 40);
    const scope: 'asset' | 'market' =
      body?.scope === 'market' ? 'market' : 'asset';
    const forceRefresh = Boolean(body?.forceRefresh);

    const cacheKey = `${scope}:${symbol}`;
    const cached = newsCache.get(cacheKey);
    if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
      res.json({ ...cached.payload, cached: true });
      return;
    }

    try {
      const ai = getAiClient();

      const prompt =
        scope === 'market'
          ? `Busque as principais manchetes financeiras globais de hoje sobre mercados de ações (EUA e B3), criptomoedas, câmbio (dólar/real), commodities (ouro, petróleo) e macroeconomia.`
          : `Busque as notícias financeiras e manchetes mais recentes sobre o ativo "${name}" (${symbol}, categoria ${category}), incluindo fatores que estejam influenciando seu preço hoje.`;

      const systemInstruction = `Você é um analista de mercado financeiro que escreve em português do Brasil (pt-BR).
Use exclusivamente informações atuais obtidas pela busca na web (Google Search).
Responda com UM único bloco JSON válido dentro de \`\`\`json ... \`\`\` seguindo exatamente esta estrutura:
{
  "summary": "Resumo objetivo de 2 frases sobre o momento atual do ativo/mercado.",
  "sentiment": "Alta" | "Neutro" | "Baixa",
  "headlines": [
    {
      "title": "Título conciso da manchete em português",
      "source": "Nome do veículo ou fonte",
      "publishedAt": "Ex: Hoje, Há 3 horas ou data recente",
      "summary": "Explicação de 1 a 2 frases do impacto para investidores.",
      "impact": "Positivo" | "Neutro" | "Negativo"
    }
  ]
}
Inclua de 4 a 5 manchetes reais e recentes. Não invente notícias nem fontes.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = response.text ?? '';
      const parsed = parseGroundedNewsText(rawText);

      const groundingMeta = response.candidates?.[0]?.groundingMetadata;
      const rawChunks = groundingMeta?.groundingChunks ?? [];
      const seenUrls = new Set<string>();
      const sources: GroundingSource[] = [];

      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        if (uri && !seenUrls.has(uri)) {
          seenUrls.add(uri);
          sources.push({
            title: chunk.web?.title || uri,
            url: uri,
          });
        }
      }

      const searchQueries = Array.isArray(groundingMeta?.webSearchQueries)
        ? groundingMeta.webSearchQueries.filter(
            (q): q is string => typeof q === 'string' && q.length > 0,
          )
        : [];

      const payload: NewsPayload = {
        symbol,
        name,
        scope,
        summary:
          parsed.summary ||
          `Panorama atualizado para ${name} (${symbol}) com base nas buscas mais recentes.`,
        sentiment: parsed.sentiment,
        headlines: parsed.headlines,
        sources,
        searchQueries,
        updatedAt: new Date().toISOString(),
      };

      newsCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload,
      });

      res.json(payload);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'Chave da API Gemini não configurada no servidor (Settings > Secrets).',
        });
        return;
      }

      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;

      if (status === 403 || status === 400) {
        res.status(status).json({
          error:
            'Falha de autenticação na API Gemini. Verifique a chave em Settings > Secrets.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error:
            'Limite temporário de consultas atingido. Tente novamente em alguns instantes.',
        });
        return;
      }

      res.status(500).json({
        error: 'Não foi possível buscar as manchetes de mercado agora.',
        details: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Ativos Franz server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

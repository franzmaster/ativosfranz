import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Newspaper,
  RefreshCw,
} from 'lucide-react';
import { AssetItem } from '../data/assets';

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

interface NewsResponse {
  symbol: string;
  name: string;
  scope: 'asset' | 'market';
  summary: string;
  sentiment: 'Alta' | 'Neutro' | 'Baixa';
  headlines: NewsHeadline[];
  sources: GroundingSource[];
  searchQueries: string[];
  updatedAt: string;
  error?: string;
}

interface MarketNewsFeedProps {
  selectedAsset: AssetItem;
}

export const MarketNewsFeed: React.FC<MarketNewsFeedProps> = ({
  selectedAsset,
}) => {
  const [scope, setScope] = useState<'asset' | 'market'>('asset');
  const [news, setNews] = useState<NewsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const fetchNews = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/news', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            symbol: selectedAsset.sym,
            name: selectedAsset.name,
            category: selectedAsset.cat,
            scope,
            forceRefresh,
          }),
        });
        const data = (await res.json()) as NewsResponse;
        if (!res.ok || data.error) {
          throw new Error(
            data.error || 'Erro ao carregar manchetes financeiras.',
          );
        }
        setNews(data);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Não foi possível buscar notícias agora.';
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [selectedAsset.sym, selectedAsset.name, selectedAsset.cat, scope],
  );

  useEffect(() => {
    fetchNews(false);
  }, [fetchNews]);

  const sentimentColor =
    news?.sentiment === 'Alta'
      ? 'text-franz-green'
      : news?.sentiment === 'Baixa'
        ? 'text-franz-orange'
        : 'text-gray-300';

  const impactStyle = (impact: NewsHeadline['impact']) => {
    if (impact === 'Positivo') return 'text-franz-green';
    if (impact === 'Negativo') return 'text-franz-orange';
    return 'text-gray-400';
  };

  return (
    <section
      id="noticias"
      className="py-16 bg-franz-surface border-b border-franz-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Scope Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-mono font-bold tracking-wider text-franz-orange">
              Inteligência de Mercado · Google Search
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1.5">
              Manchetes Financeiras:{' '}
              <span className="text-franz-green">
                {scope === 'asset'
                  ? `${selectedAsset.name} (${selectedAsset.sym})`
                  : 'Mercado Global'}
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 bg-franz-black border border-franz-border rounded-xl p-1"
              role="group"
              aria-label="Filtro de notícias"
            >
              <button
                type="button"
                onClick={() => setScope('asset')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'asset'
                    ? 'bg-franz-orange text-black'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                Ativo ({selectedAsset.sym})
              </button>
              <button
                type="button"
                onClick={() => setScope('market')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  scope === 'market'
                    ? 'bg-franz-orange text-black'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                Mercado Global
              </button>
            </div>

            <button
              type="button"
              onClick={() => fetchNews(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-franz-card border border-franz-border hover:border-franz-green text-xs font-bold text-gray-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              Atualizar
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-franz-card border border-franz-border animate-pulse space-y-2.5">
              <div className="h-3.5 w-40 bg-franz-border rounded" />
              <div className="h-4 w-full bg-franz-border rounded" />
              <div className="h-4 w-3/4 bg-franz-border rounded" />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-franz-card border border-franz-border animate-pulse space-y-3"
                >
                  <div className="h-3 w-32 bg-franz-border rounded" />
                  <div className="h-5 w-5/6 bg-franz-border rounded" />
                  <div className="h-3.5 w-full bg-franz-border rounded" />
                  <div className="h-3.5 w-2/3 bg-franz-border rounded" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="p-6 rounded-2xl bg-franz-card border border-franz-orange/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-franz-orange shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-white">
                  Não foi possível carregar as notícias
                </h3>
                <p className="text-xs text-gray-400 mt-1">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchNews(true)}
              className="px-4 py-2 rounded-xl bg-franz-orange hover:bg-franz-orangeHover text-black font-bold text-xs cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Grounded News Content */}
        {!loading && !error && news && (
          <div className="space-y-6">
            {/* Market Summary Strip */}
            <div className="p-5 rounded-2xl bg-franz-card border border-franz-border">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono mb-2">
                <span className="inline-flex items-center gap-1.5 text-gray-400">
                  <Newspaper className="w-3.5 h-3.5 text-franz-orange" />
                  Síntese do Momento
                </span>
                <div className="flex items-center gap-2 text-gray-400">
                  <span>
                    Viés:{' '}
                    <strong className={sentimentColor}>
                      {news.sentiment}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(news.updatedAt).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
              <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
                {news.summary}
              </p>
            </div>

            {/* Headlines Grid */}
            {news.headlines.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                {news.headlines.map((item, idx) => (
                  <article
                    key={`${item.title}-${idx}`}
                    className="p-5 rounded-2xl bg-franz-card border border-franz-border flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-gray-400 mb-2">
                        <span className="text-white font-semibold">
                          {item.source}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.publishedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-bold ${impactStyle(item.impact)}`}>
                          Impacto {item.impact}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white leading-snug">
                        {item.title}
                      </h3>
                      {item.summary && (
                        <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed">
                          {item.summary}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Verified Grounding Sources */}
            {news.sources.length > 0 && (
              <div className="pt-2">
                <div className="text-xs font-mono text-gray-400 mb-2.5">
                  Fontes consultadas na web:
                </div>
                <div className="flex flex-wrap gap-2">
                  {news.sources.slice(0, 8).map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-franz-black border border-franz-border hover:border-franz-orange text-xs text-gray-300 hover:text-white transition-colors max-w-[280px]"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-franz-orange" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

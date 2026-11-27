import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  AssetCategory,
  AssetItem,
  chgInfo,
  curOf,
  formatPrice,
  isFresh,
} from '../data/assets';

type CategoryFilter = 'all' | AssetCategory;

const CATEGORIES: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'Ações', label: 'Ações' },
  { key: 'Cripto', label: 'Criptomoedas' },
  { key: 'Forex', label: 'Forex' },
  { key: 'Commodities', label: 'Commodities' },
  { key: 'Índices', label: 'Índices' },
];

interface AssetCatalogProps {
  assets: AssetItem[];
  selectedSymbol: string;
  onSelectAsset: (sym: string) => void;
}

export const AssetCatalog: React.FC<AssetCatalogProps> = ({
  assets,
  selectedSymbol,
  onSelectAsset,
}) => {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(24);
  const [showAllMode, setShowAllMode] = useState<boolean>(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: assets.length,
      Ações: 0,
      Cripto: 0,
      Forex: 0,
      Commodities: 0,
      Índices: 0,
    };
    assets.forEach((a) => {
      counts[a.cat] += 1;
    });
    return counts;
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return assets.filter((a) => {
      const matchesCat = category === 'all' || a.cat === category;
      const matchesSearch =
        !q ||
        a.sym.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.cat.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [assets, category, searchQuery]);

  const displayedAssets = useMemo(() => {
    const limit = showAllMode ? filteredAssets.length : visibleLimit;
    return filteredAssets.slice(0, limit);
  }, [filteredAssets, showAllMode, visibleLimit]);

  const handleCategoryChange = (cat: CategoryFilter) => {
    setCategory(cat);
    setVisibleLimit(24);
  };

  return (
    <section id="ativos" className="py-20 bg-franz-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs font-mono font-bold tracking-wider text-franz-orange">
              Catálogo Completo
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Mais de <span className="text-franz-green">100 Ativos</span> para
              Negociar Agora
            </h2>
            <p className="text-gray-400 mt-2 max-w-2xl">
              Selecione qualquer ativo abaixo para testar imediatamente no
              simulador ou filtrar entre Ações (B3 & EUA), Criptomoedas, Forex,
              Commodities e Índices.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(24);
              }}
              placeholder="Buscar ativo (ex: PETR4, BTC, Ouro)..."
              aria-label="Buscar ativo"
              className="w-full pl-10 pr-4 py-3 bg-franz-card border border-franz-border rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-franz-orange transition-colors"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {CATEGORIES.map((c) => {
            const active = category === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => handleCategoryChange(c.key)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-franz-orange text-black'
                    : 'bg-franz-card text-gray-300 border border-franz-border hover:border-franz-orange'
                }`}
              >
                {c.label} ({categoryCounts[c.key]})
              </button>
            );
          })}
        </div>

        {/* Counter & Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-gray-400 mb-4">
          <span className="tabular-nums">
            Exibindo{' '}
            <strong className="text-white">{displayedAssets.length}</strong> de{' '}
            <strong className="text-franz-green">{filteredAssets.length}</strong>{' '}
            ativos
          </span>
          <button
            type="button"
            onClick={() => setShowAllMode((prev) => !prev)}
            className="text-franz-orange hover:underline font-bold cursor-pointer"
          >
            {showAllMode
              ? 'Compactar visualização'
              : `Mostrar todos os ${assets.length} ativos de uma vez`}
          </button>
        </div>

        {/* Assets Grid */}
        {displayedAssets.length === 0 ? (
          <div className="py-12 text-center bg-franz-card border border-franz-border rounded-2xl">
            <p className="text-gray-400 font-medium">
              Nenhum ativo encontrado para &ldquo;
              <span className="text-white">{searchQuery}</span>&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {displayedAssets.map((a) => {
              const change = chgInfo(a);
              const fresh = isFresh(a);
              const isSelected = selectedSymbol === a.sym;

              return (
                <div
                  key={a.sym}
                  className={`p-4 rounded-xl bg-franz-card border transition-all group flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-franz-orange'
                      : 'border-franz-border hover:border-franz-orange/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm">
                        <span className="font-mono font-extrabold text-white">
                          {a.sym}
                        </span>
                        <span className="text-gray-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-gray-400">{a.cat}</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5 truncate">
                        {a.name}
                      </div>
                    </div>
                    <span className="text-franz-green font-mono tabular-nums text-xs font-bold shrink-0">
                      +{a.payout}%
                    </span>
                  </div>

                  <div className="flex items-end justify-between pt-2 border-t border-franz-border/60">
                    <div>
                      <div className="text-sm font-mono tabular-nums font-bold text-white">
                        <span>
                          {curOf(a)}
                          {formatPrice(a.price)}
                        </span>
                        <span
                          className={`ml-1.5 text-[10px] ${
                            fresh
                              ? 'text-franz-green font-bold'
                              : 'text-gray-500 font-normal'
                          }`}
                        >
                          {fresh ? a.tag : 'ref.'}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-mono tabular-nums font-bold ${change.c}`}
                      >
                        {change.t}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectAsset(a.sym)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-franz-orange text-black border-franz-orange'
                          : 'bg-franz-black border-franz-border text-gray-200 group-hover:bg-franz-orange group-hover:text-black group-hover:border-franz-orange'
                      }`}
                    >
                      {isSelected ? 'No Simulador' : 'Negociar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {displayedAssets.length < filteredAssets.length && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 24)}
              className="px-8 py-3.5 rounded-xl bg-franz-card border border-franz-border hover:border-franz-green text-sm font-bold text-white transition-all cursor-pointer"
            >
              Carregar Mais Ativos
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

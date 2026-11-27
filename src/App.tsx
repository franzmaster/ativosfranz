import { useMemo, useState } from 'react';
import { BarChart3, TrendingUp, Users } from 'lucide-react';
import { AssetCatalog } from './components/AssetCatalog';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { MarketNewsFeed } from './components/MarketNewsFeed';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SimulatorTerminal } from './components/SimulatorTerminal';
import {
  chgInfo,
  curOf,
  formatPrice,
  TICKER_SYMS,
} from './data/assets';
import { useLiveMarketData } from './hooks/useLiveMarketData';

const FAQ_ITEMS = [
  {
    q: 'A conta Demo de $10.000 é realmente gratuita?',
    a: 'Sim! Você recebe $10.000 em saldo virtual para praticar em condições reais de mercado, sem risco financeiro e podendo recarregar o saldo demo quando desejar.',
  },
  {
    q: 'Quais são os ativos disponíveis na Ativos Franz?',
    a: 'Disponibilizamos 113 ativos divididos em 5 categorias: Ações (EUA e B3 como Apple, Tesla, Petrobras, Vale), Criptomoedas (Bitcoin, Ethereum, Solana), Pares de Forex, Commodities (Ouro, Petróleo, Café) e Índices Mundiais (S&P 500, Ibovespa, NASDAQ).',
  },
  {
    q: 'Qual o valor mínimo para começar na conta real?',
    a: 'O depósito mínimo é de apenas $10 (ou equivalente em Reais via PIX) e você pode abrir operações individuais a partir de $1, com 0% de comissão de corretagem.',
  },
];

const PLATFORMS = [
  { name: 'Web Trader', desc: 'Todos os Navegadores', accent: 'text-franz-orange' },
  { name: 'Android App', desc: 'Instalação via PWA', accent: 'text-white' },
  { name: 'iOS App', desc: 'Safari · Tela de Início', accent: 'text-white' },
  { name: 'Windows', desc: 'App PWA Desktop', accent: 'text-white' },
  { name: 'macOS', desc: 'Chrome / Edge / Safari', accent: 'text-white' },
];

export default function App() {
  const { assets, loadCryptoHistory } = useLiveMarketData();
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTC/USD');
  const [modalMode, setModalMode] = useState<AuthModalMode>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.sym === selectedSymbol) || assets[0],
    [assets, selectedSymbol],
  );

  const tickerAssets = useMemo(() => {
    const map = new Map(assets.map((a) => [a.sym, a]));
    return TICKER_SYMS.map((sym) => map.get(sym)).filter(
      (item): item is NonNullable<typeof item> => Boolean(item),
    );
  }, [assets]);

  const handleSelectAssetForSim = (sym: string) => {
    setSelectedSymbol(sym);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-franz-black text-[#F8FAFC]">
      {/* NAVBAR */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-franz-black/85 backdrop-blur-xl border-b border-franz-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-8 h-16 md:h-20">
            <a
              href="#"
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-franz-orange to-orange-700 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <TrendingUp className="w-5 h-5 text-black stroke-[2.5]" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                ATIVOS <span className="text-franz-orange">FRANZ</span>
              </span>
            </a>

            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-gray-300">
              <a
                href="#ativos"
                className="hover:text-franz-orange transition-colors whitespace-nowrap shrink-0"
              >
                Ativos
              </a>
              <a
                href="#noticias"
                className="hover:text-franz-orange transition-colors whitespace-nowrap shrink-0"
              >
                Notícias
              </a>
              <a
                href="#como-funciona"
                className="hover:text-franz-orange transition-colors whitespace-nowrap shrink-0"
              >
                Como Funciona
              </a>
              <a
                href="#plataformas"
                className="hover:text-franz-orange transition-colors whitespace-nowrap shrink-0"
              >
                Apps
              </a>
              <a
                href="#faq"
                className="hover:text-franz-orange transition-colors whitespace-nowrap shrink-0"
              >
                FAQ
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setModalMode('real')}
                className="px-5 py-2.5 rounded-lg text-sm font-bold text-black bg-franz-orange hover:bg-franz-orangeHover glow-orange transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Começar Agora
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* TICKER BAR */}
      <div className="pt-16 md:pt-20 bg-franz-surface border-b border-franz-border overflow-hidden">
        <div className="py-2.5 flex whitespace-nowrap animate-marquee">
          {[...tickerAssets, ...tickerAssets].map((a, idx) => {
            const info = chgInfo(a);
            return (
              <div
                key={`${a.sym}-${idx}`}
                className="inline-flex items-center gap-2.5 px-5 border-r border-franz-border text-xs font-mono tabular-nums"
              >
                <span className="font-bold text-white">{a.sym}</span>
                <span className="text-gray-400">
                  {curOf(a)}
                  {formatPrice(a.price)}
                </span>
                <span className={`${info.c} font-bold`}>{info.t}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* HERO SECTION + SIMULATOR */}
      <section className="relative pt-14 pb-16 lg:pt-24 lg:pb-24 overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 h-[560px] pointer-events-none"
          style={{
            background:
              'radial-gradient(55% 60% at 50% 0%,rgba(255,107,0,.18),transparent 72%)',
          }}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <h1
            className="hero-rise text-[2.5rem] sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.035em] leading-[1.06] text-white max-w-4xl mx-auto"
            style={{ textWrap: 'balance' }}
          >
            Investir nos mercados globais ficou mais rápido.
            <span className="block text-gray-500 mt-1">
              Do depósito à ordem, em segundos.
            </span>
          </h1>

          <p className="hero-rise hero-rise-2 mt-6 text-lg sm:text-2xl leading-snug tracking-tight text-gray-400 max-w-2xl mx-auto">
            Negocie ações, criptomoedas, forex, commodities e índices com
            retorno de até <strong className="text-white font-semibold">95%</strong>{' '}
            e zero de corretagem.
          </p>

          <div className="hero-rise hero-rise-3 mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => setModalMode('demo')}
              className="inline-flex items-center justify-center min-h-[52px] px-8 rounded-full text-lg font-semibold text-black bg-franz-orange hover:bg-franz-orangeHover active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              Testar demo com $10.000
            </button>
            <PWAInstallButton variant="secondary" />
            <button
              type="button"
              onClick={() => setModalMode('real')}
              className="text-lg text-franz-orange hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Criar conta real ›
            </button>
          </div>

          <div className="hero-rise hero-rise-4 mt-14 max-w-4xl mx-auto text-left">
            <SimulatorTerminal
              asset={selectedAsset}
              loadCryptoHistory={loadCryptoHistory}
            />
          </div>

          <div className="hero-rise hero-rise-5 mt-10">
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2 text-[15px] text-gray-400">
              <span>
                Depósito via PIX a partir de{' '}
                <b className="text-white font-semibold">$10</b>
              </span>
              <span>
                <b className="text-white font-semibold">0%</b> de comissão de
                execução
              </span>
              <span>
                Suporte em português{' '}
                <b className="text-white font-semibold">24/7</b>
              </span>
            </div>
            <p className="mt-5 text-xs text-gray-500 max-w-xl mx-auto leading-snug">
              Negociar ativos financeiros envolve risco e pode não ser adequado
              a todos os investidores. Pratique na conta demo antes de usar
              dinheiro real.
            </p>
          </div>
        </div>
      </section>

      {/* KEY METRICS BAR */}
      <section className="bg-franz-surface border-y border-franz-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6 text-center">
            <div className="p-4 rounded-xl bg-franz-card/60 border border-franz-border">
              <div className="text-3xl font-extrabold font-mono tabular-nums text-franz-orange">
                113+
              </div>
              <div className="text-xs text-gray-400 mt-1">Ativos Globais</div>
            </div>
            <div className="p-4 rounded-xl bg-franz-card/60 border border-franz-border">
              <div className="text-3xl font-extrabold font-mono tabular-nums text-franz-green">
                $10
              </div>
              <div className="text-xs text-gray-400 mt-1">Depósito Mínimo</div>
            </div>
            <div className="p-4 rounded-xl bg-franz-card/60 border border-franz-border">
              <div className="text-3xl font-extrabold font-mono tabular-nums text-white">
                $1
              </div>
              <div className="text-xs text-gray-400 mt-1">Operação Mínima</div>
            </div>
            <div className="p-4 rounded-xl bg-franz-card/60 border border-franz-border">
              <div className="text-3xl font-extrabold font-mono tabular-nums text-franz-green">
                0%
              </div>
              <div className="text-xs text-gray-400 mt-1">Taxas e Comissões</div>
            </div>
            <div className="col-span-2 md:col-span-1 p-4 rounded-xl bg-franz-card/60 border border-franz-border">
              <div className="text-3xl font-extrabold font-mono tabular-nums text-franz-orange">
                24/7
              </div>
              <div className="text-xs text-gray-400 mt-1">Mercado & Suporte</div>
            </div>
          </div>
        </div>
      </section>

      {/* NOTÍCIAS DO MERCADO (GOOGLE SEARCH GROUNDING) */}
      <MarketNewsFeed selectedAsset={selectedAsset} />

      {/* CATÁLOGO INTERATIVO DE +100 ATIVOS */}
      <AssetCatalog
        assets={assets}
        selectedSymbol={selectedAsset.sym}
        onSelectAsset={handleSelectAssetForSim}
      />

      {/* COMO FUNCIONA */}
      <section
        id="como-funciona"
        className="py-20 bg-franz-surface border-y border-franz-border"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-mono font-bold tracking-wider text-franz-green">
              Simples e Rápido
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Como Funciona a Ativos Franz
            </h2>
            <p className="text-gray-400 mt-3">
              Comece a operar nos principais mercados financeiros do mundo em
              menos de 3 minutos.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="relative p-8 rounded-2xl bg-franz-card border border-franz-border hover:border-franz-orange/60 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-franz-orange/15 border border-franz-orange/30 text-franz-orange font-mono font-extrabold text-xl flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
                01
              </div>
              <h3 className="text-xl font-bold text-white mb-3">
                Deposite com Facilidade
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Abra sua conta real ou teste na Demo gratuita. Suportamos mais
                de 20 sistemas de pagamento, incluindo{' '}
                <strong className="text-gray-200">PIX instantâneo</strong>,
                cartões Visa/Mastercard e criptomoedas.
              </p>
            </div>

            <div className="relative p-8 rounded-2xl bg-franz-card border border-franz-border hover:border-franz-green/60 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-franz-green/15 border border-franz-green/30 text-franz-green font-mono font-extrabold text-xl flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
                02
              </div>
              <h3 className="text-xl font-bold text-white mb-3">
                Negocie +100 Ativos
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Escolha entre 113 ativos globais. Utilize{' '}
                <strong className="text-gray-200">Velas, Área, Heikin-Ashi e Barras</strong>,
                indicadores EMA 9 e Bollinger e configure o timer de expiração.
              </p>
            </div>

            <div className="relative p-8 rounded-2xl bg-franz-card border border-franz-border hover:border-franz-orange/60 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-franz-orange/15 border border-franz-orange/30 text-franz-orange font-mono font-extrabold text-xl flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
                03
              </div>
              <h3 className="text-xl font-bold text-white mb-3">
                Saque Sem Burocracia
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Solicite seus lucros a qualquer momento diretamente para sua
                conta bancária via PIX ou carteira digital com{' '}
                <strong className="text-gray-200">0% de taxa de saque</strong> e
                criptografia bancária.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SOCIAL TRADING & ANÁLISE PROFISSIONAL */}
      <section id="recursos" className="py-20 bg-franz-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <span className="text-xs font-mono font-bold tracking-wider text-franz-orange">
                Tecnologia & Comunidade
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
                Social Trading & Análise Profissional
              </h2>
              <p className="text-gray-400 leading-relaxed">
                Não opere sozinho. Na Ativos Franz você visualiza o sentimento
                do mercado em tempo real e acompanha as operações dos traders
                mais lucrativos da plataforma.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex gap-4 p-4 rounded-xl bg-franz-card border border-franz-border">
                  <div className="w-10 h-10 shrink-0 rounded-lg bg-franz-green/15 text-franz-green flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">
                      Copie os Melhores Traders
                    </h4>
                    <p className="text-xs text-gray-400 mt-1">
                      Veja o volume aberto, taxa de acerto e copie operações em
                      tempo real com um clique.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 p-4 rounded-xl bg-franz-card border border-franz-border">
                  <div className="w-10 h-10 shrink-0 rounded-lg bg-franz-orange/15 text-franz-orange flex items-center justify-center">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white">
                      25+ Indicadores e Linhas de Tendência
                    </h4>
                    <p className="text-xs text-gray-400 mt-1">
                      Ferramentas avançadas de desenho, velas Heikin-Ashi,
                      Barras e Área sem atraso nas cotações.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-franz-surface border border-franz-border rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 border-b border-franz-border mb-4">
                <h3 className="font-bold text-white text-sm">
                  Top Traders Online (Social Trading)
                </h3>
                <span className="text-xs font-mono text-gray-400">
                  Últimas 24h
                </span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    init: 'LF',
                    badgeClass: 'bg-franz-orange text-black',
                    name: 'Lucas_FranzPro',
                    meta: 'Operando: BTC/USD · 89% Winrate',
                    profit: '+$4,820.00',
                  },
                  {
                    init: 'MC',
                    badgeClass: 'bg-franz-green text-black',
                    name: 'Marina_Capital',
                    meta: 'Operando: NVDA & AAPL · 84% Winrate',
                    profit: '+$3,190.50',
                  },
                  {
                    init: 'RS',
                    badgeClass: 'bg-gray-700 text-white',
                    name: 'Rafael_Scalp',
                    meta: 'Operando: EUR/USD & Ouro · 81% Winrate',
                    profit: '+$2,415.00',
                  },
                ].map((trader) => (
                  <div
                    key={trader.name}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-franz-card border border-franz-border"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full font-extrabold flex items-center justify-center text-xs ${trader.badgeClass}`}
                      >
                        {trader.init}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">
                          {trader.name}
                        </div>
                        <div className="text-[11px] font-mono text-gray-400">
                          {trader.meta}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono tabular-nums font-bold text-franz-green">
                        {trader.profit}
                      </div>
                      <button
                        type="button"
                        onClick={() => setModalMode('demo')}
                        className="text-[11px] text-franz-orange hover:underline font-bold cursor-pointer"
                      >
                        Copiar Trader
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-franz-border">
                <div className="flex justify-between text-xs font-mono tabular-nums mb-2">
                  <span className="text-franz-green font-bold">
                    74% Compradores (Alta)
                  </span>
                  <span className="text-franz-orange font-bold">
                    26% Vendedores (Baixa)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-franz-orange/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-franz-green"
                    style={{ width: '74%' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MULTI-PLATAFORMA & INSTALAÇÃO PWA */}
      <section
        id="plataformas"
        className="py-16 bg-franz-surface border-y border-franz-border"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-mono font-bold tracking-wider text-franz-green">
            App Instalável no Navegador (PWA)
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 mb-3">
            Opere de Onde Estiver
          </h2>
          <p className="text-sm text-gray-400 max-w-xl mx-auto mb-8">
            Instale a Ativos Franz diretamente pelo navegador no seu celular ou
            computador para abrir o terminal como aplicativo dedicado.
          </p>

          <div className="mb-8 flex justify-center">
            <PWAInstallButton variant="primary" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {PLATFORMS.map((p, idx) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setModalMode('demo')}
                className={`p-5 rounded-xl bg-franz-card border border-franz-border hover:border-franz-orange transition-all cursor-pointer text-center ${
                  idx === PLATFORMS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <div className={`font-bold text-sm ${p.accent}`}>{p.name}</div>
                <div className="text-xs text-gray-400 mt-1">{p.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 bg-franz-black">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-mono font-bold tracking-wider text-franz-orange">
              Dúvidas Frequentes
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-2">
              Perguntas & Respostas
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="bg-franz-card border border-franz-border rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-white text-sm sm:text-base cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-franz-orange text-xl font-mono shrink-0">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-sm text-gray-400 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA BANNER */}
      <section className="py-16 bg-gradient-to-r from-franz-orange/20 via-franz-surface to-franz-green/20 border-t border-franz-border">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            Pronto para operar os +100 ativos da Ativos Franz?
          </h2>
          <p className="text-gray-300">
            Abra sua conta em segundos e acesse o terminal profissional Dark
            Mode.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              type="button"
              onClick={() => setModalMode('demo')}
              className="px-8 py-4 rounded-xl bg-franz-green hover:bg-franz-greenDark text-black font-extrabold text-base glow-green transition-all cursor-pointer whitespace-nowrap"
            >
              Abrir Conta Demo ($10.000)
            </button>
            <button
              type="button"
              onClick={() => setModalMode('real')}
              className="px-8 py-4 rounded-xl bg-franz-orange hover:bg-franz-orangeHover text-black font-extrabold text-base glow-orange transition-all cursor-pointer whitespace-nowrap"
            >
              Criar Conta Real
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-franz-black border-t border-franz-border py-12 text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-white">
                ATIVOS <span className="text-franz-orange">FRANZ</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-6 text-gray-400">
              <a href="#ativos" className="hover:text-white">
                Lista de Ativos
              </a>
              <a href="#noticias" className="hover:text-white">
                Notícias
              </a>
              <a href="#como-funciona" className="hover:text-white">
                Pagamentos
              </a>
              <a href="#plataformas" className="hover:text-white">
                Instalar App
              </a>
              <a href="#faq" className="hover:text-white">
                Termos & Privacidade
              </a>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-franz-surface border border-franz-border leading-relaxed">
            <strong className="text-gray-300">Aviso de Risco:</strong> Negociar
            e investir em ativos financeiros envolve um nível significativo de
            risco e pode não ser adequado para todos os investidores. Antes de
            operar com fundos reais, considere cuidadosamente seus objetivos de
            investimento, nível de experiência e apetite ao risco. Nunca invista
            capital que você não pode perder. Utilize a Conta Demo gratuita da
            Ativos Franz para testar suas estratégias sem riscos.
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2 border-t border-franz-border/60">
            <span>© 2026 Ativos Franz. Todos os direitos reservados.</span>
          </div>
        </div>
      </footer>

      <AuthModal mode={modalMode} onClose={() => setModalMode(null)} />
      <OfflineIndicator />
    </div>
  );
}

export type AssetCategory = 'Ações' | 'Cripto' | 'Forex' | 'Commodities' | 'Índices';

export interface AssetItem {
  sym: string;
  name: string;
  cat: AssetCategory;
  price: number;
  change: number | null;
  payout: number;
  src?: string;
  tag?: string;
  ttl?: number;
  stamp?: number;
}

export const TICKER_SYMS = [
  'BTC/USD',
  'ETH/USD',
  'SOL/USD',
  'BNB/USD',
  'XRP/USD',
  'DOGE/USD',
  'ADA/USD',
  'AVAX/USD',
  'LINK/USD',
  'USD/BRL',
  'EUR/USD',
  'GBP/USD',
  'EUR/BRL',
  'USD/JPY',
];

export const INITIAL_ASSETS: AssetItem[] = [
  // AÇÕES (36)
  { sym: 'AAPL', name: 'Apple Inc.', cat: 'Ações', price: 229.4, change: 1.45, payout: 92 },
  { sym: 'TSLA', name: 'Tesla Inc.', cat: 'Ações', price: 342.1, change: 3.2, payout: 91 },
  { sym: 'NVDA', name: 'NVIDIA Corp.', cat: 'Ações', price: 146.85, change: 2.78, payout: 94 },
  { sym: 'MSFT', name: 'Microsoft', cat: 'Ações', price: 422.3, change: 0.65, payout: 90 },
  { sym: 'AMZN', name: 'Amazon.com', cat: 'Ações', price: 208.15, change: 1.12, payout: 91 },
  { sym: 'GOOGL', name: 'Alphabet (Google)', cat: 'Ações', price: 176.4, change: -0.45, payout: 89 },
  { sym: 'META', name: 'Meta Platforms', cat: 'Ações', price: 579.2, change: 1.88, payout: 92 },
  { sym: 'NFLX', name: 'Netflix', cat: 'Ações', price: 882.5, change: 0.94, payout: 90 },
  { sym: 'MCD', name: "McDonald's", cat: 'Ações', price: 294.1, change: -0.22, payout: 87 },
  { sym: 'KO', name: 'Coca-Cola', cat: 'Ações', price: 64.3, change: 0.31, payout: 86 },
  { sym: 'DIS', name: 'Walt Disney', cat: 'Ações', price: 114.7, change: 1.05, payout: 88 },
  { sym: 'NKE', name: 'Nike Inc.', cat: 'Ações', price: 76.9, change: -1.15, payout: 86 },
  { sym: 'AMD', name: 'AMD Semiconductors', cat: 'Ações', price: 141.2, change: 2.1, payout: 91 },
  { sym: 'INTC', name: 'Intel Corp.', cat: 'Ações', price: 24.55, change: -0.8, payout: 85 },
  { sym: 'PYPL', name: 'PayPal Holdings', cat: 'Ações', price: 85.4, change: 1.6, payout: 88 },
  { sym: 'UBER', name: 'Uber Technologies', cat: 'Ações', price: 72.3, change: 0.75, payout: 87 },
  { sym: 'ABNB', name: 'Airbnb Inc.', cat: 'Ações', price: 135.8, change: -0.35, payout: 87 },
  { sym: 'SPOT', name: 'Spotify Tech', cat: 'Ações', price: 468.9, change: 2.45, payout: 89 },
  { sym: 'BABA', name: 'Alibaba Group', cat: 'Ações', price: 88.2, change: -1.4, payout: 88 },
  { sym: 'V', name: 'Visa Inc.', cat: 'Ações', price: 309.6, change: 0.52, payout: 89 },
  { sym: 'MA', name: 'Mastercard', cat: 'Ações', price: 521.4, change: 0.68, payout: 89 },
  { sym: 'JPM', name: 'JPMorgan Chase', cat: 'Ações', price: 243.15, change: 0.9, payout: 88 },
  { sym: 'WMT', name: 'Walmart Inc.', cat: 'Ações', price: 89.75, change: 0.4, payout: 86 },
  { sym: 'BA', name: 'Boeing Co.', cat: 'Ações', price: 152.3, change: -1.9, payout: 87 },
  { sym: 'IBM', name: 'IBM Corp.', cat: 'Ações', price: 221.6, change: 0.25, payout: 85 },
  { sym: 'ORCL', name: 'Oracle Corp.', cat: 'Ações', price: 189.4, change: 1.35, payout: 89 },
  { sym: 'CRM', name: 'Salesforce', cat: 'Ações', price: 332.8, change: 0.88, payout: 88 },
  { sym: 'ADBE', name: 'Adobe Inc.', cat: 'Ações', price: 512.1, change: -0.6, payout: 88 },
  { sym: 'QCOM', name: 'Qualcomm', cat: 'Ações', price: 161.9, change: 1.18, payout: 87 },
  { sym: 'SBUX', name: 'Starbucks', cat: 'Ações', price: 99.45, change: 0.42, payout: 85 },
  { sym: 'PETR4', name: 'Petrobras PN (B3)', cat: 'Ações', price: 38.42, change: 1.85, payout: 91 },
  { sym: 'VALE3', name: 'Vale S.A. (B3)', cat: 'Ações', price: 59.18, change: -0.55, payout: 90 },
  { sym: 'ITUB4', name: 'Itaú Unibanco (B3)', cat: 'Ações', price: 34.9, change: 0.72, payout: 89 },
  { sym: 'BBDC4', name: 'Bradesco PN (B3)', cat: 'Ações', price: 13.85, change: 0.45, payout: 87 },
  { sym: 'WEGE3', name: 'WEG S.A. (B3)', cat: 'Ações', price: 54.6, change: 1.3, payout: 89 },
  { sym: 'HAPV3', name: 'Hapvida (B3)', cat: 'Ações', price: 6.52, change: -3.12, payout: 88 },

  // CRIPTOMOEDAS (25)
  { sym: 'BTC/USD', name: 'Bitcoin', cat: 'Cripto', price: 94280.4, change: 3.85, payout: 95 },
  { sym: 'ETH/USD', name: 'Ethereum', cat: 'Cripto', price: 3390.2, change: 2.4, payout: 94 },
  { sym: 'SOL/USD', name: 'Solana', cat: 'Cripto', price: 238.5, change: 5.15, payout: 93 },
  { sym: 'BNB/USD', name: 'Binance Coin', cat: 'Cripto', price: 642.1, change: 1.2, payout: 91 },
  { sym: 'XRP/USD', name: 'Ripple (XRP)', cat: 'Cripto', price: 1.48, change: 4.6, payout: 92 },
  { sym: 'ADA/USD', name: 'Cardano', cat: 'Cripto', price: 0.98, change: 2.9, payout: 90 },
  { sym: 'AVAX/USD', name: 'Avalanche', cat: 'Cripto', price: 41.3, change: 3.1, payout: 90 },
  { sym: 'DOGE/USD', name: 'Dogecoin', cat: 'Cripto', price: 0.41, change: -1.75, payout: 91 },
  { sym: 'DOT/USD', name: 'Polkadot', cat: 'Cripto', price: 8.45, change: 1.85, payout: 89 },
  { sym: 'LINK/USD', name: 'Chainlink', cat: 'Cripto', price: 18.2, change: 4.05, payout: 91 },
  { sym: 'POL/USD', name: 'Polygon', cat: 'Cripto', price: 0.56, change: -0.9, payout: 88 },
  { sym: 'LTC/USD', name: 'Litecoin', cat: 'Cripto', price: 96.4, change: 1.4, payout: 89 },
  { sym: 'UNI/USD', name: 'Uniswap', cat: 'Cripto', price: 11.8, change: 2.15, payout: 88 },
  { sym: 'ATOM/USD', name: 'Cosmos', cat: 'Cripto', price: 7.95, change: -0.65, payout: 87 },
  { sym: 'NEAR/USD', name: 'Near Protocol', cat: 'Cripto', price: 6.42, change: 3.45, payout: 89 },
  { sym: 'APT/USD', name: 'Aptos', cat: 'Cripto', price: 12.15, change: 1.95, payout: 88 },
  { sym: 'ARB/USD', name: 'Arbitrum', cat: 'Cripto', price: 0.92, change: -1.1, payout: 87 },
  { sym: 'OP/USD', name: 'Optimism', cat: 'Cripto', price: 2.18, change: 2.3, payout: 88 },
  { sym: 'SUI/USD', name: 'Sui Network', cat: 'Cripto', price: 3.65, change: 6.2, payout: 92 },
  { sym: 'TON/USD', name: 'Toncoin', cat: 'Cripto', price: 6.1, change: 1.15, payout: 90 },
  { sym: 'SHIB/USD', name: 'Shiba Inu', cat: 'Cripto', price: 0.000026, change: -2.1, payout: 89 },
  { sym: 'BCH/USD', name: 'Bitcoin Cash', cat: 'Cripto', price: 495.3, change: 0.85, payout: 88 },
  { sym: 'XLM/USD', name: 'Stellar Lumens', cat: 'Cripto', price: 0.44, change: 3.7, payout: 89 },
  { sym: 'FIL/USD', name: 'Filecoin', cat: 'Cripto', price: 5.85, change: 1.1, payout: 87 },
  { sym: 'AAVE/USD', name: 'Aave Protocol', cat: 'Cripto', price: 198.4, change: 2.8, payout: 89 },

  // FOREX (24)
  { sym: 'EUR/USD', name: 'Euro / Dólar EUA', cat: 'Forex', price: 1.0542, change: 0.24, payout: 93 },
  { sym: 'GBP/USD', name: 'Libra / Dólar EUA', cat: 'Forex', price: 1.2618, change: 0.18, payout: 92 },
  { sym: 'USD/JPY', name: 'Dólar / Iene Japonês', cat: 'Forex', price: 154.32, change: -0.35, payout: 92 },
  { sym: 'USD/BRL', name: 'Dólar / Real Brasileiro', cat: 'Forex', price: 5.784, change: -0.42, payout: 91 },
  { sym: 'EUR/BRL', name: 'Euro / Real Brasileiro', cat: 'Forex', price: 6.0975, change: -0.18, payout: 90 },
  { sym: 'USD/CHF', name: 'Dólar / Franco Suíço', cat: 'Forex', price: 0.8875, change: 0.12, payout: 90 },
  { sym: 'AUD/USD', name: 'Dólar Australiano / USD', cat: 'Forex', price: 0.651, change: 0.31, payout: 90 },
  { sym: 'USD/CAD', name: 'Dólar EUA / Canadense', cat: 'Forex', price: 1.3985, change: -0.15, payout: 90 },
  { sym: 'NZD/USD', name: 'Dólar Neozelandês / USD', cat: 'Forex', price: 0.5862, change: 0.2, payout: 89 },
  { sym: 'EUR/GBP', name: 'Euro / Libra Esterlina', cat: 'Forex', price: 0.8355, change: 0.08, payout: 90 },
  { sym: 'EUR/JPY', name: 'Euro / Iene Japonês', cat: 'Forex', price: 162.68, change: -0.22, payout: 91 },
  { sym: 'GBP/JPY', name: 'Libra / Iene Japonês', cat: 'Forex', price: 194.7, change: -0.4, payout: 91 },
  { sym: 'AUD/JPY', name: 'Dólar Aus / Iene', cat: 'Forex', price: 100.46, change: 0.15, payout: 88 },
  { sym: 'EUR/AUD', name: 'Euro / Dólar Aus', cat: 'Forex', price: 1.6192, change: -0.1, payout: 88 },
  { sym: 'EUR/CHF', name: 'Euro / Franco Suíço', cat: 'Forex', price: 0.9356, change: 0.05, payout: 88 },
  { sym: 'GBP/CHF', name: 'Libra / Franco Suíço', cat: 'Forex', price: 1.1198, change: 0.14, payout: 88 },
  { sym: 'CAD/JPY', name: 'Dólar Can / Iene', cat: 'Forex', price: 110.34, change: -0.19, payout: 87 },
  { sym: 'CHF/JPY', name: 'Franco Suíço / Iene', cat: 'Forex', price: 173.88, change: -0.28, payout: 87 },
  { sym: 'USD/MXN', name: 'Dólar / Peso Mexicano', cat: 'Forex', price: 20.34, change: 0.55, payout: 88 },
  { sym: 'USD/ZAR', name: 'Dólar / Rand Sul-Africano', cat: 'Forex', price: 18.12, change: -0.32, payout: 86 },
  { sym: 'USD/TRY', name: 'Dólar / Lira Turca', cat: 'Forex', price: 34.58, change: 0.18, payout: 85 },
  { sym: 'USD/CNH', name: 'Dólar / Yuan Chinês', cat: 'Forex', price: 7.245, change: 0.09, payout: 88 },
  { sym: 'USD/SGD', name: 'Dólar / Dólar Singapura', cat: 'Forex', price: 1.341, change: -0.06, payout: 87 },
  { sym: 'EUR/CAD', name: 'Euro / Dólar Canadense', cat: 'Forex', price: 1.4743, change: 0.11, payout: 88 },

  // COMMODITIES (14)
  { sym: 'XAU/USD', name: 'Ouro (Gold Spot)', cat: 'Commodities', price: 2684.5, change: 1.15, payout: 93 },
  { sym: 'XAG/USD', name: 'Prata (Silver Spot)', cat: 'Commodities', price: 31.25, change: 1.65, payout: 91 },
  { sym: 'WTI', name: 'Petróleo Bruto WTI', cat: 'Commodities', price: 70.4, change: -0.85, payout: 90 },
  { sym: 'BRENT', name: 'Petróleo Brent', cat: 'Commodities', price: 74.15, change: -0.72, payout: 90 },
  { sym: 'NGAS', name: 'Gás Natural', cat: 'Commodities', price: 3.12, change: 2.9, payout: 89 },
  { sym: 'COPPER', name: 'Cobre (Copper)', cat: 'Commodities', price: 4.18, change: 0.45, payout: 87 },
  { sym: 'XPT/USD', name: 'Platina', cat: 'Commodities', price: 968.0, change: 0.62, payout: 86 },
  { sym: 'XPD/USD', name: 'Paládio', cat: 'Commodities', price: 1012.4, change: -1.1, payout: 86 },
  { sym: 'CORN', name: 'Milho (Corn)', cat: 'Commodities', price: 428.5, change: 0.35, payout: 85 },
  { sym: 'WHEAT', name: 'Trigo (Wheat)', cat: 'Commodities', price: 546.25, change: -0.5, payout: 85 },
  { sym: 'SOY', name: 'Soja (Soybeans)', cat: 'Commodities', price: 988.75, change: 0.82, payout: 86 },
  { sym: 'COFFEE', name: 'Café Arábica', cat: 'Commodities', price: 298.4, change: 2.1, payout: 88 },
  { sym: 'SUGAR', name: 'Açúcar Nº 11', cat: 'Commodities', price: 21.65, change: -0.4, payout: 85 },
  { sym: 'COCOA', name: 'Cacau (Cocoa)', cat: 'Commodities', price: 8940.0, change: 1.95, payout: 87 },

  // ÍNDICES (14)
  { sym: 'SPX500', name: 'S&P 500 (EUA)', cat: 'Índices', price: 5985.2, change: 0.78, payout: 92 },
  { sym: 'NAS100', name: 'NASDAQ 100 Tech', cat: 'Índices', price: 20890.5, change: 1.25, payout: 93 },
  { sym: 'US30', name: 'Dow Jones 30', cat: 'Índices', price: 44120.8, change: 0.52, payout: 91 },
  { sym: 'IBOV', name: 'Ibovespa (Brasil)', cat: 'Índices', price: 128450.0, change: 0.95, payout: 91 },
  { sym: 'GER40', name: 'DAX 40 (Alemanha)', cat: 'Índices', price: 19340.1, change: 0.44, payout: 90 },
  { sym: 'UK100', name: 'FTSE 100 (Londres)', cat: 'Índices', price: 8190.4, change: -0.18, payout: 89 },
  { sym: 'FRA40', name: 'CAC 40 (França)', cat: 'Índices', price: 7315.6, change: 0.3, payout: 89 },
  { sym: 'JP225', name: 'Nikkei 225 (Japão)', cat: 'Índices', price: 38620.0, change: -0.45, payout: 90 },
  { sym: 'HK50', name: 'Hang Seng (Hong Kong)', cat: 'Índices', price: 19680.25, change: 1.1, payout: 89 },
  { sym: 'US2000', name: 'Russell 2000', cat: 'Índices', price: 2385.4, change: 0.88, payout: 88 },
  { sym: 'EU50', name: 'Euro Stoxx 50', cat: 'Índices', price: 4820.75, change: 0.25, payout: 89 },
  { sym: 'AUS200', name: 'ASX 200 (Austrália)', cat: 'Índices', price: 8340.9, change: 0.41, payout: 88 },
  { sym: 'CN50', name: 'FTSE China A50', cat: 'Índices', price: 13410.5, change: -0.62, payout: 87 },
  { sym: 'VIX', name: 'Índice de Volatilidade', cat: 'Índices', price: 15.24, change: -2.4, payout: 88 },
];

export const isB3 = (a: AssetItem) => a.cat === 'Ações' && /\(B3\)/.test(a.name);

export const curOf = (a: AssetItem) =>
  isB3(a) ? 'R$ ' : a.cat === 'Forex' || a.cat === 'Índices' ? '' : '$';

export const isFresh = (a: AssetItem, now = Date.now()) =>
  !!(a.src && a.stamp && now - a.stamp < (a.ttl || 0));

export function formatPrice(val: number): string {
  if (val < 0.001) return val.toFixed(8);
  if (val < 0.01) return val.toFixed(6);
  if (val < 10) return val.toFixed(4);
  return val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function chgInfo(a: AssetItem): { t: string; c: string } {
  if (a.change == null || !Number.isFinite(a.change)) {
    return { t: '—', c: 'text-gray-400' };
  }
  const up = a.change >= 0;
  return {
    t: (up ? '▲ +' : '▼ ') + a.change.toFixed(2) + '%',
    c: up ? 'text-franz-green' : 'text-franz-orange',
  };
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m}m` : `${m}m ${s.toString().padStart(2, '0')}s`;
}

export function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

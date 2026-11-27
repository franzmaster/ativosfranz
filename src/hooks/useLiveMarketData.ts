import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetItem, INITIAL_ASSETS } from '../data/assets';

export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export function useLiveMarketData() {
  const [assets, setAssets] = useState<AssetItem[]>(() =>
    INITIAL_ASSETS.map((a) => {
      if (a.cat === 'Cripto') {
        return { ...a, src: 'Binance', tag: 'AO VIVO', ttl: 20000 };
      }
      if (a.cat === 'Forex') {
        return { ...a, src: 'Taxa do dia', tag: 'TAXA DO DIA', ttl: 2 * 3600e3 };
      }
      return { ...a };
    }),
  );

  const assetsRef = useRef<AssetItem[]>(assets);
  assetsRef.current = assets;

  const lastWsRef = useRef<number>(0);

  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let wsTry = 0;

    const cryptoByBinSymbol: Record<string, string> = {};
    INITIAL_ASSETS.forEach((a) => {
      if (a.cat === 'Cripto') {
        cryptoByBinSymbol[a.sym.split('/')[0] + 'USDT'] = a.sym;
      }
    });

    const applyUpdates = (
      updater: (item: AssetItem) => AssetItem | null,
    ) => {
      setAssets((prev) => {
        let changed = false;
        const next = prev.map((item) => {
          const updated = updater(item);
          if (updated) {
            changed = true;
            return updated;
          }
          return item;
        });
        return changed ? next : prev;
      });
    };

    const connectBinance = () => {
      if (disposed) return;
      const streams = Object.keys(cryptoByBinSymbol)
        .map((k) => k.toLowerCase() + '@miniTicker')
        .join('/');
      try {
        ws = new WebSocket(
          'wss://stream.binance.com:9443/stream?streams=' + streams,
        );
      } catch {
        return;
      }

      ws.onopen = () => {
        wsTry = 0;
      };

      ws.onmessage = (m) => {
        try {
          const parsed = JSON.parse(m.data);
          const d = parsed?.data;
          if (!d || !d.s) return;
          const sym = cryptoByBinSymbol[d.s];
          const c = Number(d.c);
          const o = Number(d.o);
          if (!sym || !Number.isFinite(c)) return;
          const now = Date.now();
          lastWsRef.current = now;
          applyUpdates((item) =>
            item.sym === sym
              ? {
                  ...item,
                  price: c,
                  change: o ? ((c - o) / o) * 100 : item.change,
                  stamp: now,
                }
              : null,
          );
        } catch {
          // ignore malformed ticker frame
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        const delay = Math.min(15000, 1000 * 2 ** wsTry++);
        reconnectTimer = window.setTimeout(connectBinance, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    const fetchBinanceSnapshot = async () => {
      try {
        const symbols = Object.keys(cryptoByBinSymbol);
        const r = await fetch(
          'https://data-api.binance.vision/api/v3/ticker/24hr?symbols=' +
            encodeURIComponent(JSON.stringify(symbols)),
        );
        const arr = await r.json();
        if (!Array.isArray(arr) || disposed) return;
        const now = Date.now();
        const updates = new Map<string, { price: number; change: number }>();
        arr.forEach((d: { symbol: string; lastPrice: string; priceChangePercent: string }) => {
          const sym = cryptoByBinSymbol[d.symbol];
          if (sym) {
            updates.set(sym, {
              price: Number(d.lastPrice),
              change: Number(d.priceChangePercent),
            });
          }
        });
        applyUpdates((item) => {
          const u = updates.get(item.sym);
          if (!u || !Number.isFinite(u.price)) return null;
          return { ...item, price: u.price, change: u.change, stamp: now };
        });
      } catch {
        // silent fallback to initial reference price
      }
    };

    const fetchForex = async () => {
      try {
        const r = await fetch('https://open.er-api.com/v6/latest/USD');
        const j = await r.json();
        if (j?.result !== 'success' || disposed) return;
        const rates = { ...j.rates, CNH: j.rates.CNY };
        const now = Date.now();
        applyUpdates((item) => {
          if (item.cat !== 'Forex') return null;
          const [b, q] = item.sym.split('/');
          if (rates[b] && rates[q]) {
            return {
              ...item,
              price: rates[q] / rates[b],
              change: null,
              stamp: now,
            };
          }
          return null;
        });
      } catch {
        // silent fallback
      }
    };

    connectBinance();
    fetchBinanceSnapshot();
    fetchForex();

    const snapshotInterval = window.setInterval(() => {
      if (Date.now() - lastWsRef.current > 8000) {
        fetchBinanceSnapshot();
      }
    }, 5000);

    const forexInterval = window.setInterval(fetchForex, 30 * 60e3);

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      window.clearInterval(snapshotInterval);
      window.clearInterval(forexInterval);
      ws?.close();
    };
  }, []);

  const loadCryptoHistory = useCallback(
    async (
      sym: string,
      interval: '1m' | '5m' | '15m' = '1m',
    ): Promise<CandlePoint[] | null> => {
      try {
        const binSym = sym.split('/')[0] + 'USDT';
        const r = await fetch(
          `https://data-api.binance.vision/api/v3/klines?symbol=${binSym}&interval=${interval}&limit=45`,
        );
        const k = await r.json();
        if (!Array.isArray(k) || !k.length) return null;
        return k.map(
          (x: [number, string, string, string, string]): CandlePoint => ({
            time: Number(x[0]),
            open: Number(x[1]),
            high: Number(x[2]),
            low: Number(x[3]),
            close: Number(x[4]),
          }),
        );
      } catch {
        return null;
      }
    },
    [],
  );

  return { assets, assetsRef, loadCryptoHistory };
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart2,
  CandlestickChart,
  Clock,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  AssetItem,
  curOf,
  formatCountdown,
  formatDuration,
  formatPrice,
  isFresh,
} from '../data/assets';
import { CandlePoint } from '../hooks/useLiveMarketData';

const TIMER_PRESETS = [20, 30, 45, 60] as const;
const MIN_CUSTOM_SEC = 5;
const MAX_CUSTOM_SEC = 3600;

type ChartType = 'candles' | 'area' | 'heikin' | 'bars';
type CandleInterval = 10 | 30 | 60 | 300;

const CHART_TYPES: {
  id: ChartType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'candles', label: 'Velas', icon: CandlestickChart },
  { id: 'area', label: 'Área', icon: TrendingUp },
  { id: 'heikin', label: 'Heikin-Ashi', icon: Activity },
  { id: 'bars', label: 'Barras', icon: BarChart2 },
];

const CANDLE_INTERVALS: { sec: CandleInterval; label: string }[] = [
  { sec: 10, label: '10s' },
  { sec: 30, label: '30s' },
  { sec: 60, label: '1m' },
  { sec: 300, label: '5m' },
];

interface ChartOptionsState {
  showEma: boolean;
  showBollinger: boolean;
  showPriceLine: boolean;
  showGrid: boolean;
}

interface ActiveTrade {
  id: string;
  sym: string;
  assetName: string;
  currencyPrefix: string;
  dir: 'UP' | 'DOWN';
  stake: number;
  payout: number;
  entryPrice: number;
  durationSec: number;
  startedAt: number;
  expiresAt: number;
}

interface TradeResultBanner {
  tone: 'win' | 'loss' | 'draw' | 'error';
  text: string;
}

interface SimulatorTerminalProps {
  asset: AssetItem;
  loadCryptoHistory: (
    sym: string,
    interval?: '1m' | '5m' | '15m',
  ) => Promise<CandlePoint[] | null>;
}

function buildInitialCandles(
  basePrice: number,
  intervalSec: number,
  count = 45,
): CandlePoint[] {
  const now = Date.now();
  const stepMs = intervalSec * 1000;
  const candles: CandlePoint[] = [];
  let prevClose = basePrice * (1 - (Math.random() - 0.5) * 0.01);

  for (let i = 0; i < count; i++) {
    const open = prevClose;
    const drift = (Math.random() - 0.49) * 0.0045;
    const close =
      i === count - 1 ? basePrice : Math.max(open * 0.5, open * (1 + drift));
    const wickUp = Math.abs(Math.random() * 0.0022 * open);
    const wickDown = Math.abs(Math.random() * 0.0022 * open);
    const high = Math.max(open, close) + wickUp;
    const low = Math.min(open, close) - wickDown;

    candles.push({
      time: now - (count - 1 - i) * stepMs,
      open,
      high,
      low,
      close,
    });
    prevClose = close;
  }

  return candles;
}

function toHeikinAshi(candles: CandlePoint[]): CandlePoint[] {
  const result: CandlePoint[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    const haOpen =
      i === 0
        ? (c.open + c.close) / 2
        : (result[i - 1].open + result[i - 1].close) / 2;
    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);
    result.push({
      time: c.time,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
    });
  }
  return result;
}

function computeEMA(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const ema: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    ema.push(values[i] * k + ema[i - 1] * (1 - k));
  }
  return ema;
}

function computeBollinger(
  values: number[],
  period = 20,
  mult = 2,
): { upper: (number | null)[]; lower: (number | null)[] } {
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      upper.push(null);
      lower.push(null);
      continue;
    }
    const slice = values.slice(i - period + 1, i + 1);
    const mean = slice.reduce((acc, v) => acc + v, 0) / period;
    const variance =
      slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / period;
    const std = Math.sqrt(variance);
    upper.push(mean + mult * std);
    lower.push(mean - mult * std);
  }
  return { upper, lower };
}

export const SimulatorTerminal: React.FC<SimulatorTerminalProps> = ({
  asset,
  loadCryptoHistory,
}) => {
  const [balance, setBalance] = useState<number>(10000);
  const [stake, setStake] = useState<number>(100);
  const [durationSec, setDurationSec] = useState<number>(30);
  const [customOpen, setCustomOpen] = useState<boolean>(false);
  const [customInput, setCustomInput] = useState<string>('90');
  const [customError, setCustomError] = useState<string>('');

  // Chart style & user-configurable options
  const [chartType, setChartType] = useState<ChartType>('candles');
  const [candleInterval, setCandleInterval] = useState<CandleInterval>(60);
  const [optionsOpen, setOptionsOpen] = useState<boolean>(false);
  const [chartOptions, setChartOptions] = useState<ChartOptionsState>({
    showEma: true,
    showBollinger: false,
    showPriceLine: true,
    showGrid: true,
  });

  const [candles, setCandles] = useState<CandlePoint[]>(() =>
    buildInitialCandles(asset.price, 60),
  );
  const [displayPrice, setDisplayPrice] = useState<number>(asset.price);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [activeTrades, setActiveTrades] = useState<ActiveTrade[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [resultBanner, setResultBanner] = useState<TradeResultBanner | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetRef = useRef<AssetItem>(asset);
  assetRef.current = asset;

  const candleIntervalRef = useRef<CandleInterval>(candleInterval);
  candleIntervalRef.current = candleInterval;

  const currentPriceRef = useRef<number>(asset.price);
  const activeTradesRef = useRef<ActiveTrade[]>(activeTrades);
  activeTradesRef.current = activeTrades;

  const isPresetSelected = (TIMER_PRESETS as readonly number[]).includes(durationSec);

  // Sync candles when selected asset or candle interval changes
  useEffect(() => {
    let cancelled = false;
    const initial = buildInitialCandles(asset.price, candleInterval);
    setCandles(initial);
    setDisplayPrice(asset.price);
    currentPriceRef.current = asset.price;

    if (asset.cat === 'Cripto') {
      const apiInterval = candleInterval === 300 ? '5m' : '1m';
      loadCryptoHistory(asset.sym, apiInterval).then((klines) => {
        if (!cancelled && klines && klines.length > 0) {
          setCandles(klines);
          const last = klines[klines.length - 1].close;
          setDisplayPrice(last);
          currentPriceRef.current = last;
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [asset.sym, asset.cat, candleInterval, loadCryptoHistory]);

  // Apply price update into current/new candle
  const pushPriceTick = useCallback((nextPrice: number, now: number) => {
    currentPriceRef.current = nextPrice;
    setDisplayPrice(nextPrice);
    setCandles((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const intervalMs = candleIntervalRef.current * 1000;

      if (now - last.time >= intervalMs) {
        const newCandle: CandlePoint = {
          time: now,
          open: last.close,
          high: Math.max(last.close, nextPrice),
          low: Math.min(last.close, nextPrice),
          close: nextPrice,
        };
        return [...prev.slice(1), newCandle];
      }

      const updatedLast: CandlePoint = {
        ...last,
        high: Math.max(last.high, nextPrice),
        low: Math.min(last.low, nextPrice),
        close: nextPrice,
      };
      return [...prev.slice(0, -1), updatedLast];
    });
  }, []);

  // 900ms market chart tick
  useEffect(() => {
    const interval = window.setInterval(() => {
      const a = assetRef.current;
      const now = Date.now();
      const prevPrice = currentPriceRef.current;
      let next: number;

      if (isFresh(a, now)) {
        next = a.price;
      } else if (a.src) {
        next = prevPrice;
      } else {
        next = prevPrice * (1 + (Math.random() - 0.49) * 0.0028);
      }
      pushPriceTick(next, now);
    }, 900);

    return () => window.clearInterval(interval);
  }, [pushPriceTick]);

  // Immediate update when live WebSocket price changes
  useEffect(() => {
    const now = Date.now();
    if (isFresh(asset, now)) {
      pushPriceTick(asset.price, now);
    }
  }, [asset, asset.price, pushPriceTick]);

  // Countdown & expiration resolution loop (100ms precision)
  useEffect(() => {
    if (activeTrades.length === 0) return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      const expired = activeTradesRef.current.filter((t) => now >= t.expiresAt);
      if (expired.length === 0) return;

      const expiredIds = new Set(expired.map((t) => t.id));
      setActiveTrades((prev) => prev.filter((t) => !expiredIds.has(t.id)));

      expired.forEach((trade) => {
        const liveAsset = assetRef.current;
        const exitPrice =
          liveAsset.sym === trade.sym && isFresh(liveAsset, now)
            ? liveAsset.price
            : currentPriceRef.current;

        const label = trade.dir === 'UP' ? 'COMPRA' : 'VENDA';
        if (exitPrice === trade.entryPrice) {
          setBalance((b) => b + trade.stake);
          setResultBanner({
            tone: 'draw',
            text: `EMPATE (${trade.sym}): $${trade.stake.toFixed(2)} devolvido`,
          });
        } else if ((trade.dir === 'UP') === (exitPrice > trade.entryPrice)) {
          const ret = trade.stake * (1 + trade.payout / 100);
          const profit = ret - trade.stake;
          setBalance((b) => b + ret);
          setResultBanner({
            tone: 'win',
            text: `${label} VENCEDORA (${formatDuration(trade.durationSec)}): +$${profit.toFixed(2)}`,
          });
        } else {
          setResultBanner({
            tone: 'loss',
            text: `${label} ENCERRADA (${formatDuration(trade.durationSec)}): -$${trade.stake.toFixed(2)}`,
          });
        }
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [activeTrades.length]);

  useEffect(() => {
    if (!resultBanner) return;
    const t = window.setTimeout(() => setResultBanner(null), 4000);
    return () => window.clearTimeout(t);
  }, [resultBanner]);

  const currentAssetActiveTrade = useMemo(
    () => activeTrades.find((t) => t.sym === asset.sym) || null,
    [activeTrades, asset.sym],
  );

  const renderedCandles = useMemo(
    () => (chartType === 'heikin' ? toHeikinAshi(candles) : candles),
    [candles, chartType],
  );

  const hoveredCandle = useMemo(() => {
    if (hoverIndex === null || hoverIndex < 0 || hoverIndex >= renderedCandles.length) {
      return null;
    }
    return renderedCandles[hoverIndex];
  }, [hoverIndex, renderedCandles]);

  // Canvas drawing
  const drawChart = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || renderedCandles.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const closes = renderedCandles.map((c) => c.close);
    const emaValues = chartOptions.showEma ? computeEMA(closes, 9) : [];
    const bollinger = chartOptions.showBollinger
      ? computeBollinger(closes, 20, 2)
      : { upper: [], lower: [] };

    const allPrices: number[] = [];
    renderedCandles.forEach((c, idx) => {
      allPrices.push(c.high, c.low);
      if (emaValues[idx] !== undefined) allPrices.push(emaValues[idx]);
      const up = bollinger.upper[idx];
      const lo = bollinger.lower[idx];
      if (up != null) allPrices.push(up);
      if (lo != null) allPrices.push(lo);
    });
    if (currentAssetActiveTrade) {
      allPrices.push(currentAssetActiveTrade.entryPrice);
    }

    const rawMin = Math.min(...allPrices);
    const rawMax = Math.max(...allPrices);
    const pad = (rawMax - rawMin || rawMax * 0.002) * 0.12;
    const min = rawMin - pad;
    const max = rawMax + pad;
    const range = max - min || 1;

    const rightMargin = chartOptions.showPriceLine ? 68 : 14;
    const plotW = Math.max(80, w - rightMargin);
    const topPad = 24;
    const bottomPad = 22;
    const plotH = Math.max(40, h - topPad - bottomPad);

    const toY = (val: number) => topPad + ((max - val) / range) * plotH;
    const slotW = plotW / renderedCandles.length;
    const getX = (idx: number) => slotW * idx + slotW / 2;

    // 1. Optional Background Grid
    if (chartOptions.showGrid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = topPad + (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let idx = 5; idx < renderedCandles.length; idx += 10) {
        const x = getX(idx);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }

    // 2. Optional Bollinger Bands
    if (chartOptions.showBollinger) {
      const validPoints: { x: number; up: number; lo: number }[] = [];
      renderedCandles.forEach((_, idx) => {
        const u = bollinger.upper[idx];
        const l = bollinger.lower[idx];
        if (u != null && l != null) {
          validPoints.push({ x: getX(idx), up: toY(u), lo: toY(l) });
        }
      });

      if (validPoints.length > 1) {
        ctx.beginPath();
        validPoints.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.up);
          else ctx.lineTo(pt.x, pt.up);
        });
        for (let i = validPoints.length - 1; i >= 0; i--) {
          ctx.lineTo(validPoints[i].x, validPoints[i].lo);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        validPoints.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.up);
          else ctx.lineTo(pt.x, pt.up);
        });
        ctx.stroke();

        ctx.beginPath();
        validPoints.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.lo);
          else ctx.lineTo(pt.x, pt.lo);
        });
        ctx.stroke();
      }
    }

    // 3. Main Chart Geometry (Candles / Heikin-Ashi / Bars / Area)
    const lastCandle = renderedCandles[renderedCandles.length - 1];
    const prevCandle = renderedCandles[renderedCandles.length - 2];

    if (chartType === 'area') {
      const isUp = lastCandle.close >= prevCandle.close;
      const lineColor = isUp ? '#00E676' : '#FF6B00';
      const grad = ctx.createLinearGradient(0, topPad, 0, h);
      grad.addColorStop(
        0,
        isUp ? 'rgba(0, 230, 118, 0.25)' : 'rgba(255, 107, 0, 0.25)',
      );
      grad.addColorStop(1, 'rgba(5, 5, 7, 0)');

      ctx.beginPath();
      renderedCandles.forEach((c, idx) => {
        const x = getX(idx);
        const y = toY(c.close);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.lineTo(getX(renderedCandles.length - 1), h);
      ctx.lineTo(getX(0), h);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      const lastX = getX(renderedCandles.length - 1);
      const lastY = toY(lastCandle.close);
      ctx.beginPath();
      ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = lineColor;
      ctx.fill();
    } else if (chartType === 'bars') {
      const tickW = Math.max(3, Math.min(7, slotW * 0.38));
      renderedCandles.forEach((c, idx) => {
        const x = getX(idx);
        const isBull = c.close >= c.open;
        const color = isBull ? '#00E676' : '#FF6B00';
        const yHigh = toY(c.high);
        const yLow = toY(c.low);
        const yOpen = toY(c.open);
        const yClose = toY(c.close);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.moveTo(x - tickW, yOpen);
        ctx.lineTo(x, yOpen);
        ctx.moveTo(x, yClose);
        ctx.lineTo(x + tickW, yClose);
        ctx.stroke();
      });
    } else {
      // Candlesticks or Heikin-Ashi
      const bodyW = Math.max(3, Math.min(11, slotW * 0.62));
      renderedCandles.forEach((c, idx) => {
        const x = getX(idx);
        const isBull = c.close >= c.open;
        const color = isBull ? '#00E676' : '#FF6B00';

        const yHigh = toY(c.high);
        const yLow = toY(c.low);
        const yOpen = toY(c.open);
        const yClose = toY(c.close);

        // Wick
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.stroke();

        // Body
        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
        ctx.fillStyle = color;
        ctx.fillRect(x - bodyW / 2, bodyTop, bodyW, bodyH);
      });
    }

    // 4. Optional EMA 9 Overlay
    if (chartOptions.showEma && emaValues.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      emaValues.forEach((val, idx) => {
        const x = getX(idx);
        const y = toY(val);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 5. Optional Current Price Line + Right-Edge Tag
    if (chartOptions.showPriceLine) {
      const currentY = toY(lastCandle.close);
      const isUp = lastCandle.close >= lastCandle.open;
      const lineColor = isUp ? '#00E676' : '#FF6B00';

      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, currentY);
      ctx.lineTo(plotW, currentY);
      ctx.stroke();
      ctx.restore();

      const priceLabel = formatPrice(lastCandle.close);
      ctx.font = '700 10px "JetBrains Mono", monospace';
      const boxW = Math.min(64, Math.max(48, ctx.measureText(priceLabel).width + 10));
      const boxX = w - boxW - 4;
      const boxY = Math.max(6, Math.min(h - 22, currentY - 9));

      ctx.fillStyle = lineColor;
      ctx.fillRect(boxX, boxY, boxW, 18);
      ctx.fillStyle = '#050507';
      ctx.fillText(priceLabel, boxX + 5, boxY + 12.5);
    }

    // 6. Active Trade Entry Line
    if (currentAssetActiveTrade) {
      const entryY = toY(currentAssetActiveTrade.entryPrice);
      const entryColor =
        currentAssetActiveTrade.dir === 'UP' ? '#00E676' : '#FF6B00';

      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = entryColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, entryY);
      ctx.lineTo(plotW, entryY);
      ctx.stroke();
      ctx.restore();

      const labelText = `Entrada ${currentAssetActiveTrade.currencyPrefix}${formatPrice(currentAssetActiveTrade.entryPrice)}`;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      const padX = 6;
      const textW = ctx.measureText(labelText).width;
      const tagY = Math.max(18, Math.min(h - 14, entryY - 6));

      ctx.fillStyle = 'rgba(12, 12, 16, 0.92)';
      ctx.fillRect(8, tagY - 11, textW + padX * 2, 16);
      ctx.strokeStyle = entryColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(8, tagY - 11, textW + padX * 2, 16);
      ctx.fillStyle = entryColor;
      ctx.fillText(labelText, 8 + padX, tagY + 1);
    }

    // 7. Crosshair on hover
    if (hoverIndex !== null && renderedCandles[hoverIndex]) {
      const hx = getX(hoverIndex);
      const hy = toY(renderedCandles[hoverIndex].close);
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx, h);
      ctx.moveTo(0, hy);
      ctx.lineTo(plotW, hy);
      ctx.stroke();
      ctx.restore();
    }
  }, [
    renderedCandles,
    chartType,
    chartOptions,
    currentAssetActiveTrade,
    hoverIndex,
  ]);

  useEffect(() => {
    drawChart();
  }, [drawChart]);

  useEffect(() => {
    window.addEventListener('resize', drawChart);
    return () => window.removeEventListener('resize', drawChart);
  }, [drawChart]);

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || renderedCandles.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const rightMargin = chartOptions.showPriceLine ? 68 : 14;
    const plotW = Math.max(80, rect.width - rightMargin);
    const relX = e.clientX - rect.left;
    if (relX < 0 || relX > plotW) {
      setHoverIndex(null);
      return;
    }
    const idx = Math.min(
      renderedCandles.length - 1,
      Math.max(0, Math.floor((relX / plotW) * renderedCandles.length)),
    );
    setHoverIndex(idx);
  };

  const adjustStake = (delta: number) => {
    setStake((prev) => Math.max(10, Math.min(2000, prev + delta)));
  };

  const handleSelectPreset = (sec: number) => {
    setDurationSec(sec);
    setCustomOpen(false);
    setCustomError('');
  };

  const handleOpenCustom = () => {
    setCustomOpen((prev) => {
      const next = !prev;
      if (next) {
        setCustomInput(String(durationSec));
        setCustomError('');
      }
      return next;
    });
  };

  const applyCustomDuration = (rawValue: string) => {
    const parsed = Math.floor(Number(rawValue));
    if (!Number.isFinite(parsed) || rawValue.trim() === '') {
      setCustomError(`Digite entre ${MIN_CUSTOM_SEC}s e ${MAX_CUSTOM_SEC}s.`);
      return;
    }
    if (parsed < MIN_CUSTOM_SEC || parsed > MAX_CUSTOM_SEC) {
      setCustomError(
        `Escolha um tempo entre ${MIN_CUSTOM_SEC}s e ${MAX_CUSTOM_SEC}s.`,
      );
      return;
    }
    setCustomError('');
    setDurationSec(parsed);
    setCustomOpen(false);
  };

  const stepCustomInput = (delta: number) => {
    const base = Number(customInput);
    const validBase = Number.isFinite(base) ? base : durationSec;
    const next = Math.max(
      MIN_CUSTOM_SEC,
      Math.min(MAX_CUSTOM_SEC, Math.floor(validBase + delta)),
    );
    setCustomInput(String(next));
    setCustomError('');
  };

  const toggleChartOption = (key: keyof ChartOptionsState) => {
    setChartOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const placeDemoTrade = (dir: 'UP' | 'DOWN') => {
    if (balance < stake) {
      setResultBanner({
        tone: 'error',
        text: 'Saldo demo insuficiente. Recarregue a conta demo.',
      });
      return;
    }

    const now = Date.now();
    const entryPrice = isFresh(asset, now)
      ? asset.price
      : currentPriceRef.current;

    const trade: ActiveTrade = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      sym: asset.sym,
      assetName: asset.name,
      currencyPrefix: curOf(asset),
      dir,
      stake,
      payout: asset.payout,
      entryPrice,
      durationSec,
      startedAt: now,
      expiresAt: now + durationSec * 1000,
    };

    setBalance((b) => b - stake);
    setNowMs(now);
    setResultBanner(null);
    setActiveTrades((prev) => [trade, ...prev]);
  };

  const resetDemoBalance = () => {
    setBalance(10000);
    setResultBanner({
      tone: 'win',
      text: 'Saldo demo recarregado para $10,000.00',
    });
  };

  const estimatedReturn = stake * (1 + asset.payout / 100);
  const symbolBadge = asset.sym.split('/')[0].slice(0, 4);
  const feedStatusText = isFresh(asset)
    ? `${asset.tag} · ${asset.src?.toUpperCase()}`
    : asset.src
      ? `CONECTANDO · ${asset.src.toUpperCase()}`
      : 'PREÇO DE REFERÊNCIA · SIMULADO';

  const activeOptionsCount = Object.values(chartOptions).filter(Boolean).length;

  return (
    <div
      className="rounded-[28px] border border-franz-border p-4 sm:p-6 relative"
      style={{
        background: 'linear-gradient(180deg,#13131A,#0A0A0E)',
        boxShadow: '0 40px 120px -30px rgba(255,107,0,.30)',
      }}
    >
      {/* Terminal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-franz-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-franz-orange/20 border border-franz-orange/40 flex items-center justify-center font-mono font-bold text-franz-orange text-xs">
            {symbolBadge}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-white text-sm sm:text-base">
                {asset.name} ({asset.sym})
              </span>
              <span className="text-xs font-mono font-bold text-franz-green">
                · {asset.payout}% Payout
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums text-gray-400">
              {curOf(asset)}
              {formatPrice(displayPrice)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {balance < 100 && (
            <button
              type="button"
              onClick={resetDemoBalance}
              title="Recarregar saldo demo"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-franz-card border border-franz-border hover:border-franz-green text-xs font-semibold text-gray-300 hover:text-franz-green transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Recarregar
            </button>
          )}
          <div className="text-right">
            <span className="block text-[11px] text-gray-400">Saldo Demo</span>
            <span className="font-mono tabular-nums font-bold text-franz-green text-sm sm:text-base">
              $
              {balance.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Chart Type, Candle Timeframe & User Options Toolbar */}
      <div className="mt-3 bg-franz-card border border-franz-border rounded-xl p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Chart Types: Velas, Área, Heikin-Ashi, Barras */}
          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Tipo de gráfico"
          >
            {CHART_TYPES.map((ct) => {
              const Icon = ct.icon;
              const active = chartType === ct.id;
              return (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setChartType(ct.id)}
                  aria-pressed={active}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-black'
                      : 'bg-franz-black border border-franz-border text-gray-300 hover:border-franz-orange hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {ct.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Candle Timeframe */}
            <div
              className="flex items-center gap-1 bg-franz-black border border-franz-border rounded-lg p-0.5"
              role="group"
              aria-label="Tempo da vela"
            >
              {CANDLE_INTERVALS.map((ci) => {
                const active = candleInterval === ci.sec;
                return (
                  <button
                    key={ci.sec}
                    type="button"
                    onClick={() => setCandleInterval(ci.sec)}
                    aria-pressed={active}
                    className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-franz-orange text-black'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {ci.label}
                  </button>
                );
              })}
            </div>

            {/* Chart Options Toggle */}
            <button
              type="button"
              onClick={() => setOptionsOpen((prev) => !prev)}
              aria-expanded={optionsOpen}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                optionsOpen
                  ? 'bg-franz-green text-black border-franz-green'
                  : 'bg-franz-black border-franz-border text-gray-300 hover:border-franz-green hover:text-white'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              Opções ({activeOptionsCount})
            </button>
          </div>
        </div>

        {/* Expandable User Options Panel */}
        {optionsOpen && (
          <div className="mt-2.5 pt-2.5 border-t border-franz-border flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-gray-400">
              Escolha o que exibir no gráfico:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'showEma', label: 'Média Móvel (EMA 9)' },
                  { key: 'showBollinger', label: 'Bandas de Bollinger' },
                  { key: 'showPriceLine', label: 'Linha de Preço' },
                  { key: 'showGrid', label: 'Grade' },
                ] as const
              ).map((opt) => {
                const enabled = chartOptions[opt.key];
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleChartOption(opt.key)}
                    aria-pressed={enabled}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      enabled
                        ? 'bg-franz-green/15 text-franz-green border-franz-green/50'
                        : 'bg-franz-black text-gray-400 border-franz-border hover:text-white'
                    }`}
                  >
                    {enabled ? '✓ ' : ''}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live Canvas Chart */}
      <div className="relative my-3 h-64 sm:h-72 bg-franz-black rounded-xl border border-franz-border overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseMove={handleCanvasPointerMove}
          onMouseLeave={() => setHoverIndex(null)}
          className="w-full h-full block cursor-crosshair"
        />

        {/* OHLC Hover Readout or Active Indicator Legend */}
        <div className="absolute top-2.5 left-3 pointer-events-none flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums">
          {hoveredCandle ? (
            <div className="px-2.5 py-1 rounded-md bg-franz-black/85 border border-franz-border text-gray-300 flex items-center gap-2.5">
              <span>
                A:{' '}
                <strong className="text-white">
                  {formatPrice(hoveredCandle.open)}
                </strong>
              </span>
              <span>
                Máx:{' '}
                <strong className="text-franz-green">
                  {formatPrice(hoveredCandle.high)}
                </strong>
              </span>
              <span>
                Mín:{' '}
                <strong className="text-franz-orange">
                  {formatPrice(hoveredCandle.low)}
                </strong>
              </span>
              <span>
                F:{' '}
                <strong
                  className={
                    hoveredCandle.close >= hoveredCandle.open
                      ? 'text-franz-green'
                      : 'text-franz-orange'
                  }
                >
                  {formatPrice(hoveredCandle.close)}
                </strong>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-gray-400">
              {chartOptions.showEma && (
                <span className="text-[#FACC15]">EMA 9</span>
              )}
              {chartOptions.showBollinger && (
                <span className="text-[#38BDF8]">Bollinger (20,2)</span>
              )}
            </div>
          )}
        </div>

        {/* Result Banner */}
        {resultBanner && (
          <div
            role="status"
            className={`absolute bottom-2.5 left-3 px-3 py-1.5 rounded-lg text-xs font-mono font-bold backdrop-blur-md border ${
              resultBanner.tone === 'win'
                ? 'bg-franz-green/20 text-franz-green border-franz-green/40'
                : resultBanner.tone === 'loss' || resultBanner.tone === 'error'
                  ? 'bg-franz-orange/20 text-franz-orange border-franz-orange/40'
                  : 'bg-white/10 text-white border-white/20'
            }`}
          >
            {resultBanner.text}
          </div>
        )}

        {/* Active Trade Countdown Overlay */}
        {activeTrades.length > 0 && (
          <div className="absolute top-3 right-16 flex flex-col gap-1.5 max-w-[240px]">
            {activeTrades.slice(0, 3).map((trade) => {
              const remainingMs = Math.max(0, trade.expiresAt - nowMs);
              const remainingSec = remainingMs / 1000;
              const progressPct = Math.min(
                100,
                Math.max(0, (remainingMs / (trade.durationSec * 1000)) * 100),
              );
              const currentComparePrice =
                asset.sym === trade.sym ? displayPrice : trade.entryPrice;
              const isCurrentlyWinning =
                trade.sym === asset.sym
                  ? (trade.dir === 'UP' && currentComparePrice > trade.entryPrice) ||
                    (trade.dir === 'DOWN' && currentComparePrice < trade.entryPrice)
                  : null;

              return (
                <div
                  key={trade.id}
                  className="bg-franz-black/90 backdrop-blur-md border border-franz-border rounded-lg px-3 py-2 text-xs font-mono shadow-lg"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`font-bold ${
                        trade.dir === 'UP'
                          ? 'text-franz-green'
                          : 'text-franz-orange'
                      }`}
                    >
                      {trade.dir === 'UP' ? 'COMPRA' : 'VENDA'} {trade.sym}
                    </span>
                    <span className="tabular-nums font-bold text-white flex items-center gap-1">
                      <Clock className="w-3 h-3 text-franz-orange" />
                      {formatCountdown(remainingSec)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400 mt-1">
                    <span className="tabular-nums">
                      ${trade.stake} · {formatDuration(trade.durationSec)}
                    </span>
                    {isCurrentlyWinning !== null && (
                      <span
                        className={
                          isCurrentlyWinning
                            ? 'text-franz-green font-semibold'
                            : 'text-franz-orange font-semibold'
                        }
                      >
                        {isCurrentlyWinning ? 'No lucro' : 'Abaixo'}
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1 bg-franz-border rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full transition-none ${
                        trade.dir === 'UP' ? 'bg-franz-green' : 'bg-franz-orange'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="absolute bottom-2 right-3 text-[10px] font-mono text-gray-500">
          {feedStatusText}
        </div>
      </div>

      {/* Timer Selector Bar (20s, 30s, 45s, 60s + Custom) */}
      <div className="mb-3 bg-franz-card border border-franz-border rounded-xl p-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-gray-300 font-medium">
            <Clock className="w-4 h-4 text-franz-orange shrink-0" />
            <span>Tempo de Expiração:</span>
            <span className="font-mono tabular-nums font-bold text-white">
              {formatDuration(durationSec)}
            </span>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Selecionar tempo do timer"
          >
            {TIMER_PRESETS.map((sec) => {
              const active = durationSec === sec && !customOpen;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleSelectPreset(sec)}
                  aria-pressed={active}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg font-mono tabular-nums text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-franz-orange text-black'
                      : 'bg-franz-black border border-franz-border text-gray-300 hover:border-franz-orange hover:text-white'
                  }`}
                >
                  {sec}s
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleOpenCustom}
              aria-expanded={customOpen}
              aria-pressed={!isPresetSelected || customOpen}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                !isPresetSelected || customOpen
                  ? 'bg-franz-green text-black'
                  : 'bg-franz-black border border-franz-border text-gray-300 hover:border-franz-green hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {!isPresetSelected
                ? `Personalizado · ${formatDuration(durationSec)}`
                : 'Personalizar'}
            </button>
          </div>
        </div>

        {/* Inline Custom Duration Editor */}
        {customOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyCustomDuration(customInput);
            }}
            className="mt-3 pt-3 border-t border-franz-border flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <label
                htmlFor="custom-timer-input"
                className="text-xs text-gray-400"
              >
                Duração personalizada (seg):
              </label>
              <div className="inline-flex items-center rounded-lg bg-franz-black border border-franz-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => stepCustomInput(-5)}
                  aria-label="Diminuir 5 segundos"
                  className="px-2.5 py-1.5 text-xs font-mono font-bold text-gray-300 hover:bg-franz-card hover:text-white cursor-pointer"
                >
                  -5s
                </button>
                <input
                  id="custom-timer-input"
                  type="number"
                  min={MIN_CUSTOM_SEC}
                  max={MAX_CUSTOM_SEC}
                  step={1}
                  value={customInput}
                  onChange={(e) => {
                    setCustomInput(e.target.value);
                    setCustomError('');
                  }}
                  className="w-20 px-2 py-1.5 bg-transparent text-center font-mono tabular-nums text-sm font-bold text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => stepCustomInput(5)}
                  aria-label="Aumentar 5 segundos"
                  className="px-2.5 py-1.5 text-xs font-mono font-bold text-gray-300 hover:bg-franz-card hover:text-white cursor-pointer"
                >
                  +5s
                </button>
              </div>
              {Number.isFinite(Number(customInput)) &&
                Number(customInput) >= MIN_CUSTOM_SEC &&
                Number(customInput) <= MAX_CUSTOM_SEC && (
                  <span className="text-xs font-mono text-gray-400 tabular-nums">
                    ({formatDuration(Math.floor(Number(customInput)))})
                  </span>
                )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCustomOpen(false);
                  setCustomError('');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-franz-green hover:bg-franz-greenDark text-black text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Aplicar Timer
              </button>
            </div>

            {customError && (
              <p className="w-full text-xs text-franz-orange font-medium">
                {customError}
              </p>
            )}
          </form>
        )}
      </div>

      {/* Terminal Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch">
        <div className="bg-franz-card border border-franz-border rounded-xl p-2.5 flex flex-col justify-center">
          <span className="block text-[11px] text-gray-400">Investimento</span>
          <div className="flex items-center justify-between mt-1">
            <button
              type="button"
              onClick={() => adjustStake(-10)}
              aria-label="Diminuir investimento em $10"
              className="text-gray-400 hover:text-white font-bold px-2 py-0.5 rounded hover:bg-white/5 cursor-pointer"
            >
              -
            </button>
            <span className="font-mono tabular-nums font-bold text-white text-sm">
              ${stake}
            </span>
            <button
              type="button"
              onClick={() => adjustStake(10)}
              aria-label="Aumentar investimento em $10"
              className="text-gray-400 hover:text-white font-bold px-2 py-0.5 rounded hover:bg-white/5 cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <div className="bg-franz-card border border-franz-border rounded-xl p-2.5 flex flex-col justify-center">
          <span className="block text-[11px] text-gray-400">
            Retorno Est. ({formatDuration(durationSec)})
          </span>
          <span className="font-mono tabular-nums font-bold text-franz-green text-sm block mt-1">
            ${estimatedReturn.toFixed(2)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => placeDemoTrade('UP')}
          className="min-h-[52px] py-3 px-4 rounded-xl bg-franz-green hover:bg-franz-greenDark text-black font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <ArrowUp className="w-4 h-4 stroke-[3]" />
          COMPRA
        </button>

        <button
          type="button"
          onClick={() => placeDemoTrade('DOWN')}
          className="min-h-[52px] py-3 px-4 rounded-xl bg-franz-orange hover:bg-franz-orangeHover text-black font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <ArrowDown className="w-4 h-4 stroke-[3]" />
          VENDA
        </button>
      </div>
    </div>
  );
};

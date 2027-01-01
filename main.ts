/**
 * Mean-reversion crypto bot for predicted.gg
 * Strategy: Z-score reversion on hourly bars
 * Order tag: mf1.<commit8>.<n>
 */

import PredictedClient from './predicted.js';
import { randomBytes } from 'node:crypto';

const SYMBOL = 'BTC/USDT';
const TIMEFRAME = '1h';
const EMA_PERIOD = 20;
const ZSCORE_THRESHOLD = 2.0;
const POSITION_SIZE = 0.015; // 1.5% of capital
const RISK_MULTIPLE = 1.5;
const COMMIT_SHA = 'f655d8a'; // first 8 chars

const API_KEY = process.env.PREDICTED_KEY || '';
const client = new PredictedClient(API_KEY);

let bars = [];
let position = null;
let orderCounter = 0;

function clientOrderId() {
  return `mf1.${COMMIT_SHA.slice(0, 8)}.${++orderCounter}`;
}

function computeEMA(prices, period) {
  if (prices.length < period) return null;
  const k = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * k + ema * (1 - k);
  }
  return ema;
}

function stddev(prices, mean) {
  if (prices.length < 2) return 0;
  const variance = prices.reduce((sum, p) => sum + (p - mean) ** 2, 0) / (prices.length - 1);
  return Math.sqrt(variance);
}

function zscore(price, ema, stdDev) {
  if (!ema || stdDev === 0) return 0;
  return (price - ema) / stdDev;
}

async function loadHistory() {
  console.log('[INIT] Loading historical bars...');
  try {
    const data = await client.getBars(SYMBOL, 100);
    if (Array.isArray(data.bars)) {
      bars = data.bars.slice(-100).map(b => ({
        time: b.timestamp,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume,
      }));
      console.log(`[INIT] Loaded ${bars.length} bars`);
    }
  } catch (e) {
    console.warn('[INIT] Failed to load history:', e.message);
  }
}

async function processBar(bar) {
  bars.push(bar);
  if (bars.length > 100) bars.shift();

  const closes = bars.map(b => b.close);
  const ema = computeEMA(closes, EMA_PERIOD);
  const stdDev = stddev(closes.slice(-EMA_PERIOD), ema);
  const z = zscore(bar.close, ema, stdDev);

  console.log(`[${new Date(bar.time).toISOString()}] Close=${bar.close.toFixed(2)} EMA=${ema?.toFixed(2)} Z=${z.toFixed(2)}`);

  if (!position) {
    if (z < -ZSCORE_THRESHOLD) {
      position = {
        side: 'long',
        entry: bar.close,
        size: POSITION_SIZE,
        tp: ema!,
        sl: bar.close - (ema! - bar.close) * RISK_MULTIPLE,
        orderId: clientOrderId(),
      };
      console.log(`→ LONG entry=${position.entry.toFixed(2)} TP=${position.tp.toFixed(2)} SL=${position.sl.toFixed(2)}`);
      await client.placeOrder(SYMBOL, 'BUY', POSITION_SIZE, position.orderId);
    } else if (z > ZSCORE_THRESHOLD) {
      position = {
        side: 'short',
        entry: bar.close,
        size: POSITION_SIZE,
        tp: ema!,
        sl: bar.close + (bar.close - ema!) * RISK_MULTIPLE,
        orderId: clientOrderId(),
      };
      console.log(`→ SHORT entry=${position.entry.toFixed(2)} TP=${position.tp.toFixed(2)} SL=${position.sl.toFixed(2)}`);
      await client.placeOrder(SYMBOL, 'SELL', POSITION_SIZE, position.orderId);
    }
  } else {
    const pnl = position.side === 'long'
      ? (bar.close - position.entry) / position.entry
      : (position.entry - bar.close) / position.entry;

    const hitTP = position.side === 'long' ? bar.close >= position.tp : bar.close <= position.tp;
    const hitSL = position.side === 'long' ? bar.close <= position.sl : bar.close >= position.sl;

    if (hitTP || hitSL) {
      const reason = hitTP ? 'TP' : 'SL';
      console.log(`→ CLOSE ${position.side.toUpperCase()} ${reason} pnl=${(pnl * 100).toFixed(2)}%`);
      await client.placeOrder(SYMBOL, position.side === 'long' ? 'SELL' : 'BUY', POSITION_SIZE, clientOrderId());
      position = null;
    }
  }
}

// Main loop: poll for new bars every minute
async function main() {
  console.log('=== Predicted.gg Crypto Bot Started ===');
  console.log(`Commit: ${COMMIT_SHA}, Symbol: ${SYMBOL}, Threshold: ${ZSCORE_THRESHOLD}`);

  await loadHistory();

  // Poll for new bars
  while (true) {
    try {
      const data = await client.getMarket(SYMBOL);
      const latestBar = data.latest_bar;
      if (latestBar && (!bars.length || latestBar.timestamp > bars[bars.length - 1].time)) {
        await processBar(latestBar);
      }
    } catch (e) {
      console.error('[ERROR] Poll failed:', e.message);
    }
    await new Promise(r => setTimeout(r, 60000)); // 1 min poll
  }
}

main().catch(e => {
  console.error('[FATAL]', e);
  process.exit(1);
});

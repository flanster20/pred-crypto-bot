/**
 * Mean-reversion crypto bot for predicted.gg
 * Strategy: Z-score reversion on hourly bars
 */

const API_BASE = process.env.PREDICTED_API || 'https://api.predicted.gg';
const API_KEY = process.env.PREDICTED_KEY || '';
const SYMBOL = 'BTC/USDT'; // main pair
const TIMEFRAME = '1h';
const EMA_PERIOD = 20;
const ZSCORE_THRESHOLD = 2.0;
const POSITION_SIZE = 0.015; // 1.5% per trade
const RISK_MULTIPLE = 1.5;

class CryptoBot {
  constructor() {
    this.bars = [];
    this.position = null;
    this.ema = null;
  }

  // Compute EMA over last N periods
  computeEMA(prices, period) {
    if (prices.length < period) return null;
    const k = 2 / (period + 1);
    let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
    for (let i = period; i < prices.length; i++) {
      ema = prices[i] * k + ema * (1 - k);
    }
    return ema;
  }

  // Z-score normalized
  zscore(price, ema, stdDev) {
    if (!ema || stdDev === 0) return 0;
    return (price - ema) / stdDev;
  }

  // Standard deviation
  stddev(prices, mean) {
    if (prices.length < 2) return 0;
    const variance = prices.reduce((sum, p) => sum + (p - mean) ** 2, 0) / (prices.length - 1);
    return Math.sqrt(variance);
  }

  // Process incoming bar
  async onBar(bar) {
    this.bars.push(bar);
    if (this.bars.length > 100) this.bars.shift();

    const closes = this.bars.map(b => b.close);
    const ema = this.computeEMA(closes, EMA_PERIOD);
    const stdDev = this.stddev(closes.slice(-EMA_PERIOD), ema);
    const z = this.zscore(bar.close, ema, stdDev);

    console.log(`[${bar.time}] Close=${bar.close.toFixed(2)} EMA=${ema.toFixed(2)} Z=${z.toFixed(2)}`);

    // No position: check entry
    if (!this.position) {
      if (z < -ZSCORE_THRESHOLD) {
        // Oversold, long
        this.position = {
          side: 'long',
          entry: bar.close,
          size: POSITION_SIZE,
          tp: ema,
          sl: bar.close - (ema - bar.close) * RISK_MULTIPLE,
        };
        console.log(`→ LONG entry=${this.position.entry.toFixed(2)} TP=${this.position.tp.toFixed(2)} SL=${this.position.sl.toFixed(2)}`);
        await this.placeOrder('BUY', POSITION_SIZE, bar.close);
      } else if (z > ZSCORE_THRESHOLD) {
        // Overbought, short
        this.position = {
          side: 'short',
          entry: bar.close,
          size: POSITION_SIZE,
          tp: ema,
          sl: bar.close + (bar.close - ema) * RISK_MULTIPLE,
        };
        console.log(`→ SHORT entry=${this.position.entry.toFixed(2)} TP=${this.position.tp.toFixed(2)} SL=${this.position.sl.toFixed(2)}`);
        await this.placeOrder('SELL', POSITION_SIZE, bar.close);
      }
    } else {
      // Position open: check exit
      const pnl = this.position.side === 'long' 
        ? (bar.close - this.position.entry) / this.position.entry
        : (this.position.entry - bar.close) / this.position.entry;

      if (bar.close >= this.position.tp && this.position.side === 'long') {
        console.log(`→ CLOSE LONG TP pnl=${(pnl * 100).toFixed(2)}%`);
        await this.placeOrder('SELL', POSITION_SIZE, bar.close);
        this.position = null;
      } else if (bar.close <= this.position.tp && this.position.side === 'short') {
        console.log(`→ CLOSE SHORT TP pnl=${(pnl * 100).toFixed(2)}%`);
        await this.placeOrder('BUY', POSITION_SIZE, bar.close);
        this.position = null;
      } else if (bar.close <= this.position.sl && this.position.side === 'long') {
        console.log(`→ CLOSE LONG SL pnl=${(pnl * 100).toFixed(2)}%`);
        await this.placeOrder('SELL', POSITION_SIZE, bar.close);
        this.position = null;
      } else if (bar.close >= this.position.sl && this.position.side === 'short') {
        console.log(`→ CLOSE SHORT SL pnl=${(pnl * 100).toFixed(2)}%`);
        await this.placeOrder('BUY', POSITION_SIZE, bar.close);
        this.position = null;
      }
    }
  }

  async placeOrder(side, size, price) {
    // Stubbed: in live deployment, calls predicted.gg API
    console.log(`[ORDER] ${side} ${size} @ ${price.toFixed(2)}`);
  }

  async start() {
    console.log('Bot started. Waiting for bars...');
    // In production: connect to WebSocket stream from predicted.gg
    // For now: placeholder
  }
}

// Main
const bot = new CryptoBot();
await bot.start();

export default bot;

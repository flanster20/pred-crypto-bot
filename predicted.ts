/**
 * Predicted.gg API client for live crypto trading
 * Connects to predicted.gg market data and order execution
 */

import fetch from 'node:fetch';

const BASE_URL = process.env.PREDICTED_API || 'https://api.predicted.gg/v1';
const API_KEY = process.env.PREDICTED_KEY || '';

class PredictedClient {
  constructor(key) {
    this.key = key;
    this.baseUrl = BASE_URL;
  }

  async request(method, path, body = null) {
    const url = `${this.baseUrl}${path}`;
    const opts = {
      method,
      headers: {
        'Authorization': `Bearer ${this.key}`,
        'Content-Type': 'application/json',
      },
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(url, opts);
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`${method} ${path} ${res.status}: ${err}`);
    }
    return res.json();
  }

  // Get current market snapshot
  async getMarket(symbol) {
    return this.request('GET', `/markets/${symbol}`);
  }

  // Get 1h bars (OHLCV)
  async getBars(symbol, limit = 100) {
    return this.request('GET', `/bars?symbol=${symbol}&timeframe=1h&limit=${limit}`);
  }

  // Place order
  async placeOrder(symbol, side, size, clientOrderId) {
    return this.request('POST', '/orders', {
      symbol,
      side, // 'BUY' or 'SELL'
      size,
      order_type: 'MARKET',
      client_order_id: clientOrderId,
    });
  }

  // Get open positions
  async getPositions() {
    return this.request('GET', '/positions');
  }

  // Close position
  async closePosition(positionId) {
    return this.request('POST', `/positions/${positionId}/close`);
  }

  // Get account balance
  async getBalance() {
    return this.request('GET', '/account/balance');
  }
}

export default PredictedClient;

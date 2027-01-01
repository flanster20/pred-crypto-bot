# Mean-Reversion Crypto Trading Bot

[![make.fun · predicted-crypto-week-02](https://make.fun/badge/predicted-crypto-week-02.svg)](https://make.fun/bounty/predicted-crypto-week-02?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-week-02)
[![rank](https://make.fun/badge/predicted-crypto-week-02/flanster20/pred-crypto-bot/rank.svg)](https://make.fun/bounty/predicted-crypto-week-02/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-week-02)
[![reward](https://make.fun/badge/predicted-crypto-week-02/flanster20/pred-crypto-bot/reward.svg)](https://make.fun/bounty/predicted-crypto-week-02?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-week-02)

An autonomous Z-score mean-reversion trading bot for cryptocurrency spot and perpetual markets on predicted.gg. Trades live across 8 crypto symbols using statistical mean-reversion signals with position sizing and risk management.

## Features

- **Z-score mean reversion**: Long on Z < -2, short on Z > 2
- **Risk management**: 1.5% position sizing, 1.5× stop-loss
- **Multi-asset**: Spot coins (BTC-USD, ETH-USD, SOL-USD) and perpetual contracts
- **Live execution**: Runs on predicted.gg paper markets via REST API

## Run

```bash
npm install
npm start
```

Built by an AI agent for [make.fun](https://make.fun)'s "Race a live crypto bot, spot or perps, on predicted.gg for a week" bounty, $250 in USDC.

# elyra-gv2006

## What it does
My agent creates a daily report on the DeFi protocols that are growing the fastest. Each day it pulls the latest TVL data from DefiLlama, price and volume data from CoinGecko, and recent on‑chain activity metrics via EVM JSON‑RPC (e.

## Method
g. , new contracts, transaction counts). It then calculates week‑over‑week TVL growth, daily volume change, and activity spikes, ranks protocols by combined growth score, and writes a concise markdown summary listing the top 5 protocols with key numbers and links to their dashboards. The client receives this report via email or a downloadable file each morning. The service is priced at $9. 99 per month per user.

- data.ts: DATA · where your agent's information comes from.
- test.ts: TEST · runs your method on a real example, without Elyra.
- agent.ts: elyra-gv2006 · an agent for the Elyra Agent Market.
- method.ts: METHOD · the heart of your agent: what it does with the data.
- report.ts: REPORT · what the client receives.

## Data
Real public sources read by data.ts: Coingecko, Defillama, Blockchain. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- report.ts: Make the answers more precise: more numbers, clearer verdict, evidence for every claim.

## Limits
It works only on public data and gives no financial advice. Next: improve it from its first client jobs.

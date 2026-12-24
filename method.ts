/*
 * METHOD · the heart of your agent: what it does with the data.
 * This implementation builds the daily DeFi growth report.
 * It:
 *   1. Takes the raw Data object from data.ts.
 *   2. Calculates a simple growth score for each protocol using:
 *        - 7‑day price change (from CoinGecko history)
 *        - 7‑day volume change (from CoinGecko history)
 *        - Current TVL (as a weight factor)
 *   3. Ranks protocols by the combined score.
 *   4. Returns a Findings object that contains a markdown‑ready list of the top 5
 *      protocols together with the numbers used for the ranking and links to the
 *      source dashboards.
 */
import { type Data, type ProtocolInfo, type TokenHistory } from "./data.js";
import { render, type Findings } from "./report.js";

/** Helper: compute percentage change between first and last value in an array. */
function pctChange(series: Array<[number, number]>): number {
  if (series.length < 2) return 0;
  const first = series[0][1];
  const last = series[series.length - 1][1];
  if (first === 0) return 0;
  return ((last - first) / first) * 100;
}

/** Helper: compute average of a numeric array. */
function avg(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Build a score for a protocol.
 *   - priceChange7d: % price change over the last 7 days
 *   - volumeChange7d: % volume change over the last 7 days
 *   - tvlWeight: TVL in millions of USD (so larger protocols matter more)
 *   The final score is a simple sum of the three components.
 */
function computeScore(
  priceChange: number,
  volumeChange: number,
  tvlUsd: number,
): number {
  const tvlWeight = tvlUsd / 1_000_000; // TVL expressed in millions
  return priceChange + volumeChange + tvlWeight;
}

/** Main method called by the agent. */
export async function run(request: string): Promise<string> {
  // 1. Load all required data.
  const data: Data = await (await import("./data.js")).fetchData(request);

  // 2. Prepare an array with protocol, its computed metrics and a score.
  const scored: Array<{
    protocol: ProtocolInfo;
    priceChange: number;
    volumeChange: number;
    score: number;
  }> = [];

  for (const proto of data.protocols) {
    const tokenId = proto.tokenId;
    if (!tokenId) continue; // skip if we cannot get price/volume data
    const hist: TokenHistory | undefined = data.tokenHistories[tokenId];
    if (!hist) continue;

    // Use the last 7 days of data (CoinGecko returns up to 30 days, daily points).
    const recentPrices = hist.prices.slice(-7);
    const recentVolumes = hist.volumes.slice(-7);
    const priceChange = pctChange(recentPrices);
    const volumeChange = pctChange(recentVolumes);
    const score = computeScore(priceChange, volumeChange, proto.tvlUsd);

    scored.push({ protocol: proto, priceChange, volumeChange, score });
  }

  // 3. Sort by score descending and keep top 5.
  const top = scored.sort((a, b) => b.score - a.score).slice(0, 5);

  // 4. Build findings.
  const points: string[] = [];
  const evidence: string[] = [];
  for (const entry of top) {
    const { protocol, priceChange, volumeChange, score } = entry;
    const tvl = (protocol.tvlUsd / 1_000_000).toFixed(2) + "M";
    const priceStr = priceChange.toFixed(2) + "%";
    const volStr = volumeChange.toFixed(2) + "%";
    points.push(
      `${protocol.name} (TVL ${tvl}) – price 7d change ${priceStr}, volume 7d change ${volStr}, score ${score.toFixed(2)}`,
    );
    // Links to source dashboards for verification.
    evidence.push(
      `- DefiLlama: https://defillama.com/protocol/${protocol.slug}`,
    );
    if (protocol.tokenId) {
      evidence.push(
        `- CoinGecko: https://www.coingecko.com/en/coins/${protocol.tokenId}`,
      );
    }
  }

  // Add a simple activity note.
  points.push(`Latest EVM block number: ${data.chainActivity.latestBlock}`);

  const findings: Findings = {
    title: "Top 5 DeFi protocols – growth report",
    points,
    evidence,
    data,
  };

  // 5. Render markdown.
  return render(findings);
}

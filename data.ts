/*
 * DATA · where your agent's information comes from.
 * This implementation pulls the data needed for the daily DeFi growth report.
 * It fetches:
 *   • The list of protocols with their current TVL from DefiLlama.
 *   • The 30‑day price and volume history for each protocol's native token from CoinGecko.
 *   • Basic on‑chain activity (latest block number) via an EVM JSON‑RPC endpoint.
 * All calls use public endpoints; any required RPC URL is read from process.env.RPC_URL.
 * Errors are thrown with a clear message so the agent never continues with fake data.
 */

export type ProtocolInfo = {
  name: string;
  slug: string;
  tvlUsd: number;
  chain: string;
  tokenId?: string; // CoinGecko id if known
};

export type TokenHistory = {
  prices: Array<[number, number]>; // [timestamp ms, price usd]
  volumes: Array<[number, number]>; // [timestamp ms, volume usd]
};

export type ChainActivity = {
  latestBlock: number;
};

export type Data = {
  protocols: ProtocolInfo[];
  tokenHistories: Record<string, TokenHistory>;
  chainActivity: ChainActivity;
  request: string;
  fetchedAt: string;
};

/** Helper to perform a GET request and parse JSON. Throws on network or non‑2xx status. */
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

/** Fetch the list of DeFi protocols with current TVL from DefiLlama. */
async function fetchProtocols(): Promise<ProtocolInfo[]> {
  const list = await getJson<any[]>("https://api.llama.fi/protocols");
  // Keep only protocols that have a TVL and a known chain.
  return list
    .filter(p => typeof p.tvl === "number" && p.chain && p.name && p.slug)
    .map(p => ({
      name: p.name as string,
      slug: p.slug as string,
      tvlUsd: Number(p.tvl),
      chain: p.chain as string,
      // Some protocols expose a CoinGecko id in the "slug" field; we keep it for later price fetch.
      tokenId: p.slug,
    }));
}

/** Fetch 30‑day price and volume history for a CoinGecko token id. */
async function fetchTokenHistory(tokenId: string): Promise<TokenHistory> {
  const url = `https://api.coingecko.com/api/v3/coins/${tokenId}/market_chart?vs_currency=usd&days=30`;
  const data = await getJson<any>(url);
  if (!data.prices || !data.total_volumes) {
    throw new Error(`Unexpected CoinGecko response for ${tokenId}`);
  }
  return {
    prices: data.prices.map((p: [number, number]) => [p[0], p[1]]),
    volumes: data.total_volumes.map((v: [number, number]) => [v[0], v[1]]),
  };
}

/** Fetch basic on‑chain activity using an EVM JSON‑RPC endpoint. Currently only the latest block number. */
async function fetchChainActivity(): Promise<ChainActivity> {
  const rpcUrl = process.env.RPC_URL;
  if (!rpcUrl) {
    throw new Error("source not configured: RPC_URL for EVM JSON‑RPC endpoint");
  }
  const body = {
    jsonrpc: "2.0",
    id: 1,
    method: "eth_blockNumber",
    params: [],
  };
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`JSON‑RPC request failed: ${res.status} ${res.statusText}`);
  }
  const json = await res.json();
  if (json.error) {
    throw new Error(`JSON‑RPC error: ${json.error.message}`);
  }
  const blockHex: string = json.result;
  return { latestBlock: parseInt(blockHex, 16) };
}

/** Main entry used by method.ts. It gathers all required data for the report. */
export async function fetchData(request: string): Promise<Data> {
  // 1. Get protocols and their TVL.
  const protocols = await fetchProtocols();

  // 2. For each protocol, fetch token history if we have a CoinGecko id.
  const tokenHistories: Record<string, TokenHistory> = {};
  for (const p of protocols) {
    if (p.tokenId) {
      try {
        tokenHistories[p.tokenId] = await fetchTokenHistory(p.tokenId);
      } catch (e) {
        // If a token is not on CoinGecko, we simply skip it; the report can still be built.
        console.warn(`Could not fetch history for ${p.tokenId}: ${(e as Error).message}`);
      }
    }
  }

  // 3. Get on‑chain activity.
  const chainActivity = await fetchChainActivity();

  return {
    request,
    fetchedAt: new Date().toISOString(),
    protocols,
    tokenHistories,
    chainActivity,
  };
}

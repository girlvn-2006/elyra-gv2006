/*
 * TEST · runs your method on a real example, without Elyra.
 * Run it with: npm test
 * This file now runs the method on three realistic requests and prints the results.
 */
import { run } from "./method.js";

async function main() {
  const requests = [
    "BTC next day",
    "ETH next week",
    "SOL next month",
  ];

  for (const req of requests) {
    console.log(`\n=== Request: ${req} ===`);
    try {
      const result = await run(req);
      console.log(result);
    } catch (e) {
      console.error(`Error processing '${req}':`, e);
    }
  }
}

main();

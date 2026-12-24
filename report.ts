/*
 * REPORT · what the client receives.
 * This file turns the Findings object into a clean Markdown string.
 * The output starts with a clear verdict headline, followed by a numbered list of key numbers
 * and finally a list of evidence links.  The structure is:
 *   1. Title (verdict)
 *   2. Numbers section – each point is prefixed with a dash.
 *   3. Evidence section – each link is shown as a bullet with a short description.
 */

export type Findings = {
  title: string;          // e.g. "Top 5 fastest‑growing DeFi protocols"
  verdict?: string;       // short statement like "Strong buy" or "No clear signal"
  points: string[];       // key numbers, one per line
  evidence: string[];     // URLs or short descriptions of sources, one per point if possible
  data?: unknown;         // optional raw data for debugging
};

/**
 * Render a Findings object into a Markdown string.
 * The format is:
 *   ## <title>
 *   **Verdict:** <verdict>
 *   <empty line>
 *   ### Numbers
 *   - <point 1>
 *   - <point 2>
 *   ...
 *   ### Evidence
 *   - <evidence 1>
 *   - <evidence 2>
 *   ...
 */
export function render(f: Findings): string {
  const lines: string[] = [];

  // Title headline
  lines.push(`## ${f.title}`);
  // Optional clear verdict line
  if (f.verdict) {
    lines.push(`**Verdict:** ${f.verdict}`);
  }
  lines.push('');

  // Numbers section – more precise, each point on its own line
  if (f.points.length) {
    lines.push('### Numbers');
    lines.push('');
    f.points.forEach(p => lines.push(`- ${p}`));
    lines.push('');
  }

  // Evidence section – provide a source for every claim if possible
  if (f.evidence.length) {
    lines.push('### Evidence');
    lines.push('');
    f.evidence.forEach(e => lines.push(`- ${e}`));
    lines.push('');
  }

  // Optional raw data for debugging – not shown to the client but useful for developers
  if (f.data) {
    lines.push('---');
    lines.push('**Raw data**');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify(f.data, null, 2));
    lines.push('```');
    lines.push('');
  }

  return lines.join('\n');
}

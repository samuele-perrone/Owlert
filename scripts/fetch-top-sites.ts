// Downloads the latest Tranco list and keeps the top 10,000 registrable domains.
// These are treated as well-known sites: no look-alike warnings, and they are the
// reference list for spotting copies. Usage: npm run top-sites
import { writeFileSync } from 'node:fs';
import { getDomain } from 'tldts';

const LIMIT = 10_000;

const meta = (await (await fetch('https://tranco-list.eu/api/lists/date/latest')).json()) as {
  list_id: string;
};
const csv = await (await fetch(`https://tranco-list.eu/download/${meta.list_id}/${LIMIT * 2}`)).text();

const seen = new Set<string>();
for (const line of csv.split('\n')) {
  const host = line.split(',')[1]?.trim();
  if (!host) continue;
  const domain = getDomain(host);
  if (domain) seen.add(domain.toLowerCase());
  if (seen.size >= LIMIT) break;
}

const out = {
  source: `Tranco list ${meta.list_id} (https://tranco-list.eu/list/${meta.list_id})`,
  fetched: new Date().toISOString().slice(0, 10),
  domains: [...seen],
};
writeFileSync(new URL('../extension/data/top-sites.json', import.meta.url), JSON.stringify(out));
console.log(`Saved ${seen.size} domains from Tranco list ${meta.list_id}`);

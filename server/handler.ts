// Owlert API. Runs as a Cloudflare Worker (wrangler.toml) or locally with `npm run server`.
//
//   POST /check   { host }               → { host, listings, checked, errors }
//   POST /report  { host, kind, note }   → { ok }
//   GET  /health                         → { ok, sources }
//
// It only ever receives a hostname. Keys for the paid/keyed lists live here, never in the extension.

export interface Env {
  /** Google Safe Browsing API key (free, non-commercial). Use Google Web Risk for a paid product. */
  SAFE_BROWSING_KEY?: string;
  /** abuse.ch Auth-Key for URLhaus. */
  URLHAUS_KEY?: string;
  /** Comma-separated hosts that always come back as dangerous. For testing the warning page. */
  OWLERT_TEST_DANGER?: string;
  /** Comma-separated hosts that always come back as "be careful". For testing the banner. */
  OWLERT_TEST_WARN?: string;
}

type Category = 'phishing' | 'malware' | 'unwanted' | 'spam';
interface Listing {
  source: string;
  category: Category;
}
interface SourceResult {
  listings: Listing[];
}

const HOST_RE = /^(?=.{1,253}$)([a-z0-9-]{1,63}\.)*[a-z0-9-]{1,63}$|^\[?[0-9a-f:.]+\]?$/i;

const CACHE_TTL = 30 * 60 * 1000;
const cache = new Map<string, { at: number; body: unknown }>();

// ---------- sources ----------

async function safeBrowsing(host: string, key: string): Promise<SourceResult> {
  const res = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client: { clientId: 'owlert', clientVersion: '0.1.0' },
      threatInfo: {
        threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
        platformTypes: ['ANY_PLATFORM'],
        threatEntryTypes: ['URL'],
        threatEntries: [{ url: `http://${host}/` }, { url: `https://${host}/` }],
      },
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`safebrowsing ${res.status}`);
  const data = (await res.json()) as { matches?: { threatType: string }[] };
  const map: Record<string, Category> = {
    SOCIAL_ENGINEERING: 'phishing',
    MALWARE: 'malware',
    UNWANTED_SOFTWARE: 'unwanted',
    POTENTIALLY_HARMFUL_APPLICATION: 'malware',
  };
  const cats = new Set((data.matches ?? []).flatMap((m) => map[m.threatType] ?? []));
  return { listings: [...cats].map((category) => ({ source: 'safebrowsing', category })) };
}

async function urlhaus(host: string, key: string): Promise<SourceResult> {
  const res = await fetch('https://urlhaus-api.abuse.ch/v1/host/', {
    method: 'POST',
    headers: { 'Auth-Key': key, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ host }),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`urlhaus ${res.status}`);
  const data = (await res.json()) as { query_status: string; urls?: { url_status: string }[] };
  if (data.query_status !== 'ok') return { listings: [] };
  const online = (data.urls ?? []).some((u) => u.url_status === 'online');
  return { listings: online ? [{ source: 'urlhaus', category: 'malware' }] : [] };
}

// OpenPhish community feed: a plain list of phishing URLs, refreshed every hour.
const OPENPHISH_FEED = 'https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt';
let openphish: { at: number; hosts: Set<string> } | null = null;
let openphishLoading: Promise<Set<string>> | null = null;

async function openphishHosts(): Promise<Set<string>> {
  if (openphish && Date.now() - openphish.at < 60 * 60 * 1000) return openphish.hosts;
  openphishLoading ??= (async () => {
    try {
      const res = await fetch(OPENPHISH_FEED, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`openphish ${res.status}`);
      const hosts = new Set<string>();
      for (const line of (await res.text()).split('\n')) {
        try {
          hosts.add(new URL(line.trim()).hostname.toLowerCase());
        } catch {
          // skip malformed lines
        }
      }
      openphish = { at: Date.now(), hosts };
      return hosts;
    } finally {
      openphishLoading = null;
    }
  })();
  return openphishLoading;
}

async function openPhishCheck(host: string): Promise<SourceResult> {
  const hosts = await openphishHosts();
  return { listings: hosts.has(host) ? [{ source: 'openphish', category: 'phishing' }] : [] };
}

function matches(host: string, list: string | undefined): boolean {
  const hosts = (list ?? '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  return hosts.some((h) => host === h || host.endsWith(`.${h}`));
}

function testList(host: string, env: Env): SourceResult {
  if (matches(host, env.OWLERT_TEST_DANGER)) return { listings: [{ source: 'test', category: 'phishing' }] };
  // A single spam listing from a non-strong source gives "be careful".
  if (matches(host, env.OWLERT_TEST_WARN)) return { listings: [{ source: 'test-warn', category: 'spam' }] };
  return { listings: [] };
}

// ---------- routes ----------

async function check(host: string, env: Env) {
  const hit = cache.get(host);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.body;

  const sources: [string, () => Promise<SourceResult> | SourceResult][] = [
    ['openphish', () => openPhishCheck(host)],
    ['test', () => testList(host, env)],
  ];
  if (env.SAFE_BROWSING_KEY) sources.push(['safebrowsing', () => safeBrowsing(host, env.SAFE_BROWSING_KEY!)]);
  if (env.URLHAUS_KEY) sources.push(['urlhaus', () => urlhaus(host, env.URLHAUS_KEY!)]);

  const results = await Promise.allSettled(sources.map(async ([, run]) => run()));
  const listings: Listing[] = [];
  const checked: string[] = [];
  const errors: string[] = [];
  results.forEach((r, i) => {
    const name = sources[i]![0];
    if (r.status === 'fulfilled') {
      checked.push(name);
      listings.push(...r.value.listings);
    } else {
      errors.push(name);
      console.warn(`[owlert] ${name} failed:`, r.reason);
    }
  });

  const body = { host, listings, checked, errors };
  if (errors.length === 0) cache.set(host, { at: Date.now(), body });
  if (cache.size > 50_000) cache.clear();
  return body;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...CORS } });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    if (req.method === 'GET' && url.pathname === '/health') {
      return json({
        ok: true,
        sources: {
          openphish: true,
          safebrowsing: !!env.SAFE_BROWSING_KEY,
          urlhaus: !!env.URLHAUS_KEY,
          test: !!(env.OWLERT_TEST_DANGER || env.OWLERT_TEST_WARN),
        },
      });
    }

    if (req.method === 'POST' && url.pathname === '/check') {
      const { host } = ((await req.json().catch(() => ({}))) ?? {}) as { host?: string };
      const h = (host ?? '').toLowerCase().replace(/\.$/, '');
      if (!HOST_RE.test(h)) return json({ error: 'Send a hostname, like "example.com".' }, 400);
      return json(await check(h, env));
    }

    if (req.method === 'POST' && url.pathname === '/report') {
      const body = ((await req.json().catch(() => ({}))) ?? {}) as { host?: string; kind?: string; note?: string };
      if (!body.host || !HOST_RE.test(body.host) || !['false-alarm', 'scam'].includes(body.kind ?? '')) {
        return json({ error: 'Send a host and a kind ("false-alarm" or "scam").' }, 400);
      }
      // TODO: store in a review queue (D1 / KV). For now reports go to the logs.
      console.log('[owlert] report', JSON.stringify({ host: body.host, kind: body.kind, note: body.note?.slice(0, 500) }));
      return json({ ok: true });
    }

    return json({ error: 'Not found' }, 404);
  },
};

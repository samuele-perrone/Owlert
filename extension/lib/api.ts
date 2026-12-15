// Client for the Owlert API (see /server). The API holds the safety-list keys and
// only ever receives a hostname: never the full address, page text or form data.
import type { Listing } from './types.ts';

export const API_URL: string = (import.meta.env.WXT_OWLERT_API_URL as string | undefined) || 'http://localhost:8787';

export interface ListLookup {
  listings: Listing[];
  reachable: boolean;
}

export async function lookupLists(host: string): Promise<ListLookup> {
  try {
    const res = await fetch(`${API_URL}/check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ host }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { listings: [], reachable: false };
    const data = (await res.json()) as { listings?: Listing[] };
    return { listings: data.listings ?? [], reachable: true };
  } catch {
    return { listings: [], reachable: false };
  }
}

export async function reportSite(host: string, kind: 'false-alarm' | 'scam', note: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ host, kind, note: note.slice(0, 500) }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Domain age from RDAP, the modern replacement for WHOIS. rdap.org redirects to
// the registry that runs each ending (.com → Verisign, and so on).

export async function fetchDomainAgeDays(registrable: string, now = Date.now()): Promise<number | null> {
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(registrable)}`, {
      headers: { accept: 'application/rdap+json, application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { events?: { eventAction?: string; eventDate?: string }[] };
    const reg = data.events?.find((e) => e.eventAction === 'registration')?.eventDate;
    if (!reg) return null;
    const t = Date.parse(reg);
    if (Number.isNaN(t)) return null;
    return Math.max(0, Math.floor((now - t) / 86_400_000));
  } catch {
    return null;
  }
}

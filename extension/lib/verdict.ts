// Turns facts about a site into one verdict with plain-language reasons.
// Rules run from most to least serious; every rule adds a reason people can read.
import type { HostFacts, Level, Listing, PageSignals, Reason, Verdict } from './types.ts';

/** Sources whose single listing is enough for "Danger". */
export const STRONG_SOURCES = new Set(['safebrowsing', 'urlhaus', 'test']);

export const NEW_DOMAIN_DAYS = 30;

const RANK: Record<Level, number> = { unknown: 0, checking: 0, ok: 1, info: 2, warn: 3, danger: 4 };

function listingReasons(listings: Listing[]): { level: Level; reasons: Reason[] } {
  if (listings.length === 0) return { level: 'ok', reasons: [] };

  const strong = listings.filter((l) => STRONG_SOURCES.has(l.source));
  const sources = new Set(listings.map((l) => l.source));
  const phishingSources = new Set(listings.filter((l) => l.category === 'phishing').map((l) => l.source));
  const categories = new Set(listings.map((l) => l.category));

  const level: Level =
    strong.some((l) => l.category !== 'spam') || phishingSources.size >= 2 ? 'danger' : 'warn';
  const reasonLevel = level === 'danger' ? 'danger' : 'warn';

  const reasons: Reason[] = [];
  const count = String(sources.size);
  if (categories.has('phishing')) {
    reasons.push(
      sources.size > 1
        ? { key: 'reason_listed_phishing_many', params: [count], level: reasonLevel }
        : { key: 'reason_listed_phishing', level: reasonLevel },
    );
  }
  if (categories.has('malware')) reasons.push({ key: 'reason_listed_malware', level: reasonLevel });
  if (categories.has('unwanted')) reasons.push({ key: 'reason_listed_unwanted', level: reasonLevel });
  if (categories.has('spam')) reasons.push({ key: 'reason_listed_spam', level: 'warn' });
  return { level, reasons };
}

export function decide(facts: HostFacts, signals?: PageSignals): Verdict {
  const reasons: Reason[] = [];
  let level: Level = 'ok';
  const raise = (l: Level) => {
    if (RANK[l] > RANK[level]) level = l;
  };

  const fromLists = listingReasons(facts.listings);
  raise(fromLists.level);
  reasons.push(...fromLists.reasons);

  if (facts.lookalike) {
    raise('warn');
    reasons.push({
      key: facts.lookalike.kind === 'similar' ? 'reason_lookalike' : 'reason_brand_in_name',
      params: [facts.lookalike.brand],
      level: 'warn',
    });
  }

  if (facts.ageDays !== null && facts.ageDays < NEW_DOMAIN_DAYS && !facts.isWellKnown) {
    raise('warn');
    reasons.push(
      facts.ageDays < 1
        ? { key: 'reason_new_domain_today', level: 'warn' }
        : { key: 'reason_new_domain', params: [String(facts.ageDays)], level: 'warn' },
    );
  }

  if (facts.isIp && !facts.isPrivate) {
    raise('warn');
    reasons.push({ key: 'reason_ip_host', level: 'warn' });
  }

  if (signals && signals.aiPhrases > 0) {
    raise('info');
    reasons.push({ key: 'reason_ai_phrases', level: 'info' });
  }

  const final = level as Level; // TS can't see that raise() changed it
  const asksForSecrets = !!signals && (signals.hasPasswordField || signals.hasCardField);
  const banner = final === 'warn' && asksForSecrets;
  if (banner) reasons.push({ key: signals!.hasCardField ? 'reason_card_on_risky' : 'reason_password_on_risky', level: 'warn' });

  // Reassurance for sites with nothing against them.
  if (final === 'ok' || final === 'info') {
    if (facts.listsChecked) reasons.push({ key: 'reason_no_listing', level: 'ok' });
    if (facts.isWellKnown) reasons.push({ key: 'reason_well_known', level: 'ok' });
    else if (facts.ageDays !== null && facts.ageDays >= 365) {
      const years = Math.floor(facts.ageDays / 365);
      reasons.push(
        years === 1
          ? { key: 'reason_age_one_year', level: 'ok' }
          : { key: 'reason_age_years', params: [String(years)], level: 'ok' },
      );
    }
  }
  if (!facts.listsChecked) reasons.push({ key: 'reason_lists_unreachable', level: 'info' });

  // Most serious first; the popup shows the first three.
  reasons.sort((a, b) => RANK[b.level] - RANK[a.level]);
  return { host: facts.host, level: final, reasons, banner };
}

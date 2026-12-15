import { browser, type Browser } from 'wxt/browser';
import topSites from '@/data/top-sites.json';
import { lookupLists, reportSite } from '@/lib/api';
import { parseHost } from '@/lib/domain';
import { checkableUrl } from '@/lib/url';
import { findLookalike } from '@/lib/lookalike';
import { msg } from '@/lib/i18n';
import type { Request } from '@/lib/messages';
import { fetchDomainAgeDays } from '@/lib/rdap';
import type { HostFacts, Level, PageSignals, Verdict } from '@/lib/types';
import { decide } from '@/lib/verdict';

const WELL_KNOWN = new Set<string>(topSites.domains);

const FACTS_TTL = 6 * 60 * 60 * 1000; // safety lists change often
const FACTS_TTL_OFFLINE = 5 * 60 * 1000; // retry soon when the API was down
const AGE_TTL = 7 * 24 * 60 * 60 * 1000; // registration dates don't change

// ---------- storage helpers ----------

async function getLocal<T>(key: string): Promise<T | undefined> {
  return (await browser.storage.local.get(key))[key] as T | undefined;
}
async function getSession<T>(key: string): Promise<T | undefined> {
  return (await browser.storage.session.get(key))[key] as T | undefined;
}

// ---------- facts about a host ----------

async function registrationTime(registrable: string): Promise<number | null> {
  const key = `reg:${registrable}`;
  const cached = await getLocal<{ t: number | null; expires: number }>(key);
  if (cached && cached.expires > Date.now()) return cached.t;
  const days = await fetchDomainAgeDays(registrable);
  const t = days === null ? null : Date.now() - days * 86_400_000;
  await browser.storage.local.set({ [key]: { t, expires: Date.now() + AGE_TTL } });
  return t;
}

const inFlight = new Map<string, Promise<HostFacts>>();

function getFacts(hostname: string): Promise<HostFacts> {
  const existing = inFlight.get(hostname);
  if (existing) return existing;
  const p = computeFacts(hostname).finally(() => inFlight.delete(hostname));
  inFlight.set(hostname, p);
  return p;
}

async function computeFacts(hostname: string): Promise<HostFacts> {
  const key = `f:${hostname}`;
  const cached = await getLocal<{ facts: HostFacts; expires: number }>(key);
  if (cached && cached.expires > Date.now()) return cached.facts;

  const parsed = parseHost(hostname);
  const isWellKnown = !!parsed.registrable && WELL_KNOWN.has(parsed.registrable);

  const [lists, regTime] = await Promise.all([
    lookupLists(parsed.host),
    parsed.registrable && !isWellKnown ? registrationTime(parsed.registrable) : Promise.resolve(null),
  ]);

  const facts: HostFacts = {
    host: parsed.host,
    registrable: parsed.registrable,
    isIp: parsed.isIp,
    isPrivate: parsed.isPrivate,
    isWellKnown,
    lookalike:
      parsed.registrable && parsed.suffix
        ? findLookalike({ host: parsed.host, registrable: parsed.registrable, suffix: parsed.suffix, isWellKnown })
        : null,
    ageDays: regTime === null ? null : Math.floor((Date.now() - regTime) / 86_400_000),
    listings: lists.listings,
    listsChecked: lists.reachable,
  };
  await browser.storage.local.set({
    [key]: { facts, expires: Date.now() + (lists.reachable ? FACTS_TTL : FACTS_TTL_OFFLINE) },
  });
  return facts;
}

// ---------- verdicts ----------

function unknownVerdict(host: string): Verdict {
  return { host, level: 'unknown', reasons: [{ key: 'reason_not_checked', level: 'info' }], banner: false };
}

async function verdictFor(url: string | undefined, signals?: PageSignals): Promise<Verdict | null> {
  const u = checkableUrl(url);
  if (!u) return null;
  const parsed = parseHost(u.hostname);
  if (parsed.isPrivate) return unknownVerdict(parsed.host);
  return decide(await getFacts(parsed.host), signals);
}

// ---------- toolbar icon ----------

const ICON_STATE: Record<Level, string> = {
  unknown: 'plain',
  checking: 'checking',
  ok: 'ok',
  info: 'info',
  warn: 'warn',
  danger: 'danger',
};

async function setIcon(tabId: number, level: Level) {
  const state = ICON_STATE[level];
  try {
    await browser.action.setIcon({
      tabId,
      path: { 16: `/icon/state-${state}-16.png`, 32: `/icon/state-${state}-32.png` },
    });
    const title = msg(`title_${level}`);
    await browser.action.setTitle({ tabId, title: `Owlert: ${title}` });
  } catch {
    // The tab was closed while we were checking.
  }
}

// ---------- the danger page ----------

const lastRedirect = new Map<number, string>();

async function maybeBlock(tabId: number, url: string, verdict: Verdict) {
  if (verdict.level !== 'danger') return;
  if (await getSession<boolean>(`allow:${verdict.host}`)) return;
  if (lastRedirect.get(tabId) === url) return;
  lastRedirect.set(tabId, url);
  const warning = browser.runtime.getURL('/warning.html') + '?u=' + encodeURIComponent(url);
  await browser.tabs.update(tabId, { url: warning }).catch(() => {});
}

// ---------- the current page in each tab ----------

interface TabState {
  url: string;
  signals: PageSignals | null;
}

async function refreshTab(tabId: number, url: string, signals: PageSignals | null) {
  const verdict = await verdictFor(url, signals ?? undefined);
  // The tab may have moved on while we waited for the lists.
  const current = await getSession<TabState>(`t:${tabId}`);
  if (current && current.url !== url) return verdict;
  await setIcon(tabId, verdict?.level ?? 'unknown');
  if (verdict) await maybeBlock(tabId, url, verdict);
  return verdict;
}

export default defineBackground(() => {
  // Start the lookup as early as possible, so a dangerous page can be stopped before it loads.
  browser.webNavigation.onBeforeNavigate.addListener(async (d) => {
    if (d.frameId !== 0 || !checkableUrl(d.url)) return;
    const verdict = await verdictFor(d.url);
    if (verdict) await maybeBlock(d.tabId, d.url, verdict);
  });

  const showVerdictFor = async (tabId: number, url: string) => {
    await browser.storage.session.set({ [`t:${tabId}`]: { url, signals: null } satisfies TabState });
    if (!checkableUrl(url)) {
      await setIcon(tabId, 'unknown');
      return;
    }
    await setIcon(tabId, 'checking');
    await refreshTab(tabId, url, null);
  };

  browser.webNavigation.onCommitted.addListener(async (d) => {
    if (d.frameId === 0) await showVerdictFor(d.tabId, d.url);
  });

  // Pages that fail to load ("This site can't be reached") never commit, but the tab
  // still shows their address. Scam look-alikes are often parked or offline, so judge
  // them too. ERR_ABORTED means the navigation was cancelled and the tab stayed put.
  browser.webNavigation.onErrorOccurred.addListener(async (d) => {
    if (d.frameId !== 0 || d.error === 'net::ERR_ABORTED') return;
    await showVerdictFor(d.tabId, d.url);
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    lastRedirect.delete(tabId);
    browser.storage.session.remove(`t:${tabId}`);
  });

  browser.runtime.onMessage.addListener((msg: Request, sender, sendResponse) => {
    handle(msg, sender).then(sendResponse, () => sendResponse({ verdict: null }));
    return true; // keep the channel open for the async answer
  });
});

async function handle(msg: Request, sender: Browser.runtime.MessageSender): Promise<unknown> {
  switch (msg.type) {
    case 'verdict-for-tab': {
      const tab = await browser.tabs.get(msg.tabId);
      const state = await getSession<TabState>(`t:${msg.tabId}`);
      const signals = state && state.url === tab.url ? state.signals : null;
      return { verdict: await verdictFor(tab.url, signals ?? undefined) };
    }
    case 'verdict-for-url':
      return { verdict: await verdictFor(msg.url) };
    case 'page-signals': {
      const tabId = sender.tab?.id;
      const url = sender.tab?.url ?? sender.url;
      if (tabId === undefined || !url) return { verdict: null };
      await browser.storage.session.set({ [`t:${tabId}`]: { url, signals: msg.signals } satisfies TabState });
      return { verdict: await refreshTab(tabId, url, msg.signals) };
    }
    case 'allow-host':
      await browser.storage.session.set({ [`allow:${msg.host}`]: true });
      return { ok: true };
    case 'report':
      return { ok: await reportSite(msg.host, msg.kind, msg.note) };
  }
}

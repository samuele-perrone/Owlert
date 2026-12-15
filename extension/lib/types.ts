export type Level = 'checking' | 'ok' | 'info' | 'warn' | 'danger' | 'unknown';

/** A reason is an i18n message key plus its substitutions, so the popup can translate it. */
export interface Reason {
  key: string;
  params?: string[];
  level: Exclude<Level, 'checking' | 'unknown'>;
}

export type ListingCategory = 'phishing' | 'malware' | 'unwanted' | 'spam';

export interface Listing {
  source: string;
  category: ListingCategory;
}

/** Facts about a host. Cached per host; they don't depend on the page. */
export interface HostFacts {
  host: string;
  registrable: string | null;
  isIp: boolean;
  isPrivate: boolean;
  isWellKnown: boolean;
  lookalike: { brand: string; kind: 'similar' | 'uses-name' } | null;
  /** Days since the domain was registered, or null when the registry doesn't say. */
  ageDays: number | null;
  listings: Listing[];
  /** False when the Owlert API couldn't be reached. */
  listsChecked: boolean;
}

/** Signals the content script reads from the page itself. */
export interface PageSignals {
  hasPasswordField: boolean;
  hasCardField: boolean;
  aiPhrases: number;
}

export interface Verdict {
  host: string;
  level: Level;
  reasons: Reason[];
  /** Show the in-page banner (risky site + the page asks for a password or card). */
  banner: boolean;
}

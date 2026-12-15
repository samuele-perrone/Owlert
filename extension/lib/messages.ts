// Messages between the popup / warning page / content script and the background worker.
import { browser } from 'wxt/browser';
import type { PageSignals, Verdict } from './types.ts';

export type Request =
  | { type: 'verdict-for-tab'; tabId: number }
  | { type: 'verdict-for-url'; url: string }
  | { type: 'page-signals'; signals: PageSignals }
  | { type: 'allow-host'; host: string }
  | { type: 'report'; host: string; kind: 'false-alarm' | 'scam'; note: string };

export type Response = { verdict: Verdict | null } | { ok: boolean };

export function send<T extends Response>(req: Request): Promise<T> {
  return browser.runtime.sendMessage(req) as Promise<T>;
}

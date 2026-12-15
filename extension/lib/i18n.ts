import { browser } from 'wxt/browser';

/** Looks up a message from public/_locales. Keys are built at runtime, so they're plain strings here. */
export function msg(key: string, params?: string[]): string {
  const get = browser.i18n.getMessage as (key: string, substitutions?: string[]) => string;
  return get(key, params) || key;
}

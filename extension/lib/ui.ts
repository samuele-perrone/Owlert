// Small helpers shared by the popup and the warning page.
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/fredoka/600.css';
import '@/assets/ui.css';
import { browser } from 'wxt/browser';
import { msg } from './i18n.ts';
import { defang } from './url.ts';
import type { Reason } from './types.ts';

export const t = msg;

export function $(sel: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
}

export function renderReasons(list: HTMLElement, reasons: Reason[], max = 3) {
  list.replaceChildren(
    ...reasons.slice(0, max).map((r) => {
      const li = document.createElement('li');
      li.textContent = t(r.key, r.params);
      return li;
    }),
  );
}

/** Fills every [data-i18n] element with its translated text. */
export function translatePage() {
  document.documentElement.lang = browser.i18n.getUILanguage();
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n!);
  }
}

export async function applyTextSize() {
  const { largeText } = await browser.storage.sync.get('largeText');
  document.documentElement.classList.toggle('large', !!largeText);
  return !!largeText;
}

export async function setLargeText(on: boolean) {
  await browser.storage.sync.set({ largeText: on });
  document.documentElement.classList.toggle('large', on);
}

/** Copies an "is this safe?" message with a link that can't be clicked by accident. */
export async function copyAskMessage(host: string, status: HTMLElement, box: HTMLElement) {
  const text = t('ask_message', [defang(host)]);
  box.textContent = text;
  box.hidden = false;
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = t('ask_copied');
  } catch {
    status.textContent = t('ask_copy_failed');
  }
  status.hidden = false;
}

export async function goSomewhereSafe(tabId?: number) {
  const id = tabId ?? (await browser.tabs.getCurrent())?.id;
  if (id !== undefined) await browser.tabs.update(id, { url: 'chrome://newtab/' });
}

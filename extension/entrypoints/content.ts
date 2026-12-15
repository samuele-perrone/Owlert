// Reads a few harmless signals from the page (does it ask for a password or card?
// does it contain leftover AI chatbot text?) and shows the "be careful" banner when
// a risky site asks for secrets. Nothing from the page is sent off the device.
import { browser } from 'wxt/browser';
import { msg } from '@/lib/i18n';
import type { Request } from '@/lib/messages';
import { owlSvg } from '@/lib/owl';
import type { PageSignals, Verdict } from '@/lib/types';

/** Phrases AI chat tools leave behind when their output is pasted without reading. */
const AI_PHRASES = [
  'as an ai language model',
  'as a large language model',
  'as of my last knowledge update',
  'as of my knowledge cutoff',
  "i'm sorry, but i can't assist with that",
  'i cannot fulfill this request',
  'regenerate response',
  'certainly! here is',
  "certainly! here's",
];

const CARD_HINTS = /(cc-number|card.?number|cardnum|credit.?card|\bcvv\b|\bcvc\b|security.?code)/i;

function readSignals(): PageSignals {
  const hasPasswordField = !!document.querySelector('input[type="password"]');
  let hasCardField = !!document.querySelector('input[autocomplete="cc-number"], input[autocomplete="cc-csc"]');
  if (!hasCardField) {
    for (const input of document.querySelectorAll<HTMLInputElement>('input')) {
      const hint = `${input.name} ${input.id} ${input.placeholder} ${input.getAttribute('aria-label') ?? ''}`;
      if (CARD_HINTS.test(hint)) {
        hasCardField = true;
        break;
      }
    }
  }
  const text = (document.body?.innerText ?? '').slice(0, 200_000).toLowerCase().replace(/[’]/g, "'");
  const aiPhrases = AI_PHRASES.filter((p) => text.includes(p)).length;
  return { hasPasswordField, hasCardField, aiPhrases };
}

const t = msg;

function showBanner(verdict: Verdict) {
  if (document.getElementById('owlert-banner-host')) return;
  const host = document.createElement('div');
  host.id = 'owlert-banner-host';
  const root = host.attachShadow({ mode: 'closed' });
  const first = verdict.reasons.find((r) => r.level === 'warn' && !r.key.endsWith('_on_risky'));
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .bar { position: fixed; z-index: 2147483647; left: 50%; top: 16px; transform: translateX(-50%);
        width: min(640px, calc(100vw - 32px)); box-sizing: border-box; display: flex; gap: 14px; align-items: center;
        padding: 14px 16px; border-radius: 16px; background: #FFF7E6; color: #1B1405; border: 2px solid #F0A824;
        box-shadow: 0 12px 40px -12px rgba(0,0,0,.45); font: 17px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
      svg { flex: none; width: 52px; height: 52px; }
      .txt { flex: 1; min-width: 0; }
      b { display: block; font-size: 19px; margin-bottom: 2px; }
      button { flex: none; font: 600 16px system-ui, sans-serif; padding: 10px 16px; min-height: 44px; border-radius: 10px;
        border: 0; background: #234B5A; color: #fff; cursor: pointer; }
      button:focus-visible { outline: 3px solid #2F7BD0; outline-offset: 2px; }
      @media (max-width: 520px) { .bar { flex-wrap: wrap; } button { width: 100%; } }
    </style>
    <div class="bar" role="alert">
      ${owlSvg('warn', { size: 52, ring: '#FFF7E6' })}
      <div class="txt">
        <b>${t('banner_title')}</b>
        ${first ? `<span></span> ` : ''}${t('banner_body')}
      </div>
      <button type="button">${t('banner_dismiss')}</button>
    </div>`;
  if (first) root.querySelector('.txt span')!.textContent = t(first.key, first.params);
  root.querySelector('button')!.addEventListener('click', () => host.remove());
  document.documentElement.appendChild(host);
}

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_idle',
  main() {
    let lastSent = '';
    const report = async () => {
      const signals = readSignals();
      const key = JSON.stringify(signals);
      if (key === lastSent) return;
      lastSent = key;
      const req: Request = { type: 'page-signals', signals };
      const res = (await browser.runtime.sendMessage(req).catch(() => null)) as { verdict: Verdict | null } | null;
      if (res?.verdict?.banner) showBanner(res.verdict);
    };
    report();

    // Login forms often appear after the page loads (single-page apps, pop-up sign-in).
    let timer: ReturnType<typeof setTimeout> | undefined;
    let checks = 0;
    const observer = new MutationObserver(() => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (++checks > 10) observer.disconnect();
        report();
      }, 1500);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  },
});

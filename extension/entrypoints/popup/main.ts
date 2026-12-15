import { browser } from 'wxt/browser';
import { send } from '@/lib/messages';
import { owlSvg, type OwlState } from '@/lib/owl';
import type { Level, Verdict } from '@/lib/types';
import { $, applyTextSize, copyAskMessage, goSomewhereSafe, renderReasons, setLargeText, t, translatePage } from '@/lib/ui';

const OWL: Record<Level, OwlState> = {
  checking: 'checking',
  unknown: 'plain',
  ok: 'ok',
  info: 'info',
  warn: 'warn',
  danger: 'danger',
};

const card = $('#card');

function render(level: Level, verdict: Verdict | null) {
  card.className = `level-${level}`;
  $('#owl').innerHTML = owlSvg(OWL[level], { size: 60, ring: 'var(--tint)' });
  $('#title').textContent = t(`title_${level}`);
  $('#host').textContent = verdict?.host ?? '';
  renderReasons($('#reasons'), verdict?.reasons ?? []);

  const note = $('#note');
  const noteKey = level === 'ok' || level === 'info' || level === 'warn' ? `note_${level}` : null;
  note.hidden = !noteKey;
  if (noteKey) note.textContent = t(noteKey);

  $('#danger-actions').hidden = level !== 'danger' && level !== 'warn';
  $('#report').hidden = !verdict || level === 'unknown' || level === 'checking';
}

async function main() {
  translatePage();
  const large = await applyTextSize();
  const toggle = $('#large-text') as HTMLInputElement;
  toggle.checked = large;
  toggle.addEventListener('change', () => setLargeText(toggle.checked));

  render('checking', null);

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return render('unknown', null);

  // The warning page lives on our own origin; show the verdict for the page it stopped.
  let verdict: Verdict | null;
  const warningPrefix = browser.runtime.getURL('/warning.html');
  if (tab.url?.startsWith(warningPrefix)) {
    const blocked = new URL(tab.url).searchParams.get('u') ?? '';
    verdict = (await send<{ verdict: Verdict | null }>({ type: 'verdict-for-url', url: blocked })).verdict;
  } else {
    verdict = (await send<{ verdict: Verdict | null }>({ type: 'verdict-for-tab', tabId: tab.id })).verdict;
  }
  render(verdict?.level ?? 'unknown', verdict);
  if (!verdict) return;

  $('#leave').addEventListener('click', async () => {
    await goSomewhereSafe(tab.id);
    window.close();
  });
  $('#ask').addEventListener('click', () => copyAskMessage(verdict.host, $('#ask-status'), $('#ask-box')));

  const form = $('#report-form');
  const status = $('#report-status');
  $('#report-open').addEventListener('click', () => {
    form.hidden = false;
    $('#report-open').hidden = true;
  });
  $('#report-cancel').addEventListener('click', () => {
    form.hidden = true;
    $('#report-open').hidden = false;
  });
  const submit = async (kind: 'false-alarm' | 'scam') => {
    const res = await send<{ ok: boolean }>({ type: 'report', host: verdict.host, kind, note: `level=${verdict.level}` });
    form.hidden = true;
    status.hidden = false;
    status.textContent = t(res.ok ? 'report_thanks' : 'report_failed');
  };
  $('#report-fine').addEventListener('click', () => submit('false-alarm'));
  $('#report-scam').addEventListener('click', () => submit('scam'));
}

main();

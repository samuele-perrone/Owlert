import { checkableUrl } from '@/lib/url';
import { send } from '@/lib/messages';
import { owlSvg } from '@/lib/owl';
import type { Verdict } from '@/lib/types';
import { $, applyTextSize, copyAskMessage, goSomewhereSafe, renderReasons, setLargeText, translatePage } from '@/lib/ui';

async function main() {
  translatePage();
  $('#owl').innerHTML = owlSvg('danger', { size: 112, ring: 'var(--surface)' });

  const large = await applyTextSize();
  const toggle = $('#large-text') as HTMLInputElement;
  toggle.checked = large;
  toggle.addEventListener('change', () => setLargeText(toggle.checked));

  const blockedUrl = new URLSearchParams(location.search).get('u') ?? '';
  const u = checkableUrl(blockedUrl);
  const host = u?.hostname ?? '';
  $('#host').textContent = host;

  const { verdict } = await send<{ verdict: Verdict | null }>({ type: 'verdict-for-url', url: blockedUrl });
  renderReasons($('#reasons'), verdict?.reasons ?? []);

  $('#leave').addEventListener('click', () => goSomewhereSafe());
  $('#proceed-no').addEventListener('click', () => goSomewhereSafe());
  $('#ask').addEventListener('click', () => copyAskMessage(host, $('#ask-status'), $('#ask-box')));

  $('#proceed').addEventListener('click', () => {
    $('#confirm').hidden = false;
    $('#proceed').hidden = true;
    $('#proceed-no').focus();
  });
  $('#proceed-yes').addEventListener('click', async () => {
    if (!u) return;
    await send({ type: 'allow-host', host: u.hostname.toLowerCase() });
    location.replace(u.href);
  });

  // Keep the keyboard on the safe choice.
  $('#leave').focus();
}

main();

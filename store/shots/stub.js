// Stands in for the Chrome extension APIs so the real popup and warning page can be
// rendered in a normal tab with example data, for store screenshots.
// Scenario is picked with ?s=danger|warn|ok|info.
(function () {
  const SCENARIOS = {
    danger: {
      host: 'mybank-secure-login.top',
      level: 'danger',
      reasons: [
        { key: 'reason_listed_phishing_many', params: ['2'], level: 'danger' },
        { key: 'reason_new_domain', params: ['3'], level: 'warn' },
      ],
    },
    warn: {
      host: 'parcel-redelivery-fee.com',
      level: 'warn',
      reasons: [
        { key: 'reason_new_domain', params: ['2'], level: 'warn' },
        { key: 'reason_listed_spam', level: 'warn' },
        { key: 'reason_card_on_risky', level: 'warn' },
      ],
    },
    ok: {
      host: 'wikipedia.org',
      level: 'ok',
      reasons: [
        { key: 'reason_no_listing', level: 'ok' },
        { key: 'reason_well_known', level: 'ok' },
      ],
    },
    info: {
      host: 'daily-health-tips-now.net',
      level: 'info',
      reasons: [
        { key: 'reason_ai_phrases', level: 'info' },
        { key: 'reason_no_listing', level: 'ok' },
        { key: 'reason_age_years', params: ['3'], level: 'ok' },
      ],
    },
  };
  const q = new URLSearchParams(location.search);
  const s = SCENARIOS[q.get('s') || 'danger'];
  const verdict = { host: s.host, level: s.level, reasons: s.reasons, banner: false };

  const xhr = new XMLHttpRequest();
  xhr.open('GET', '/_locales/en/messages.json', false);
  xhr.send();
  const messages = JSON.parse(xhr.responseText);
  const getMessage = (key, subs) => {
    const m = messages[key];
    if (!m) return '';
    let text = m.message;
    (subs || []).forEach((v, i) => (text = text.split('$' + (i + 1)).join(v)));
    return text;
  };
  const store = { get: async () => ({}), set: async () => {} };

  globalThis.chrome = {
    runtime: {
      id: 'owlert-screenshots',
      getURL: (p) => location.origin + p,
      sendMessage: async () => ({ verdict, ok: true }),
    },
    tabs: {
      query: async () => [{ id: 1, url: 'https://' + s.host + '/' }],
      getCurrent: async () => ({ id: 1 }),
      update: async () => {},
    },
    i18n: { getMessage, getUILanguage: () => 'en' },
    storage: { sync: store, local: store, session: store },
  };
  // The warning page focuses its main button; hide the focus ring in screenshots.
  window.addEventListener('load', () => setTimeout(() => document.activeElement && document.activeElement.blur(), 500));
})();

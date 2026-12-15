// URL helpers with no dependencies, safe to use in the popup and warning page.

/** Only ordinary web pages get checked. */
export function checkableUrl(url: string | undefined): URL | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname) return null;
    return u;
  } catch {
    return null;
  }
}

/** "mybank-login.top" → "mybank-login[.]top", so a shared warning can't be clicked by accident. */
export function defang(host: string): string {
  return host.replace(/\./g, '[.]');
}

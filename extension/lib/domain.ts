import { parse } from 'tldts';

export interface ParsedHost {
  host: string;
  registrable: string | null;
  suffix: string | null;
  isIp: boolean;
  /** localhost, LAN addresses, .local / .internal names: never checked. */
  isPrivate: boolean;
}

const PRIVATE_IP = [/^10\./, /^127\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^\[?::1\]?$/, /^\[?f[cd]/i, /^\[?fe80/i];

export function parseHost(host: string): ParsedHost {
  const h = host.toLowerCase().replace(/\.$/, '');
  const p = parse(h, { allowPrivateDomains: false });
  const isIp = !!p.isIp;
  const isPrivate =
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h.endsWith('.lan') ||
    (isIp && PRIVATE_IP.some((re) => re.test(h))) ||
    (!isIp && !p.isIcann);
  return { host: h, registrable: p.domain ?? null, suffix: p.publicSuffix ?? null, isIp, isPrivate };
}

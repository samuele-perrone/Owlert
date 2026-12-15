// Spots addresses that copy a famous brand: "paypa1.com", "rnicrosoft.com",
// "аpple.com" (Cyrillic а), or "netflix-billing-update.top".
import { toUnicode } from './punycode.ts';

export interface Brand {
  /** Name shown to people. */
  name: string;
  /** Lower-case label as it appears in addresses. */
  label: string;
  /** Official registrable domains. Domains on the well-known list are also trusted. */
  domains: string[];
  /**
   * True when the word is rarely used for anything else, so "paypal" anywhere in an
   * address is suspicious. Common words ("apple", "chase") need a lure word too.
   */
  distinctive: boolean;
}

export const BRANDS: Brand[] = [
  { name: 'PayPal', label: 'paypal', domains: ['paypal.com', 'paypal.me'], distinctive: true },
  { name: 'Apple', label: 'apple', domains: ['apple.com'], distinctive: false },
  { name: 'iCloud', label: 'icloud', domains: ['icloud.com'], distinctive: true },
  { name: 'Microsoft', label: 'microsoft', domains: ['microsoft.com', 'microsoftonline.com', 'live.com'], distinctive: true },
  { name: 'Outlook', label: 'outlook', domains: ['outlook.com', 'live.com'], distinctive: false },
  { name: 'Office 365', label: 'office365', domains: ['office.com', 'microsoft.com'], distinctive: true },
  { name: 'Google', label: 'google', domains: ['google.com'], distinctive: true },
  { name: 'Gmail', label: 'gmail', domains: ['gmail.com', 'google.com'], distinctive: true },
  { name: 'YouTube', label: 'youtube', domains: ['youtube.com'], distinctive: true },
  { name: 'Facebook', label: 'facebook', domains: ['facebook.com'], distinctive: true },
  { name: 'Instagram', label: 'instagram', domains: ['instagram.com'], distinctive: true },
  { name: 'WhatsApp', label: 'whatsapp', domains: ['whatsapp.com'], distinctive: true },
  { name: 'Amazon', label: 'amazon', domains: ['amazon.com'], distinctive: true },
  { name: 'Netflix', label: 'netflix', domains: ['netflix.com'], distinctive: true },
  { name: 'eBay', label: 'ebay', domains: ['ebay.com'], distinctive: true },
  { name: 'DHL', label: 'dhl', domains: ['dhl.com'], distinctive: false },
  { name: 'FedEx', label: 'fedex', domains: ['fedex.com'], distinctive: true },
  { name: 'UPS', label: 'ups', domains: ['ups.com'], distinctive: false },
  { name: 'USPS', label: 'usps', domains: ['usps.com'], distinctive: true },
  { name: 'Royal Mail', label: 'royalmail', domains: ['royalmail.com'], distinctive: true },
  { name: 'Evri', label: 'evri', domains: ['evri.com'], distinctive: false },
  { name: 'DPD', label: 'dpd', domains: ['dpd.com', 'dpd.co.uk'], distinctive: false },
  { name: 'Coinbase', label: 'coinbase', domains: ['coinbase.com'], distinctive: true },
  { name: 'Binance', label: 'binance', domains: ['binance.com'], distinctive: true },
  { name: 'MetaMask', label: 'metamask', domains: ['metamask.io'], distinctive: true },
  { name: 'Wells Fargo', label: 'wellsfargo', domains: ['wellsfargo.com'], distinctive: true },
  { name: 'Bank of America', label: 'bankofamerica', domains: ['bankofamerica.com'], distinctive: true },
  { name: 'Chase', label: 'chase', domains: ['chase.com'], distinctive: false },
  { name: 'Barclays', label: 'barclays', domains: ['barclays.co.uk', 'barclays.com'], distinctive: true },
  { name: 'HSBC', label: 'hsbc', domains: ['hsbc.com', 'hsbc.co.uk'], distinctive: true },
  { name: 'Santander', label: 'santander', domains: ['santander.co.uk', 'santander.com'], distinctive: true },
  { name: 'NatWest', label: 'natwest', domains: ['natwest.com'], distinctive: true },
  { name: 'Lloyds Bank', label: 'lloydsbank', domains: ['lloydsbank.com'], distinctive: true },
  { name: 'Citibank', label: 'citibank', domains: ['citibank.com', 'citi.com'], distinctive: true },
  { name: 'American Express', label: 'americanexpress', domains: ['americanexpress.com'], distinctive: true },
  { name: 'Mastercard', label: 'mastercard', domains: ['mastercard.com'], distinctive: true },
  { name: 'Visa', label: 'visa', domains: ['visa.com'], distinctive: false },
  { name: 'DocuSign', label: 'docusign', domains: ['docusign.com', 'docusign.net'], distinctive: true },
  { name: 'Dropbox', label: 'dropbox', domains: ['dropbox.com'], distinctive: true },
  { name: 'LinkedIn', label: 'linkedin', domains: ['linkedin.com'], distinctive: true },
  { name: 'Adobe', label: 'adobe', domains: ['adobe.com'], distinctive: true },
  { name: 'Steam', label: 'steamcommunity', domains: ['steamcommunity.com'], distinctive: true },
  { name: 'Steam', label: 'steampowered', domains: ['steampowered.com'], distinctive: true },
  { name: 'Roblox', label: 'roblox', domains: ['roblox.com'], distinctive: true },
  { name: 'Spotify', label: 'spotify', domains: ['spotify.com'], distinctive: true },
  { name: 'Disney+', label: 'disneyplus', domains: ['disneyplus.com'], distinctive: true },
  { name: 'Booking.com', label: 'booking', domains: ['booking.com'], distinctive: false },
  { name: 'Airbnb', label: 'airbnb', domains: ['airbnb.com'], distinctive: true },
  { name: 'Poste Italiane', label: 'poste', domains: ['poste.it'], distinctive: false },
];

/** Words scammers put next to a brand name to make a link look official. */
const LURE_WORDS = new Set([
  'login', 'signin', 'logon', 'secure', 'security', 'verify', 'verification', 'account', 'accounts',
  'update', 'support', 'help', 'billing', 'invoice', 'payment', 'pay', 'refund', 'wallet', 'confirm',
  'auth', 'unlock', 'locked', 'suspended', 'banking', 'online', 'service', 'services', 'customer',
  'delivery', 'parcel', 'track', 'tracking', 'redelivery', 'claim', 'reward', 'gift', 'bonus', 'id',
]);

/** Letters and digit swaps that look alike at a glance, mapped to the Latin letter they imitate. */
const CONFUSABLE: Record<string, string> = {
  // Cyrillic
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j',
  'ѕ': 's', 'ԁ': 'd', 'һ': 'h', 'ӏ': 'l', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', 'п': 'n',
  // Greek
  'α': 'a', 'ο': 'o', 'ρ': 'p', 'ν': 'v', 'ι': 'i', 'κ': 'k', 'τ': 't', 'υ': 'u',
  // Latin look-alikes
  'ɡ': 'g', 'ı': 'i', 'ł': 'l', 'ß': 'b',
  // Accented letters
  'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'å': 'a', 'ã': 'a', 'è': 'e', 'é': 'e', 'ê': 'e', 'ë': 'e',
  'ì': 'i', 'í': 'i', 'î': 'i', 'ï': 'i', 'ò': 'o', 'ó': 'o', 'ô': 'o', 'ö': 'o', 'õ': 'o', 'ø': 'o',
  'ù': 'u', 'ú': 'u', 'û': 'u', 'ü': 'u', 'ñ': 'n', 'ç': 'c', 'ý': 'y', 'ÿ': 'y',
  // Digits
  '0': 'o', '1': 'l', '3': 'e', '5': 's', '7': 't', '4': 'a',
};

/** Reduces a label to the letters a reader would think they see. */
export function skeleton(label: string): string {
  let out = '';
  for (const ch of label.toLowerCase()) out += CONFUSABLE[ch] ?? ch;
  return out.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/[il]/g, 'l');
}

export function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]!;
      prev[j] = Math.min(tmp + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length]!;
}

export interface LookalikeInput {
  /** Full hostname, may be punycode. */
  host: string;
  /** Registrable domain, e.g. "example.co.uk". */
  registrable: string;
  /** Public suffix, e.g. "co.uk". */
  suffix: string;
  isWellKnown: boolean;
}

export function findLookalike(input: LookalikeInput): { brand: string; kind: 'similar' | 'uses-name' } | null {
  if (input.isWellKnown) return null;
  const registrable = input.registrable.toLowerCase();

  const unicodeHost = toUnicode(input.host.toLowerCase());
  const unicodeRegistrable = toUnicode(registrable);
  const mainLabel = unicodeRegistrable.slice(0, -(input.suffix.length + 1));
  const mainSkeleton = skeleton(mainLabel);

  const official = (b: Brand) => b.domains.includes(registrable);

  // 1. The main name is a disguised copy: "paypa1", "rnicrosoft", "аpple", "amazom".
  for (const b of BRANDS) {
    if (official(b)) return null;
    const target = skeleton(b.label);
    if (mainLabel === b.label) continue; // exact name on another ending, handled below
    if (mainSkeleton === target) return { brand: b.name, kind: 'similar' };
    // One-letter typos only for distinctive names: "cooking" must not match "booking".
    if (b.distinctive && b.label.length >= 6 && mainLabel.length >= 6 && editDistance(mainSkeleton, target) === 1) {
      return { brand: b.name, kind: 'similar' };
    }
  }

  // 2. The brand name appears as a word in the address: "paypal.com.secure-login.top",
  //    "netflix-billing.com", "amazon.shop" (not an official Amazon domain).
  const hostWithoutSuffix = unicodeHost.slice(0, -(input.suffix.length + 1));
  const words = hostWithoutSuffix.split(/[.\-_]+/).filter(Boolean);
  const hasLure = words.some((w) => LURE_WORDS.has(w));
  for (const b of BRANDS) {
    if (!words.some((w) => w === b.label)) continue;
    if (b.distinctive || hasLure) return { brand: b.name, kind: 'uses-name' };
  }
  return null;
}

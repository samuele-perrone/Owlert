// The Owlert owl, drawn on a 128×128 grid. Single source for the toolbar PNGs
// (scripts/render-icons.ts), the popup and the warning page.

export type OwlState = 'plain' | 'checking' | 'ok' | 'info' | 'warn' | 'danger';

export const OWL_COLORS = {
  owl: '#234B5A',
  face: '#E6F2EF',
  ink: '#0F2129',
  amber: '#F5A524',
  tile: '#D7E9EE',
  ok: '#1F9D63',
  info: '#2F7BD0',
  warn: '#F0A824',
  danger: '#D64040',
  wait: '#7D919A',
} as const;

const c = OWL_COLORS;

const BODY_PATH =
  'M30 54 L22 16 L50 30 C55 28 59 27 64 27 C69 27 73 28 78 30 L106 16 L98 54 L98 82 C98 102 83 114 64 114 C45 114 30 102 30 82 Z';

function body(detail: boolean): string {
  return [
    `<path d="M30 54 L22 16 L50 30 C55 28 59 27 64 27 C69 27 73 28 78 30 L106 16 L98 54 L98 82 C98 102 83 114 64 114 C45 114 30 102 30 82 Z" fill="${c.owl}" stroke="${c.owl}" stroke-width="8" stroke-linejoin="round"/>`,
    `<circle cx="47" cy="60" r="18.5" fill="${c.face}"/>`,
    `<circle cx="81" cy="60" r="18.5" fill="${c.face}"/>`,
    `<path d="M58.5 73 L69.5 73 L64 83 Z" fill="${c.amber}" stroke="${c.amber}" stroke-width="3" stroke-linejoin="round"/>`,
    detail
      ? `<path d="M49 95 q4.5 4.5 9 0 M59.5 101 q4.5 4.5 9 0 M70 95 q4.5 4.5 9 0" fill="none" stroke="${c.face}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`
      : '',
  ].join('');
}

function eyes(kind: 'open' | 'happy' | 'wide' | 'side' | 'squint', detail: boolean): string {
  const shine = detail
    ? `<circle cx="49.5" cy="57.5" r="2" fill="#fff"/><circle cx="83.5" cy="57.5" r="2" fill="#fff"/>`
    : '';
  switch (kind) {
    case 'happy':
      return `<path d="M38 63 Q47 52 56 63 M72 63 Q81 52 90 63" fill="none" stroke="${c.ink}" stroke-width="5" stroke-linecap="round"/>`;
    case 'wide':
      return `<circle cx="47" cy="60" r="14" fill="${c.amber}"/><circle cx="81" cy="60" r="14" fill="${c.amber}"/><circle cx="47" cy="60" r="3.8" fill="${c.ink}"/><circle cx="81" cy="60" r="3.8" fill="${c.ink}"/>`;
    case 'side':
      return `<circle cx="47" cy="60" r="10.5" fill="${c.amber}"/><circle cx="81" cy="60" r="10.5" fill="${c.amber}"/><circle cx="51.5" cy="61" r="5.5" fill="${c.ink}"/><circle cx="85.5" cy="61" r="5.5" fill="${c.ink}"/>`;
    case 'squint':
      return `<circle cx="47" cy="61" r="10.5" fill="${c.amber}"/><circle cx="81" cy="61" r="10.5" fill="${c.amber}"/><circle cx="47" cy="62" r="5.5" fill="${c.ink}"/><circle cx="81" cy="62" r="5.5" fill="${c.ink}"/><path d="M35 52 L58 56 M93 52 L70 56" fill="none" stroke="${c.owl}" stroke-width="7" stroke-linecap="round"/>`;
    default:
      return `<circle cx="47" cy="60" r="10.5" fill="${c.amber}"/><circle cx="81" cy="60" r="10.5" fill="${c.amber}"/><circle cx="47" cy="60" r="5.5" fill="${c.ink}"/><circle cx="81" cy="60" r="5.5" fill="${c.ink}"/>${shine}`;
  }
}

function badge(state: OwlState, ring: string): string {
  const circle = (fill: string) =>
    `<circle cx="101" cy="101" r="21" fill="${fill}" style="stroke:${ring}" stroke-width="5"/>`;
  switch (state) {
    case 'ok':
      return circle(c.ok) + `<path d="M91.5 101.5 L98 108 L110.5 95" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'info':
      return circle(c.info) + `<circle cx="101" cy="91.5" r="3.6" fill="#fff"/><path d="M101 99 L101 110" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
    case 'warn':
      return circle(c.warn) + `<path d="M101 90 L101 103" stroke="#3A2600" stroke-width="6" stroke-linecap="round"/><circle cx="101" cy="111" r="3.6" fill="#3A2600"/>`;
    case 'danger':
      return circle(c.danger) + `<path d="M94 94 L108 108 M108 94 L94 108" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
    case 'checking':
      return circle(c.wait) + `<circle cx="92" cy="101" r="3.3" fill="#fff"/><circle cx="101" cy="101" r="3.3" fill="#fff"/><circle cx="110" cy="101" r="3.3" fill="#fff"/>`;
    default:
      return '';
  }
}

const EYES: Record<OwlState, Parameters<typeof eyes>[0]> = {
  plain: 'open',
  checking: 'side',
  ok: 'happy',
  info: 'open',
  warn: 'squint',
  danger: 'wide',
};

export interface OwlOptions {
  /** Size attribute on the <svg>. Defaults to 128. */
  size?: number;
  /** Colour of the cut-out ring around the badge; match the background behind the owl. */
  ring?: string;
  /** Background tile colour, or omit for a transparent background. */
  tile?: string;
  /** Feathers and eye highlights. Turn off for 16–19 px renders. */
  detail?: boolean;
}

export function owlSvg(state: OwlState, opts: OwlOptions = {}): string {
  const size = opts.size ?? 128;
  const detail = opts.detail ?? size > 24;
  const ring = opts.ring ?? opts.tile ?? 'none';
  const tile = opts.tile ? `<rect width="128" height="128" rx="28" fill="${opts.tile}"/>` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${size}" height="${size}" aria-hidden="true">` +
    tile +
    body(detail) +
    eyes(EYES[state], detail) +
    badge(state, ring) +
    `</svg>`
  );
}

// ---------- toolbar dot ----------
// Chrome draws toolbar icons at 16 px, where a whole owl can't be recognised.
// The toolbar version is only the owl's eyes and beak, in white on a dot of the
// verdict colour. The eyes change with the state, so it doesn't rely on colour alone.

const DOT_BG: Record<OwlState, string> = {
  plain: c.owl,
  checking: c.wait,
  ok: c.ok,
  info: c.info,
  warn: '#D47A00', // darker than the brand amber so white stays visible
  danger: c.danger,
};

const L = 40; // left eye centre x
const R = 88; // right eye centre x
const Y = 56; // eye centre y

function dotFace(state: OwlState, bg: string): string {
  const w = '#FFFFFF';
  const whites = (r: number) => `<circle cx="${L}" cy="${Y}" r="${r}" fill="${w}"/><circle cx="${R}" cy="${Y}" r="${r}" fill="${w}"/>`;
  const pupils = (r: number, dx = 0, dy = 0) =>
    `<circle cx="${L + dx}" cy="${Y + dy}" r="${r}" fill="${bg}"/><circle cx="${R + dx}" cy="${Y + dy}" r="${r}" fill="${bg}"/>`;
  switch (state) {
    case 'ok': // happy, closed eyes
      return `<path d="M${L - 17} ${Y + 8} Q${L} ${Y - 16} ${L + 17} ${Y + 8} M${R - 17} ${Y + 8} Q${R} ${Y - 16} ${R + 17} ${Y + 8}" fill="none" stroke="${w}" stroke-width="12" stroke-linecap="round"/>`;
    case 'checking': // glancing sideways
      return whites(21) + pupils(10, 8, 2);
    case 'info': // looking up, curious
      return whites(21) + pupils(10, 0, -7);
    case 'warn': // narrowed, suspicious: lids slant down towards the beak
      return (
        whites(21) +
        pupils(10, 0, 4) +
        `<path d="M${L - 26} ${Y - 26} L${L + 26} ${Y - 26} L${L + 26} ${Y - 2} Z M${R + 26} ${Y - 26} L${R - 26} ${Y - 26} L${R - 26} ${Y - 2} Z" fill="${bg}"/>`
      );
    case 'danger': // wide open, tiny pupils
      return whites(25) + pupils(6);
    default:
      return whites(21) + pupils(10);
  }
}

export function owlDotSvg(state: OwlState, size = 128): string {
  const bg = DOT_BG[state];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${size}" height="${size}" aria-hidden="true">` +
    `<circle cx="64" cy="64" r="64" fill="${bg}"/>` +
    dotFace(state, bg) +
    `<path d="M55 86 L73 86 L64 102 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/>` +
    `</svg>`
  );
}

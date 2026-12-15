// Renders the owl to PNG for the manifest icons and the per-state toolbar icons.
// Usage: npm run icons
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { owlSvg, OWL_COLORS, type OwlState } from '../extension/lib/owl.ts';

const iconDir = new URL('../extension/public/icon/', import.meta.url);
const brandDir = new URL('../brand/', import.meta.url);
mkdirSync(iconDir, { recursive: true });
mkdirSync(brandDir, { recursive: true });

function png(svg: string, size: number): Buffer {
  return new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

// App icons (store + extensions page). Transparent background, full detail from 32 px up.
for (const size of [16, 32, 48, 128]) {
  const svg = owlSvg('plain', { size, detail: size >= 32 });
  writeFileSync(new URL(`${size}.png`, iconDir), png(svg, size));
}

// Toolbar state icons. The badge ring is transparent so it works on light and dark toolbars.
const states: OwlState[] = ['plain', 'checking', 'ok', 'info', 'warn', 'danger'];
for (const state of states) {
  for (const size of [16, 32]) {
    const svg = owlSvg(state, { size, detail: size >= 32 });
    writeFileSync(new URL(`state-${state}-${size}.png`, iconDir), png(svg, size));
  }
}

// Brand masters for store art and the README.
writeFileSync(new URL('owlert.svg', brandDir), owlSvg('plain', { size: 512 }));
writeFileSync(new URL('owlert-tile.svg', brandDir), owlSvg('plain', { size: 512, tile: OWL_COLORS.tile }));
writeFileSync(new URL('owlert-tile-512.png', brandDir), png(owlSvg('plain', { size: 512, tile: OWL_COLORS.tile }), 512));
for (const state of states.filter((s) => s !== 'plain')) {
  writeFileSync(new URL(`owlert-${state}.svg`, brandDir), owlSvg(state, { size: 512, ring: '#ffffff' }));
}

console.log('Icons written to extension/public/icon and brand/');

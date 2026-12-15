// Renders the Chrome Web Store screenshots (1280×800) and small promo tile (440×280)
// from the real built popup and warning page, using example data (store/shots/stub.js).
// Needs Google Chrome installed and a fresh `npm run build`. Usage: npm run store-shots
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist/chrome-mv3');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(dist)) throw new Error('Run `npm run build` first.');
if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME}. Set CHROME=/path/to/chrome.`);

// A copy of the built extension plus the screenshot pages, served over HTTP.
const site = mkdtempSync(join(tmpdir(), 'owlert-shots-'));
cpSync(dist, site, { recursive: true });
cpSync(join(root, 'store/shots'), join(site, '_shots'), { recursive: true });
cpSync(join(root, 'store/shots/frame.html'), join(site, 'frame.html'));
cpSync(join(root, 'store/shots/promo.html'), join(site, 'promo.html'));
for (const page of ['popup', 'warning']) {
  const html = readFileSync(join(dist, `${page}.html`), 'utf8').replace(
    '<head>',
    '<head>\n    <script src="/_shots/stub.js"></script>',
  );
  writeFileSync(join(site, `_shot-${page}.html`), html);
}

const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff',
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  const file = join(site, path === '/' ? 'index.html' : path);
  if (!file.startsWith(site) || !existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise<void>((r) => server.listen(0, r));
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}`;

// Headless Chrome on macOS writes the screenshot but doesn't always exit, so wait for
// its "bytes written" message and then stop it.
function shot(path: string, out: string, width: number, height: number): Promise<void> {
  return new Promise((resolve, reject) => {
    rmSync(out, { force: true });
    const chrome = spawn(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--force-color-profile=srgb', '--blink-settings=preferredColorScheme=1',
      `--window-size=${width},${height}`, '--virtual-time-budget=6000',
      `--user-data-dir=${join(site, '_profile')}`, `--screenshot=${out}`, `${base}${path}`,
    ]);
    const timer = setTimeout(() => {
      chrome.kill('SIGKILL');
      reject(new Error(`Timed out rendering ${path}`));
    }, 60_000);
    chrome.stderr.on('data', (chunk: Buffer) => {
      if (!chunk.toString().includes('bytes written to file')) return;
      clearTimeout(timer);
      chrome.kill('SIGKILL');
      console.log(`  ${out.replace(root, '')}`);
      setTimeout(resolve, 300);
    });
  });
}

const shots = join(root, 'store/screenshots');
mkdirSync(shots, { recursive: true });
console.log('Rendering store images:');
try {
  await shot('/frame.html?s=danger', join(shots, '1-danger-popup.png'), 1280, 800);
  await shot(`/_shot-warning.html?s=danger&u=${encodeURIComponent('https://mybank-secure-login.top/login')}`, join(shots, '2-warning-page.png'), 1280, 800);
  await shot('/frame.html?s=warn', join(shots, '3-be-careful.png'), 1280, 800);
  await shot('/frame.html?s=ok', join(shots, '4-no-problems.png'), 1280, 800);
  await shot('/frame.html?s=info', join(shots, '5-ai-heads-up.png'), 1280, 800);
  await shot('/promo.html', join(root, 'store/promo-small.png'), 440, 280);
} finally {
  server.close();
  rmSync(site, { recursive: true, force: true });
}

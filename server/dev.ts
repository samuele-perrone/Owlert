// Runs the Owlert API locally on http://localhost:8787 with plain Node (no extra tools).
// Keys come from server/.env (see server/.env.example).
import { createServer } from 'node:http';
import handler, { type Env } from './handler.ts';

const PORT = Number(process.env.PORT ?? 8787);
const env: Env = {
  SAFE_BROWSING_KEY: process.env.SAFE_BROWSING_KEY,
  URLHAUS_KEY: process.env.URLHAUS_KEY,
  OWLERT_TEST_DANGER: process.env.OWLERT_TEST_DANGER,
  OWLERT_TEST_WARN: process.env.OWLERT_TEST_WARN,
};

createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers: req.headers as Record<string, string>,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  });
  const response = await handler.fetch(request, env);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(PORT, () => {
  const on = Object.entries({ safebrowsing: env.SAFE_BROWSING_KEY, urlhaus: env.URLHAUS_KEY })
    .map(([k, v]) => `${k}: ${v ? 'on' : 'off (no key)'}`)
    .join(', ');
  console.log(`Owlert API on http://localhost:${PORT}  ·  openphish: on, ${on}`);
  if (env.OWLERT_TEST_DANGER) console.log(`Test danger hosts: ${env.OWLERT_TEST_DANGER}`);
  if (env.OWLERT_TEST_WARN) console.log(`Test "be careful" hosts: ${env.OWLERT_TEST_WARN}`);
});

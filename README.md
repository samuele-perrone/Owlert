<p align="center"><img src="brand/owlert-tile-512.png" width="128" alt="Owlert owl"></p>

<h1 align="center">Owlert</h1>
<p align="center"><b>A wise friend that checks websites for you.</b></p>

Owlert is a browser extension that warns people about scam, spam and fake websites in plain words. It's built for people who aren't confident online, including older relatives. The owl in the toolbar changes with each verdict, and a dangerous site is stopped by a full-page warning before it opens.

| | State | When |
|---|---|---|
| <img src="brand/owlert-checking.svg" width="32"> | Checking | The lookup is running |
| <img src="brand/owlert-ok.svg" width="32"> | No problems found | No list has reported the site |
| <img src="brand/owlert-info.svg" width="32"> | Heads-up | The page contains text AI chat tools leave behind |
| <img src="brand/owlert-warn.svg" width="32"> | Be careful | New domain, spam list, a single phishing feed, or a name that copies a famous brand |
| <img src="brand/owlert-danger.svg" width="32"> | Danger | Listed by Safe Browsing or URLhaus, or by two phishing feeds. A full-page warning appears |

Owlert never says a site is "safe", only that it found no problems.

## Download

Get the latest zip from [Releases](https://github.com/samuele-perrone/Owlert/releases/latest). Unzip it, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the unzipped folder.

To publish a new release, bump the version and push the tag. GitHub Actions builds the zip and attaches it:

```sh
npm version patch        # or minor / major
git push --follow-tags
```

## Quick start

You need Node 22.18 or newer (the scripts run TypeScript directly).

```sh
npm install
cp server/.env.example server/.env   # add keys if you have them (optional)
npm run server                       # Owlert API on http://localhost:8787
npm run build                        # extension in .output/chrome-mv3
```

Then load it into Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick `.output/chrome-mv3`.
3. Pin the owl to the toolbar.

To try it out:

- **Danger:** the example `.env` lists `example.com` as a test danger host. Visit https://example.com and the warning page appears.
- **Be careful:** visit any address that copies a brand, for example `paypa1.com` or `netflix-billing-update.com`. Click the owl to see why. Brand-new domains also get this state.
- **No problems found:** visit any well-known site.

While developing, `npm run dev` rebuilds on save. Reload the extension from `chrome://extensions` after each change.

Verdicts are cached for 6 hours. After you change the test hosts or API keys, remove and re-add the extension to clear the cache.

## How it works

```
 tab opens a page ─▶ background worker ─────────────▶ Owlert API ─▶ OpenPhish feed
                     │ well-known sites (Tranco 10k)   (server/)    Google Safe Browsing*
                     │ look-alike name check                         URLhaus*
                     │ domain age (RDAP)
                     │ cache
                     ▼
                 toolbar owl · popup · warning page · in-page banner
                                       (* only when a key is set)
```

- **`extension/entrypoints/background.ts`** starts the check as soon as navigation begins, so a dangerous page can be stopped before it loads. It also sets the owl for each tab.
- **`extension/entrypoints/content.ts`** reads three things from the page: whether it has a password field, whether it asks for card details, and whether it contains leftover AI chatbot text. If a risky site asks for a password or card, it shows a "Be careful" banner. Nothing from the page leaves the device.
- **`extension/lib/verdict.ts`** turns the facts into one verdict with plain-language reasons. The rules are in one small, tested file.
- **`extension/lib/lookalike.ts`** catches `paypa1.com`, `rnicrosoft.com`, Cyrillic `аpple.com` and `netflix-billing.com`. It leaves `cooking.com` and `apple-pie-recipes.com` alone.
- **`server/handler.ts`** is the Owlert API. It holds the API keys and combines the safety lists. It runs on Cloudflare Workers, or locally with plain Node.

### Privacy

- The API receives only the **hostname**, never the full address, page text or form data.
- RDAP domain-age lookups go to `rdap.org` and the registry for that domain.
- Nothing is stored about who visited what. The API caches verdicts by hostname only.
- The extension has no analytics.

## Safety sources

| Source | Needs | Notes |
|---|---|---|
| [OpenPhish](https://openphish.com) community feed | nothing | Downloaded by the API every hour |
| [Google Safe Browsing](https://developers.google.com/safe-browsing/v4/get-started) | `SAFE_BROWSING_KEY` | Free tier is non-commercial only. A paid product needs Google Web Risk |
| [URLhaus](https://urlhaus.abuse.ch) | `URLHAUS_KEY` | Free Auth-Key from https://auth.abuse.ch |
| [RDAP](https://about.rdap.org) | nothing | Domain age. Some country endings don't publish dates |
| [Tranco](https://tranco-list.eu) | nothing | Top 10k sites. Refresh it with `npm run top-sites` |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Rebuild the extension on save |
| `npm run build` | Production build in `.output/chrome-mv3` |
| `npm run zip` | Zip for the Chrome Web Store |
| `npm run server` | Run the API locally on port 8787 |
| `npm test` | Unit tests for the verdict rules and look-alike check |
| `npm run typecheck` | TypeScript check |
| `npm run icons` | Re-render all PNG icons from `extension/lib/owl.ts` |
| `npm run top-sites` | Refresh the well-known sites list from Tranco |

## Deploying the API

```sh
npx wrangler deploy --config server/wrangler.toml
npx wrangler secret put SAFE_BROWSING_KEY --config server/wrangler.toml
npx wrangler secret put URLHAUS_KEY --config server/wrangler.toml
```

Then build the extension against it:

```sh
WXT_OWLERT_API_URL=https://owlert-api.<you>.workers.dev npm run build
```

## Roadmap

- [x] **Phase 1:** Chrome extension, five owl states, the full-page Danger warning, look-alike check, domain age, OpenPhish, Safe Browsing and URLhaus
- [ ] Block repeat visits to known-bad hosts with `declarativeNetRequest`, so the page never starts loading
- [ ] Store reports in a review queue (`/report` only logs them today)
- [ ] **Phase 2:** Firefox build, Spamhaus DBL, checking links on hover in webmail, more languages
- [ ] **Phase 3:** a heads-up for AI content farms, the "Ask someone I trust" family link, Safari

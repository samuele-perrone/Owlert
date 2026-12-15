# Chrome Web Store submission

Copy these into the Developer Dashboard (https://chrome.google.com/webstore/devconsole).

## Package

Upload `owlert-<version>-chrome.zip` from the latest GitHub release. It's built against the hosted API.

## Store listing

**Name** (from the manifest): Owlert – Scam, Spam & AI Content Checker

**Summary** (from the manifest, max 132 characters):
A wise friend that checks websites for you. Warns about scam, spam and fake websites in plain words.

**Category:** Tools

**Language:** English

**Description:**

```
Owlert is a friendly owl in your browser toolbar that checks every website you visit and tells you, in plain words, when something looks wrong.

It's made for people who aren't confident online, and for the family members who look out for them.

HOW IT WORKS
The owl's eyes and colour change with what it finds:
• Green, happy eyes: no problems found
• Blue, curious eyes: heads-up, for example a page with leftover AI-written text
• Amber, suspicious eyes: be careful, for example a brand-new website or one pretending to be a famous brand
• Red, wide eyes: danger. Owlert stops the page and shows a full-page warning before it opens

Click the owl at any time to see why, in plain English.

WHAT OWLERT CHECKS
• Public safety lists of phishing and malware websites (Google Safe Browsing, URLhaus, OpenPhish)
• Fake names that copy famous brands, like "paypa1.com" or "netflix-billing-update.com"
• Brand-new websites, a common sign of scams
• Login and card forms on risky websites. You get a gentle reminder before you type anything

BUILT TO BE EASY
• Nothing to set up: install it and it works
• Quiet unless it matters: it only interrupts you when a site is risky
• Large, clear buttons and a "Larger text" option
• "Ask someone I trust": copies a short message you can send to a family member to double-check a website

PRIVATE BY DESIGN
• To check a website, Owlert sends only its name (like example.com), never the full address, the page's content or anything you type
• No accounts, no ads, no analytics. Owlert never sells data
• Open source: https://github.com/samuele-perrone/Owlert

Owlert never claims a website is "safe". It tells you when it found no problems, and when it did.
```

**Graphics:**
- Store icon (128×128): `extension/public/icon/128.png`
- Screenshots (1280×800, at least 1): `store/screenshots/`
- Small promo tile (440×280): `store/promo-small.png`

**Homepage URL:** https://github.com/samuele-perrone/Owlert

**Support URL:** https://github.com/samuele-perrone/Owlert/issues

## Privacy practices tab

**Single purpose:**

```
Owlert warns people about scam, phishing, malware and fake websites while they browse, using a toolbar icon, a short explanation and a warning page for dangerous sites.
```

**Permission justifications:**

`host_permissions` (`<all_urls>`):
```
Owlert checks every website the user visits. It needs access to all sites to read the address of the current tab, to look for password and card fields on the page (checked locally, never sent anywhere), to show an in-page warning banner on risky sites, and to look up a domain's registration date from the official domain registries (RDAP), which live on many different hosts.
```

`webNavigation`:
```
Used to start checking a website as soon as navigation begins, so a known dangerous page can be replaced by Owlert's warning page before it loads, and to update the toolbar icon for pages that fail to load.
```

`storage`:
```
Caches recent verdicts so websites aren't checked again on every visit, remembers sites the user chose to open despite a warning (for the current browser session only), and saves the "Larger text" setting.
```

**Remote code:** No, I am not using remote code.

**Data usage.** Tick only:
- ☑ **Web history**: the hostname of visited websites is sent to the Owlert server to check it against safety lists.

Leave everything else unticked: personally identifiable information, health, financial and payment, authentication, personal communications, location, user activity, website content.

Tick all three certifications:
- ☑ I do not sell or transfer user data to third parties, outside of the approved use cases
- ☑ I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- ☑ I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** https://samuele-perrone.github.io/Owlert/privacy.html

## Distribution

- Visibility: Public
- Regions: All regions

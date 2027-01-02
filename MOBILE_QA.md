# Mobile and performance review

Proposed, not deployed. Source changes: use lazy, responsive sample photos; ensure the save button is not a child of an image-role container; darken hero accent for text contrast. The photo URLs and labels are unchanged. No auth, backend, legal or indexing changes.

Run npm ci and npm run check using the supported Node/npm versions. Run npm run dev for local review. On a private preview, test widths 320, 375, 390, 430, 768 and 1280 px in Chrome and Safari/WebKit; check page overflow, sticky header, keyboard/focus, all controls, sorting, no results, reset, shortlist and legal links. Verify a screen reader announces save buttons independently of image alt text. Check that sample images load on scroll and verify responsive image selection and actual network transfer. Compare mobile Lighthouse runs before and after (same device conditions; at least three runs). Test iOS Safari and Android Chrome on real devices before signoff. No public signups or actual listings. Do not remove noindex or reconnect the backend.

The new Node tests are source-level regressions, not browser, build or performance measurements.

## Local test record — 2 January 2027

The full build passed on Node 24.24.0: ESLint, TypeScript, 29 Node tests and all nine HTTP routes. The French legal text apostrophe was escaped without changing meaning. Chromium 158.0.8127.0 (headless, local static export) passed at viewport sizes 320×640, 375×812, 390×844, 430×932, 768×1024 and 1280×800. Checks: no horizontal overflow on the public homepage or legal page; filter, save, saved-only, reset, sort and details worked; no uncaught JavaScript errors observed. Third-party traffic was blocked intentionally for the isolated test. Actual image delivery, physical devices, Safari/WebKit, assistive technology and real-world performance remain unverified. No production deployment was made.

To reproduce after building, install Python Playwright in a dedicated test environment and its Chromium browser (see https://playwright.dev/python/docs/intro), then run `python tests/mobile-browser.py` from the repository root. If using a separately installed compatible Chromium executable, pass `STAYCONNECT_CHROMIUM_PATH` as its path. No credentials, real accounts, email or backend calls are needed.

## Performance comparison — 2 January 2027

Follow-up: static demo root no longer mounts the inactive notification bell; hero is responsive and eagerly prioritized. The operational branch is unaffected. Full lint, TypeScript, build, 30 Node tests and all six responsive browser tests passed again.

Three fresh local Chromium loads per build at 390×844, DPR 2, same one-pixel image response for all Unsplash requests, no real external traffic, median:

| Metric | Baseline 24735c9 | Updated candidate |
|---|---:|---:|
| Initial photo requests (hero + listing photos) | 7 | 6 |
| Hero requested width | 1200 px | 768 px |
| Photos requested after scrolling all listings | 7 | 7 |
| Local encoded HTML + resource bytes (excludes photos) | 594341 | 605556 |
| Local encoded JavaScript bytes | 475076 | 481351 |
| DOM ready | 67 ms | 73 ms |
| Load event | 283 ms | 240 ms |

These are loopback-only measurements, not Core Web Vitals, real network image transfer, or a production speed guarantee. Actual Unsplash delivery, CDN performance, WebKit/physical-device testing and production deployment remain pending. The initial local payload increased ~1.9%; fewer/smaller requested photos may save transfer but real savings were not measured.

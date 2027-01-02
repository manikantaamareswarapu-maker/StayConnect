# Mobile and performance review

Proposed, not deployed. Source changes: use lazy, responsive sample photos; ensure the save button is not a child of an image-role container; darken hero accent for text contrast. The photo URLs and labels are unchanged. No auth, backend, legal or indexing changes.

Run npm ci and npm run check using the supported Node/npm versions. Run npm run dev for local review. On a private preview, test widths 320, 375, 390, 430, 768 and 1280 px in Chrome and Safari/WebKit; check page overflow, sticky header, keyboard/focus, all controls, sorting, no results, reset, shortlist and legal links. Verify a screen reader announces save buttons independently of image alt text. Check that sample images load on scroll and verify responsive image selection and actual network transfer. Compare mobile Lighthouse runs before and after (same device conditions; at least three runs). Test iOS Safari and Android Chrome on real devices before signoff. No public signups or actual listings. Do not remove noindex or reconnect the backend.

The new Node tests are source-level regressions, not browser, build or performance measurements.

# Merged mosaic editor — preview acceptance

Scope: `orq_rilolw812o`, `orq_r1q1zx9gam`. No production deployment or pricing change.

| Route | Local Worker preview | Live `blurface.org` |
| --- | --- | --- |
| `/pixel-face-blur/` | 200, self-canonical, noindex | 404 |
| `/pixelated-faces/` | 301 → `/pixel-face-blur/#group`, noindex | 404 |

The existing editor is the only page. `lib/release-queue.json` keeps it in `review` without an approved commit. `worker.mjs` enables the alias only if its target asset exists. A local production-mode build emitted 11 public page payloads, with home and pricing alone in the sitemap. Both URLs (and the preserved portrait alias) were absent as HTML payloads and from public HTML and sitemap links. This was a local export, not a deployment. The Beijing release slot is not confirmed by this check.

Reproduce against a preview Worker with `node checks/mosaic-preview.mjs <preview-origin>`. The script generates the input and compares the decoded bytes of each actual download with the original at its original dimensions. The following results were recorded against a local Wrangler preview; the phone case is emulated, not a physical device.

| Check | Chromium desktop, 1440 px | WebKit phone emulation, 390 px |
| --- | --- | --- |
| Draw manual masks | 2 | 2 |
| Toggle faces individually and download after each state | Left only, then right only | Left only, then right only |
| First PNG: bytes; changed pixels (left/right/background) | 10,759; 12,965/0/0 | 8,267; 7,903/0/0 |
| Second PNG: bytes; changed pixels (left/right/background) | 10,925; 0/12,965/0 | 8,129; 0/7,125/0 |
| Edit after first download | Download control removed and old Blob URL no longer resolves | Same |
| Simulate detector runtime load failure | Visible load error; retry in place | Same |
| Simulate PNG encoding failure | Visible export error; source and masks retained; retry downloads | Same |
| Network during test | 32 HTTP requests; 4 small same-origin analytics JSON POSTs (80–100 bytes), no image upload | 33 HTTP requests; same 4 analytics POSTs, no image upload |

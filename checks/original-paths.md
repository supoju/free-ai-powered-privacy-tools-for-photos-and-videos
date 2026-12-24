# Original route audit — 2026-12-24, source base 72fa27a

GET https://blurface.org (home and sitemap both 200); HTTP statuses below are for the bare path and slash path separately, without following redirects. Local preview: preview build + Wrangler dev, home and sitemap 200. Links refer to homepage anchors, including navigation.

| Strategy | Path | Review slot (Beijing, 2027) | Live HTTP | Live link / sitemap | Production export | Local preview HTTP | Preview link / sitemap |
|---|---|---|---|---|---|---|---|
| strat-2026-12-24-42f6535b | /blur-part-of-image | Jan 7 10:00 | 404 / 404 | absent / absent | absent | 308 / 200 | present / present |
| strat-2026-12-24-f252bafa | /batch-face-blur | Jan 5 10:00 | 404 / 404 | absent / absent | absent | 308 / 200 | present / present |
| strat-2026-12-24-3bad4c19 | /pixelate-face | Jan 6 10:00 | 404 / 404 | absent / absent | absent | 308 / 200 | present / present |

For each path lib/release-queue.json has state review, empty acceptedCommit, approvedCommit and releasedAt. Production release-check reports 404 for each. Each preview redirect targets its own slash path. Preview headings respectively: Blur Part of an Image; Batch Face Blur; Pixelate Faces in a Photo. Neither a review slot nor a preview build establishes a production release. No verified published revision for any of the three: retain isolation and existing build checks; no redirect, page, or public link added.

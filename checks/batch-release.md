# Batch release decision · 2026-12-23 UTC

Hold https://blurface.org/batch-face-blur/ in review. Both URL variants end at 404 on production by design. The January 5, 2027 10:00 Beijing slot is not permission: neither acceptance nor approval has a commit. Do not promote by timer. Use ShipSite’s checked GitHub commit → preview → approved Cloudflare deployment, not a second deploy workflow. The postbuild log records export checks, not a live release. On promotion verify the final response, canonical, homepage link, sitemap and actual content modification date against that commit, then retain the live result with the deployment.

Run `node checks/batch-preview.mjs http://127.0.0.1:PORT` against a local preview Worker. It uses real photographs and local processing, with a fixture only for batch access. Run `node checks/order.mjs` separately for offline payment and quota tests. Neither grants release acceptance.

Keep the free single-photo path. Pro targets repeated small events; Studio avoids splitting larger shoots. A single-event pass could suit occasional buyers but would require a separately approved price, expiry, refund and restore policy. No new SKU or change to existing grants.

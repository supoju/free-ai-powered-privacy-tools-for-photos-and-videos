// Run against a local preview build served by Wrangler. Billing is tested separately by order.mjs.
import assert from "node:assert/strict";
const origin = new URL(process.argv[2]).origin;
assert.equal(new URL(origin).hostname, "127.0.0.1");
import { chromium, webkit } from "playwright";
import sharp from "sharp";
import { unzipSync } from "fflate";
import fs from "node:fs";
for (const width of [1440, 390]) {
  const b = await (width === 390 ? webkit : chromium).launch();
  const p = await b.newPage({ viewport: { width, height: 900 } });
  p.setDefaultTimeout(45000);
  const requests=new Set();
  let charges=0, completions=0;
  try {
    await p.route("**/api/batch/*", (r) => {
      console.log(r.request().url(), r.request().postData());
      if(r.request().url().endsWith('/authorize')) {requests.add(r.request().postDataJSON().request_id);if(++charges===1)return r.abort();}
      if(r.request().url().endsWith('/complete') && ++completions===1) return r.abort();
      return r.fulfill({
        json: {
          active: true,
          batch_limit: 50,
          remaining: 500,
          batch_id: "fixture",
          ok: true,
        },
      });
    });
    const res = await p.goto(`${origin}/batch-face-blur?test=1`);
    assert.equal(res.status(), 200);
    assert.equal(p.url(), origin + "/batch-face-blur/?test=1");
    await p.waitForTimeout(850);
    console.log(
      width,
      res.status(),
      p.url(),
      await p.title(),
      await p.locator("meta[name=description]").first().getAttribute("content"),
      await p.locator("main img").count(),
      await p.locator("main a").allTextContents(),
    );
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles([
        {name:"graduation.jpg",mimeType:"image/jpeg",buffer:fs.readFileSync("public/images/graduation.jpg")},
        {name:"profile.jpg",mimeType:"image/jpeg",buffer:fs.readFileSync("public/images/profile.jpg")},
      ]);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    for (let i = 0; i < 2; i++) {
      if (i) await p.locator('[data-photo="1"]').click();
      await click("Add mask");
      await click("Open PNG for review");
      await click("Approve PNG");
      await p.locator(`[data-photo="${i}"]`).filter({ hasText: "✓" }).waitFor();
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      console.log(
        await p.locator(".batch-strip").innerText(),
        await p.evaluate(() => document.documentElement.scrollWidth),
      );
    }
    await click("Package approved photos");
    await click("Package approved photos");
    await click("Package approved photos");
    let d = p.waitForEvent("download");
    await p.locator('[download="reviewed.zip"]').click();
    assert.equal(charges,2);assert.equal(requests.size,1);
    assert.equal(completions,2);
    const sizes = [];
    for (let [name, buf] of Object.entries(
      unzipSync(fs.readFileSync(await (await d).path())),
    )) {
      const { format, width, height } = await sharp(buf).metadata();
      assert.equal(format, "png");
      sizes.push(`${width}x${height}`);
      console.log(name, format, width, height, buf.length);
    }
    assert.deepEqual(sizes.sort(), ["900x1200", "948x1300"]);
  } finally {
    await b.close();
  }
}

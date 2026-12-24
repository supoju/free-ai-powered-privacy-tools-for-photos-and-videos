// Run against a local Wrangler preview: node checks/mosaic-preview.mjs http://127.0.0.1:48921
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import sharp from 'sharp';

const origin = new URL(process.argv[2]);
assert.equal(origin.hostname, '127.0.0.1');
const url = path => new URL(path, origin).href;
const alias = await fetch(url('/pixelated-faces/'), { redirect: 'manual' });
assert.equal(alias.status, 301);
assert.equal(alias.headers.get('location'), url('/pixel-face-blur/#group'));
assert.match(alias.headers.get('x-robots-tag'), /noindex/);
const sitemap = await (await fetch(url('/sitemap.xml'))).text();
assert.doesNotMatch(sitemap, /\/pixel(?:ated-faces|\-face-blur)\//);
console.log('Preview alias 301, noindex; review URLs absent from sitemap');

const w = 320, h = 240;
// Two illustrated faces over a patterned background; no photo or remote fixture.
const figure = x => `<g transform="translate(${x} 120)"><ellipse rx="36" ry="48" fill="#fac084"/><circle cx="-13" cy="-10" r="6"/><circle cx="13" cy="-10" r="6"/><path d="M-16 15Q0 34 16 15" fill="none" stroke="#812638" stroke-width="5"/></g>`;
const input = await sharp(Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="p" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#54aaaa"/><circle cx="3" cy="3" r="2" fill="#19798d"/></pattern></defs><rect width="100%" height="100%" fill="url(#p)"/>${figure(90)}${figure(230)}</svg>`)).png().toBuffer();
const raw = png => sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const original = (await raw(input)).data;
function diff(data) {
  const counts = { left: 0, right: 0, background: 0 };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (data.readUInt32LE(i) === original.readUInt32LE(i)) continue;
    counts[y >= 48 && y <= 192 && x >= 31 && x <= 149 ? 'left' : y >= 48 && y <= 192 && x >= 171 && x <= 289 ? 'right' : 'background']++;
  }
  return counts;
}

for (const [engine, width, mobile] of [[chromium, 1440, false], [webkit, 390, true]]) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    const requests = [];
    context.on('request', request => {
      if (!/^https?:/.test(request.url())) return;
      const body = request.postDataBuffer();
      requests.push({ url: request.url(), method: request.method(), body, type: request.headers()['content-type'] });
    });
    // WebKit's network events omit beacon bodies. Observe the original Blob
    // without changing how the browser sends it, and match to observed POSTs.
    await page.addInitScript(() => {
      window.testBeaconBodies = [];
      const send = navigator.sendBeacon;
      navigator.sendBeacon = function (url, body) {
        const sent = send.call(this, url, body);
        if (sent) window.testBeaconBodies.push({url: new URL(url, location.href).href, body});
        return sent;
      };
    });
    // Exercise distinct, recoverable runtime-load and encoder-failure paths.
    let denyDetector = true;
    await context.route('**/vision/scan.mjs', r => denyDetector ? r.abort() : r.continue());
    const response = await page.goto(url('/pixelated-faces/'));
    assert.equal(response.status(), 200);
    assert.match(await page.locator('meta[name="robots"]').first().getAttribute('content'), /noindex/);
    assert.equal(new URL(await page.locator('link[rel="canonical"]').getAttribute('href')).pathname, '/pixel-face-blur/');
    assert.equal(page.url(), url('/pixel-face-blur/#group'));
    const file = page.getByLabel('Choose a group photo', { exact: true });
    await file.setInputFiles({name: 'synthetic-two-faces.png', mimeType: 'image/png', buffer: input});
    await page.getByRole('alert').filter({hasText: /detector script, WASM or model could not load.*Check your connection/}).waitFor();
    denyDetector = false;
    await page.getByRole('button', {name: 'Run AI detection', exact: true}).click();
    await page.getByRole('button', {name: 'Run AI detection', exact: true}).waitFor();
    assert.equal(await page.locator('[data-face]').count(), 0, 'illustrated fixture should start with no detections');
    const canvas = page.locator('.paper canvas');
    async function draw(a, b) {
      await canvas.scrollIntoViewIfNeeded();
      const p = await canvas.boundingBox();
      const xy = ([x,y]) => [p.x+p.width*x, p.y+p.height*y];
      if (!mobile) {
        await page.mouse.move(...xy(a)); await page.mouse.down(); await page.mouse.move(...xy(b), {steps: 8}); await page.mouse.up();
      } else {
        // WebKit Playwright exposes touch taps but no touch-drag API. Dispatch
        // the touch pointer sequence; pointer capture only accepts native IDs.
        await canvas.evaluate((c, [from, to]) => {
          const paper = c.parentElement;
          const capture = paper.setPointerCapture;
          paper.setPointerCapture = () => {};
          try {
            for (const [target,type,point] of [[c,'pointerdown',from],[paper,'pointermove',to],[paper,'pointerup',to]]) {
              target.dispatchEvent(new PointerEvent(type, {bubbles:true, pointerType:'touch', pointerId:1, isPrimary:true, clientX:point[0],clientY:point[1]}));
            }
          } finally { paper.setPointerCapture = capture; }
        }, [xy(a), xy(b)]);
      }
    }
    await draw([.10,.21],[.46,.79]);
    await draw([.54,.21],[.90,.79]);
    const face = i => page.locator(`[data-face="${i}"]`);
    assert.equal(await page.locator('[data-face]').count(), 2);
    const toggle = async i => mobile ? face(i).tap() : face(i).click();
    await toggle(1);
    assert.equal(await face(0).getAttribute('aria-pressed'), 'true');
    assert.equal(await face(1).getAttribute('aria-pressed'), 'false');
    const button = name => page.getByRole('button', { name, exact: true });
    const open = button('Open PNG for review');
    await page.evaluate(() => {
      const encode = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function(callback, ...args) {
        HTMLCanvasElement.prototype.toBlob = encode;
        setTimeout(() => callback(null), 0);
      };
    });
    await open.click();
    await page.getByRole('alert').filter({hasText: /Could not create or verify.*Your edits are still here/}).waitFor();
    assert.equal(await face(1).getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('[data-download]').count(), 0);
    async function download() {
      await open.click();
      await button('Approve PNG').click();
      const link = page.locator('a[data-download]');
      const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
      assert.match(download.suggestedFilename(), /\.png$/);
      const bytes = await readFile(await download.path());
      assert.equal((await sharp(bytes).metadata()).format, 'png');
      const { data, info } = await raw(bytes);
      assert.deepEqual([info.width, info.height], [w, h]);
      return { href: await link.getAttribute('href'), bytes: bytes.length, diff: diff(data) };
    }
    const first = await download();
    assert(first.diff.left > 500);
    assert.equal(first.diff.right, 0);
    assert.equal(first.diff.background, 0);
    await button('Edit masks').click();
    await toggle(0); await toggle(1);
    assert.equal(await page.locator('[data-download]').count(), 0);
    assert.equal(await page.evaluate(async href => {try { await fetch(href); return true; } catch { return false; }}, first.href), false);
    const second = await download();
    assert.equal(second.diff.left, 0);
    assert(second.diff.right > 500);
    assert.equal(second.diff.background, 0);
    assert.notEqual(second.href, first.href);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const writes = requests.filter(r => !['GET','HEAD'].includes(r.method));
    const beacons = await page.evaluate(() => Promise.all(window.testBeaconBodies.map(async ({url, body}) => ({
      url, text: body instanceof Blob ? await body.text() : null,
    }))));
    // Only small same-origin JSON analytics may write; never image bytes/URLs,
    // multipart data, or a request to a remote processor.
    for (const r of writes) {
      assert.equal(r.url, new URL('/api/_site/events', origin).href);
      const beacon = beacons.shift();
      if (beacon) {
        assert.equal(beacon.url, r.url);
        assert.equal(typeof beacon.text, 'string');
        if (r.body) assert.equal(r.body.toString(), beacon.text);
        else r.body = Buffer.from(beacon.text);
      }
      assert.match(r.type ?? '', /application\/json/);
      assert(r.body && r.body.length < 4096, `Expected small JSON body: ${r.method} ${new URL(r.url).pathname} (${r.body?.length ?? 'unavailable'} bytes)`);
      assert.doesNotMatch(r.body.toString(), /data:image|base64|synthetic-two-faces|iVBORw0KGgo/i);
    }
    assert(requests.every(r => !r.url.includes('synthetic-two-faces')));
    console.log(JSON.stringify({ engine: engine.name(), width, manualMasks: 2, detectorLoadRetry: true, encoderRetry: true, staleLinkRevoked: true, first, second, network: { requests: requests.length, writes: writes.map(r => [new URL(r.url).pathname, r.body.length]) } }));
  } finally { await browser.close(); }
}

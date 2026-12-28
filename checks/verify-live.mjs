import { chromium, webkit } from "playwright";
import sharp from "sharp";
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
const realInput=[];
const base = process.env.SHIPSITE_URL,
  engine = process.env.SHIPSITE_BROWSER || "chromium";
// WebKit on Windows does not inherit the current user's Internet Settings.
let proxy;
if (
  process.platform === "win32" &&
  engine === "webkit" &&
  base.startsWith("https:")
) {
  const server = execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-Command",
      `$s=Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'; if($s.ProxyEnable){$s.ProxyServer}`,
    ],
    { encoding: "utf8" },
  ).trim();
  if (/^127\.0\.0\.1:\d+$/.test(server)) proxy = { server: `http://${server}` };
}
const browser = await { chromium, webkit }[engine].launch({ proxy }),
  controls = [],
  downloads = [],
  overflow = [],
  consoleErrors = [],
  failedRequests = [];
const check = (name, ok, detail = "") => controls.push({ name, ok, detail });
try {
  for (const width of [1440, 390]) {
    const phone = width === 390,
      p = await browser.newPage({
        viewport: { width, height: phone ? 844 : 900 },
        isMobile: phone,
        hasTouch: phone,
      });
    if (phone)
      await p.addInitScript(() => {
        delete Navigator.prototype.gpu;
      });
    p.on("console", (m) => {
      if (
        m.type() === "error" &&
        !/Report Only|delivered in report-only mode/i.test(m.text())
      )
        consoleErrors.push(m.text());
    });
    p.on("pageerror", (e) => consoleErrors.push(e.message));
    // networkidle may already have fired before an export emits its events.
    // Beacon completion is not observable after a document unload. Give
    // each export a fresh network quiet interval before leaving its page.
    let lastEvent = 0;
    p.on('request', r => {
      if (new URL(r.url()).pathname === '/api/_site/events') lastEvent = Date.now();
    });
    async function drainEvents() {
      do { await p.waitForTimeout(500); } while (Date.now() - lastEvent < 1200);
    }
    p.on("requestfailed", (r) => {
      if (r.url().startsWith(base)) failedRequests.push([r.url(), r.failure()]);
    });
    p.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        failedRequests.push(r.url());
    });
    const l = (s) => p.locator(s),
      press = (text) => p.getByText(text, { exact: true }).first().click(),
      fit = async (s) => {
        const bottom = await l(s)
          .first()
          .evaluate((e) => e.getBoundingClientRect().bottom + scrollY);
        check(s + width, bottom <= (phone ? 844 : 900), String(bottom));
      },
      size = async () => {
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          overflow.push(p.url());
      };
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: `.cache/${name}${width}.jpg` });
    };
    async function extra(route,file,real=false){
      await p.waitForLoadState('networkidle');
      await drainEvents();
      await p.goto(new URL('/'+route+'/',base).href);await p.waitForLoadState('networkidle');await p.waitForTimeout(600);await size();
      const handoff = {'blur-license-plate':'Cover a plate by hand','remove-exif-data':'Create a sharing copy'}[route];
      if (handoff) {
        await shot(route);
        await drainEvents();
        await p.getByRole('main').getByRole('link',{name:handoff,exact:true}).click();
        await p.waitForURL(url => url.pathname === '/');
        // Drive the editor reached by the real handoff, after its client has hydrated.
        await p.waitForLoadState('networkidle');
        await p.locator('input[type=file][data-tool-input]').first().waitFor({state:'attached'});
        await size();
      }
      // Seed a real photo with known metadata when its source has none.
      // A PNG without EXIF only proves removal when the input actually had EXIF.
      const input = route === 'remove-exif-data' && !(await sharp(file).metadata()).exif
        ? await sharp(file).withExif({IFD0:{ImageDescription:'Blur Face EXIF removal test'}}).jpeg({quality:95}).toBuffer()
        : file;
      const original=await sharp(input).metadata(),start=Date.now();
      if (route === 'remove-exif-data') check('EXIF present in source', Boolean(original.exif?.length));
      const bytes = typeof input === 'string' ? await fs.readFile(input) : input;
      const picker = l('input[type=file]').first();
      await picker.evaluate(el => el.addEventListener('change', () => {
        window.selectedBytes = el.files?.[0]?.size;
      }, {once:true}));
      await picker.setInputFiles({
        name:typeof input === 'string' ? path.basename(input) : 'photo-with-exif.jpg',
        mimeType:`image/${original.format}`, buffer:bytes,
      });
      check(`${route}: original file selected`, bytes.length>0 && await p.evaluate(()=>window.selectedBytes)===bytes.length);
      const run=l('[data-tool-run]');
      try { await run.waitFor({timeout:120000}); } catch (cause) {
        const status = await l('main').innerText().catch(() => 'Main content unavailable');
        const selection = await l('input[type=file]').first().evaluate(input => ({
          count: input.files?.length ?? 0,
          bytes: input.files?.[0]?.size ?? 0,
        })).catch(() => null);
        throw new Error(`${p.url()} did not become ready at ${width}px; selected: ${JSON.stringify(selection)}; ${status.slice(0, 320)}`, {cause});
      }
      if(route==='blur-part-of-image'){
        await l('input[type=range]').press('ArrowRight');
        const c=l('main canvas').first();await c.scrollIntoViewIfNeeded();const {x,y,width:w,height:h}=await c.boundingBox();
        await p.mouse.move(x+w*.25,y+h*.4);await p.mouse.down();await p.mouse.move(x+w*.7,y+h*.6,{steps:8});await p.mouse.up();
        await press('Erase');await c.click();await press('Undo');
      }else if(route==='blur-license-plate'){
        const masks=l('.mask'), before=await masks.count();
        await press('More options');
        await l('select').first().selectOption('solid');
        await l('select').nth(1).selectOption('rectangle');
        await press('More options');
        await press('Add mask');
        await press('Add mask');
        check('manual cover adds two masks',await masks.count()===before+2);
        await press('Undo');
        check('manual cover can be revised',await masks.count()===before+1);
      }else if(route==='remove-exif-data' && await l('.mask[aria-pressed=true]').count()===0){
        await press('Add mask');
      }else if(route==='pixel-face-blur'){
        await l('[data-tool-input=block]').fill('24');await press('Compare sizes');await shot('compare');await press('Compare sizes');
      }
      if (['pixel-face-blur','batch-face-blur'].includes(route) && await l('.mask[aria-pressed=true]').count()===0) {
        await press('Add mask');
        check(`${route}: manual cover is active`, await l('.mask[aria-pressed=true]').count() > 0);
      }
      await size();await run.click();if(['pixel-face-blur','batch-face-blur'].includes(route))await press('Approve PNG');
      const link=l('a[download]');await link.waitFor({timeout:480000});await size();await shot(handoff ? route+'-result' : route);
      const [d]=await Promise.all([p.waitForEvent('download'),link.click()]);const b=await fs.readFile(await d.path()),out=await sharp(b).metadata();
      const ok=b.readUInt32BE(0)===0x89504e47&&out.width===original.width&&out.height===original.height&&!out.exif&&(await sharp(b).stats()).channels[0].stdev>5;
      downloads.push({name:route,ok,type:out.format,bytes:b.length});check(route,ok);
      await drainEvents();
      if(real)realInput.push({tool:route==='remove-exif-data'?'exif':'brush',fixtures:['photo-water-lilies'],ok,finished:true,seconds:(Date.now()-start)/1000,detail:`${out.width}x${out.height} PNG`});
    }
    if(engine==='chromium'&&!realInput.length&&process.env.SHIPSITE_FIXTURES){const src=process.env.SHIPSITE_FIXTURES;const m=JSON.parse(src.trim().startsWith("{")?src:await fs.readFile(src,"utf8"));for(const task of ['blur-part-of-image','remove-exif-data'])await extra(task,path.resolve(m.dir,m.fixtures['photo-water-lilies'].file),true)}
    await p.goto(base);
    await p.waitForTimeout(600);
    await shot("home");
    await size();
    const file = "public/images/graduation.jpg",
      meta = await sharp(file).metadata();
    const buffer = await fs.readFile(file);
    const upload = () =>
      l("input[type=file]")
        .first()
        .setInputFiles({
          name: "graduation.jpg",
          mimeType: "image/jpeg",
          buffer,
        });
    await upload();
    await p.getByText("Cancel", { exact: true }).press("Enter");
    await p.getByText("Choose a photo", { exact: true }).first().waitFor();
    await upload();
    await l("[data-tool-run]").waitFor({ timeout: 120000 });
    await shot("ready");
    await fit("[data-tool-run]");
    const masks = l(".mask"),
      n = await masks.count();
    check("detection", n > 0, String(n));
    if (!n)
      throw Error(
        await l("main")
          .innerText()
          .then((t) => t.slice(0, 300)),
      );
    await masks.first().press("Enter");
    check(
      "selective",
      (await masks.first().getAttribute("aria-pressed")) === "false",
    );
    await press("Undo");
    check(
      "restore",
      (await masks.first().getAttribute("aria-pressed")) === "true",
    );
    await press("Add mask");
    check("add", (await masks.count()) === n + 1);
    await press("More options");
    await l("select").first().selectOption("pixelate");
    await l("input[type=range]").press("ArrowLeft");
    await l("select").nth(1).selectOption("rectangle");
    await l("select").first().selectOption("solid");
    await press("More options");
    await l("[data-tool-run]").click();
    await l(".viewport img").waitFor();
    await l("a[download]").waitFor();
    await fit("a[download]");
    await shot("proof");
    await size();
    await press("100%");
    if (!await l('.viewport img').evaluate(img => img.clientWidth === img.naturalWidth && img.clientHeight === img.naturalHeight && img.naturalWidth === 948)) throw Error('PNG is not at native size');
    await press("Fit photo");
    await press("Zoom in");
    await press("Zoom in");
    await press("Fit photo");
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      press("Download PNG"),
    ]);
    const b = await fs.readFile(await d.path()),
      img = sharp(b),
      m = await img.metadata(),
      stats = await img.stats();
    downloads.push({
      name: `PNG ${width}`,
      ok:
        b.readUInt32BE(0) === 0x89504e47 &&
        m.width === meta.width &&
        m.height === meta.height &&
        stats.channels[0].stdev > 10,
      type: m.format,
      bytes: b.length,
    });
    await press("Edit masks");
    check("invalidate", (await l("a[download]").count()) === 0);
    await press("Start over");
    await l("input[type=file]").first().waitFor({ state: "attached" });
    await p.waitForTimeout(1500);
    for(const route of ["blur-part-of-image","blur-license-plate","remove-exif-data","pixel-face-blur","batch-face-blur"])await extra(route,file);
    for (const route of [
      "pricing",
      "about",
      "privacy",
      "terms",
      "refund",
      "refunds",
      "cookies",
      "contact",
    ]) {
      await p.goto(new URL("/" + route + "/", base).href);
      await p.waitForLoadState("networkidle");
      await size();
      await shot(route);
      await drainEvents();
    }
    await l("input[type=email]").fill("test@example.org");
    await l("textarea").fill("QA form delivery check. No reply needed.");
    await l("form button[type=submit]").click();
    await p.waitForFunction(
      () =>
        document.querySelector("[data-shipsite-status]")?.textContent &&
        !document.querySelector("textarea").value,
    );
    check("contact", true);
    await p.waitForLoadState("networkidle");
    await drainEvents();
    await p.close();
  }
} catch (e) {
  check("flow", false, String(e).slice(0, 450));
} finally {
  await browser.close();
}
console.log(
  "VERIFY_LIVE " +
    JSON.stringify({
      realInput, controls,
      downloads,
      overflow,
      consoleErrors,
      failedRequests,
    }),
);
if (
  [...controls, ...downloads].some((x) => !x.ok) ||
  overflow.length ||
  consoleErrors.length ||
  failedRequests.length
)
  process.exitCode = 1;

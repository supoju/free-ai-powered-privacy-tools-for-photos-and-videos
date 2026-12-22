import { chromium, webkit } from "playwright";
import sharp from "sharp";
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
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
    await l("select").last().selectOption("rectangle");
    await l("select").first().selectOption("solid");
    await press("More options");
    await l("[data-tool-run]").click();
    await press("Approve PNG");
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
      controls,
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

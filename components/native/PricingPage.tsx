import { PlanFeatures } from "./PlanFeatures";
import { Checkout, Restore } from "./Checkout";
import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
import { Plans } from "../Layout";
export default function PricingPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-pricing">
        <Section className="display-intro [&_h1]:text-display" title={c.h1} level={1} lead={inline(c.heroText)}>
          <a className="underline" href="/api/pay/portal" data-shipsite-billing-portal="true">
            {u.bfManage}
          </a>
          {" · "}<Restore />
          {" · "}<a className="underline" href="/api/auth/google/start" data-shipsite-google-login="true" data-shipsite-restore-purchase="true">Sign in to restore purchase</a>
          <p id="subscription-help">If your subscription isn’t listed, sign in with the email you used at checkout or <a className="underline" href="/contact/">contact support</a>.</p>
        </Section>
        {c.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={inline(s.body)}>
            {s.items?.length ? (
              <Plans periods={{ month: u.bfMonth, year: u.bfYear }}>
                {s.items.map((item, i) => {
                  const [price, ...features] = item.body.split(" · ");
                  return (
                    <article
                      key={`${item.title}-${price}`}
                      className="ss-plan bf-tier"
                      data-billing={
                        i === 0 ? undefined : i % 2 ? "month" : "year"
                      }
                    >
                      <h3>{item.title}</h3>
                      <strong data-shipsite-price={item.title !== "Free" ? "" : undefined}>{price}</strong>
                      <PlanFeatures plan={["free", "pro", "pro-year", "studio", "studio-year"][i]} features={features} />
                      {i === 0 ? (
                        <a className="ss-primary" href="/">
                          {c.ctas[0].label}
                        </a>
                      ) : (
                        <Checkout plan={["free", "pro", "pro-year", "studio", "studio-year"][i]} />
                      )}
                    </article>
                  );
                })}
              </Plans>
            ) : null}
            {s.table ? (
              <div className="ss-scroll">
                <table>
                  <caption>
                    {s.table.caption}{" "}
                    <time dateTime={s.table.lastCheckedAt}>
                      {s.table.lastCheckedAt}
                    </time>
                  </caption>
                  <thead>
                    <tr>
                      {s.table.columns.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((r, j) => (
                      <tr key={j}>
                        {r.cells.map((v, k) => (
                          <td key={k}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {s.table && <p><strong>Example: 120 event photos.</strong> Free takes 120 separate selections. Pro takes three batches (50 + 50 + 20), leaving 380 of 500 photos in a fresh month. Studio fits all 120 in one batch, leaving 1,880 of 2,000. Review each photo before sharing.</p>}
            {s.id === "faq" && c.faq ? <div className="bf-answers"><Faq items={c.faq} /></div> : null}
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

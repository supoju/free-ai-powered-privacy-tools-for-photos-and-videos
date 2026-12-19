import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
import { BillingNotice } from "./TierAction";
import { Plans } from "../Layout";
import { TierAction } from "./TierAction";
const tierIds = ['free', 'pro', 'pro-year', 'studio', 'studio-year'];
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
        <Section className="display-intro [&_h1]:text-display" title={c.h1} level={1} lead={inline(c.heroText)} />
        {c.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} lead={inline(s.body)}>
            {s.items?.length ? (
              <>
              <Plans periods={{ month: u.bfMonth, year: u.bfYear }}>
                {s.items.map((item, i) => {
                  const [price, ...features] = item.body.split(/(?<=\.) /);
                  if (i) return <TierAction key={tierIds[i]} tier={tierIds[i]} title={item.title}
                    price={price} features={features} paused={u.bfPaused}
                    label={`${u.bfChoosePlan} ${item.title.split(" · ")[0]} ${price}`} />;
                  return (
                    <article key={item.title} className="ss-plan bf-tier">
                      <h3>{item.title.split(" · ")[0]}</h3><p>{item.title.split(" · ")[1]}</p>
                      <strong>{price}</strong>
                      <ul>
                        {features.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                      <a className="ss-primary" href="/">{c.ctas[0].label}</a>
                    </article>
                  );
                })}
              </Plans>
              <p id="subscription"><a href="/api/pay/portal" data-shipsite-billing-portal>Manage or cancel subscription</a></p>
              <BillingNotice />
              </>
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
            {s.id === "faq" && c.faq ? <div className="bf-answers"><Faq items={c.faq} /></div> : null}
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

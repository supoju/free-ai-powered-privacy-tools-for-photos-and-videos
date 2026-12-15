import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
export default function RefundsPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-refunds">
        <Section title={c.h1} level={1} lead={inline(c.heroText)} />
        {c.sections.map((s, i) => (
          <Section
            key={s.id}
            id={s.id}
            title={s.title}
            band={i === 1}
            lead={inline(s.body)}
          >
            <Points
              ordered={!!s.steps}
              items={(s.steps || s.items || []).map((p) => ({
                title: p.title,
                text: inline(p.body),
              }))}
            />
            {i === 1 ? <a href="/refund/">{u.bfPolicy}</a> : null}
          </Section>
        ))}
        {c.faq?.length ? (
          <Section title={u.bfFaq}>
            <Faq items={c.faq} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

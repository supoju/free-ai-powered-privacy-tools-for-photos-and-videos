import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
export default function AboutPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-about">
        <Section className="display-intro [&_h1]:text-display" title={c.h1} level={1}>
          <div className="ss-head">
            <p>{inline(c.heroText)}</p>
            <div className="ss-action">
              <a className="ss-primary" href={c.ctas[0].href}>
                {c.ctas[0].label}
              </a>
            </div>
          </div>
        </Section>
        {c.sections.map((s, i) => (
          <Section
            key={s.id}
            id={s.id}
            title={s.title}
            band={i === 0}
            lead={inline(s.body)}
          >
            <Points
              ordered={!!s.steps}
              items={(s.steps || s.items || []).map((p) => ({
                title: p.title,
                text: inline(p.body),
              }))}
            />
            {s.id === "scope" && (
              <p><a href="/ai-baby-face-generator/">Baby face generator privacy guide</a></p>
            )}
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

import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
import Support from "./Support";
export default function ContactPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-contact">
        <Section title={c.h1} level={1} lead={inline(c.heroText)} />
        <div className="ss-lines bf-support">
          <Support u={u} />
          <div>
            <a href="mailto:support@blurface.org">support@blurface.org</a>
            {c.sections.map((s) => (
              <article key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                <p>{inline(s.body)}</p>
              </article>
            ))}
          </div>
        </div>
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

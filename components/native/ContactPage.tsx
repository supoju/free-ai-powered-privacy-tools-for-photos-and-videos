import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
import Support from "./Support";

export default function ContactPage({ content: c, config, route }: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-contact">
        <Section className="display-intro bf-editorial-intro" title={c.h1} level={1} lead={inline(c.heroText)}>
          <a className="bf-text-action" href="mailto:support@blurface.org">support@blurface.org</a>
        </Section>
        <Section band className="bf-contact-desk">
          <div className="bf-contact-form"><Support u={u} /></div>
          {c.sections.map(s => (
            <section key={s.id} id={s.id} className="ss-flow">
              <h2>{s.title}</h2>
              <p>{inline(s.body)}</p>
              <Points className="bf-linear-points" ordered={!!s.steps} items={(s.steps ?? s.items ?? []).map(item => ({ title: item.title, text: inline(item.body) }))} />
            </section>
          ))}
        </Section>
        {c.faq?.length ? <Section title={u.bfFaq}><Faq items={c.faq} /></Section> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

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
      <main id="main" className="bf-about bf-editorial">
        <Section className="display-intro bf-editorial-intro" title={c.h1} level={1} lead={inline(c.heroText)} />
        {c.sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i === 0}>
            <p>{inline(s.body)}</p>
            <Points className="bf-linear-points" ordered={!!s.steps} items={(s.steps ?? s.items ?? []).map(item => ({ title: item.title, text: inline(item.body) }))} />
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

import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";

export default function PlatesPage({ content: c, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-adjacent-guide">
        <Section className="bf-reading-intro bf-adjacent-intro bf-plate-intro" level={1} title={c.h1} lead={inline(c.heroText)}>
          {c.ctas.map(action => <a key={action.href} className="ss-primary" href={action.href}>{action.label}</a>)}
        </Section>
        <div className="bf-plate-walkthrough">
          {c.sections.map(s => (
            <Section key={s.id} id={s.id} title={s.title} className="bf-reading-section bf-adjacent-section">
              <p>{inline(s.body)}</p>
              {s.steps?.length ? <Points ordered items={s.steps.map(step => ({ title: step.title, text: inline(step.body) }))} /> : null}
            </Section>
          ))}
        </div>
        {c.faq?.length ? <Faq items={c.faq} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

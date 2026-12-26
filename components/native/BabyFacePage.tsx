import type { NativeRouteProps } from "./registry";
import { Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";

export default function BabyFacePage({ content, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-adjacent-guide">
        <Section level={1} title={content.h1} lead={inline(content.heroText)} className="bf-reading-intro bf-adjacent-intro bf-baby-face-intro" />
        {content.sections.map(section => (
          <Section key={section.id} id={section.id} title={section.title} className="bf-reading-section bf-adjacent-section">
            <p>{inline(section.body)}</p>
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

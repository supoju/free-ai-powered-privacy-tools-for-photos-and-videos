import type { NativeRouteProps } from "./registry";
import { Section, Points } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { inline } from "./inline";

export default function FamilyPhotoGuide({ content: c, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <Section className="[&_h1]:text-display" title={c.h1} level={1} lead={inline(c.heroText)} />
        {c.sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i === 0} lead={inline(s.body)}>
            {s.items?.length ? (
              <Points items={s.items.map((item) => ({
                title: item.title,
                text: inline(item.body),
              }))} />
            ) : null}
            {s.id === "review-the-export" && (
              <p><a href="/about/">About Blur Face</a> · <a href="/privacy/">Privacy policy</a></p>
            )}
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { inline } from "./inline";

export default function FamilyPhotoGuide({ content: c, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <Section className="[&_h1]:text-5" title={c.h1} level={1} lead={inline(c.heroText)}>
          {route.path.startsWith("/guides/") ? <p>Last updated <time dateTime="2026-12-24">December 24, 2026</time></p> : <p>Last updated <time dateTime="2026-12-20" itemProp="dateModified">December 20, 2026</time></p>}
        </Section>
        {c.sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i === 0} lead={inline(s.body)}>
            {s.id === "permission" && (
              <p>Even <a href="https://medlineplus.gov/genetics/understanding/traits/eyecolor/">eye color depends on several genes</a>. Two portraits can’t tell you which combination a child will inherit.</p>
            )}
            {s.steps?.length ? (
              <Points items={s.steps.map((step) => ({ title: step.title, text: inline(step.body) }))} />
            ) : null}
            {s.id === "review" && (
              <p>Check whether <a href="https://support.apple.com/en-us/guide/personal-safety/ips0d7a5df82/web">location information</a> is attached to photos you share.</p>
            )}
            {s.id === "review" && (
              <p><a href="/about/">About Blur Face</a> · <a href="/privacy/">Privacy policy</a></p>
            )}
          </Section>
        ))}
        <Section title="FAQ">
          <Faq items={c.faq ?? []} />
          {c.ctas?.map(action => <a key={action.href} href={action.href}>{action.label}</a>)}
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

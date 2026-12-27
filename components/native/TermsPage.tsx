import type { NativeRouteProps } from "./registry";
import { Section, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";
export default function TermsPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-terms">
        <Section title={c.h1} level={1} lead={inline(c.heroText)} />
        <div className="ss-lines bf-policy">
          <nav className="ss-cluster" aria-label={c.h1}>
            {c.sections.map((s) => (
              <a key={s.id} href={"#" + s.id}>
                {s.title}
              </a>
            ))}
          </nav>
          <div>
            {c.sections.map((s, i) => (
              <Section
                key={s.id}
                id={s.id}
                title={s.title}
                band={i === 5}
                lead={inline(s.body)}
              >
                {s.id === "changes-to-these-terms" && (
                  <p>
                    Questions about these terms? Email{" "}
                    <a href="mailto:support@blurface.org">support@blurface.org</a>.
                  </p>
                )}
                {i === 6 ? <a href="/">{u.bfReturn}</a> : null}
              </Section>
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

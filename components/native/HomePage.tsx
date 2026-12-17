import { Fragment } from "react";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, Points, Closing, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import Editor from "./Editor";
export default function HomePage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <HeroTool title={c.h1} intro={c.heroText}>
          <Editor u={u} />
        </HeroTool>
        {c.sections.map((s, i) =>
          i === c.sections.length - 1 ? (
            <Fragment key={s.id}>
              {c.faq?.length ? (
                <Section title={u.bfFaq}>
                  <Faq items={c.faq} />
                  <small>Last updated <time dateTime="2026-12-17">December 17, 2026</time></small>
                </Section>
              ) : null}
              <Closing
                title={s.title}
                line={s.body}
                id={s.id}
                action={
                  <a className="ss-primary" href="#editor">
                    {c.ctas[0].label}
                  </a>
                }
              />
            </Fragment>
          ) : s.id === "delivery" && s.steps ? (
            <Section key={s.id} id={s.id}>
              <Faq
                items={[
                  {
                    question: s.title,
                    answer: (
                      <>
                        <p>{s.body}</p>
                        <Points
                          ordered
                          items={s.steps.map((p) => ({
                            title: p.title,
                            text: p.body,
                          }))}
                        />
                      </>
                    ),
                  },
                ]}
              />
            </Section>
          ) : (
            <Section
              key={s.id}
              id={s.id === "editor" ? "start" : s.id}
              title={s.title}
              lead={s.body}
              aside={
                s.id === "example" && c.hero ? (
                  <figure>
                    <img src={c.hero.src} alt={c.hero.alt} loading="lazy" />
                    <figcaption>{c.hero.caption}</figcaption>
                  </figure>
                ) : undefined
              }
            >
              <Points
                ordered={!!s.steps}
                items={(s.steps || s.items || []).map((p) => ({
                  title: p.title,
                  text: p.body,
                }))}
              />
              {s.id === "review" && (
                <p><a href="/ai-baby-face-generator/">Baby face generator privacy guide</a></p>
              )}
            </Section>
          ),
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

import { Fragment } from "react";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, Points, Faq, inline } from "../Layout";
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
        <Section>
          <div className="ss-switcher">
            {c.sections.slice(0, 3).map((step, index) => (
              <section key={step.id} id={step.id} className="ss-flow">
                <h2>{step.title}</h2>
                <figure className="ss-flow">
                  <img
                    src={['/images/profile.jpg', '/images/profile-editor.png', '/images/profile-saved.png'][index]}
                    alt={['Unmarked side view of a man in a white shirt', 'A rectangular blur extends beyond the entire profile in the editor', 'Reopened PNG with the profile blurred and no editing outline'][index]}
                    width={index === 1 ? 540 : 900}
                    height={index === 1 ? 722 : 1200}
                    loading="lazy"
                  />
                  <figcaption>{index === 0 ? 'Original photo for illustration, not a scan result.' : index === 1 ? 'Manual rectangle in the browser preview.' : <a href="/images/profile-saved.png">Open the saved PNG (900 × 1200)</a>}</figcaption>
                </figure>
                <p>{inline(step.body)}</p>
                {(step.items || step.steps) && (
                  <Faq items={[{
                    question: index === 0 ? 'Other places to check' : 'How to inspect the preview',
                    answer: (
                      <Points
                        ordered={!!step.steps}
                        items={(step.items || step.steps || []).map(p => ({ title: p.title, text: p.body }))}
                      />
                    ),
                  }]} />
                )}
              </section>
            ))}
          </div>
          <small><a href="https://www.pexels.com/photo/portrait-of-man-in-white-shirt-outdoors-38236615/">Photo by Vikesh zen</a>{" · "}<a href="https://www.pexels.com/license/">Pexels License</a></small>
        </Section>
        {c.sections.slice(3).map((s) =>
          s.id === "closing" ? (
            <Fragment key={s.id}>
              {c.faq?.length ? (
                <Section title={u.bfFaq}>
                  <Faq items={c.faq} />
                  <small>Last updated <time dateTime="2026-12-17">December 17, 2026</time></small>
                </Section>
              ) : null}
              <Section title={s.title} lead={s.body} id={s.id}>
                <div className="ss-action">
                  <a className="ss-primary" href="#editor">{c.ctas[0].label}</a>
                </div>
              </Section>
            </Fragment>
          ) : s.id === "example" ? (
            <Section key={s.id} id={s.id} title={s.title} lead={s.body}>
              <div className="ss-repel" data-nowrap>
                {s.items?.map((item, index) => (
                  <figure className="ss-flow" key={item.title}>
                    <img
                      src={index === 0 ? "/images/graduation.jpg" : "/images/graduation-blurred.png"}
                      alt={index === 0 ? "Three graduates posing together" : "Only the middle graduate’s face remains clear"}
                      width={948}
                      height={1300}
                      loading="lazy"
                    />
                    <figcaption><strong>{item.title}.</strong> {item.body}</figcaption>
                  </figure>
                ))}
              </div>
              <small>
                <a href="https://www.pexels.com/photo/three-female-graduates-in-traditional-attire-33568693/">Photo by Skylight Views</a>
                {" · "}<a href="https://www.pexels.com/license/">Pexels License</a>
                {" · "}Edited with Blur Face in photo review mode.
              </small>
            </Section>
          ) : s.id === "effects" ? (
            <Section key={s.id} id={s.id} title={s.title}>
              <p>Compare the graduate on the left in three PNG exports. The crop and oval mask are identical in each.</p>
              <div className="ss-switcher">
                {s.items?.map((item, index) => (
                  <figure className="ss-flow" key={item.title}>
                    <img
                      src={`/images/graduate-${["blur", "pixelate", "solid"][index]}.png`}
                      alt={`${item.title} on the left graduate’s face`}
                      width={320}
                      height={320}
                      loading="lazy"
                    />
                    <figcaption><strong>{item.title}.</strong> {[
                      "Light and shadow still suggest the shape of the face.",
                      "The blocks keep patches of color but break up fine detail.",
                      "One opaque color hides detail inside the oval. Everything outside stays visible.",
                    ][index]}</figcaption>
                  </figure>
                ))}
              </div>
              <p><strong>Before sharing,</strong> zoom in on the exported PNG and check the edges of each mask for exposed eyes or a visible jawline.</p>
              <p>{s.body}</p>
              <Faq items={(s.items || []).map(item => ({ question: `When to use ${item.title.toLowerCase() === "solid mask" ? "a solid mask" : item.title.toLowerCase()}`, answer: item.body }))} />
            </Section>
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
            >
              <Points
                ordered={!!s.steps}
                items={(s.steps || s.items || []).map((p) => ({
                  title: p.title,
                  text: p.body,
                }))}
              />
            </Section>
          ),
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

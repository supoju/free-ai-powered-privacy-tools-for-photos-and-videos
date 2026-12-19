import type { NativeRouteProps } from "./registry";
import { Section, Points } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { inline } from "./inline";

export default function FamilyPhotoGuide({ content: c, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <Section className="[&_h1]:text-5" title={c.h1} level={1} lead={inline(c.heroText)} />
        {c.sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i === 0} lead={inline(s.body)}>
            {s.id === "what-masking-protects" && (
              <p>Even <a href="https://medlineplus.gov/genetics/understanding/traits/eyecolor/">eye color depends on several genes</a>. Two portraits can’t tell you which combination a child will inherit.</p>
            )}
            {s.id === "collage-example" ? (
              <>
                <div className="ss-grid">
                  {s.items?.map((item, index) => (
                    <figure key={item.title} className="ss-flow">
                      <strong>{item.title}</strong>
                      <img
                        src={index ? "/images/collage-covered.png" : "/images/collage.jpg"}
                        width={720} height={860}
                        alt={index ? "Black rectangles obscure the top row and names above the untouched baby photo." : "Two labeled portraits and part of a third face above a baby photo."}
                      />
                      <figcaption>{inline(item.body)}</figcaption>
                    </figure>
                  ))}
                </div>
                <p>We adapted the photos under the <a href="https://www.pexels.com/license/">Pexels license</a>. You can save the original collage to practice without using family photos.</p>
              </>
            ) : s.items?.length ? (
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

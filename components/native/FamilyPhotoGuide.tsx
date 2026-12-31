import type { NativeRouteProps } from "./registry";
import { Section, Points, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { inline } from "./inline";

function MissedProfile() {
  const steps = [
    ["before", "Sharp outline of a left-facing profile without a mask", "Spot the miss", "The editor reported “No faces found” for this photo. The side profile is still visible."],
    ["masked", "New oval mask surrounding the profile in the editor", "Drag a new cover", "Drag from above and left of the head to below and right of the chin. Leave room around the forehead, nose and chin. Tapping an existing mask only toggles it."],
    ["download", "Softened profile in the reopened PNG without the editing outline", "Check the saved file", "Choose Open PNG for review, then Download PNG. Reopen the download at 100%. If an edge is still sharp, enlarge the cover and export again."],
  ];
  return (
    <div className="ss-stack">
      <div className="ss-grid">
        {steps.map(([image, alt, title, caption], index) => (
          <figure key={image}>
            <img src={`/images/profile-${image}.png`} width={240} height={180} alt={alt} loading="lazy" />
            <figcaption><strong>{index + 1}. {title}</strong> {caption}</figcaption>
          </figure>
        ))}
      </div>
      <small>Matching crops of <a href="https://www.pexels.com/photo/silhouette-of-a-man-in-profile-against-white-background-30892505/">one Pexels photo</a>. The last shows the downloaded 900 × 1350 PNG.</small>
    </div>
  );
}

export default function FamilyPhotoGuide({ content: c, config, route }: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  const sharedPhoto = "/guides/blurred-face/";
  const related = config.routes.filter(page =>
    page.path.startsWith("/guides/") && page.path !== route.path &&
    (route.path === sharedPhoto || page.path === sharedPhoto)
  );
  return (
      <>
        <SiteHeader config={config} route={route} />
        <main id="main" className="bf-editorial bf-photo-guide">
          <Section className="display-intro bf-editorial-intro" title={c.h1} level={1} lead={inline(c.heroText)} />
          {c.sections.map((s, i) => (
            <Section key={s.id} id={s.id} title={s.title} band={i === 0}>
              <p>{inline(s.body)}</p>
              <Points className="bf-linear-points" ordered={!!s.steps} items={(s.steps ?? s.items ?? []).map(item => ({
                title: item.title,
                text: inline(item.body),
              }))} />
              {route.path === sharedPhoto && (s.steps ?? s.items)?.some(item => item.title === "Correct a missed area") ? <MissedProfile /> : null}
            </Section>
          ))}
          {c.faq?.length ? <Section title={u.bfFaq}><Faq items={c.faq} /></Section> : null}
          {c.ctas.length || related.length ? (
            <Section className="bf-guide-actions">
              {c.ctas.map(action => <a className="ss-primary" key={action.href} href={action.href}>{action.label}</a>)}
              {related.map(page => <div className="ss-action" key={page.path}><a className="ss-secondary" href={page.path}>{page.navLabel}</a></div>)}
            </Section>
          ) : null}
        </main>
        <SiteFooter config={config} />
      </>
    );
}

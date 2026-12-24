import {ToolSection} from "./HomePage";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import Editor from "./Editor";
export default function MosaicPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  const availabilityOnly = route.path === "/pixelate-face/";
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-tool-page">
        {availabilityOnly ? (
          <Section id="tool" className="bf-tool-answer">
            <h1>{c.h1}</h1>
            <p>{inline(c.heroText)}</p>
          </Section>
        ) : (
          <HeroTool title={c.h1} intro="">
            <div id="tool"><Editor mode="mosaic" u={u} /></div>
          </HeroTool>
        )}
        {!availabilityOnly && <Section className="bf-tool-answer"><p>{inline(c.heroText)}</p></Section>}
        {c.sections.map((s) => <ToolSection key={s.id} s={s} c={c} mode="mosaic" u={u}/>)}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

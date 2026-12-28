import { Fragment } from "react";
import {ToolSection} from "./HomePage";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import Editor from "./Editor";
import { loadPageContent } from "@/lib/content-loader";
export default async function MosaicPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  const availabilityOnly = route.path === "/pixelate-face/";
  const reflection = availabilityOnly ? undefined : (await loadPageContent("pixelate-face")).sections.find(item => item.id === "reflection");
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
        {c.sections.map((s) => {
          const section = <ToolSection key={s.id} s={s} c={c} mode="mosaic" u={u}/>;
          // The legacy pixelate URL redirects here with its fragment intact.
          if (availabilityOnly || s.id !== "guest") return section;
          return <Fragment key={s.id}>
            <div id="alternative">{section}</div>
            {reflection && <ToolSection s={reflection} c={c} mode="mosaic" u={u}/>}
          </Fragment>;
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

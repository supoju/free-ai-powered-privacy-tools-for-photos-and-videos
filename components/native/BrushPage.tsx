import {ToolSection} from "./HomePage";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { Draw } from "./Draw";
export default function BrushPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-tool-page">
          <HeroTool title={c.h1} intro="">
            <div id="tool"><Draw mode="brush" u={u} title={c.h1} /></div>
          </HeroTool>
        {<Section className="bf-tool-answer"><p>{inline(c.heroText)}</p></Section>}
        {c.sections.map((s) => <ToolSection key={s.id} s={s} c={c} mode="brush" u={u}/>)}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

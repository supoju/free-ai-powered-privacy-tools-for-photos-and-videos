import {ToolSection} from "./HomePage";
import { Fragment } from "react";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, Points, Faq, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import {Draw} from "./Draw";
import Editor from "./Editor";
export default function MosaicPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  const mode:string="mosaic";
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main">
        <HeroTool title={c.h1} intro={c.heroText}>
          <div id="tool">{mode==="brush"||mode==="plates"||mode==="exif"?<Draw mode={mode} u={u} title={c.h1}/>:<Editor mode={mode} u={u} />}</div>
        </HeroTool>
        {c.sections.map((s) => <ToolSection key={s.id} s={s} c={c} mode={mode} u={u}/>)}
      </main>
      <SiteFooter config={config} />
    </>
  );
}


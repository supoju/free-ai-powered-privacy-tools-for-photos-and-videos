import {ToolSection} from "./HomePage";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, Faq, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import Editor from "./Editor";
export default function BatchPage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  const mode = "batch";
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className="bf-tool-page bf-mode-batch">
        <HeroTool title={c.h1}>
          <div id="tool"><Editor mode={mode} u={u} /></div>
        </HeroTool>
        <Section className="bf-tool-answer" lead={inline(c.heroText)} />
        {c.sections.map((s) => <ToolSection key={s.id} s={s} c={c} mode={mode} u={u}/>)}
        {c.faq?.length ? <Section title={u.bfFaq}><Faq items={c.faq} /></Section> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}


import { Fragment } from "react";
import type { NativeRouteProps } from "./registry";
import { HeroTool, Section, Points, Faq, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import {Draw} from "./Draw";
import Editor from "./Editor";
export default function HomePage({
  content: c,
  config,
  route,
}: NativeRouteProps) {
  const u = uiStringsFor(config.language);
  const mode=({"/batch-face-blur/":"batch","/pixelate-face/":"mosaic","/blur-part-of-image/":"brush","/blur-license-plate/":"plates","/remove-exif-data/":"exif"} as const)[route.path as "/batch-face-blur/"] as string || "faces";
  return (
    <>
      <SiteHeader config={config} route={route} />
      <main id="main" className={`bf-tool-page bf-mode-${mode}`}>
        <HeroTool title={c.h1}>
          <div id="tool">{mode==="brush"||mode==="plates"||mode==="exif"?<Draw mode={mode} u={u} title={c.h1}/>:<Editor mode={mode} u={u} />}</div>
        </HeroTool>
        <Section className="bf-tool-answer" lead={inline(c.heroText)}>
          {mode === "faces" && <div className="bf-sample">
              <div className="ss-repel samplePrints" data-shipsite-sample="" data-nowrap>
                {['graduation.jpg','graduation-blurred.png'].map((name,index)=><figure key={name} className="ss-flow">
                  <img src={'/images/'+name} width={948} height={1300} loading="lazy" alt={index ? u.bfAfter : u.bfBefore}/>
                  <figcaption>{index ? u.bfAfter : u.bfBefore}</figcaption>
                </figure>)}
              </div>
              <small><a href="https://www.pexels.com/photo/three-female-graduates-in-traditional-attire-33568693/">Skylight Views</a>, <a href="https://www.pexels.com/license/">Pexels</a></small>
            <a href="/new-page/">Compare two blur areas on a side portrait</a>
          </div>}
        </Section>
        {c.sections.map((s) => <ToolSection key={s.id} s={s} c={c} mode={mode} u={u}/>)}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export function ToolSection({s,c,mode,u}:{s:NativeRouteProps['content']['sections'][number],c:NativeRouteProps['content'],mode:string,u:ReturnType<typeof uiStringsFor>}){return (
          ["start", "return", "back-to-tool"].includes(s.id) ? (
            <Fragment key={s.id}>
              {c.faq?.length && !c.sections.some(section=>["faq","questions"].includes(section.id)) ? <Section title={u.bfFaq}><Faq items={c.faq} /></Section> : null}
              <Section title={s.title} lead={s.body.startsWith("[") ? undefined : s.body} id={s.id}>
                <div className="ss-action"><a className="ss-primary" href="#tool">{s.body.match(/^\[([^\]]+)\]/)?.[1] ?? c.ctas[0]?.label ?? c.h1}</a></div>
              </Section>
            </Fragment>
          ) : (
            <Section key={s.id} id={s.id === 'editor' ? 'instructions' : s.id} title={s.title}>
              <p>{inline(s.body)}</p>
              {c.faq?.length && ["questions","faq"].includes(s.id) ? <Faq items={c.faq}/> : null}
              <Points ordered={!!s.steps} items={(s.steps || s.items || []).map(p => ({title:p.title,text:inline(p.body)}))}/>
              {s.id === "saved-copy" ? <div className="ss-action"><a className="ss-secondary" href="/guides/blurred-face/">Check which photo you shared</a></div> : null}
            </Section>
          )
        )}

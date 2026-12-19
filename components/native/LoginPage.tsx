import type { NativeRouteProps } from './registry';
import { Section } from '../Layout';
import { AccountArea } from '../AccountArea';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { inline } from './inline';
export default function LoginPage({config,route,content:c}: NativeRouteProps){
 return <><SiteHeader config={config} route={route}/><main id="main" className="bf-login">
 <Section className="display-intro [&_h1]:text-display" title={c.h1} level={1} lead={inline(c.heroText)}><div className="ss-action"><AccountArea layout="list"/></div></Section>
 {c.sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title} lead={inline(s.body)} band={!i}>{null}</Section>)}
 </main><SiteFooter config={config}/></>
}

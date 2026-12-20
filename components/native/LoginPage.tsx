import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from './registry';
import { Section } from '../Layout';
import { AccountArea } from '../AccountArea';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { inline } from './inline';

export default function LoginPage({ content: c, config, route }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} route={route} />
    <main id="main" className="bf-login [&_p]:max-w-prose">
      <Section className="display-intro [&_h1]:text-display" title={c.h1} level={1} band>
        <div className="ss-head">
          <p>{inline(c.heroText)}</p>
          <AccountArea labels={{upgrade:uiStringsFor(config.language).bfPricing}} />
          <a href={c.ctas[1].href}>{c.ctas[1].label}</a>
        </div>
      </Section>
      {c.sections.map(s => <Section key={s.id} id={s.id} title={s.title} lead={inline(s.body)} />)}
    </main>
    <SiteFooter config={config} />
  </>;
}

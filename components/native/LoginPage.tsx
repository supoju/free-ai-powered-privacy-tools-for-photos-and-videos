import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from './registry';
import { Section } from '../Layout';
import { AccountArea } from '../AccountArea';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { inline } from './inline';

export default function LoginPage({ content: c, config, route }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} route={route} />
    <main id="main" className="bf-login">
      <Section className="display-intro [&_h1]:text-display" title={c.h1} level={1} band>
        <div className="bf-account-panel">
          <p>{inline(c.heroText)}</p>
          <AccountArea labels={{upgrade:uiStringsFor(config.language).bfPricing, signIn: c.ctas[0]?.label}} />
          {c.ctas.filter(link => link.href === "/" || link.href === "/pricing/").map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
        </div>
      </Section>
      {c.sections.map(s => <Section key={s.id} id={s.id} title={s.title} lead={inline(s.body)} />)}
    </main>
    <SiteFooter config={config} />
  </>;
}

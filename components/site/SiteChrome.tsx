"use client";
import { AccountArea } from "@/components/AccountArea";
import { Header, Footer } from "../Layout";
import { usePathname } from "next/navigation";
import { uiStringsFor } from "@/lib/ui-strings";
import { hreflangAlternates } from "@/lib/site-config";
import type { SiteConfig, Route } from "@/lib/site-config";
export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  route?: Route;
  currentPath?: string;
}) {
  const pathname = usePathname();
  const path = currentPath ?? pathname;
  const u = uiStringsFor(config.language);
  return (
    <>
      <a className="skip" href="#main">
        {u.bfSkip}
      </a>
      <Header
        className="bf-header"
        brand={
          <a className="brand" href="/">
            {config.brandLogo && (
              <img src={config.brandLogo} width={40} height={40} alt="" />
            )}
            {config.brandName}
          </a>
        }
        links={config.nav.map((l) => (
          <a
            key={l.href}
            href={l.href}
            aria-current={path?.replace(/\/$/, "") === l.href.replace(/\/$/, "") ? "page" : undefined}
          >
            {l.label}
          </a>
        ))}
        actions={<AccountArea labels={{upgrade:u.bfPricing}} />}
        group={config.footerGroups?.[1]?.links.length ? {
          label: config.footerGroups[1].title,
          links: config.footerGroups[1].links.map(l => <a key={l.href} href={l.href} aria-current={path?.replace(/\/$/, "") === l.href.replace(/\/$/, "") ? "page" : undefined}>{l.label}</a>),
        } : undefined}
        menuLabel={u.bfMenu}
      />
    </>
  );
}
export function SiteFooter({ config }: { config: SiteConfig }) {
  const path = usePathname();
  const options = hreflangAlternates(path || "/").filter(item => item.hrefLang !== "x-default");
  return (
    <Footer className="bf-footer" smallprint={config.footerNote}>
      {options.length > 1 && <div>{options.map(({href,hrefLang}) => <a key={hrefLang} href={href} hrefLang={hrefLang} lang={hrefLang}>{new Intl.DisplayNames([hrefLang], {type:"language"}).of(hrefLang)}</a>)}</div>}
      {config.footerGroups?.map((g) => (
        <div key={g.title}>
          <strong>{g.title}</strong>
          {g.links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
      ))}
    </Footer>
  );
}

// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ".ss-header-actions [data-home-auth]{display:inline-flex;align-items:center;justify-content:center;min-height:44px;text-decoration:underline;color:#075540;background:white;border:2px solid currentColor;border-radius:12px;padding:.5em;text-align:center;text-wrap:balance;font-weight:600;line-height:1.15}.ss-header-actions [data-home-auth]:hover{background:#a1f3cf}.ss-header-actions [data-home-auth]:focus-visible{outline:3px solid #075540;outline-offset:3px}.ss-header-actions [data-home-auth]:active{background:#75dfb6}.ss-header-actions [data-home-auth]:is(:disabled,[aria-disabled=true]){background:#d2eee3;color:#345849;cursor:wait}";

// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#ffffff;--text:#102e29;--surface:#a1f3cf;--accent:#005744;--line:#337361;--on-accent:#fff;--radius:12px}.ss-header-actions [data-shipsite-google-login]{color:#005744;background:white;border:2px solid #005744;border-radius:12px;padding:.55em .75em;font-weight:650;text-align:center}.ss-header-actions [data-shipsite-google-login]:hover{background:#a1f3cf}.ss-header-actions [data-shipsite-google-login]:active{background:#75dfb6}:focus-visible{outline:3px solid #102e29;outline-offset:3px}";

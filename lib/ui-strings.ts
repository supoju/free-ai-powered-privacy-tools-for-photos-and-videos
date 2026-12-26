// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  drawSample:"Try a sample JPEG",drawPaint:"Paint",drawErase:"Erase",drawUndo:"Undo",bfCompareSizes:"Compare sizes",bfBlock:"Block size (px)",drawSize:"Brush diameter",drawMark:"Add plate",drawCorner:"Move corner",drawPlate:"Drag each corner to cover the plate. Use arrow keys for fine adjustments.",drawHint:"Drag over private details to blur them.",drawGPS:"GPS",drawTime:"Capture time",drawDevice:"Camera",drawNone:"Not found",drawRemove:"Remove EXIF data",drawClean:"Saved PNG",drawFile:"Original",drawSave:"Download PNG",drawAgain:"Change photo",drawOpen:"Opening photo…",drawWorking:"Creating full-size PNG…",drawInvalid:"Could not open this photo. Choose a JPEG, PNG or WebP file.",drawError:"Could not create the PNG. Try again with your edits in place.",drawLoad:"The metadata reader could not load. Check your connection and retry.",drawRead:"Could not inspect this file. Try a different JPEG.",drawFormats:"JPEG, PNG or WebP stays on this device.",drawCompare:"Compare sizes",drawApprove:"Approve photo",drawQueue:"Choose photos",drawZip:"Export approved PNGs as ZIP",
  bfRights:'Contact us about your data',bfReturn:'Open Blur Face',bfRequest:'Request a refund',bfPrivacy:'Read the privacy policy',bfPolicy:'Read the refund policy',bfSignInToRestore: 'Sign in to restore purchase', bfRestoreChecking:'Checking your subscription…',bfRestored:'Subscription active. You can use batch review.',bfRestore:'Restore purchase',bfRestoreHelp:'No active subscription found here. Sign in with the Google account used at checkout, then check again. For a guest purchase, try the original browser or contact support with your receipt.',bfRestoreError:'Could not check your subscription. Retry before purchasing again.',bfManage:'Manage / cancel subscription',bfMonth:'Monthly',bfYear:'Yearly',bfPaused:'New subscriptions are paused.',bfSending:'Sending…',bfSent:"Your message was saved and accepted for email delivery.",bfFailed:"Could not confirm that your message was saved. Check your connection and retry.",bfMailFailed:"Your message was saved, but email could not be sent. You can retry here or use the email link above.",bfMailUnconfirmed:"Your message was saved, but email delivery could not be confirmed. For urgent requests, use the email link above.",bfMailUnavailable:"Your message was saved, but the form cannot send email right now. You can use the email link above.",bfContactLimit:"Too many attempts. Wait a few minutes before retrying.",bfEmail:'Reply email',bfMessage:'Message',bfSend:'Send message',
  bfFaq:"Frequently asked questions",
 bfPro:"Get Pro for $10/month",bfTerms:"Renews monthly until cancelled.",bfChecking:"Checking batch access…",bfPacking:"Preparing approved files…",bfPackError:"Could not prepare the files. Check your connection and batch allowance, then retry.",bfAllowance:"Choose fewer photos. Available in this batch: ",bfBatch:"Review a batch instead of one photo at a time",bfFree:"Free",bfUnit:"photos per batch",bfSingle:"Choose one photo to continue free, or sign in to restore batch access.",bfAccepted:"approved",bfZip:"Package approved photos",bfSaveZip:"Download ZIP",bfQuantity:"Up to 50 photos per batch and 500 per month",bfArchive:"Download approved PNGs together in a ZIP",
 bfBefore:"Before: three graduates facing the camera.",bfAfter:"After: only the middle graduate’s face remains clear.",bfGroupPick: "Choose a group photo",
    bfPortraitPick: "Choose a portrait",
    bfChoose:"Choose a photo",bfHint:"Drop a JPEG, PNG or WebP here. Your photo stays on this device.",bfInvalid:"Choose one readable JPEG, PNG or WebP photo.",bfManual:"Scan unavailable. Drag over the photo to cover each face manually.",bfAdd:"Add mask",bfUndo:"Undo",bfMore:"More options",bfEffect:"Effect",bfShape:"Shape",bfStrength:"Strength",bfBlur:"Blur",bfPixel:"Pixelate",bfSolid:"Solid mask",bfOval:"Oval",bfRect:"Rectangle",bfExample:"Try a graduation photo",bfActual:"100%",bfApprove:"Approve PNG",bfCreate:"Open PNG for review",bfDownload:"Download PNG",bfZoom:"Zoom in",bfFit:"Fit photo",bfEdit:"Edit masks",bfReset:"Start over",bfProof:"Reopened PNG",bfScan:"Scanning for faces",bfEncode:"Creating and reopening your PNG…",bfLoad:"Loading the face detector…",bfFailure:"PNG creation failed. Close other tabs or try a smaller photo.",bfMask:"Toggle mask",bfEmpty:"No faces found. Drag over any face to cover it.",bfHelp:"Tap a mask to reveal or hide a face. Drag to cover missed areas.",bfPreview:"Photo with editable masks",bfSkip:"Skip to content",bfPricing:"Pricing",bfMenu:"Menu",bfCancel:"Cancel",bfTitle:"Blur Faces in Photos",bfMasks:"Masks applied",bfReview:"Check the edges and background before sharing.",bfFAQ:"Frequently asked questions",bfCredit:"Built with ShipSite",
  // toolStart: "Start",
  // toolErrorTooLarge: "This file is over {limit}. Trim it or pick a smaller one.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
  es: {
    bfBefore:'Antes: tres estudiantes miran a la cámara.', bfAfter:'Después: solo se ve con claridad la cara del centro.',
    bfChoose:'Elegir foto', bfHint:'Suelta aquí un archivo JPEG, PNG o WebP. La foto se queda en tu dispositivo.',
    bfInvalid:'Elige una foto válida en formato JPEG, PNG o WebP.', bfManual:'No se pudieron detectar las caras. Arrastra el cursor para cubrirlas.',
    bfAdd:'Añadir máscara', bfUndo:'Deshacer', bfMore:'Más opciones', bfEffect:'Efecto', bfShape:'Forma', bfStrength:'Intensidad',
    bfBlur:'Desenfocar', bfPixel:'Pixelar', bfSolid:'Color sólido', bfOval:'Óvalo', bfRect:'Rectángulo', bfExample:'Probar con una foto de graduación',
    bfActual:'100%', bfApprove:'Aprobar PNG', bfCreate:'Revisar PNG', bfDownload:'Descargar PNG', bfZoom:'Ampliar', bfFit:'Ajustar foto',
    bfEdit:'Editar máscaras', bfReset:'Reiniciar', bfProof:'PNG reabierto', bfScan:'Buscando caras', bfEncode:'Creando y abriendo el PNG…',
    bfLoad:'Cargando el detector de caras…', bfFailure:'No se pudo crear el PNG. Cierra otras pestañas o prueba con una foto más pequeña.',
    bfMask:'Alternar máscara', bfEmpty:'No se detectaron caras. Arrastra sobre una cara para cubrirla.',
    bfHelp:'Toca una máscara para mostrar u ocultar una cara. Arrastra para cubrir las que falten.', bfPreview:'Foto con máscaras editables',
    bfSkip:'Ir al contenido', bfPricing:'Precios', bfMenu:'Menú', bfCancel:'Cancelar', bfTitle:'Desenfocar caras en fotos', bfMasks:'Máscaras aplicadas',
    bfReview:'Comprueba los bordes y el fondo antes de compartir.', bfFAQ:'Preguntas frecuentes', bfFaq:'Preguntas frecuentes', bfCredit:'Creado con ShipSite',
    bfCompareSizes:'Comparar tamaños', bfBlock:'Tamaño del bloque (px)'
  }
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}

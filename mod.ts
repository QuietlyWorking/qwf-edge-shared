// qwf-edge-shared... the ONE shared, versioned home for the genuinely-shared,
// security-sensitive edge bits every QWF app's email path needs. Barrel export so
// consumers can import the whole surface from the package root, or import the
// individual modules (./ses, ./cors) when they want a narrower surface.
//
// SCOPE (deliberately tiny... see README): the SES v2 SigV4 signer, the HTML-escape
// helper, and the family CORS default. NOTHING app-specific lives here... no email
// templates, no invite/business logic, no supporter-love footer (that is per-app,
// e.g. QWR/QSP each render their own footer with their own app name + unit).

export { sendSesEmail, esc } from "./ses.ts";
export type { SesEmail } from "./ses.ts";
export { corsHeaders, corsPreflight } from "./cors.ts";

# Changelog

All notable changes to `qwf-edge-shared`. This package follows [semantic versioning](https://semver.org/).
Consumers **pin an exact version**... never `latest`/`main`. A security fix is a **patch bump + per-app redeploy** (see README → Governance).

## Planned

- `consent.ts` (v1.1+)... pinned edge-plane consent resolver, the Deno counterpart of `check_send_permission_v2`. Any Enhancement-class edge sender MUST import it before sending; transactional senders are `locked_on` and Exempt-because-locked-on. Deferred until the first Enhancement-class edge sender (tracked QOS dev-map node `p1.consent.edge-resolver`). See README → Planned surface.

## 1.0.0 (2026-06-24)

Initial release. Extracted verbatim from the proven, inbox-verified canonical
`_shared/ses.ts` that QWR and QSP shipped (no behavior change).

- `ses.ts`... AWS SES v2 HTTPS sender, SigV4-signed (`sendSesEmail`, `SesEmail`), plus `esc()` HTML-escape. No secrets in code: credentials are read from the runtime env (`BACKOFFICE_SES_ACCESS_KEY_ID`, `BACKOFFICE_SES_SECRET_ACCESS_KEY`, `AWS_SES_REGION`).
- `cors.ts`... family default CORS headers + `corsPreflight()` for invite/contact-style functions.
- `mod.ts`... barrel re-export of the full surface.

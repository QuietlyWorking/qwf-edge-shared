# qwf-edge-shared

The **one shared, versioned home** for the genuinely-shared, security-sensitive edge
bits that every Quietly Working Foundation app's email path needs. Publishing this
once... instead of photocopying a SigV4 email signer into ~14 repos and patching each
by hand... is the foundation of the QWF family email rollout.

> Part of the Quietly Working Foundation (a 501(c)(3) nonprofit). This package holds
> infrastructure plumbing only; it is not app-facing product.

## What's in scope (deliberately tiny)

| Module | Exports | Why it's shared |
|--------|---------|-----------------|
| `ses.ts` | `sendSesEmail`, `SesEmail`, `esc` | The AWS SES v2 HTTPS sender, SigV4-signed. Security-sensitive crypto... must be reviewed once, not re-implemented per app. |
| `cors.ts` | `corsHeaders`, `corsPreflight` | The family CORS default for invite/contact-style functions. |
| `mod.ts` | barrel re-export | Convenience root entrypoint. |

## What's explicitly NOT here

App-specific email templates, invite/team business logic, seat rules, and the §9
supporter-love footer (each app renders its own with its own app name + unit). If
it differs per app, it does **not** belong in this package.

## Planned surface... `consent.ts` (v1.1+, not yet built)

A future minor release will add a pinned **`consent.ts`** edge-plane resolver: the
Deno counterpart of the Python send-gate `check_send_permission_v2(email, channel,
category, state_context, fail_open)` (`005 Operations/Execution/preference_center/db.py`).

It co-locates the two shared, security-sensitive edge concerns... message *signing*
(`ses.ts`) and consent *gating* (`consent.ts`)... under one governance and one pin
discipline, instead of photocopying a resolver per app.

**The rule, stated at the point of temptation:** any **Enhancement-class** edge
sender MUST import and resolve `consent.ts` before sending. **Transactional** senders
(auth, team-invite, password reset, receipts, critical alerts) are structurally
`locked_on` per `consent.v1` and are therefore **Exempt... not a bypass**: they flow
FROM the consent model (a receipt can never be suppressed), they do not skip it.

Today **every** QWF edge sender is transactional, so the edge consent gate is a
guaranteed-pass and `consent.ts` is intentionally deferred. The build trigger is the
**first Enhancement-class edge sender** (tracked QOS dev-map defer node
`p1.consent.edge-resolver`). See
`qwf_consent_and_preferences_standard.md` and `qwf_app_qos_integration_standard.md`.

## No secrets in code

`ses.ts` reads its credentials from the runtime environment at call time:

- `BACKOFFICE_SES_ACCESS_KEY_ID`
- `BACKOFFICE_SES_SECRET_ACCESS_KEY`
- `AWS_SES_REGION` (defaults to `us-west-2`)

Because no secret is baked in, this package is safe to publish to a public registry.

## How to consume (Deno / Supabase edge functions)

> **LIVE import (v1.0.0):**
> `https://raw.githubusercontent.com/QuietlyWorking/qwf-edge-shared/v1.0.0/ses.ts`
> (pinned to the immutable `v1.0.0` tag... never `main`).
>
> The caller passes the `from` identity (the app's verified subdomain, e.g.
> `Quietly Writing <noreply@accounts.quietlywriting.org>`) and its optional SES
> configuration set. The package never hard-codes an app identity.

```ts
// Pinned-git-tag distribution (raw URL, immutable tag):
import { sendSesEmail, esc } from
  "https://raw.githubusercontent.com/QuietlyWorking/qwf-edge-shared/v1.0.0/ses.ts";
import { corsHeaders, corsPreflight } from
  "https://raw.githubusercontent.com/QuietlyWorking/qwf-edge-shared/v1.0.0/cors.ts";

//... or, if published to JSR:
// import { sendSesEmail, esc } from "jsr:@quietlyworking/edge-shared@1.0.0/ses";
// import { corsHeaders, corsPreflight } from "jsr:@quietlyworking/edge-shared@1.0.0/cors";
```

Supabase bundles remote imports at `supabase functions deploy` time.

## Governance

- **Who publishes:** the QWF backoffice agent under TIG's identity. Changes land via PR/commit to this repo; a release is a tag (`vX.Y.Z`) and/or a JSR publish.
- **Pin exact versions, never `latest`/`main`.** A moving import means an unreviewed change hits every app instantly... for security code that's a hole.
- **Semver:** a security fix is a **patch bump** (`1.0.0 → 1.0.1`) followed by a **per-app redeploy** to pick up the new pinned version. New optional surface = minor. Breaking signature change = major.
- **Review before relying:** the signer is crypto. Adversarially review any change to `ses.ts` before tagging a release.
- **Consent seam (`consent.ts`, v1.1+):** when added, it carries the same pin-exact discipline as the signer. Any Enhancement-class edge sender MUST import it before sending; transactional senders are `locked_on` and Exempt-because-locked-on (flow from the model, never bypass it). Build trigger = first Enhancement-class edge sender (tracked dev-map node `p1.consent.edge-resolver`).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md).

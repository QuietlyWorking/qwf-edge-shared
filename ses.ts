// Shared SES v2 HTTPS sender (SigV4). Used by team-invite + accept-invite instead
// of SMTP, because outbound SMTP/STARTTLS from the edge runtime is unreliable
// (denomailer hung → 503). HTTPS + SigV4 is robust and returns a MessageId.
// Signs with the qwf-ses-backoffice IAM key (BACKOFFICE_SES_*); the caller passes
// the From identity + optional configuration set (QWR: noreply@accounts.quietlywriting.org).

const enc = new TextEncoder();

async function hmac(key: ArrayBuffer | Uint8Array, msg: string): Promise<ArrayBuffer> {
  const k = key instanceof Uint8Array ? key : new Uint8Array(key);
  const cryptoKey = await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(msg));
}

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256hex(msg: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(msg)));
}

export interface SesEmail {
  to: string;
  from: string;          // e.g. "Quietly Spotting <noreply@quietlyworking.org>"
  replyTo?: string;
  subject: string;
  html: string;
  configurationSet?: string;
}

export async function sendSesEmail(e: SesEmail): Promise<{ messageId?: string }> {
  const region = Deno.env.get("AWS_SES_REGION") ?? "us-west-2";
  const accessKey = Deno.env.get("BACKOFFICE_SES_ACCESS_KEY_ID")!;
  const secretKey = Deno.env.get("BACKOFFICE_SES_SECRET_ACCESS_KEY")!;
  const service = "ses";
  const host = `email.${region}.amazonaws.com`;
  const path = "/v2/email/outbound-emails";

  const subjSafe = e.subject.replace(/[\r\n]+/g, " ").slice(0, 200);
  const payload: Record<string, unknown> = {
    FromEmailAddress: e.from,
    Destination: { ToAddresses: [e.to] },
    Content: { Simple: { Subject: { Data: subjSafe }, Body: { Html: { Data: e.html } } } },
  };
  if (e.replyTo) payload.ReplyToAddresses = [e.replyTo];
  if (e.configurationSet) payload.ConfigurationSetName = e.configurationSet;
  const body = JSON.stringify(payload);

  // SigV4
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, ""); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = await sha256hex(body);
  const canonicalHeaders =
    `content-type:application/json\nhost:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest =
    `POST\n${path}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign =
    `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${await sha256hex(canonicalRequest)}`;

  const kDate = await hmac(enc.encode("AWS4" + secretKey), dateStamp);
  const kRegion = await hmac(kDate, region);
  const kService = await hmac(kRegion, service);
  const kSigning = await hmac(kService, "aws4_request");
  const signature = hex(await hmac(kSigning, stringToSign));

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const resp = await fetch(`https://${host}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Amz-Date": amzDate,
      "X-Amz-Content-Sha256": payloadHash,
      "Authorization": authorization,
    },
    body,
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`SES send failed (${resp.status}): ${errText.slice(0, 300)}`);
  }
  const data = await resp.json().catch(() => ({}));
  return { messageId: data?.MessageId };
}

// HTML-escape any value interpolated into an email body.
export function esc(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

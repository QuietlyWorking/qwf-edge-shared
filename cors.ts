// Shared CORS helper for QWF Supabase edge functions. The family standard: allow
// the Supabase client headers and the verbs our functions actually use (POST +
// the OPTIONS preflight). Origin is "*" because these functions authenticate the
// caller via the Authorization bearer (JWT) or are intentionally public... CORS is
// not the auth boundary here. Apps that need a locked origin (Stripe checkout)
// keep their own stricter inline headers; this is the default for invite/contact
// style functions.

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Standard preflight response for an OPTIONS request.
export function corsPreflight(): Response {
  return new Response("ok", { headers: corsHeaders });
}

type LocalPolicyEnvironment = Record<string, string | undefined>;

export function isLocalProposedAdminPolicyReady(env: LocalPolicyEnvironment): boolean {
  if (env.NODE_ENV === "production") return false;
  if (env.SUPABASE_MODE !== "local" || env.SPC_LOCAL_PROPOSED_ADMIN_POLICY !== "1") return false;
  if (!env.NEXT_PUBLIC_SUPABASE_URL) return false;

  try {
    const hostname = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.replace(/^\[|\]$/g, "");
    return hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1";
  } catch {
    return false;
  }
}

/** Local test authorization only. It can never enable the proposal in production. */
export const ADMIN_AUTHORIZATION_POLICY_READY = isLocalProposedAdminPolicyReady(process.env);

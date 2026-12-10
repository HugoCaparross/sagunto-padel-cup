import "client-only";
import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./config";

export { getSupabasePublicConfig } from "./config";

export function createBrowserSupabaseClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;
  return createBrowserClient(config.url, config.key);
}

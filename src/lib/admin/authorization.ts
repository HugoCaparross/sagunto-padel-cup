import "server-only";
import { redirect } from "next/navigation";
import { ADMIN_AUTHORIZATION_POLICY_READY } from "./policy";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function requireAdminAuthorization() {
  const supabase = await createServerSupabaseClient();
  if (!supabase || !ADMIN_AUTHORIZATION_POLICY_READY) redirect("/acceso-organizacion");

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/acceso-organizacion");

  const { data: membership, error: membershipError } = await supabase
    .from("admin_memberships")
    .select("role,status,valid_from,valid_until")
    .eq("user_id", data.claims.sub)
    .maybeSingle();

  if (membershipError || !membership || membership.status !== "active") redirect("/acceso-organizacion?error=not-authorized");
  if (new Date(membership.valid_from).getTime() > Date.now()) redirect("/acceso-organizacion?error=not-authorized");
  if (membership.valid_until && new Date(membership.valid_until).getTime() <= Date.now()) redirect("/acceso-organizacion?error=not-authorized");

  return { supabase, userId: data.claims.sub, role: membership.role };
}

export async function requireAdminPermission(resource: string, action: string) {
  const authorization = await requireAdminAuthorization();
  const { data, error } = await authorization.supabase.rpc("has_spc_permission", {
    p_resource: resource,
    p_action: action,
  });
  if (error || data !== true) throw new Error("No tienes permiso para esta operación.");
  return authorization;
}

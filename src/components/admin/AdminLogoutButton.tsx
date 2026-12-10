"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import styles from "./AdminLogoutButton.module.css";

export function AdminLogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    const supabase = createBrowserSupabaseClient();
    if (supabase) await supabase.auth.signOut({ scope: "global" });
    router.replace("/acceso-organizacion");
    router.refresh();
  }

  return <button className={styles.button} type="button" onClick={logout} disabled={pending}>{pending ? "Cerrando sesión…" : "Cerrar sesión"}</button>;
}

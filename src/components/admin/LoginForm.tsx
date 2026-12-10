"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import styles from "@/app/acceso-organizacion/page.module.css";

export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setMessage("Falta la configuración de Supabase local.");
      return;
    }

    setPending(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (error) {
      setMessage("No se pudo iniciar sesión. Revisa las credenciales de la cuenta local.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="admin-email">Correo de la cuenta local</label>
      <input id="admin-email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="admin-password">Contraseña</label>
      <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={pending}>{pending ? "Comprobando…" : "Iniciar sesión"}</button>
      <p className={styles.formMessage} role="status" aria-live="polite">{message}</p>
    </form>
  );
}

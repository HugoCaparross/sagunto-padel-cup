import { LoginForm } from "@/components/admin/LoginForm";
import { ADMIN_AUTHORIZATION_POLICY_READY } from "@/lib/admin/policy";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import styles from "./page.module.css";

export default function OrganizationAccessPage() {
  const localAuthReady = ADMIN_AUTHORIZATION_POLICY_READY && Boolean(getSupabasePublicConfig());

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="organization-access-heading">
        <div className={styles.brand}>SPC</div>
        <p className={styles.eyebrow}>Acceso de organización · entorno local</p>
        <h1 id="organization-access-heading">Panel de administración</h1>
        {localAuthReady ? (
          <LoginForm />
        ) : (
          <div className={styles.status} role="status">
            <LockKeyhole size={20} aria-hidden="true" />
            <div>
              <strong>Autenticación local no configurada</strong>
              <p>Configura y arranca Supabase local. El acceso de prueba nunca habilita membresías en producción.</p>
            </div>
          </div>
        )}
        <Link href="/">Volver a la web pública</Link>
      </section>
    </main>
  );
}

import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import styles from "./page.module.css";

export default function AdminLoginPage() {
  return (
    <section className={styles.login}>
      <div className={styles.card}>
        <div className={styles.brand}>SPC</div>
        <h1>Acceso de organización</h1>
        <p>El panel no acepta credenciales hasta disponer de autenticación y permisos comprobados en servidor.</p>
        <div className={styles.blocked} role="status">
          <LockKeyhole size={18} />
          Inicio de sesión deshabilitado
        </div>
        <Link href="/">Volver a la web pública</Link>
      </div>
    </section>
  );
}

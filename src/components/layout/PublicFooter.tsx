import Link from "next/link";
import styles from "./PublicFooter.module.css";

export function PublicFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div>
          <strong>Sagunto Padel Cup</strong>
          <p>Circuito amateur de pádel.</p>
        </div>
        <nav aria-label="Enlaces legales">
          <Link href="/legal#aviso-legal">Aviso legal</Link>
          <Link href="/legal#privacidad">Privacidad</Link>
          <Link href="/legal#cookies">Cookies</Link>
          <Link href="/legal#condiciones-inscripcion">Condiciones de inscripción</Link>
        </nav>
      </div>
    </footer>
  );
}

import { PageIntro } from "@/components/ui/PageIntro";
import { Card } from "@/components/ui/Card";
import styles from "./page.module.css";

export default function LegalPage() {
  return (
    <>
      <PageIntro
        eyebrow="Información legal"
        title="Normativa y privacidad"
        description="Aviso legal, condiciones de uso y políticas de privacidad del circuito."
      />
      <section className={styles.section}>
        <div className={styles.inner}>
          <Card className={styles.notice}>
            <p>La información legal definitiva está pendiente de revisión y aprobación. Estos apartados no sustituyen los textos legales necesarios para abrir inscripciones.</p>
            <section id="aviso-legal" aria-labelledby="legal-notice">
              <h2 id="legal-notice">Aviso legal</h2>
              <p>Datos de la entidad responsable y condiciones del servicio pendientes de publicación.</p>
            </section>
            <section id="privacidad" aria-labelledby="privacy-notice">
              <h2 id="privacy-notice">Privacidad y consentimiento</h2>
              <p>Tratamientos de datos, conservación, derechos y consentimiento de imagen pendientes de aprobación.</p>
            </section>
            <section id="cookies" aria-labelledby="cookies-notice">
              <h2 id="cookies-notice">Cookies</h2>
              <p>Información sobre cookies y preferencias pendiente de definición según las herramientas activadas.</p>
            </section>
            <section id="condiciones-inscripcion" aria-labelledby="registration-notice">
              <h2 id="registration-notice">Condiciones de inscripción</h2>
              <p>Normas de inscripción, pagos, cancelaciones y devoluciones pendientes de aprobación.</p>
            </section>
          </Card>
        </div>
      </section>
    </>
  );
}

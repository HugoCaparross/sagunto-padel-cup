import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PageIntro } from "@/components/ui/PageIntro";
import styles from "./page.module.css";

export default function RankingPage() {
  return (
    <>
      <PageIntro
        eyebrow="Circuito SPC"
        title="Ranking"
        description="La clasificación oficial del circuito todavía no está disponible."
      />
      <section className={styles.section}>
        <div className={styles.inner}>
          <Card className={styles.blocked}>
            <div role="status">
              <AlertTriangle size={22} aria-hidden="true" />
              <div>
                <h2>Publicación pendiente de definición</h2>
                <p>La organización debe aprobar cómo se calcula y publica la clasificación antes de mostrar posiciones o puntos.</p>
              </div>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}

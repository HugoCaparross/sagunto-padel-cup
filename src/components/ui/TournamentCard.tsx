import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import type { DemoTournament } from "@/data/demo";
import { Badge } from "./Badge";
import styles from "./TournamentCard.module.css";

export function TournamentCard({ tournament }: { tournament: DemoTournament }) {
  return (
    <article className={styles.card}>
      <div className={styles.topline}>
        <span>{tournament.number}</span>
        <Badge tone={tournament.status === "Próximamente" ? "warning" : "success"}>
          {tournament.status}
        </Badge>
      </div>
      <h2>{tournament.name}</h2>
      <div className={styles.meta}>
        <span><CalendarDays size={18} /> {tournament.dateLabel}</span>
        <span><MapPin size={18} /> {tournament.location}</span>
      </div>
      <div className={styles.tags} aria-label="Categorías disponibles">
        {tournament.categories.map((category) => (
          <span key={category}>{category}</span>
        ))}
      </div>
      <Link href={`/torneos/${tournament.slug}`}>Ver prueba</Link>
    </article>
  );
}

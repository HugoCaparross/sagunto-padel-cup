import { CalendarDays, MapPin, Tags } from "lucide-react";
import { DirectoryContent } from "@/components/public/DirectoryContent";

export default function CalendarioPage() {
  return <DirectoryContent
    eyebrow="Temporada"
    title="Calendario"
    description="Fechas oficiales, sedes y categorías de cada prueba de Sagunto Padel Cup."
    emptyTitle="Todavía no hay fechas publicadas"
    emptyDescription="No mostraremos fechas, sedes ni plazos de inscripción hasta que estén confirmados oficialmente."
    sections={[
      { icon: CalendarDays, title: "Fecha y cierre", description: "Cada prueba indicará el día de juego y su fecha y hora de cierre cuando esos datos estén configurados." },
      { icon: MapPin, title: "Club y sede", description: "La ubicación confirmada estará disponible en la ficha individual de cada torneo." },
      { icon: Tags, title: "Categorías", description: "Cada evento mostrará sus categorías y modalidades disponibles para inscribirse." },
    ]}
  />;
}

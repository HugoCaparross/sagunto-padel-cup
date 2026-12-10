import { Eye, Search, ShieldCheck } from "lucide-react";
import { DirectoryContent } from "@/components/public/DirectoryContent";

export default function JugadoresPage() {
  return <DirectoryContent
    eyebrow="Comunidad SPC"
    title="Jugadores"
    description="Directorio público de participantes que han elegido mostrar su perfil."
    emptyTitle="No hay perfiles públicos disponibles"
    emptyDescription="Solo aparecerán jugadores que hayan activado la visibilidad de su perfil."
    sections={[
      { icon: Eye, title: "Visibilidad opcional", description: "Cada jugador decide si su perfil aparece en el directorio público." },
      { icon: ShieldCheck, title: "Datos autorizados", description: "Solo se mostrarán los datos aprobados para consulta pública." },
      { icon: Search, title: "Búsqueda", description: "La búsqueda y los filtros estarán disponibles cuando existan perfiles públicos." },
    ]}
  />;
}

import { Clock3, Trophy, Swords } from "lucide-react";
import { DirectoryContent } from "@/components/public/DirectoryContent";

export default function ResultadosPage() {
  return <DirectoryContent
    eyebrow="Competición"
    title="Resultados"
    description="Marcadores oficiales, cuadros y partidos de cada prueba del circuito."
    emptyTitle="Aún no hay resultados oficiales"
    emptyDescription="Los marcadores se mostrarán cuando la organización los registre y publique."
    sections={[
      { icon: Trophy, title: "Cuadros", description: "Oro, Plata y Bronce se mostrarán según la configuración confirmada de cada torneo." },
      { icon: Swords, title: "Partidos", description: "Los estados y cierres se distinguirán; un WO o lesión no generará sets ni juegos ficticios." },
      { icon: Clock3, title: "Publicación", description: "Los resultados se presentarán después de su revisión y publicación por la organización." },
    ]}
  />;
}

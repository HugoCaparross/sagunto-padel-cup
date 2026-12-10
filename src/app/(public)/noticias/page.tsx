import { CalendarDays, Newspaper, Tag } from "lucide-react";
import { DirectoryContent } from "@/components/public/DirectoryContent";

export default function NoticiasPage() {
  return <DirectoryContent
    eyebrow="Actualidad SPC"
    title="Noticias"
    description="Comunicados e información oficial sobre el circuito Sagunto Padel Cup."
    emptyTitle="No hay noticias publicadas"
    emptyDescription="Las noticias aparecerán aquí cuando la organización publique contenido confirmado."
    sections={[
      { icon: Newspaper, title: "Información oficial", description: "Este espacio recogerá anuncios y novedades publicados por la organización." },
      { icon: CalendarDays, title: "Fechas y pruebas", description: "Las actualizaciones de calendario enlazarán a la ficha correspondiente del torneo." },
      { icon: Tag, title: "Temas", description: "El contenido podrá organizarse por pruebas, competición y comunidad cuando haya publicaciones." },
    ]}
  />;
}

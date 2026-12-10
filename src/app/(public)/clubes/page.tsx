import { Building2, MapPin, CalendarDays } from "lucide-react";
import { DirectoryContent } from "@/components/public/DirectoryContent";

export default function ClubesPage() {
  return <DirectoryContent
    eyebrow="Comunidad SPC"
    title="Clubes y sedes"
    description="Clubes colaboradores y sedes que acogen las pruebas oficiales del circuito."
    emptyTitle="Directorio pendiente de confirmación"
    emptyDescription="Publicaremos aquí únicamente clubes y sedes confirmados por la organización."
    sections={[
      { icon: Building2, title: "Clubes colaboradores", description: "Las fichas incluirán el nombre y la información pública facilitada por cada club." },
      { icon: MapPin, title: "Ubicación", description: "La dirección de una sede se publicará cuando la organización confirme dónde se juega la prueba." },
      { icon: CalendarDays, title: "Pruebas", description: "Las fechas asociadas a cada club se consultarán desde las fichas del calendario oficial." },
    ]}
  />;
}

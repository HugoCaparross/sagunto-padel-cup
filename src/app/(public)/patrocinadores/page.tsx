import { ArrowUpRight, Handshake, Image } from "lucide-react";
import { DirectoryContent } from "@/components/public/DirectoryContent";

export default function PatrocinadoresPage() {
  return <DirectoryContent
    eyebrow="Colaboradores"
    title="Patrocinadores"
    description="Organizaciones que respaldan el circuito y hacen posibles sus pruebas."
    emptyTitle="No hay patrocinadores publicados"
    emptyDescription="Los nombres, logotipos y enlaces aparecerán cuando cada colaboración esté confirmada."
    sections={[
      { icon: Handshake, title: "Colaboraciones", description: "El directorio mostrará solo entidades asociadas oficialmente al circuito." },
      { icon: Image, title: "Identidad", description: "Cada ficha podrá incluir el logotipo autorizado y una descripción aprobada." },
      { icon: ArrowUpRight, title: "Enlaces", description: "Los enlaces externos se añadirán cuando la organización facilite la dirección oficial." },
    ]}
  />;
}

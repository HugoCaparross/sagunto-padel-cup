import { AdminModuleNotice } from "@/components/admin/AdminModuleNotice";

export default function AdminRankingPage() {
  return (
    <AdminModuleNotice
      title="Ranking"
      description="Herramientas de clasificación todavía bloqueadas por decisiones funcionales pendientes."
      scope={["No hay cálculos ni posiciones cargados", "No se modifican asignaciones de puntos", "Esta ruta solo informa del estado del módulo"]}
      requirements={["Definir la política de publicación (R-10)", "Aprobar la experiencia y funcionalidad del ranking (R-13)", "Validar la escala oficial de puntos antes de cualquier cálculo"]}
    />
  );
}

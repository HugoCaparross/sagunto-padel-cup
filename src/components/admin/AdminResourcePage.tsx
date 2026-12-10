import { AdminModuleNotice } from "./AdminModuleNotice";

const modules = {
  tournaments: {
    title: "Torneos",
    description: "Preparación de pruebas, fechas, cupos y publicación.",
    scope: ["Datos y fechas de cada prueba", "Cierre expreso de inscripciones", "Cupo global y cupos por categoría"],
    requirements: ["Modelo de datos aprobado", "Permisos de administración definidos (A-03, A-04, A-05)", "Sin valores predeterminados de fechas o plazas (I-19, I-20)"],
  },
  categories: {
    title: "Categorías",
    description: "Categorías oficiales y configuración por prueba.",
    scope: ["1.ª, 2.ª, 3.ª y 4.ª categoría", "Modalidades masculina y mixta", "Capacidad configurable sin superar el cupo global"],
    requirements: ["Modelo aprobado y permisos administrativos", "No se permiten trasvases automáticos (C-03a)", "El formato excepcional de tres parejas requiere autorización expresa (C-02)"],
  },
  registrations: {
    title: "Inscripciones",
    description: "Parejas, aceptaciones individuales y control de plazas.",
    scope: ["Inscripción pública mediante operación controlada", "Dos jugadores distintos y aceptación individual", "Rechazo de duplicados y de categorías completas"],
    requirements: ["Esquema aprobado y RPC validada en servidor", "Control de cupo en altas públicas y administrativas (I-18, I-21)", "Lista de espera y retirada siguen sin procedimiento aprobado (I-03, I-05, I-07–I-11)"],
  },
  players: {
    title: "Jugadores",
    description: "Datos de jugadores, privacidad e historial de participación.",
    scope: ["Consulta de información autorizada", "Visibilidad pública opcional", "Consentimiento de imagen separado"],
    requirements: ["Modelo y permisos aprobados", "No exponer datos personales sin autorización", "Flujo de consentimiento de imagen aún pendiente (I-15)"],
  },
  pairs: {
    title: "Parejas",
    description: "Composición de parejas dentro de cada prueba.",
    scope: ["Exactamente dos jugadores por pareja", "Un jugador solo puede pertenecer a una pareja por prueba", "Una pareja distinta puede formarse en otra prueba"],
    requirements: ["Restricciones en persistencia y operaciones de servidor", "Validación consistente entre altas y modificaciones", "No se permiten parejas incompletas ni siquiera en alta manual (P-05)"],
  },
  draws: {
    title: "Cuadros",
    description: "Configuración manual de cuadros, grupos y eliminatorias.",
    scope: ["Cuadros Oro, Plata y Bronce configurables por prueba", "Reparto de grupos manual y editable", "Formatos base confirmados para 4, 6 y 8 parejas"],
    requirements: ["Definición operativa de clasificación pendiente (D-02)", "Formatos de 5, 7 y 9–16 parejas pendientes (FMT-04)", "No se generan grupos o cruces automáticos"],
  },
  matches: {
    title: "Partidos",
    description: "Partidos, estado, tipo de cierre e incidencias.",
    scope: ["Estado y cierre se registran por separado", "WO sin sets, juegos ni estadísticas deportivas ficticias", "Lesión diferenciada de un resultado normal"],
    requirements: ["Modelo aprobado y permisos para registrar/corregir", "Avance y puntos por lesión siguen pendientes (L-04–L-07)", "Puntos por WO solo con posición final oficialmente acreditada (PTS-02)"],
  },
  schedule: {
    title: "Horarios y pistas",
    description: "Asignación manual con validaciones previas a la publicación.",
    scope: ["Bloqueo de solapes de pista y pareja", "Descanso mínimo configurable y máximo de dos partidos consecutivos", "Turnos globales en orden cronológico"],
    requirements: ["Disponibilidad, duración y descanso sin valores predeterminados", "Excepciones operativas pendientes (PL-03)", "Solapamientos entre turnos sin criterio definitivo (CL-07)"],
  },
  results: {
    title: "Resultados",
    description: "Marcadores normales, cierres administrativos y correcciones auditables.",
    scope: ["Formato de marcador centralizado por fase", "WO y lesión sin inventar resultados deportivos", "Correcciones relevantes con motivo y auditoría"],
    requirements: ["Persistencia y permisos de servidor", "La clasificación por empate no se calcula hasta resolver D-02", "Motivo obligatorio en correcciones relevantes (A-08)"],
  },
  clubs: {
    title: "Clubes",
    description: "Clubes y sedes colaboradoras del circuito.",
    scope: ["Ficha pública del club", "Datos de sede y ubicación cuando se aprueben", "Relación con torneos"],
    requirements: ["Listado oficial y modelo de datos", "Acceso administrativo con roles definidos", "No se muestran clubes de ejemplo como reales"],
  },
  sponsors: {
    title: "Patrocinadores",
    description: "Colaboradores, logotipos y enlaces autorizados.",
    scope: ["Nombre, logotipo y descripción aprobados", "Enlace externo cuando esté configurado", "Visibilidad pública controlada"],
    requirements: ["Contenido oficial y modelo aprobado", "Permisos de administración definidos", "No se publican marcas ficticias"],
  },
  news: {
    title: "Noticias",
    description: "Publicación editorial del circuito.",
    scope: ["Titular, fecha, contenido e imagen", "Estado de borrador y publicación", "Detalle accesible desde la web pública"],
    requirements: ["Noticias y contacto están fuera del MVP provisionalmente (O-07)", "Hace falta aprobación de alcance y modelo", "No se publica contenido ficticio"],
  },
  audit: {
    title: "Auditoría",
    description: "Trazabilidad de cambios administrativos relevantes.",
    scope: ["Usuario, fecha, entidad y acción", "Valores anteriores y nuevos", "Motivo en correcciones relevantes"],
    requirements: ["Escritura protegida en servidor y registro inmutable", "Permisos y modelo todavía sin aprobar", "Las entradas no se editan ni eliminan desde el panel (A-06)"],
  },
  settings: {
    title: "Configuración",
    description: "Parámetros oficiales y configuración por prueba.",
    scope: ["Formatos versionados como fuente única", "Cupos, turnos y descansos por prueba", "Sin valores deportivos predeterminados"],
    requirements: ["Modelo y permisos aprobados", "Escala oficial de puntuación pendiente de archivo fuente", "Ninguna modificación de configuración se persiste todavía"],
  },
} as const;

export type AdminResourceKey = keyof typeof modules;

export function AdminResourcePage({ module }: { module: AdminResourceKey }) {
  return <AdminModuleNotice {...modules[module]} />;
}

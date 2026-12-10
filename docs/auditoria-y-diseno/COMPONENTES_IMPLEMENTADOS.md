# Componentes implementados

## Navegación

- `PublicHeader`: navegación responsive con menú móvil.
- `PublicFooter`: enlaces legales y identidad básica.
- `AdminSidebar`: navegación independiente del panel administrativo.
- `AdminShell`: contenedor del panel; sus rutas se protegen en el servidor antes de renderizar contenido.

## UI pública

- `PageIntro`: encabezado de páginas.
- `SectionHeading`: encabezado de sección.
- `Button`: variantes primaria y secundaria.
- `Card`: contenedor con superficie y borde corporativos.
- `Badge`: estados neutro, éxito, aviso y coral.
- `EmptyState`: ausencia de datos con texto accesible.
- `TournamentCard`: estructura reutilizable para pruebas cuando haya convocatorias oficiales.

## Estados

- Datos oficiales pendientes marcados explícitamente.
- No se publican datos de demostración.
- Acciones administrativas no ejecutables mientras no haya roles y persistencia autorizados.
- No hay formularios de escritura activos sin operaciones de servidor.

# Bloqueos actuales

## Administración

- **A-03:** procedimiento de asignación y revocación del rol administrativo.
- **A-04:** identidad inicial verificada, operador y entorno para crear el primer administrador; sin seed automático.
- **A-05:** matriz de permisos por operación y rol.
- Hasta aprobar A-03/A-05 y el esquema de membresías, `/admin/*` redirige al acceso restringido, incluso con una sesión válida.
- La propuesta detallada y su matriz por rol están en [`DECISIONES_ADMIN_A03_A05.md`](../security/DECISIONES_ADMIN_A03_A05.md).

## Modelo, persistencia y despliegue local

- No está disponible `MODELO_DATOS_PRELIMINAR.md`; no hay esquema aprobado.
- `escala_oficial_2026-12-09.csv` no está disponible.
- No hay configuración ni servicio Supabase local en este workspace. No se conectó ni modificó producción.
- No se crearon ni aplicaron migraciones, y no hubo importación.

## Histórico

- Formatos v9 y compatibilidad fase/formato se verificaron contra el HTML original. Los 96 registros pasan su validador histórico. Se conservan sin conversión al reglamento actual.
- La fuente original aclara que cada pointAward daba la cantidad a cada integrante y que el ranking del CRM sumaba también esa cantidad a la pareja. Las 36 filas siguen intactas; se necesita la escala oficial antes de reconciliar/importar.
- Se detectaron 12 claves de nombre compartidas entre pruebas y una variante de escritura. Sin identificador estable para confirmar identidad, no se fusionan.
- Ver [`CONCILIACION_HISTORICO_2026-12-09.md`](../historico/CONCILIACION_HISTORICO_2026-12-09.md).

## Decisiones deportivas pendientes

La implementación respeta las pendientes de la matriz y no calcula clasificación/ranking ni resuelve: D-02/D-06, CL-01/CL-03/CL-07, FMT-04, R-10/R-13, I-03/I-05/I-07–I-11, L-04–L-07, S-02–S-06 y PL-03. A-07 también queda pendiente para controles antiabuso.

## Datos y diseño

- Faltan fechas, convocatorias, clubes, patrocinadores, noticias y textos legales oficiales.
- Figma requiere acceso de lectura al archivo o exportaciones de frames para completar la comparación visual fiel.

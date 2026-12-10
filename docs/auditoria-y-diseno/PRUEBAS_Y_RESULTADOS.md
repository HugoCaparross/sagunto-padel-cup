# Pruebas y resultados

## Validación automatizada

| Comando | Resultado |
|---|---|
| `npm test` | 33 tests pasan: autorización fail-closed, contrato del modelo propuesto, integridad de referencias, histórico, inscripciones/cupos, resultados, WO/lesión y planificación. |
| `npm run lint` | Correcto. |
| `npm run typecheck` | Correcto. |
| `npm run build` | Correcto; 38 rutas App Router y Proxy compilados. |

## Solicitudes HTTP de producción local

| Rutas | Resultado |
|---|---|
| Inicio, circuito, calendario, torneos, jugadores, clubes, patrocinadores, noticias, resultados y ranking informativo | HTTP 200 |
| Ficha e inscripción informativas de torneo | HTTP 200; no muestran datos ni formularios de demo. |
| `/acceso-organizacion` | HTTP 200; aviso sin formulario de credenciales. |
| `/admin`, `/admin/login` y módulos admin consultados | HTTP 307 hacia `/acceso-organizacion` por falta de configuración/sesión/permisos aprobados. |

La ruta `/admin/importacion-historica` queda igualmente detrás de la barrera. Su resumen de auditoría fue compilado, pero no se expone por HTTP hasta habilitar autorización real.

Las pruebas nuevas de modelo validan metadatos estructurales del contrato (`config/modelo-datos-contract-propuesto.json`) y la preservación del resumen histórico. No ejecutan constraints, triggers ni políticas RLS en PostgreSQL; el modelo sigue siendo una propuesta sin migración.

## Conciliación histórica

- 96 partidos y 36 asignaciones de puntos.
- 96/96 marcadores pasan el validador histórico del CRM v9.
- Cero IDs duplicados, discrepancias entre parejas y jugadores, premios sin pareja correspondiente, fechas inválidas o marcadores incompletos.
- 12 claves de nombre compartidas entre pruebas y una variante de escritura requieren resolución de identidad; no se fusionó ninguna.
- No se generaron filas individuales desde pointAwards, a pesar de que la semántica histórica del CRM ya se contrastó con su código. Falta validar la escala oficial.
- El import permanece bloqueado por ausencia del modelo y de la escala oficial.

## Límites de verificación

- El proyecto no tiene credenciales ni instancia Supabase local; la ruta autenticada con sesión válida no pudo probarse. Sin configuración, la redirección de bloqueo sí se verificó en el servidor de producción local.
- No había herramienta de navegador para inspeccionar la consola del cliente ni comparar pantallas con Figma. La salida del servidor local no mostró errores durante las solicitudes verificadas.

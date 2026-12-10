# Estado real de las pantallas

| Ruta | Estado comprobado | Datos y operaciones |
|---|---|---|
| `/` | Página pública implementada | Sin eventos inventados; enlaces a áreas públicas. |
| `/circuito` | Página pública implementada | Solo reglas confirmadas. |
| `/calendario`, `/torneos`, `/resultados` | Estados vacíos implementados | Sin fechas, pruebas ni resultados oficiales. |
| `/torneos/[slug]` | Ficha vacía informativa | Convocatoria y datos oficiales pendientes; ninguna inscripción activa. |
| `/torneos/[slug]/inscripcion` | Bloqueo informativo | No recoge ni persiste datos personales. |
| `/jugadores`, `/clubes`, `/patrocinadores`, `/noticias` | Estados vacíos implementados | Sin perfiles, entidades o contenido de demostración. |
| `/ranking` | Aviso informativo | Sin puntuaciones ni posiciones; R-10/R-13 pendientes. |
| `/legal` | Estructura de secciones implementada | Textos aprobados pendientes. |
| `/acceso-organizacion` | Aviso de acceso restringido | Sin formulario de login; método y bootstrap pendientes. |
| `/admin/*` | Protegidas con comprobación de sesión y fallo cerrado | En este entorno redirigen; no hay autorización administrativa aprobada. |
| `/admin/importacion-historica` | Resumen de auditoría sin nombres | Muestra recuentos y bloqueos; no importa datos. |
| Otros módulos administrativos | Navegación y alcance estructural | Sin formularios CRUD activos, persistencia ni datos de ejemplo. |

Ninguna de estas entradas se considera CRUD terminado solo por tener una página. Las operaciones requieren A-03/A-05, modelo aprobado y servicios transaccionales.

# Matriz propuesta de permisos A-05

**Propuesta para aprobación. Ninguna celda está activa.** Basada en los roles propuestos en `DECISIONES_ADMIN_A03_A05.md`. Todo permiso omitido se deniega. La autorización se valida para cada operación en servidor y RLS; la interfaz no es una frontera de seguridad.

## Leyenda

`L` leer; `C` crear; `M` modificar; `X` eliminar/archivar; `Pub` publicar; `Ci` cerrar (acción que fija estado/capacidad/resultado); `Cor` corregir un elemento ya cerrado/publicado; `As` asignar/aprobar; `Ex` exportar. `*` solo datos operativos no personales. `PII` datos personales limitados. `PII+` datos de contacto/consentimiento. `prop.` significa únicamente preparar una propuesta de corrección, sin aplicarla. `—` denegado.

Las eliminaciones son lógicas y solo para borradores sin referencias históricas, salvo donde se indica **sin eliminación**. Los hechos publicados o auditados se corrigen por nueva versión/evento, no se borran.

## Operaciones por recurso

| Recurso / operación | Owner | Organizer | Results operator | Viewer |
|---|---|---|---|---|
| Panel y métricas agregadas | L | L | L limitado a competición | L* |
| Usuarios Auth SPC (sin contraseñas ni tokens) | L, invitar por flujo Auth, suspender membresía | — | — | — |
| Membresías y roles | L/C/M/X revocar/As | — | — | — |
| Recuperación/bootstrap | As mediante procedimiento offline | — | — | — |
| Torneos: borrador y datos | L/C/M/X borrador | L/C/M/X borrador | L* | L* |
| Torneos: publicar/retirar publicación | Pub/Ci/Cor con motivo | Pub; retirar con motivo | — | — |
| Categorías, modalidades y cupos | L/C/M; X solo borrador; Pub/Ci | L/C/M; X solo borrador; Pub/Ci | L* | L* |
| Abrir/cerrar inscripciones | As/Ci/Cor con motivo | C/Ci; Cor requiere owner | — | — |
| Inscripciones: contacto/aceptaciones | L PII+; C/M/X antes de cierre con motivo | L PII+; C/M antes del cierre; X requiere owner | L PII mínimo para cotejo, sin exportar | — |
| Inscripciones: estado y aceptación deportiva | L/C/M; Ci; Cor con motivo | L/C/M; Ci; corrección prop. | L/C; M antes del cierre, sin borrar | L* agregado |
| Parejas/participantes | L PII; C/M antes del cierre; X solo borrador sin partidos | L PII; C/M antes del cierre; X solo borrador | L nombres operativos | L nombres publicados |
| Cuadros Oro/Plata/Bronce | L/C/M borrador; Pub; Cor con motivo | L/C/M borrador; Pub; Cor prop. | L; M borrador autorizado | L publicados |
| Partidos y asignación manual | L/C/M borrador; Pub/Ci | L/C/M borrador; Pub | L; M borrador | L publicados |
| Turnos, pistas y disponibilidad | L/C/M; X borrador; Pub/Ci | L/C/M; X borrador; Pub | L | L publicados |
| Marcador normal antes del cierre | L/C/M; Ci | L/C/M; Ci | L/C; M antes del cierre; solicitar Ci | L si publicado |
| WO y lesión (hecho/cierre administrativo) | L/C/M; Ci; Cor con motivo | L/C/M; Ci; Cor prop. | L/C/M antes del cierre; solicitar Ci | L si publicado |
| Resultado cerrado / participantes en partido | L/C/M mediante evento correctivo con motivo; reabrir As | L; Cor prop. con motivo | L; Cor prop. | L publicado |
| Puntuaciones individuales | L/C/M por cálculo/versionado; Cor con motivo; Pub | L; solicitar recálculo/corrección | L | L publicadas |
| Total de pareja (histórico derivado) | L/reconstruir por consulta | L | L | — |
| Ranking individual | L/calcular internamente | L/calcular internamente | L | — |
| Publicar ranking | Pub/Ci/retirar con motivo | — hasta aprobar R-10 | — | — |
| Histórico/importación | L; validar; ejecutar import solo con autorización aparte | L agregado; preparar lote | — | — |
| Jugadores: datos públicos | L/C/M; Pub | L/C/M; Pub | L* | L publicados |
| Jugadores: contacto, identidad y consentimientos | L PII+; C/M; X solo datos no referenciados conforme retención | L PII+; C/M | L mínimo operativo, sin exportar | — |
| Clubes y patrocinadores | L/C/M/X borrador; Pub; Cor | L/C/M/X borrador; Pub | L | L publicados |
| Noticias | L/C/M/X borrador; Pub/retirar | L/C/M/X borrador; Pub/retirar | — | L publicadas |
| Configuración deportiva versionada | L/C nueva versión; As/Pub; Cor con motivo | L; solicitar cambio | L | — |
| Auditoría de seguridad/competición | L completa; Ex según política; sin M/X | L eventos propios y de competición; sin Ex por defecto | L eventos de resultados propios; sin Ex | — |
| Logs técnicos / secretos / credenciales | Solo metadatos de operación; nunca secretos | — | — | — |

## Barreras obligatorias

1. **Datos personales:** `viewer` no lee email, teléfono, fecha de nacimiento, consentimiento ni identificadores Auth. `results_operator` solo ve nombres y la mínima información necesaria para operar. `owner` y `organizer` ven contacto únicamente cuando una tarea lo requiere; toda exportación PII requiere aprobación explícita y queda auditada. Esta propuesta de mínimo acceso requiere aprobación legal/operativa.
2. **Datos públicos:** un nombre de jugador solo se publica con perfil opt-in (I-14). El consentimiento de imagen (I-13) es independiente. No se publica fotografía por el solo hecho de activar perfil.
3. **Inscripción:** alta pública solo por RPC controlada (I-01), sin INSERT anónimo. La RPC valida los dos jugadores, consentimiento individual de condiciones/reglamento, cupos global/categoría y jugador único por prueba (P-01…P-05, I-16…I-21). No usa lista de espera, override, retirada ni plazo implícito mientras I-03/I-05/I-07…I-11 estén pendientes; el cierre explícito configurado es obligatorio (I-19/I-20).
4. **Cupos/categorías:** no hay trasvase automático (C-03a), sobrecupo (I-21) ni publicación de categoría de 1–2 parejas; tres requieren aprobación excepcional registrada (C-02). No se inventan los criterios de clasificación pendientes.
5. **Partidos/puntos:** status y tipo de cierre permanecen separados (F-06); WO y lesión no generan marcador estadístico inventado (W-05, L-01). No se calculan posiciones mientras CL-03/D-02 no estén definidas; no se asignan puntos WO sin posición oficial acreditada (PTS-02). Solo participantes efectivos reciben puntos según reglas confirmadas.
6. **Correcciones sensibles:** motivo obligatorio en resultado, puntos, ranking, inscripción, cuadros, partidos y permisos (A-08). Un cambio crea evento/versionado; no edita ni borra auditoría (A-06). Propuesta: operador no cierra; organizer registra; owner aplica corrección protegida. Requiere aprobación expresa.
7. **Eliminación:** nada con referencia deportiva/histórica se elimina físicamente desde el panel. Se archiva/cancela con motivo y referencias preservadas. PII se anonimiza/elimina solo mediante procedimiento de retención aprobado, sin romper trazabilidad.
8. **Denegación:** usuario sin sesión, sesión inválida, membresía suspendida/expirada, rol desconocido o recurso/acción no enumerado => denegado. No hay acceso basado solo en ruta, visibilidad de botón, correo, claim editable o estado enviado por cliente.

## Decisiones que debe revisar el propietario

- Confirmar cada rol y cada permiso de la tabla (incluidas las diferencias entre cierre y publicación).
- Confirmar si el owner es el único que concede/cambia/revoca membresías y si se exige doble aprobación.
- Confirmar el control de correcciones protegidas y reapertura de resultados.
- Aprobar el acceso a PII, exportaciones, retención y anonimización.
- Aprobar si los perfiles pueden publicarse por jugador o solo por organización; respetar siempre I-13/I-14.
- Aprobar el alcance de lectura/exportación de auditoría por rol.
- Confirmar que no se concede ninguna operación de ranking público hasta resolver R-10 y la experiencia funcional correspondiente, aunque R-13 permita cálculo interno.

Hasta entonces esta matriz es documentación de propuesta; no se debe derivar SQL de permisos ni habilitar acciones.

# A-03, A-04 y A-05 — especificación para aprobación

**Estado:** propuesta completa, no aprobada y no activa. La matriz maestra sigue siendo la autoridad de decisiones deportivas. Este documento solo propone el procedimiento administrativo. Ninguna pertenencia concede acceso todavía.

## A-03 — Membresías, cambios de rol, auditoría y revocación

### Roles propuestos

| Rol propuesto | Alcance |
|---|---|
| `owner` | Seguridad y membresías; configuración global; todas las operaciones de competición; autorización de correcciones protegidas; lectura de auditoría. |
| `organizer` | Operación de torneos, categorías, inscripciones, parejas, cuadros, programación, contenido y clubes. No administra membresías. No aprueba sus propias correcciones protegidas. |
| `results_operator` | Lectura operativa y registro inicial de resultados, WO y lesiones; no publica, cierra definitivamente, corrige ni asigna puntos. |
| `viewer` | Lectura de datos operativos no sensibles. Sin exportaciones ni lectura de datos personales de contacto o auditoría. |

Los cuatro nombres y sus límites son una propuesta, no roles de producción. No se crea un superusuario técnico dentro del panel.

### Ciclo de vida y autoridad

1. Una membresía referencia `auth.users.id`, tiene un solo rol, estado `active|suspended|revoked`, `valid_from`, `valid_until` opcional y metadatos de concesión/revocación. No se identifica a una persona por email como clave.
2. Solo `owner` puede conceder, cambiar o revocar membresías después de A-04. El destinatario debe tener una cuenta Auth ya confirmada. El email no es suficiente para autorizar el cambio.
3. La modificación de una membresía no se realiza con INSERT/UPDATE/DELETE directo desde cliente. Un comando administrativo servidor/RPC transaccional valida al actor, el estado del destinatario, la política y el motivo; bloquea la fila afectada y escribe el evento de auditoría dentro de la misma transacción.
4. El propietario no puede revocarse a sí mismo si con ello no queda ningún `owner` activo. La propuesta permite dos o más owners y exige mantener al menos uno. Esta regla requiere aprobación y procedimiento de recuperación para evitar bloqueo accidental.
5. Se prohíbe conceder un rol por `user_metadata`, claims editables por el usuario, dominio de email, query params o contenido del cliente. El permiso se lee de membresía vigente en servidor y RLS para cada operación; denegación por defecto.
6. El motivo es obligatorio para alta/cambio/revocación de permisos (A-08). Auditoría guarda actor, objetivo, hora UTC de servidor, acción, valores anterior/nuevo, motivo, identificador de solicitud y resultado. No se guardan secretos, tokens ni contraseñas.

### Revocación efectiva

- La autorización se consulta en cada petición/operación protegida; no se confía en un rol de larga vida embebido en un JWT. Una revocación invalida el acceso en la siguiente comprobación servidor/RLS.
- En la misma transacción que revoca/suspende membresía se incrementa `auth_epoch` del perfil objetivo y se anota `revoked_at`; los caches de autorización se invalidan por versión, con TTL cero para la autorización efectiva.
- Después del commit, el servicio de administración llama a Supabase Auth Admin para cerrar sesiones/refrescar credenciales del usuario (incluidas las sesiones globales según la API disponible). Si la llamada falla, la revocación de membresía sigue siendo efectiva y se crea un evento/outbox de revocación pendiente; se reintenta y alerta. No se declara éxito total hasta cerrar o registrar el resultado parcial.
- Las cookies de navegador se limpian en la siguiente respuesta. La cookie por sí sola no concede permiso: cada acción vuelve a verificar membresía y `auth_epoch`.
- Aprobar explícitamente: si se exige cierre global inmediato de sesiones, el SLA máximo de revocación, comportamiento ante indisponibilidad de Auth Admin, retención de auditoría, número mínimo de owners y si cambios de rol requieren segundo aprobador.

## A-04 — Alta del primer administrador

### Procedimiento propuesto (offline, de una sola ejecución)

1. El propietario crea/invita la cuenta por el canal oficial de Supabase Auth; verifica la identidad fuera de la aplicación SPC y completa confirmación de cuenta. SPC nunca recibe contraseñas.
2. El operador designado accede al entorno aprobado desde estación controlada. Introduce el UUID Auth (y vuelve a contrastar email/identidad con el propietario). No se acepta un correo sin resolver a un único `auth.users.id` confirmado.
3. Un ejecutable de operador invoca una función transaccional con credencial administrativa solo disponible en proceso/secret store. No existe endpoint web, página, botón público ni fallback.
4. La función adquiere un bloqueo global de bootstrap, comprueba: entorno permitido; UUID exacto existe; `email_confirmed_at` no nulo; no hay ninguna membresía `owner` activa ni `bootstrap_completed`; y el token de aprobación de operación coincide con el ticket/acta autorizado. Inserta una membresía `owner`, evento de auditoría y marca de bootstrap en una sola transacción. Si cualquier comprobación falla, no cambia nada.
5. Restricción única en `bootstrap_state` (`singleton=true`) y `completed_at IS NULL` impide segunda ejecución concurrente o posterior. El segundo intento siempre falla, incluso si se revocó al primer owner. No hay `--force`.
6. El operador obtiene solo recibo sin secretos con identificador de operación, actor, usuario objetivo, entorno, fecha UTC y hash de auditoría. Se elimina el secreto temporal según política del secret store; no se escribe en consola ni logs.

### Recuperación propuesta

No se restablece el bootstrap ni se crea un usuario por bypass. Recuperación normal: otro owner activo concede acceso a una cuenta Auth confirmada. Si no queda ninguno, procedimiento excepcional de dos personas: aprobación documentada del propietario + operador de plataforma independiente, verificación de cuenta confirmada, verificación de que no hay owner activo, operación de recuperación firmada y auditada mediante canal de operador, uso de función distinta `recover_owner` con ticket único y control de concurrencia. No resetea `bootstrap_state`; conserva cadena de eventos. Aprobar responsables, prueba de identidad, canal, doble control, credenciales de contingencia, retención del acta y objetivos de recuperación.

No se implementa ni ejecuta este procedimiento hasta aprobación expresa del propietario y autorización separada para el entorno objetivo.

## A-05 — Fuente efectiva y denegación por defecto

La propuesta detallada por recurso/operación está en [`MATRIZ_PERMISOS_A05.md`](./MATRIZ_PERMISOS_A05.md). Se aplicaría en tres capas: guardas de ruta para experiencia, autorización de cada Server Action/RPC/API en servidor y políticas RLS restrictivas. Una capa no sustituye a otra. Funciones `SECURITY DEFINER` usarían `search_path` fijo, validarían actor/rol y no estarían ejecutables por `anon`.

### Aprobación requerida del propietario

1. Aprobar, modificar o rechazar los cuatro roles y su nombre.
2. Aprobar la matriz A-05 celda por celda, especialmente publicación, cierre, corrección, exportación y datos personales.
3. Decidir quién puede conceder/cambiar/revocar, doble aprobación, self-revocation y cantidad mínima de owners.
4. Aprobar revocación, SLA, invalidación de sesiones, retención de auditoría y recuperación de acceso.
5. Identificar primer usuario, operador, entorno y ventana para A-04; esa autorización no está incluida en la aprobación de este documento.

**Sin esa aprobación:** roles no efectivos, bootstrap no ejecutado, no se abren rutas administrativas y no se aplican políticas/migraciones.

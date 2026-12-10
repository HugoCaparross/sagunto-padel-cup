# Auditoría técnica actual

## Estado comprobado

- Next.js 16.5.1 con App Router, Cache Components y Partial Prefetching.
- TypeScript estricto, ESLint y tests Node integrados.
- Supabase JS con `@supabase/ssr` para sesión de cookies.
- `.env.example` no incluye credenciales. No existe `.env.local` ni modelo de Supabase en este workspace.
- `/admin/*` pasa por Proxy; con Supabase ausente, sesión inválida o política de roles pendiente, redirige al acceso restringido.
- La verificación de sesión en servidor usa `auth.getClaims()`. Una sesión válida no basta para recibir permisos.
- A-03/A-04/A-05 siguen pendientes; `ADMIN_AUTHORIZATION_POLICY_READY` permanece `false`.
- No se ha iniciado ni modificado Supabase, no se crearon ni aplicaron migraciones, y no se importó historial.

## Decisiones de arquitectura

1. Los clientes SSR se crean por request y leen/escriben cookies con `@supabase/ssr`.
2. Proxy renueva y verifica claims; el layout del servidor vuelve a comprobar acceso.
3. Las políticas de administración fallan cerrado hasta que se apruebe A-03/A-05 y exista la entidad de membresías del modelo.
4. No se confía en roles de `user_metadata`, datos del navegador ni secretos con prefijo `NEXT_PUBLIC_`.
5. Las validaciones puras aceptan contratos de entrada sin convertirlos en un esquema final de persistencia.
6. El CRM original solo se lee durante la conciliación. El resumen de la pantalla omite nombres personales.

## Dependencias que faltan para ejecución integrada

- `MODELO_DATOS_PRELIMINAR.md` no está en el repositorio ni en Downloads.
- `escala_oficial_2026-12-09.csv` no está en el repositorio ni en Downloads.
- No hay instancia/configuración Supabase local disponible para probar sesiones, RLS o transacciones.
- No se pudo inspeccionar Figma: falta acceso de lectura al archivo o exportación de frames.
- No hay datos oficiales cargados para los módulos públicos/administrativos.

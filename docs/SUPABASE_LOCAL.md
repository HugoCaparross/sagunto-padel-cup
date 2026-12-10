# Supabase local — desarrollo SPC

Este proyecto apunta únicamente a `project_id = sagunto-padel-cup-local`. No contiene un remote link, no inicia sesión en Supabase Platform y no utiliza valores de proyectos alojados.

## Requisitos Windows

- Docker Desktop con motor Linux activo.
- WSL2 instalado, habilitado y con la distribución `docker-desktop` arrancada.
- Node/npm instalados. Supabase CLI 3.5.0 se instala como dev dependency.
- El stack local completo recomienda al menos 7 GB de RAM.

Supabase local ejecuta Postgres, Auth, REST, Storage, Studio y servicios auxiliares en contenedores. La instalación del CLI y la validación del TOML no significan que esos servicios estén arrancados. La guía oficial exige un runtime compatible con Docker API para `supabase start`; Docker Desktop es la opción recomendada para Windows. [Supabase local development](https://supabase.com/docs/guides/local-development), [CLI getting started](https://supabase.com/docs/guides/local-development/cli/getting-started).

## Arrancar y preparar el proyecto

Desde PowerShell, en la raíz:

```powershell
Copy-Item .env.example .env.local
$env:SUPABASE_TELEMETRY_DISABLED = "1"
$env:SUPABASE_NO_UPDATE_NOTIFIER = "1"
npm run supabase:config-check
npm run supabase:start
npm run supabase:env
npx supabase db reset --local
npm run local:create-admin
npm run dev
```

`supabase:env` copia a `.env.local` solo la URL loopback y la anon key local; no escribe la service-role key. `local:create-admin` obtiene esa clave temporalmente desde `supabase status`, la conserva solo en memoria, pide correo/nombre/contraseña en terminal (contraseña oculta), crea una cuenta Auth confirmada y llama al bootstrap local de una sola ejecución. No la imprime ni guarda en archivo. El registro ficticio de torneo queda en borrador y con `capacity_mode = NULL`; las inscripciones se rechazan hasta que el propietario resuelva cupo compartido o separado entre modalidades.

El comando `db reset --local` borra y recrea **solo los datos del Supabase local** a partir de migraciones y `seed.sql`. No lo uses para conservar trabajo local que quieras mantener. El directorio no debe tener `.supabase/project-ref`; los scripts auxiliares fallan si detectan un enlace remoto.

Luego la aplicación queda en `http://localhost:3000` y Supabase Studio en `http://127.0.0.1:54323`.

## Detener y reiniciar

```powershell
npm run supabase:stop
npm run supabase:start
npm run supabase:status
```

La parada normal conserva los volúmenes y datos. No añadas `--no-backup` ni `--all` al flujo diario. Para parar solo Next.js, detén el proceso `npm run dev` en su terminal.

## Cuenta local de prueba

- Altas públicas de Auth están desactivadas en `supabase/config.toml`.
- La cuenta de prueba solo se crea mediante `npm run local:create-admin` después de que Auth confirme la cuenta en el stack loopback.
- `local_bootstrap_first_owner` existe solo en el seed local, exige role `service_role`, host loopback, cuenta confirmada y ausencia de un bootstrap/owner activo. Bloquea una segunda ejecución.
- Se exige `SUPABASE_MODE=local`, `SPC_LOCAL_PROPOSED_ADMIN_POLICY=1`, `NODE_ENV` no producción y URL loopback para que Next habilite el adaptador local de A-03/A-05. Las rutas y cada Server Action vuelven a verificar membresía; RLS también la verifica.
- Ningún código de bootstrap se incluye en una migración. No hay `SUPABASE_ACCESS_TOKEN`, link remoto, ni credencial de producción en `.env.example`.

## Estado comprobable en este checkout

- Supabase CLI: instalado localmente, versión 3.5.0.
- `supabase/config.toml`: `supabase config validate` lo declara válido.
- Docker Desktop está instalado, pero el motor no está accesible desde esta sesión: `docker info` y `supabase status` fallan al conectar al pipe `npipe:////./pipe/docker_engine`, y la lectura de la configuración de Docker en el perfil de usuario devuelve `Access is denied`. La comprobación previa de WSL informó `WSL/E_ACCESSDENIED`. Por tanto el stack Supabase no ha arrancado y no existe `.env.local` generado por el CLI.
- El bloqueo debe resolverse en Windows: habilitar/repair WSL2 (Windows Subsystem for Linux y Virtual Machine Platform), reiniciar Windows si la instalación lo solicita y abrir Docker Desktop hasta que `docker info` responda. Después repetir los comandos de arranque. No se debe intentar un runtime nativo alternativo: el CLI lo admite solo en Linux/macOS Apple Silicon, no en Windows.
- La migración se ejecutó en pruebas PostgreSQL embebidas (PGlite), no contra Supabase. Esas pruebas comprueban sintaxis/constraints/RLS seleccionadas y no prueban GoTrue, PostgREST, contenedores, cookies SSR ni persistencia tras reinicio real.

## Operaciones administrativas implementadas en código

- **Torneos:** alta en borrador, lectura, edición mientras siga en borrador y archivo lógico. Los campos de fechas de cierre y descansos no reciben valores automáticos. No se puede publicar ni abrir inscripciones desde este formulario.
- **Jugadores:** alta mediante RPC transaccional, consulta de fichas y contacto por membresía autorizada, archivo lógico. El consentimiento y la visibilidad pública no se activan al crear.
- **Categorías:** alta transaccional de categoría y modalidades masculina/mixta. `capacity_mode` se conserva `NULL`; los formularios no permiten decidirlo ni inscribir.
- **Parejas:** alta por torneo de dos jugadores activos y distintos; la base de datos rechaza que uno juegue en dos parejas de la misma convocatoria. La pareja conserva referencias históricas.
- **Clubes y patrocinadores:** alta como borrador, consulta, edición y archivo lógico. No se publican marcas ni sedes desde esos formularios.
- **Dashboard:** recuentos en vivo sujetos a RLS; la cifra de inscripciones se omite a roles sin permiso.
- **Auditoría:** consulta de eventos recientes sin valores antes/después. Los contactos de jugador se redactan del payload de auditoría.

Las Server Actions vuelven a verificar sesión, membresía, permiso y datos Zod. Las reglas definitivas siguen siendo las de Postgres/RLS. El resto del panel todavía no ofrece mutaciones conectadas: inscripciones, cuadros, programación, cierres de resultados, publicación, ranking y noticias no se presentan como funcionales.

## Protección de producción

No ejecutar `supabase link`, `db push`, `config push`, `migration up --remote`, `--linked` ni comandos de importación en esta fase. El despliegue necesitará un proceso separado con inventario, backup comprobable, revisión de migraciones/policies, pruebas y rollback aprobados.

# Sagunto Padel Cup

Proyecto base de la plataforma oficial Sagunto Padel Cup, construido con Next.js
App Router, React, TypeScript y CSS modular.

## Arranque

```powershell
npm install
npm run dev
```

## Verificación local

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

`config/formatos_oficiales_2026-12-09.json` recoge los formatos confirmados en
F-01, F-02, F-03 y FMT-05 de la matriz maestra. Las validaciones puras de
marcadores normales, cierres WO/lesión sin marcador y planificación están en
`src/lib/domain`. La clasificación, el cálculo/publicación de ranking y la
persistencia siguen bloqueados por decisiones pendientes.

El JSON CRM se audita en modo de solo lectura con:

```powershell
npm run reconcile:history -- "C:\ruta\sagunto-padel-crm.json" --out docs/historico/CONCILIACION_HISTORICO.md --summary-out src/data/historical-audit-summary.json
```

La semántica de formatos y asignaciones se contrastó con el código CRM v9. El
histórico se conserva sin convertir los marcadores actuales; los 36 premios no
se expandieron a personas en esta auditoría. La importación permanece bloqueada
hasta aprobar el modelo, recibir la escala y resolver candidatos de identidad.
El resumen del panel excluye nombres personales; el archivo original no se modifica.

## Variables de entorno

La guía de [Supabase local](docs/SUPABASE_LOCAL.md) cubre los requisitos, comandos,
semillas y creación de una cuenta local. `.env.example` contiene solo la URL
loopback y variables vacías; `npm run supabase:env` obtiene la anon key local
sin guardar la service-role key.

## Acceso administrativo

Las sesiones usan cookies SSR y los claims y membresía se verifican en servidor.
La matriz propuesta A-03/A-05 solo se puede habilitar en loopback con
`SUPABASE_MODE=local` y nunca en producción. La cuenta local se crea con
`npm run local:create-admin`; no hay credenciales precargadas.
La propuesta de A-03/A-04/A-05 está en
`docs/security/DECISIONES_ADMIN_A03_A05.md`.

La especificación detallada de permisos está en
`docs/security/MATRIZ_PERMISOS_A05.md`. El modelo de datos y el diagrama
relacional revisables están en `docs/modelo/`; el contrato y la migración se
validan con `npm test` en PostgreSQL embebido. Esa verificación no sustituye
ejecutar la migración en Supabase local.

## Arquitectura

- `src/app/(public)`: rutas y layout público.
- `src/app/admin`: rutas y layout administrativo independiente.
- `src/components/layout`: navegación pública y administrativa.
- `src/components/ui`: componentes reutilizables.
- `src/lib/supabase`: clientes SSR y renovación/verificación de sesión.
- `src/lib/admin`: control de acceso administrativo cerrado por defecto.
- `src/lib/validation`: esquemas Zod compartidos.
- `src/types`: tipos de dominio deportivos.

## Rutas públicas implementadas

- `/`
- `/circuito`
- `/torneos`
- `/torneos/[slug]`
- `/ranking`
- `/jugadores`
- `/jugadores/[id]`
- `/clubes`
- `/patrocinadores`
- `/contacto`
- `/acceso-organizacion`
- `/legal`
- `/resultados`
- `/calendario`
- `/noticias` y `/noticias/[slug]`
- `/torneos/[slug]/inscripcion`

## Rutas administrativas implementadas

- `/admin/login`
- `/admin`
- `/admin/torneos`
- `/admin/inscripciones`
- `/admin/jugadores`
- `/admin/parejas`
- `/admin/partidos`
- `/admin/resultados`
- `/admin/ranking`
- `/admin/clubes`
- `/admin/patrocinadores`
- `/admin/configuracion`
- `/admin/categorias`
- `/admin/cuadros`
- `/admin/horarios`
- `/admin/noticias`
- `/admin/auditoria`
- `/admin/importacion-historica`

## Estado y límites de esta fase

Las rutas públicas tienen estados vacíos mientras faltan datos oficiales.
En el panel, torneos en borrador, jugadores, categorías sin reparto de cupos,
parejas, clubes y patrocinadores tienen operaciones persistentes preparadas
contra PostgreSQL; el dashboard lee recuentos y auditoría es de solo lectura.
No se han probado contra Supabase real porque Docker/WSL no arranca en este
checkout; se han probado en PGlite. Inscripciones, cuadros, programación,
resultados, publicación, ranking e histórico no se declaran funcionales.
La asignación de cupos masculina/mixta sigue bloqueando inscripciones. No se
ha conectado ni modificado producción.

El diseño sigue la estructura SPC del proyecto. No se presenta como réplica fiel
de Figma porque el archivo todavía no es accesible para inspección.

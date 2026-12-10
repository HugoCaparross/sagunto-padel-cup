# Comportamiento de las rutas de ranking

Verificación realizada el 9 de diciembre de 2026 con el servidor de desarrollo existente en `localhost:3000` y el build de producción en `localhost:3001`.

| Ruta | Desarrollo antes del ajuste | Producción antes del ajuste | Desarrollo entregado | Producción entregada |
|---|---:|---:|---|---|
| `/ranking` | 404 | 404 | 200 · Aviso informativo, sin cálculo ni posiciones | 200 · Aviso informativo, sin cálculo ni posiciones |
| `/admin/ranking` | 404 | 404 | 200 · Aviso informativo, sin operaciones ni datos | 200 · Aviso informativo, sin operaciones ni datos |

La diferencia 200/404 indicada previamente no se reprodujo en esos dos procesos: ambas rutas respondieron 404. El comportamiento se debía a que las páginas llamaban a `notFound()` mientras R-10 y R-13 siguen pendientes.

Las dos rutas ahora sirven un aviso de estado estático. No se publica una clasificación, no se calculan puntos y el módulo administrativo no permite cambios. La política de publicación (R-10), la experiencia funcional (R-13) y la escala oficial de puntos siguen bloqueadas hasta disponer de sus decisiones aprobadas. El aviso mantiene una respuesta web útil sin convertir el 404 en el diseño definitivo del ranking.

Después del build, ambas rutas devolvieron HTTP 200 en desarrollo y producción. Se comprobó que la respuesta pública incluye el aviso de publicación pendiente y la administrativa el aviso de requisitos pendientes.

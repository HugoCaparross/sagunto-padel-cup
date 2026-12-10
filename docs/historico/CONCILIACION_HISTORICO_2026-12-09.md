# Conciliación estructural del historial SPC

- **Fuente:** Sagunto Padel Cup CRM, exportación v9 (2026-12-09T13:22:54.846Z).
- **SHA-256 del archivo original:** 0e4e609001767c911d9ba684c5ee12ffa5991c1625caf643e59242cb32da9925.
- **Resultado:** blocked. Esta revisión es de solo lectura y no importa ni modifica registros.
- **Registros:** 96 partidos y 36 asignaciones de puntos.

## Cobertura

- Categorías: 1, 2, 3, 4.
- Pruebas: 1, 2.
- Fases: finals, groups.
- Cuadros: , Bronce, Oro, Plata.
- Rondas: , Cuartos, Final, Semifinal.
- Formatos históricos sin conversión: 6 (71), 9 (16), super (9).
- Formato / fase: 6 / finals (4), 6 / groups (67), 9 / finals (16), super / finals (6), super / groups (3).
- Representación de marcadores: score1/score2 en 87; cuatro campos set1/set2 en 9; incompletos 0.
- Semántica v9 verificada en crm-sagunto-padel-corregido.html (SHA-256 cbf9e78d3c3b26fa56b7c582c7aec0cbe669b4366ba965974eb9b31a76017e2f): 6 = un set a 6; 9 = un set a 9; super = dos sets a 6 y super tie-break si se dividen. El selector de fase era independiente del formato, así que las 7 combinaciones 6/finales y super/grupos son válidas en el CRM antiguo. Los 96 resultados pasan su validador original; se conservan como históricos y no se convierten a la regla actual de fase.

| Prueba / categoría | Partidos | Parejas distintas | Nombres normalizados | Jugadores con puntos |
|---|---:|---:|---:|---:|
| 1 / 1 | 5 | 3 | 6 | 6 |
| 1 / 2 | 16 | 8 | 16 | 16 |
| 1 / 3 | 10 | 4 | 8 | 8 |
| 1 / 4 | 6 | 3 | 6 | 6 |
| 2 / 2 | 40 | 14 | 28 | 20 |
| 2 / 3 | 9 | 4 | 8 | 8 |
| 2 / 4 | 10 | 4 | 8 | 8 |

## Identificadores y relaciones

- IDs duplicados: partidos 0; puntos 0.
- Desacuerdos entre nombre de pareja y jugadores: 0.
- Parejas de puntos sin partido asociado en prueba/categoría: 0.
- Jugadores de pointAwards ausentes de partidos: 0.
- Claves de pareja de pointAwards inconsistentes: 0.
- Nombres normalizados distintos detectados: 64.
- Fusiones automáticas realizadas: 0.

### Nombres candidatos compartidos entre pruebas

- “Alexis Sánchez Morales” (pruebas 1 y 2); clave candidata alexis sanchez morales. Requiere revisión; no se fusiona automáticamente.
- “Vicente Mateo García” (pruebas 1 y 2); clave candidata vicente mateo garcia. Requiere revisión; no se fusiona automáticamente.
- “Miguel Climent Chordá” (pruebas 1 y 2); clave candidata miguel climent chorda. Requiere revisión; no se fusiona automáticamente.
- “Ismael Molina Rodrigo” (pruebas 1 y 2); clave candidata ismael molina rodrigo. Requiere revisión; no se fusiona automáticamente.
- “Raquel Gil Toral” (pruebas 1 y 2); clave candidata raquel gil toral. Requiere revisión; no se fusiona automáticamente.
- “Víctor Manuel Solera Pájaro” (pruebas 1 y 2); clave candidata victor manuel solera pajaro. Requiere revisión; no se fusiona automáticamente.
- “Óscar Manuel Pozuelo Cano” (pruebas 1 y 2); clave candidata oscar manuel pozuelo cano. Requiere revisión; no se fusiona automáticamente.
- “Ángel Merchán Naranjo” (pruebas 1 y 2); clave candidata angel merchan naranjo. Requiere revisión; no se fusiona automáticamente.
- “Alessandro D'Angelo Alzate” / “Alessandro d'Angelo Alzate” (pruebas 1 y 2); clave candidata alessandro d'angelo alzate. Requiere revisión; no se fusiona automáticamente.
- “Gabriel Moreno Movilla” (pruebas 1 y 2); clave candidata gabriel moreno movilla. Requiere revisión; no se fusiona automáticamente.
- “Diego González García” (pruebas 1 y 2); clave candidata diego gonzalez garcia. Requiere revisión; no se fusiona automáticamente.
- “Alberto Sánchez López” (pruebas 1 y 2); clave candidata alberto sanchez lopez. Requiere revisión; no se fusiona automáticamente.

### Variantes que requieren revisión

- Clave candidata «alessandro d'angelo alzate»: “Alessandro D'Angelo Alzate” / “Alessandro d'Angelo Alzate”. No se fusiona automáticamente.

## Marcadores y puntuaciones

- Formatos y valores de marcador se conservan literalmente; no se convierten al formato deportivo actual.
- Significado histórico de pointAwards verificado en la fuente CRM: la cantidad es para cada integrante y el CRM también suma una vez al total de pareja. Las 36 filas siguen intactas como asignaciones de pareja; no se generaron 72 filas individuales ni se fusionaron identidades.
- Todos los campos points1/points2 de partidos son cero: sí. No se usan como asignaciones de puntos.
- Valores originales de pointAwards: 51, 60, 64, 65, 68, 75, 80, 81, 85, 94, 95, 100, 108, 113, 125, 130, 150.
- Contraste con escala oficial: pendiente; el CSV oficial no estaba disponible. No se recalculan ni sustituyen estos puntos.

## Incidencias

- **REVIEW · NAME_VARIANTS:** Orthographic variants are candidate identity matches only and must not be auto-merged. (1 registros)
- **REVIEW · CROSS_TEST_IDENTITIES:** Names appearing in both test series are candidate identity matches only; confirm identity before combining player history. (12 registros)
- **BLOCKED · POINT_SCALE_MISSING:** The official scale file is required before validating or importing pointAwards.

## Bloqueos antes de importar

1. Aportar y aprobar el modelo de datos preliminar/final.
2. Aportar la escala oficial para conciliar los 36 pointAwards.
3. Revisar la variante nominal indicada sin fusionarla automáticamente.
4. Mantener el formato legado separado de los formatos actuales; la semántica v9 ya se verificó contra el código fuente CRM.
5. Revisar candidatos de identidad antes de asociar las asignaciones a IDs canónicos.
6. Revisar la estrategia transaccional e idempotente tras aprobar el modelo; no se ha conectado ni modificado Supabase.

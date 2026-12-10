# Diagrama relacional propuesto

Es una vista lógica para revisar, no un esquema desplegado. Las flechas muestran FK; relaciones muchos-a-muchos pasan por tablas puente.

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : has
  AUTH_USERS ||--o{ ADMIN_MEMBERSHIPS : receives
  AUTH_USERS ||--o{ AUDIT_EVENTS : acts
  AUTH_USERS ||--o{ BOOTSTRAP_STATE : operates
  PLAYERS ||--o| PLAYER_CONTACTS : private_contact
  PLAYERS ||--o{ PLAYER_ACCEPTANCES : accepts
  LEGAL_DOCUMENTS ||--o{ PLAYER_ACCEPTANCES : versioned
  PLAYERS ||--o{ PLAYER_CONSENTS : grants

  TOURNAMENTS ||--o{ TOURNAMENT_CATEGORIES : configures
  TOURNAMENT_CATEGORIES ||--o{ TOURNAMENT_MODALITIES : offers
  TOURNAMENTS ||--o{ TOURNAMENT_COURTS : uses
  TOURNAMENT_COURTS ||--o{ COURT_AVAILABILITY : defines
  TOURNAMENTS ||--o{ EVENT_PAIRS : registers
  PLAYERS ||--o{ EVENT_PAIRS : member_a
  PLAYERS ||--o{ EVENT_PAIRS : member_b
  EVENT_PAIRS ||--o| REGISTRATIONS : enters
  TOURNAMENT_CATEGORIES ||--o{ REGISTRATIONS : classifies
  REGISTRATIONS ||--o{ REGISTRATION_ACCEPTANCES : requires
  PLAYERS ||--o{ REGISTRATION_ACCEPTANCES : accepts
  LEGAL_DOCUMENTS ||--o{ REGISTRATION_ACCEPTANCES : versioned
  REGISTRATIONS ||--o{ REGISTRATION_EVENTS : changes

  TOURNAMENT_CATEGORIES ||--o{ DRAWS : offers
  DRAWS ||--o{ PHASES : contains
  PHASES ||--o{ GROUPS : optionally_contains
  GROUPS ||--o{ GROUP_PAIRS : assigns
  EVENT_PAIRS ||--o{ GROUP_PAIRS : placed
  PHASES ||--o{ MATCHES : schedules
  GROUPS o|--o{ MATCHES : optional_group
  MATCHES ||--|{ MATCH_SIDES : has_two_sides
  EVENT_PAIRS ||--o{ MATCH_SIDES : plays
  MATCHES ||--o{ MATCH_SETS : scores
  MATCHES ||--o{ MATCH_PARTICIPANTS : records
  PLAYERS ||--o{ MATCH_PARTICIPANTS : participates
  MATCHES ||--o{ MATCH_EVENTS : records

  TOURNAMENTS ||--o{ TOURNAMENT_TURNS : orders
  TOURNAMENT_TURNS ||--o{ MATCH_SCHEDULE : contains
  TOURNAMENT_COURTS ||--o{ MATCH_SCHEDULE : hosts
  MATCHES ||--o| MATCH_SCHEDULE : assigned
  TOURNAMENTS ||--o{ SPORT_FORMAT_VERSIONS : versions
  SPORT_FORMAT_VERSIONS ||--o{ PHASES : governs

  TOURNAMENTS ||--o{ IMPORT_BATCHES : may_import
  IMPORT_BATCHES ||--o{ HISTORICAL_MATCH_SOURCES : stages
  IMPORT_BATCHES ||--o{ HISTORICAL_AWARD_SOURCES : stages
  HISTORICAL_AWARD_SOURCES ||--o{ IDENTITY_CANDIDATES : flags
  IDENTITY_CANDIDATES ||--o| IDENTITY_RESOLUTIONS : resolves
  PLAYERS ||--o{ IDENTITY_RESOLUTIONS : maps_to
  HISTORICAL_AWARD_SOURCES ||--o{ POINT_AWARDS : source_for
  POINT_AWARDS ||--o{ POINT_RECIPIENTS : attributes
  PLAYERS ||--o{ POINT_RECIPIENTS : earns
  EVENT_PAIRS ||--o{ PAIR_POINT_CONTRIBUTIONS : receives_once
  POINT_AWARDS ||--o| PAIR_POINT_CONTRIBUTIONS : contributes_once
  POINT_SCALES ||--o{ POINT_SCALE_ROWS : defines
  POINT_SCALE_ROWS ||--o{ POINT_AWARDS : determines
  TOURNAMENTS ||--o{ RANKING_RUNS : calculates
  RANKING_RUNS ||--o{ RANKING_ROWS : snapshots
  PLAYERS ||--o{ RANKING_ROWS : ranks

  CLUBS ||--o{ TOURNAMENT_CLUBS : hosts
  TOURNAMENTS ||--o{ TOURNAMENT_CLUBS : hosted_at
  SPONSORS ||--o{ TOURNAMENT_SPONSORS : supports
  TOURNAMENTS ||--o{ TOURNAMENT_SPONSORS : supported_by
```

## Comentarios de cardinalidad

- `EVENT_PAIRS` representa una pareja **dentro de una prueba**. Cambiar de pareja en otra prueba crea otra entidad; no se fusiona el historial de parejas.
- `REGISTRATIONS` enlaza una pareja de prueba a una categoría/modalidad configurada. La pareja tiene exactamente dos personas. Una restricción de jugador único por prueba impide doble inscripción incluso cruzando categorías.
- `MATCH_SIDES` tiene exactamente dos filas cuando el partido se publica; el modelo permite borradores incompletos sin fingir resultados.
- `MATCH_PARTICIPANTS` permite conservar participantes efectivos por partido, necesarios para lesión/sustitución y puntos; la regla de sustitución queda pendiente.
- `POINT_RECIPIENTS` es la atribución individual. `PAIR_POINT_CONTRIBUTIONS` es la suma por pareja separada, con una sola fila por adjudicación fuente. El total de pareja no se obtiene agregando participantes.
- Las tablas de histórico de origen conservan JSON/labels sin FK de identidad hasta que haya resolución explícita; por ello los candidatos ambiguos no fuerzan una fusión.
- Noticias y formulario de contacto no aparecen: O-07 sigue pendiente de alcance.

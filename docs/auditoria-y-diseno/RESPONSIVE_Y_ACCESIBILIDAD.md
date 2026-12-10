# Responsive y accesibilidad

## Inspección realizada

Se revisaron las reglas responsive del código para:

- `/`
- `/torneos`
- `/ranking`
- `/admin`

No se ejecutaron capturas visuales automatizadas ni pruebas con navegador en esta sesión.

## Medidas implementadas

- Contenedor público máximo de 1180 px.
- Margen lateral móvil de 16 px.
- Navegación móvil desplegable.
- Tablas con desplazamiento horizontal controlado.
- Secciones y tarjetas cambian a una columna en los breakpoints definidos.
- Foco visible global mediante `:focus-visible`.

## Accesibilidad actual

- Idioma HTML configurado como español.
- Navegación etiquetada.
- Encabezados estructurados.
- Tablas con encabezados `scope="col"`.
- Formularios con etiquetas asociadas.
- Estados de mensajes con `role="status"`.

## Limitaciones pendientes

- No se ha realizado una auditoría automatizada WCAG completa.
- No se ha probado navegación completa mediante lectores de pantalla.
- Faltan contrastes confirmados frente a Figma.
- Los componentes modal, dropdown y tabs avanzados siguen pendientes.

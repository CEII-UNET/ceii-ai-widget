# Tareas de Implementación: `ceii-ai-component`

- [x] 1. Inicializar proyecto TypeScript + bundler ligero (Vite library mode o tsup) sin dependencias de framework.
- [x] 2. Definir tipos del contrato API (`AskRequest`, `AskResponse`, `SourceRef`) en `src/types.ts`.
- [x] 3. Implementar cliente HTTP (`src/client.ts`) con `fetch`, timeout, `AbortController` y manejo de errores HTTP/CORS.
- [x] 4. Implementar Web Component `<ceii-ai-widget>` (`src/widget.ts`) con Shadow DOM, temas claro/oscuro, historial de mensajes y lista de fuentes citadas.
- [x] 5. Agregar renderizado seguro (escape/sanitización XSS) para respuestas y enlaces de fuentes.
- [x] 6. Crear ejemplos de integración en `examples/` (HTML plano, React/Next y Astro) demostrando cómo conectar el minibackend externo.
- [x] 7. Agregar pruebas unitarias del cliente HTTP y del componente, más build CI en GitHub Actions.
- [x] 8. Completar `README.md` con guía de descarga, instalación y configuración de `endpoint`.

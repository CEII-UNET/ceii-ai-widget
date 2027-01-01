# Tareas de Implementación: `ceii-ai-component`

- [ ] 1. Inicializar proyecto TypeScript + bundler ligero (Vite library mode o tsup) sin dependencias de framework.
- [ ] 2. Definir tipos del contrato API (`AskRequest`, `AskResponse`, `SourceRef`) en `src/types.ts`.
- [ ] 3. Implementar cliente HTTP (`src/client.ts`) con `fetch`, timeout, `AbortController` y manejo de errores HTTP/CORS.
- [ ] 4. Implementar Web Component `<ceii-ai-widget>` (`src/widget.ts`) con Shadow DOM, temas claro/oscuro, historial de mensajes y lista de fuentes citadas.
- [ ] 5. Agregar renderizado seguro (escape/sanitización XSS) para respuestas y enlaces de fuentes.
- [ ] 6. Crear ejemplos de integración en `examples/` (HTML plano, React/Next y Astro) demostrando cómo conectar el minibackend externo.
- [ ] 7. Agregar pruebas unitarias del cliente HTTP y del componente, más build CI en GitHub Actions.
- [ ] 8. Completar `README.md` con guía de descarga, instalación y configuración de `endpoint`.

# ceii-ai-widget

Componente y plantilla de asistente de IA **agnóstico de framework** de la organización **CEII-UNET** (Centro de Estudiantes de Ingeniería en Informática — UNET).

> **Arquitectura desacoplada:** este repositorio contiene únicamente el **componente frontend/UI y su cliente HTTP**. El minibackend (que indexa el Vault de Obsidian y consume OpenRouter) **no** va incluido aquí; se conecta externamente mediante URL/variables de entorno al descargar e integrar el componente en cada proyecto.

## Compatibilidad prevista

- **Web Component (`<ceii-ai-widget>`)**: utilizable directamente en HTML plano, Astro, Vue, Svelte, Angular, React y Next.js.
- **Cliente TypeScript/JS**: SDK ligero sin dependencias pesadas para integraciones personalizadas.

## Flujo de desarrollo (OpenSpec + ai-dev-core)

Este proyecto utiliza `ai-dev-core` y `OpenSpec` (`openspec/changes/ceii-ai-component/`) para definir especificaciones antes de implementar.

```bash
openspec status --change ceii-ai-component
```

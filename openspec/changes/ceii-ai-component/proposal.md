# Propuesta: Componente AI Agnóstico de Framework (`ceii-ai-widget`)

## Problema
Los distintos proyectos web del Centro de Estudiantes de Ingeniería en Informática (CEII-UNET) —como portales informativos, sistemas internos y guías del pensum— utilizan diferentes frameworks (React, Next.js, Astro, Vue, HTML plano). Se necesita un componente de asistente de IA reutilizable que pueda descargarse e integrarse en cualquiera de ellos sin duplicar código ni acoplar el backend dentro del frontend.

## Objetivo
Crear una plantilla/componente ligero en TypeScript basado en **Web Components (`<ceii-ai-widget>`)** y un cliente HTTP desacoplado que:
1. Funcione en cualquier framework o página estática sin dependencias pesadas.
2. Permita configurar la URL del minibackend externo (ej. `endpoint="https://api.tu-backend.com/ask"` o variable de entorno) al descargarlo.
3. Muestre respuestas en Markdown/LaTeX básico, fuentes citadas del Vault de la UNET y estados claros de carga y error.

## No-objetivos (Fuera de alcance)
- **El minibackend NO vive dentro de este repositorio/componente.** La lógica de indexación del Vault (`.md`), seguridad anti Path Traversal y consumo de API keys de OpenRouter reside en un servicio backend externo separado.
- No almacenar `OPENROUTER_API_KEY` ni secretos en el cliente.

## Impacto esperado
- Cualquier proyecto del CEII o estudiante podrá descargar el componente, apuntarlo a su minibackend (OpenRouter + Vault) y tener un asistente funcional en minutos.

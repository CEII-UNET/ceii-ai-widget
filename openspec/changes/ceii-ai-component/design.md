# Diseño Técnico: `ceii-ai-widget`

## Arquitectura General

```mermaid
flowchart LR
    Host["App Host (React / Astro / Vue / HTML)"] --> Widget["<ceii-ai-widget> (Web Component + Shadow DOM)"]
    Widget --> Client["Cliente HTTP (fetch + AbortController)"]
    Client -->|POST /ask (JSON)| Backend["Minibackend Externo (NO incluido aquí)"]
    Backend -->|Lee .md + OpenRouter| Response["Respuesta + Fuentes citadas"]
    Response --> Widget
```

## Decisiones de Diseño

1. **Web Component nativo (`HTMLElement` + Shadow DOM):**
   - Garantiza aislamiento de estilos CSS frente al framework anfitrión (Tailwind, Bootstrap, CSS propio).
   - Se distribuye como módulo ESM ligero (`dist/ceii-ai-widget.js`) y bundle autocontenido para `<script type="module">`.
2. **Configuración externa obligatoria:**
   - Atributos/props: `endpoint` (URL del minibackend), `title` (título del chat), `placeholder`, `theme` (`light` | `dark` | `auto`), y `headers` opcionales (ej. token público o de sesión).
   - Si `endpoint` no está configurado, el componente muestra un estado informativo claro indicando cómo conectarlo.
3. **Contrato de API esperado (desacoplado):**
   - Request `POST <endpoint>`: `{ "question": string, "history"?: Array<{ role: "user" | "assistant", content: string }> }`
   - Response `200 OK`: `{ "answer": string, "sources"?: Array<{ title: string, path: string }>, "model"?: string }`
4. **Seguridad en el cliente:**
   - Sanitización del HTML renderizado en las respuestas para prevenir XSS.
   - Sin credenciales ni API keys de OpenRouter en el frontend.

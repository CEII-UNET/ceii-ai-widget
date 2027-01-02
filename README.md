# ceii-ai-widget

Componente y plantilla de asistente de IA **agnóstico de framework** de la organización **CEII-UNET** (Centro de Estudiantes de Ingeniería en Informática — UNET).

> **Arquitectura desacoplada:** este repositorio contiene únicamente el **Web Component (`<ceii-ai-widget>`) y su cliente HTTP (`CeiiAiClient`)**. El minibackend (indexación del Vault de Obsidian `.md` y consumo de OpenRouter) vive en un servicio externo separado y se conecta mediante `endpoint`.

---

## Características

- **Web Component nativo (`<ceii-ai-widget>`)** con **Shadow DOM** (aislamiento total frente a Tailwind, Bootstrap o CSS propio).
- **Sin dependencias de runtime**: compatible con HTML plano, React, Next.js, Astro, Vue y Svelte.
- **Cliente HTTP ligero (`CeiiAiClient`)** con `fetch`, timeout configurable (`25s`), cancelación con `AbortController` y manejo uniforme de errores HTTP/CORS.
- **Temas `light`, `dark` y `auto`** (`prefers-color-scheme`), además de variables CSS personalizables.
- **Renderizado seguro anti-XSS**: escapado HTML y sanitización de enlaces y rutas de fuentes.

---

## Descarga e Instalación

### Opción 1: Clonar y compilar el bundle

```bash
git clone https://github.com/CEII-UNET/ceii-ai-widget.git
cd ceii-ai-widget
npm install
npm run build
```

Esto genera:
- `dist/ceii-ai-widget.js` (módulo ESM para `<script type="module">` o bundlers)
- `dist/ceii-ai-widget.iife.js` (bundle autocontenido para `<script defer>`)
- `dist/index.d.ts` (tipos TypeScript)

### Opción 2: Instalar como paquete local o desde Git

```bash
npm install git+https://github.com/CEII-UNET/ceii-ai-widget.git
```

---

## Configuración de `endpoint` y atributos

| Atributo / Propiedad | Tipo | Por defecto | Descripción |
| :--- | :--- | :--- | :--- |
| `endpoint` | `string` | `""` | **Obligatorio.** URL completa del endpoint `POST /ask` de tu minibackend (ej. `https://api.tu-backend.com/ask`). |
| `title` | `string` | `"Asistente CEII-UNET"` | Título mostrado en la cabecera del chat. |
| `placeholder` | `string` | `"Pregunta sobre materias, pensum o apuntes..."` | Placeholder del campo de texto. |
| `theme` | `"light" \| "dark" \| "auto"` | `"auto"` | Tema visual del widget. |
| `headers` | `Record<string, string>` (o JSON string) | `{}` | Cabeceras HTTP opcionales (ej. `Authorization: Bearer <token>`). |
| `max-history` | `number` | `10` | Cantidad máxima de turnos previos enviados en `history`. |

Si `endpoint` no está configurado, `<ceii-ai-widget>` muestra un aviso claro de configuración pendiente y deshabilita el envío.

### Eventos personalizados

- `ceii-response`: emitido al recibir una respuesta exitosa (`event.detail` es `AskResponse`).
- `ceii-error`: emitido ante un fallo HTTP, CORS, red o timeout (`event.detail` es `CeiiApiError`).

---

## Ejemplos de Integración

Revisa la carpeta [`examples/`](./examples):

- **HTML plano**: [`examples/html/index.html`](./examples/html/index.html)
  ```html
  <ceii-ai-widget
    endpoint="https://api.tu-backend.com/ask"
    theme="auto"
  ></ceii-ai-widget>
  <script type="module" src="./dist/ceii-ai-widget.js"></script>
  ```
- **React / Next.js**: [`examples/react-next/CeiiAssistant.tsx`](./examples/react-next/CeiiAssistant.tsx) (usa `NEXT_PUBLIC_CEII_AI_ENDPOINT`).
- **Astro**: [`examples/astro/Assistant.astro`](./examples/astro/Assistant.astro) (usa `PUBLIC_CEII_AI_ENDPOINT`).

### Uso directo del cliente HTTP (`CeiiAiClient`)

```ts
import { CeiiAiClient } from "@ceii-unet/ai-widget";

const client = new CeiiAiClient({
  endpoint: "https://api.tu-backend.com/ask",
  timeoutMs: 25_000
});

const response = await client.ask({
  question: "¿Qué contenido veo en Matemática 1?"
});

console.log(response.answer, response.sources);
```

---

## Contrato de API esperado

Consulta [`docs/api-contract.md`](./docs/api-contract.md) para implementar o conectar cualquier minibackend compatible (`GET /health` y `POST /ask`).

---

## Desarrollo y Pruebas

```bash
npm run typecheck   # Verificación estricta de TypeScript
npm test            # Pruebas unitarias (Vitest + jsdom)
npm run build       # Bundle Vite + declaraciones .d.ts
```

Este proyecto utiliza `OpenSpec` (`openspec/changes/ceii-ai-component/`) para mantener especificaciones y tareas alineadas con la implementación.

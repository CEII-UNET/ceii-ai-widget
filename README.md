# ceii-ai-widget

Componente y cliente HTTP de asistente de IA **agnóstico de framework** de la organización **CEII-UNET** (Centro de Estudiantes de Ingeniería en Informática — UNET).

> **Arquitectura desacoplada:** este repositorio contiene únicamente el **Web Component (`<ceii-ai-widget>`) y su cliente HTTP**. El minibackend externo (que indexa el Vault de Obsidian y consume OpenRouter) **no** vive aquí; se conecta mediante el atributo `endpoint` o variables de entorno al integrar el componente en cada proyecto.

---

## Instalación y descarga

### Opción 1: Instalar desde el repositorio o paquete npm
```bash
npm install ceii-ai-widget
```

### Opción 2: Descarga / compilación local del bundle
```bash
git clone <url-del-repositorio>
cd ceii-ai-widget
npm install
npm run build
```
Esto genera los módulos ESM/CJS y definiciones TypeScript en `dist/` (`dist/widget.js`, `dist/client.js`, `dist/index.js`).

### Opción 3: Uso como submódulo Git
Puedes incorporar este repositorio como submódulo en otro proyecto:
```bash
git submodule add https://github.com/CEII-UNET/ceii-ai-widget.git submodules/ceii-ai-widget
```

- **Proyecto con bundler (Vite, Next.js, Astro, Vue):**
  - Puedes importar directamente los archivos fuente en TypeScript (`submodules/ceii-ai-widget/src/widget.ts` o `src/index.ts`) mediante un alias, sin compilar `dist/`.
  - O declararlo como dependencia local en tu `package.json`: `"ceii-ai-widget": "file:./submodules/ceii-ai-widget"` (requiere compilar `dist/` dentro del submódulo).
- **Proyecto HTML plano (sin bundler):**
  - Al clonar con `--recurse-submodules`, compila el bundle dentro del submódulo:
    ```bash
    cd submodules/ceii-ai-widget && npm install && npm run build
    ```
  - Luego cárgalo con `<script type="module" src="./submodules/ceii-ai-widget/dist/widget.js"></script>`.

---

## Configuración de `endpoint` y atributos

El componente `<ceii-ai-widget>` utiliza Shadow DOM para aislar sus estilos y acepta los siguientes atributos/propiedades:

| Atributo / Prop | Tipo | Por defecto | Descripción |
| :--- | :--- | :--- | :--- |
| `endpoint` | `string` | `""` | **Requerido.** URL del minibackend externo (`POST /ask`). Si falta, el widget muestra un aviso de configuración pendiente. |
| `title` | `string` | `"Asistente CEII-UNET"` | Título mostrado en la cabecera del chat. |
| `subtitle` | `string` | `""` | Subtítulo opcional debajo del título en la cabecera. |
| `placeholder` | `string` | `"Escribe tu pregunta..."` | Placeholder del campo de texto. |
| `welcome-message` | `string` | `"Haz una pregunta..."` | Mensaje inicial cuando el historial está vacío. |
| `bubble-label` | `string` | `""` | Texto opcional junto al ícono de la burbuja flotante (ej. `"¿Dudas?"`). |
| `send-label` | `string` | `"Enviar"` | Texto del botón de envío. |
| `clear-label` | `string` | `"Limpiar"` | Texto del botón para reiniciar el chat. |
| `loading-text` | `string` | `"Consultando asistente..."` | Texto mostrado mientras responde el backend. |
| `theme` | `"light" \| "dark" \| "auto"` | `"auto"` | Tema visual (en `auto` respeta `prefers-color-scheme`). |
| `mode` | `"floating" \| "inline"` | `"floating"` | `floating` muestra una burbuja flotante que despliega el chat al hacer clic; `inline` lo embebe en el flujo de la página. |
| `position` | `"bottom-right" \| "bottom-left"` | `"bottom-right"` | Esquina donde aparece la burbuja cuando `mode="floating"`. |
| `open` | `boolean` (atributo) | `false` | Abre o cierra el panel del asistente en modo `floating`. |
| `show-sources` | `"true" \| "false"` | `"true"` | Muestra u oculta la lista de fuentes citadas debajo de cada respuesta. |
| `max-history` | `number` | sin límite | Cantidad máxima de mensajes previos enviados en `history` al backend. |
| `headers` | JSON string / `Record<string, string>` | `{}` | Cabeceras HTTP opcionales (ej. token público de sesión). **Nunca** incluyas `OPENROUTER_API_KEY` aquí. |
| `timeout` | `number` (ms) | `30000` | Tiempo máximo de espera antes de abortar la petición. |

### Personalización de colores y dimensiones
Puedes pasar colores y tamaños directamente como atributos HTML (o mediante `widget.configure({ ... })` en JS/TS):

| Atributo | Prop JS (`configure`) | Variable CSS equivalente |
| :--- | :--- | :--- |
| `accent-color` | `accentColor` | `--ceii-accent` (burbuja, botón enviar, burbuja usuario, enlaces) |
| `accent-hover` | `accentHover` | `--ceii-accent-hover` |
| `accent-text` | `accentText` | `--ceii-accent-text` |
| `bg-color` | `bgColor` | `--ceii-bg` |
| `surface-color` | `surfaceColor` | `--ceii-surface` (cabecera y barra inferior) |
| `text-color` | `textColor` | `--ceii-text` |
| `muted-color` | `mutedColor` | `--ceii-muted` |
| `border-color` | `borderColor` | `--ceii-border` |
| `user-bg` | `userBg` | `--ceii-user-bg` |
| `user-text` | `userText` | `--ceii-user-text` |
| `assistant-bg` | `assistantBg` | `--ceii-assistant-bg` |
| `radius` | `radius` | `--ceii-radius` (ej. `16px`) |
| `width` | `width` | `--ceii-width` (ej. `420px`) |
| `max-height` | `maxHeight` | `--ceii-max-height` (ej. `600px`) |
| `z-index` | `zIndex` | `--ceii-z-index` (ej. `9999`) |

---

## Ejemplos de integración

Consulta los archivos completos en [`examples/`](examples/):

### 1. HTML plano (`<script type="module">`)
```html
<ceii-ai-widget
  endpoint="https://api.tu-minibackend.com/ask"
  title="Asistente CEII-UNET"
  theme="auto"
></ceii-ai-widget>

<script type="module">
  import './dist/widget.js';
</script>
```

### 2. React / Next.js
```tsx
'use client';
import { useEffect } from 'react';

export function CeiiAssistant() {
  useEffect(() => {
    void import('ceii-ai-widget/widget');
  }, []);

  return (
    <ceii-ai-widget
      endpoint={process.env.NEXT_PUBLIC_CEII_AI_ENDPOINT}
      theme="auto"
    />
  );
}
```

### 3. Astro
```astro
---
const endpoint = import.meta.env.PUBLIC_CEII_AI_ENDPOINT;
---
<ceii-ai-widget endpoint={endpoint} theme="auto"></ceii-ai-widget>
<script>
  import 'ceii-ai-widget/widget';
</script>
```

### 4. Uso directo del cliente HTTP (`CeiiAiClient`)
```ts
import { createCeiiAiClient } from 'ceii-ai-widget/client';

const client = createCeiiAiClient({
  endpoint: 'https://api.tu-minibackend.com/ask',
  timeoutMs: 15000,
});

const response = await client.ask({
  question: '¿Qué contenido veo en Matemática 1?',
});
console.log(response.answer, response.sources);
```

---

## Contrato de API esperado (Minibackend externo)

- **Request `POST <endpoint>`**:
  ```json
  {
    "question": "¿Qué contenido veo en Matemática 1?",
    "history": [{ "role": "user", "content": "Hola" }]
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "answer": "Respuesta en Markdown...",
    "sources": [
      { "title": "Matemática 1", "path": "pensum/mat1.md", "url": "https://..." }
    ],
    "model": "openrouter/free"
  }
  ```

---

## Desarrollo y pruebas

```bash
npm run typecheck   # Verificación de tipos TypeScript
npm test            # Pruebas unitarias con Vitest + happy-dom
npm run build       # Compilación ESM/CJS/DTS con tsup
```

Este proyecto utiliza `OpenSpec` (`openspec/specs/` y `openspec/changes/archive/`).

## Licencia

Distribuido bajo la licencia MIT. Consulta [LICENSE](LICENSE) para más detalles.

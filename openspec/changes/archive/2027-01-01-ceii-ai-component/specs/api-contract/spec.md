# Especificación: `api-contract`

Contrato HTTP/JSON entre el componente frontend `<ceii-ai-widget>` y cualquier minibackend externo (Vault UNET + OpenRouter).

## Requisito 1: Endpoint de estado (`GET /health`)
- El minibackend DEBE exponer `GET /health` sin requerir autenticación.
- En estado saludable, DEBE responder `200 OK` con JSON:
  - `status`: `"ok"`
  - `vault_notes` *(opcional)*: número entero de notas `.md` indexadas actualmente.

## Requisito 2: Endpoint de consulta (`POST /ask`)
- El minibackend DEBE exponer `POST /ask` aceptando `Content-Type: application/json`.
- **Cuerpo de la petición (`AskRequest`):**
  - `question` *(string, obligatorio)*: pregunta del usuario (no vacía, longitud máxima recomendada `2000` caracteres).
  - `history` *(array, opcional)*: lista ordenada de turnos previos `{ role: "user" | "assistant", content: string }`, acotada por el backend (ej. últimos `10` mensajes).
- **Respuesta exitosa (`200 OK`, `AskResponse`):**
  - `answer` *(string, obligatorio)*: respuesta redactada en español (Markdown).
  - `sources` *(array, opcional)*: lista de fuentes `{ title: string, path: string }`, donde `path` DEBE ser una ruta relativa dentro del Vault (nunca rutas absolutas del servidor).
  - `model` *(string, opcional)*: identificador del modelo utilizado (ej. en OpenRouter).

## Requisito 3: Formato estándar de errores
- Para respuestas `4xx` y `5xx`, el minibackend DEBE devolver JSON con estructura uniforme (`ApiErrorResponse`):
  - `error.code`: código estable legible por máquina (ej. `INVALID_REQUEST`, `UNAUTHORIZED`, `NOT_FOUND`, `RATE_LIMIT`, `UPSTREAM_ERROR`, `INTERNAL_ERROR`).
  - `error.message`: mensaje descriptivo en español apto para mostrarse al usuario en `<ceii-ai-widget>`.

## Requisito 4: CORS, Autenticación y Seguridad
- El minibackend DEBE responder cabeceras CORS (`Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`) restringidas a la lista `ALLOWED_ORIGINS` configurada por entorno.
- El contrato DEBE permitir el header opcional `Authorization: Bearer <token>` (o `X-API-Key`) cuando el despliegue requiera proteger el acceso a OpenRouter.
- El componente frontend DEBE poder cancelar peticiones en curso mediante `AbortController` ante timeouts (recomendado `20s`–`30s`).

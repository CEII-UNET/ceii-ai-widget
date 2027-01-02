# Contrato de API — `ceii-ai-widget` ↔ Minibackend

Este documento define el contrato HTTP/JSON estándar que debe implementar cualquier minibackend (FastAPI, Express, Hono, etc.) para conectarse con `<ceii-ai-widget>`.

---

## 1. `GET /health`

Verifica que el servicio esté activo y con el índice del Vault cargado.

**Respuesta (`200 OK`)**
```json
{
  "status": "ok",
  "vault_notes": 515
}
```

---

## 2. `POST /ask`

Envía una consulta en lenguaje natural sobre las materias o el pensum y recibe la respuesta junto con las fuentes del Vault.

### Headers
- `Content-Type: application/json`
- `Authorization: Bearer <token>` *(opcional, si el backend habilita protección)*
- `X-API-Key: <token>` *(opcional, alternativa a `Authorization`)*

### Request Body
```json
{
  "question": "¿Qué contenido veo en Matemática 1?",
  "history": [
    { "role": "user", "content": "Hola" },
    { "role": "assistant", "content": "¡Hola! Pregúntame sobre cualquier materia del pensum." }
  ]
}
```

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `question` | `string` | Sí | Pregunta del usuario (máx. recomendado: 2000 caracteres). |
| `history` | `ChatMessage[]` | No | Historial reciente (`user` / `assistant`, máx. últimos 10 turnos). |

### Response (`200 OK`)
```json
{
  "answer": "En **Matemática I** (código `0826101T`) cursas 4 unidades:\n1. Conjuntos numéricos, plano cartesiano, recta y funciones.\n2. Límites y continuidad.\n3. Derivación y reglas (Rolle, Lagrange, L'Hôpital).\n4. Aplicaciones de la derivada (optimización y trazado de gráficas).",
  "sources": [
    {
      "title": "Matemática I",
      "path": "Semestre I/Matemática I/Matemática I.md"
    }
  ],
  "model": "google/gemini-2.0-flash-001"
}
```

| Campo | Tipo | Requerido | Descripción |
| :--- | :--- | :--- | :--- |
| `answer` | `string` | Sí | Respuesta generada en español (soporta Markdown). |
| `sources` | `SourceRef[]` | No | Notas del Vault consultadas (`path` siempre relativo al Vault). |
| `model` | `string` | No | Modelo de OpenRouter utilizado. |

---

## 3. Respuestas de Error (`4xx` / `5xx`)

Todas las respuestas de error deben seguir este formato:

```json
{
  "error": {
    "code": "RATE_LIMIT",
    "message": "Demasiadas consultas seguidas. Intenta de nuevo en unos segundos."
  }
}
```

| HTTP Status | `error.code` recomendado | Cuándo usarlo |
| :--- | :--- | :--- |
| `400` / `422` | `INVALID_REQUEST` | `question` vacío, demasiado largo o JSON inválido. |
| `401` / `403` | `UNAUTHORIZED` | Token o `X-API-Key` faltante o inválido. |
| `404` | `NOT_FOUND` | Recurso o endpoint no encontrado. |
| `429` | `RATE_LIMIT` | Límite de peticiones por minuto alcanzado. |
| `502` | `UPSTREAM_ERROR` | Error o timeout al consultar OpenRouter. |
| `500` | `INTERNAL_ERROR` | Error inesperado del minibackend. |

---

## 4. CORS y Prueba rápida con `curl`

El backend debe validar el `Origin` entrante contra `ALLOWED_ORIGINS` y responder las tres cabeceras CORS necesarias para *preflight* (`OPTIONS`):

- `Access-Control-Allow-Origin`: origen permitido según `ALLOWED_ORIGINS`
- `Access-Control-Allow-Methods`: `POST, GET, OPTIONS`
- `Access-Control-Allow-Headers`: `Content-Type, Authorization, X-API-Key`

```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "¿Qué contenido veo en Matemática 1?"}'
```

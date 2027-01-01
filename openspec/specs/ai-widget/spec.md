# Especificación: `ai-widget`

## Requisito 1: Registro y compatibilidad agnóstica
- El paquete DEBE registrar el Custom Element `<ceii-ai-widget>` y exportar la clase/función de inicialización en TypeScript/ESM.
- El componente DEBE poder renderizarse en HTML plano, React/Next.js, Astro y Vue sin requerir librerías de runtime específicas de esos frameworks.

## Requisito 2: Conexión externa configurable
- El componente DEBE aceptar una URL de backend externa mediante el atributo `endpoint` (o propiedad JS `endpoint`).
- El componente NO DEBE incluir código de servidor, claves de OpenRouter ni copias del Vault.
- Ante ausencia de `endpoint`, el componente DEBE mostrar un mensaje de configuración pendiente en lugar de fallar silenciosamente.

## Requisito 3: Flujo de consulta y estados de UI
- Al enviar una pregunta (ej. `"¿Qué contenido veo en Matemática 1?"`), el componente DEBE enviar una petición `POST` JSON al `endpoint` configurado.
- Mientras espera respuesta, DEBE mostrar un estado de carga y deshabilitar envíos duplicados o permitir cancelación (`AbortController`).
- Si la respuesta incluye `sources`, el componente DEBE listarlas como referencias debajo de la respuesta.
- Ante errores de red, CORS o HTTP `>= 400`, DEBE mostrar un mensaje de error legible en español con opción de reintentar.

## Requisito 4: Seguridad de renderizado
- El texto devuelto por el backend DEBE sanitizarse antes de insertarse en el DOM para evitar XSS.

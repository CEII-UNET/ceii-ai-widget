import type {
  AskOptions,
  AskRequest,
  AskResponse,
  CeiiAiClientConfig,
  CeiiAiErrorCode,
  SourceRef,
} from './types';

const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * Error tipado emitido por el cliente HTTP de `ceii-ai-widget`.
 */
export class CeiiAiClientError extends Error {
  readonly code: CeiiAiErrorCode;
  readonly status?: number;
  readonly details?: string;

  constructor(
    code: CeiiAiErrorCode,
    message: string,
    options?: { status?: number; details?: string; cause?: unknown }
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'CeiiAiClientError';
    this.code = code;
    this.status = options?.status;
    this.details = options?.details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseSources(raw: unknown): SourceRef[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const parsed: SourceRef[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const rawPath =
      typeof item.path === 'string'
        ? item.path
        : typeof item.rel_path === 'string'
          ? item.rel_path
          : '';
    const path = rawPath.trim();
    const url = typeof item.url === 'string' ? item.url.trim() : undefined;
    if (title || path) {
      parsed.push({
        title: title || path,
        path: path || title,
        ...(url ? { url } : {}),
      });
    }
  }
  return parsed.length > 0 ? parsed : undefined;
}

function parseAskResponse(data: unknown): AskResponse {
  if (!isRecord(data) || typeof data.answer !== 'string') {
    throw new CeiiAiClientError(
      'INVALID_RESPONSE',
      'La respuesta del servidor no tiene el formato esperado.'
    );
  }

  const sources = parseSources(data.sources);
  const model = typeof data.model === 'string' ? data.model : undefined;

  return {
    answer: data.answer,
    ...(sources ? { sources } : {}),
    ...(model ? { model } : {}),
  };
}

/**
 * Cliente HTTP desacoplado para consultar el minibackend externo de CEII-UNET.
 */
export class CeiiAiClient {
  private endpoint: string;
  private defaultHeaders: Record<string, string>;
  private timeoutMs: number;
  private fetchImpl: typeof fetch;

  constructor(config: CeiiAiClientConfig) {
    this.endpoint = config.endpoint.trim();
    this.defaultHeaders = { ...(config.headers ?? {}) };
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  setEndpoint(endpoint: string): void {
    this.endpoint = endpoint.trim();
  }

  setHeaders(headers: Record<string, string>): void {
    this.defaultHeaders = { ...headers };
  }

  async ask(request: AskRequest, options?: AskOptions): Promise<AskResponse> {
    if (!this.endpoint) {
      throw new CeiiAiClientError(
        'MISSING_ENDPOINT',
        'No se ha configurado la URL del backend (endpoint).'
      );
    }

    const timeoutMs = options?.timeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    let timedOut = false;

    const timeoutId =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : undefined;

    const externalSignal = options?.signal;
    const onExternalAbort = () => controller.abort();

    if (externalSignal) {
      if (externalSignal.aborted) {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
        throw new CeiiAiClientError('ABORTED', 'La consulta fue cancelada.');
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...this.defaultHeaders,
          ...(options?.headers ?? {}),
        },
        body: JSON.stringify({
          question: request.question,
          ...(request.history && request.history.length > 0
            ? { history: request.history }
            : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let details: string | undefined;
        try {
          const errBody = (await response.json()) as unknown;
          if (isRecord(errBody)) {
            if (typeof errBody.error === 'string') details = errBody.error;
            else if (isRecord(errBody.error) && typeof errBody.error.message === 'string') {
              details = errBody.error.message;
            } else if (typeof errBody.message === 'string') details = errBody.message;
          }
        } catch {
          // Ignorar si el cuerpo de error no es JSON válido.
        }

        throw new CeiiAiClientError(
          'HTTP_ERROR',
          details
            ? `Error del servidor (${response.status}): ${details}`
            : `El servidor respondió con un error (${response.status}).`,
          { status: response.status, details }
        );
      }

      let json: unknown;
      try {
        json = await response.json();
      } catch (cause) {
        throw new CeiiAiClientError(
          'INVALID_RESPONSE',
          'La respuesta del servidor no es JSON válido.',
          { cause }
        );
      }

      return parseAskResponse(json);
    } catch (error) {
      if (error instanceof CeiiAiClientError) {
        throw error;
      }

      if (timedOut) {
        throw new CeiiAiClientError(
          'TIMEOUT',
          'La solicitud excedió el tiempo límite de espera.',
          { cause: error }
        );
      }

      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === 'AbortError')
      ) {
        throw new CeiiAiClientError('ABORTED', 'La consulta fue cancelada.', {
          cause: error,
        });
      }

      throw new CeiiAiClientError(
        'NETWORK_ERROR',
        'No se pudo conectar con el servidor. Verifica tu conexión o la configuración CORS del backend.',
        { cause: error }
      );
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }
}

export function createCeiiAiClient(config: CeiiAiClientConfig): CeiiAiClient {
  return new CeiiAiClient(config);
}

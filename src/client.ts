import type {
  ApiErrorCode,
  ApiErrorResponse,
  AskRequest,
  AskResponse,
  HealthResponse
} from "./types.js";

export const DEFAULT_TIMEOUT_MS = 25_000;

export type ClientErrorCode =
  | ApiErrorCode
  | "MISSING_ENDPOINT"
  | "TIMEOUT"
  | "ABORTED"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE";

/**
 * Typed error thrown by CeiiAiClient for HTTP, network, CORS, timeout, or abort failures.
 */
export class CeiiApiError extends Error {
  readonly code: ClientErrorCode;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(
    message: string,
    code: ClientErrorCode,
    options?: { status?: number; retryable?: boolean; cause?: unknown }
  ) {
    super(message, options?.cause ? { cause: options.cause } : undefined);
    this.name = "CeiiApiError";
    this.code = code;
    this.status = options?.status;
    this.retryable = options?.retryable ?? true;
  }
}

export interface CeiiAiClientOptions {
  /** Full URL of the external ask endpoint (e.g. https://api.example.com/ask). */
  endpoint: string;
  /** Optional custom headers (e.g. Authorization: Bearer <token> or X-API-Key). */
  headers?: Record<string, string>;
  /** Request timeout in milliseconds. Defaults to 25000ms. */
  timeoutMs?: number;
  /** Optional custom fetch implementation (useful for testing). */
  fetchFn?: typeof fetch;
}

export interface AskOptions {
  /** Optional external AbortSignal to cancel the in-flight request. */
  signal?: AbortSignal;
  /** Optional per-request header overrides. */
  headers?: Record<string, string>;
}

/**
 * Lightweight HTTP client for communicating with an external CEII minibackend.
 */
export class CeiiAiClient {
  private endpoint: string;
  private headers: Record<string, string>;
  private timeoutMs: number;
  private fetchFn: typeof fetch;

  constructor(options: CeiiAiClientOptions) {
    this.endpoint = options.endpoint.trim();
    this.headers = { ...(options.headers ?? {}) };
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchFn = options.fetchFn ?? globalThis.fetch.bind(globalThis);
  }

  /** Updates the target endpoint URL. */
  setEndpoint(endpoint: string): void {
    this.endpoint = endpoint.trim();
  }

  /** Updates the default headers sent with each request. */
  setHeaders(headers: Record<string, string>): void {
    this.headers = { ...headers };
  }

  /** Sends a question (and optional conversation history) to POST /ask. */
  async ask(request: AskRequest, options?: AskOptions): Promise<AskResponse> {
    if (!this.endpoint) {
      throw new CeiiApiError(
        "El endpoint del asistente no está configurado.",
        "MISSING_ENDPOINT",
        { retryable: false }
      );
    }

    const question = request.question.trim();
    if (!question) {
      throw new CeiiApiError(
        "Por favor escribe una pregunta antes de enviar.",
        "INVALID_REQUEST",
        { retryable: false }
      );
    }

    const payload: AskRequest = {
      question,
      ...(request.history && request.history.length > 0
        ? { history: request.history }
        : {})
    };

    const { controller, cleanup, isTimedOut } = this.createAbortController(
      options?.signal
    );

    try {
      const response = await this.fetchFn(this.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...this.headers,
          ...(options?.headers ?? {})
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      if (!response.ok) {
        throw await this.parseHttpError(response);
      }

      const data = (await this.parseJsonSafe(response)) as Partial<AskResponse> | null;
      if (!data || typeof data.answer !== "string") {
        throw new CeiiApiError(
          "El servidor devolvió una respuesta con formato inválido.",
          "INVALID_RESPONSE",
          { status: response.status, retryable: true }
        );
      }

      return {
        answer: data.answer,
        sources: Array.isArray(data.sources) ? data.sources : undefined,
        model: typeof data.model === "string" ? data.model : undefined
      };
    } catch (error) {
      throw this.normalizeError(error, isTimedOut);
    } finally {
      cleanup();
    }
  }

  /** Checks GET /health on the minibackend. */
  async health(healthEndpoint?: string, signal?: AbortSignal): Promise<HealthResponse> {
    const targetUrl = healthEndpoint?.trim() || this.deriveHealthUrl();
    if (!targetUrl) {
      throw new CeiiApiError(
        "El endpoint del asistente no está configurado.",
        "MISSING_ENDPOINT",
        { retryable: false }
      );
    }

    const { controller, cleanup, isTimedOut } = this.createAbortController(signal);

    try {
      const response = await this.fetchFn(targetUrl, {
        method: "GET",
        headers: { ...this.headers },
        signal: controller.signal
      });

      if (!response.ok) {
        throw await this.parseHttpError(response);
      }

      const data = (await this.parseJsonSafe(response)) as Partial<HealthResponse> | null;
      if (!data || data.status !== "ok") {
        throw new CeiiApiError(
          "El servicio de salud devolvió una respuesta inesperada.",
          "INVALID_RESPONSE",
          { status: response.status, retryable: true }
        );
      }

      return {
        status: "ok",
        vault_notes:
          typeof data.vault_notes === "number" ? data.vault_notes : undefined
      };
    } catch (error) {
      throw this.normalizeError(error, isTimedOut);
    } finally {
      cleanup();
    }
  }

  private deriveHealthUrl(): string {
    if (!this.endpoint) return "";
    if (this.endpoint.endsWith("/ask")) {
      return `${this.endpoint.slice(0, -4)}/health`;
    }
    return `${this.endpoint.replace(/\/+$/, "")}/health`;
  }

  private createAbortController(externalSignal?: AbortSignal): {
    controller: AbortController;
    cleanup: () => void;
    isTimedOut: () => boolean;
  } {
    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => {
      controller.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }

    const timeoutId = globalThis.setTimeout(() => {
      timedOut = true;
      controller.abort(new Error("Request timeout"));
    }, this.timeoutMs);

    const cleanup = () => {
      globalThis.clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    };

    return {
      controller,
      cleanup,
      isTimedOut: () => timedOut
    };
  }

  private async parseJsonSafe(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  private async parseHttpError(response: Response): Promise<CeiiApiError> {
    const body = (await this.parseJsonSafe(response)) as Partial<ApiErrorResponse> | null;
    const apiCode = body?.error?.code;
    const apiMessage = body?.error?.message;

    if (typeof apiMessage === "string" && apiMessage.trim().length > 0) {
      return new CeiiApiError(apiMessage, apiCode ?? "INTERNAL_ERROR", {
        status: response.status,
        retryable: response.status >= 500 || response.status === 429
      });
    }

    const fallbackMessage =
      response.status === 401 || response.status === 403
        ? "No autorizado para consultar el asistente. Verifica tus credenciales."
        : response.status === 429
          ? "Demasiadas consultas seguidas. Intenta de nuevo en unos segundos."
          : response.status >= 500
            ? "El servidor del asistente tuvo un problema. Intenta de nuevo más tarde."
            : `Error al consultar el asistente (HTTP ${response.status}).`;

    const fallbackCode: ClientErrorCode =
      response.status === 401 || response.status === 403
        ? "UNAUTHORIZED"
        : response.status === 404
          ? "NOT_FOUND"
          : response.status === 429
            ? "RATE_LIMIT"
            : response.status >= 500
              ? "INTERNAL_ERROR"
              : "INVALID_REQUEST";

    return new CeiiApiError(fallbackMessage, fallbackCode, {
      status: response.status,
      retryable: response.status >= 500 || response.status === 429
    });
  }

  private normalizeError(error: unknown, isTimedOut: () => boolean): CeiiApiError {
    if (error instanceof CeiiApiError) {
      return error;
    }

    if (isTimedOut()) {
      return new CeiiApiError(
        "La consulta tardó demasiado en responder. Intenta de nuevo.",
        "TIMEOUT",
        { retryable: true, cause: error }
      );
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      return new CeiiApiError(
        "La consulta fue cancelada.",
        "ABORTED",
        { retryable: true, cause: error }
      );
    }

    if (error instanceof Error && error.name === "AbortError") {
      return new CeiiApiError(
        "La consulta fue cancelada.",
        "ABORTED",
        { retryable: true, cause: error }
      );
    }

    return new CeiiApiError(
      "No se pudo conectar con el servidor del asistente. Verifica tu conexión o la configuración de CORS.",
      "NETWORK_ERROR",
      { retryable: true, cause: error }
    );
  }
}

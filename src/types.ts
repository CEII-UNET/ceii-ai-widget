export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface AskRequest {
  question: string;
  history?: ChatMessage[];
}

export interface SourceRef {
  title: string;
  /** Ruta relativa dentro del Vault (nunca ruta absoluta del servidor). */
  path: string;
}

export interface AskResponse {
  answer: string;
  sources?: SourceRef[];
  model?: string;
}

export interface HealthResponse {
  status: "ok";
  vault_notes?: number;
}

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "RATE_LIMIT"
  | "UPSTREAM_ERROR"
  | "INTERNAL_ERROR"
  | (string & {});

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export { CeiiAiClient, CeiiApiError, DEFAULT_TIMEOUT_MS } from "./client.js";
export type { AskOptions, CeiiAiClientOptions, ClientErrorCode } from "./client.js";
export { escapeHtml, renderSafeMarkdown, sanitizeSourcePath, sanitizeUrl } from "./sanitize.js";
export type {
  ApiErrorCode,
  ApiErrorResponse,
  AskRequest,
  AskResponse,
  ChatMessage,
  ChatRole,
  HealthResponse,
  SourceRef
} from "./types.js";
export { CeiiAiWidget, registerCeiiAiWidget } from "./widget.js";
export type { WidgetTheme } from "./widget.js";

export { CeiiAiClient, CeiiAiClientError, createCeiiAiClient } from './client';
export { escapeHtml, renderSafeMarkdown, sanitizeUrl } from './sanitize';
export { CeiiAiWidget, registerCeiiAiWidget } from './widget';
export type {
  AskOptions,
  AskRequest,
  AskResponse,
  CeiiAiClientConfig,
  CeiiAiErrorCode,
  CeiiWidgetConfig,
  ChatMessage,
  ChatRole,
  HistoryItem,
  SourceRef,
  WidgetMode,
  WidgetPosition,
  WidgetTheme,
} from './types';

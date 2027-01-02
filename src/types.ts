export type ChatRole = 'user' | 'assistant';

export type WidgetTheme = 'light' | 'dark' | 'auto';

export type WidgetMode = 'floating' | 'inline';

export type WidgetPosition = 'bottom-right' | 'bottom-left';

export interface CeiiWidgetConfig {
  endpoint?: string;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  welcomeMessage?: string;
  sendLabel?: string;
  clearLabel?: string;
  loadingText?: string;
  bubbleLabel?: string;
  theme?: WidgetTheme;
  mode?: WidgetMode;
  position?: WidgetPosition;
  open?: boolean;
  showSources?: boolean;
  maxHistory?: number;
  timeout?: number;
  headers?: Record<string, string>;
  accentColor?: string;
  accentHover?: string;
  accentText?: string;
  bgColor?: string;
  surfaceColor?: string;
  textColor?: string;
  mutedColor?: string;
  borderColor?: string;
  userBg?: string;
  userText?: string;
  assistantBg?: string;
  radius?: string;
  width?: string;
  maxHeight?: string;
  zIndex?: number;
}

export interface HistoryItem {
  role: ChatRole;
  content: string;
}

export interface SourceRef {
  title: string;
  path: string;
  url?: string;
}

export interface AskRequest {
  question: string;
  history?: HistoryItem[];
}

export interface AskResponse {
  answer: string;
  sources?: SourceRef[];
  model?: string;
}

export interface ChatMessage extends HistoryItem {
  sources?: SourceRef[];
  model?: string;
}

export interface AskOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface CeiiAiClientConfig {
  endpoint: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export type CeiiAiErrorCode =
  | 'MISSING_ENDPOINT'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export interface HealthResponse {
  status: 'ok';
  vault_notes?: number;
}

export type ApiErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'RATE_LIMIT'
  | 'UPSTREAM_ERROR'
  | 'INTERNAL_ERROR'
  | (string & {});

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

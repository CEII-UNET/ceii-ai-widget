import { CeiiAiClient, CeiiAiClientError } from './client';
import { escapeHtml, renderSafeMarkdown, sanitizeUrl } from './sanitize';
import type {
  CeiiWidgetConfig,
  ChatMessage,
  HistoryItem,
  SourceRef,
  WidgetMode,
  WidgetPosition,
  WidgetTheme,
} from './types';

const DEFAULT_TITLE = 'Asistente CEII-UNET';
const DEFAULT_PLACEHOLDER = 'Escribe tu pregunta sobre la carrera o el CEII...';
const DEFAULT_WELCOME = 'Haz una pregunta para consultar la base de conocimiento del CEII-UNET.';
const DEFAULT_SEND_LABEL = 'Enviar';
const DEFAULT_CLEAR_LABEL = 'Limpiar';
const DEFAULT_LOADING_TEXT = 'Consultando asistente...';

const STYLE_ATTR_TO_CSS_VAR: Record<string, string> = {
  'accent-color': '--ceii-accent',
  'accent-hover': '--ceii-accent-hover',
  'accent-text': '--ceii-accent-text',
  'bg-color': '--ceii-bg',
  'surface-color': '--ceii-surface',
  'text-color': '--ceii-text',
  'muted-color': '--ceii-muted',
  'border-color': '--ceii-border',
  'user-bg': '--ceii-user-bg',
  'user-text': '--ceii-user-text',
  'assistant-bg': '--ceii-assistant-bg',
  radius: '--ceii-radius',
  width: '--ceii-width',
  'max-height': '--ceii-max-height',
  'z-index': '--ceii-z-index',
};

const CONFIG_PROP_TO_ATTR: Record<keyof CeiiWidgetConfig, string | null> = {
  endpoint: 'endpoint',
  title: 'title',
  subtitle: 'subtitle',
  placeholder: 'placeholder',
  welcomeMessage: 'welcome-message',
  sendLabel: 'send-label',
  clearLabel: 'clear-label',
  loadingText: 'loading-text',
  bubbleLabel: 'bubble-label',
  theme: 'theme',
  mode: 'mode',
  position: 'position',
  open: 'open',
  showSources: 'show-sources',
  maxHistory: 'max-history',
  timeout: 'timeout',
  headers: null,
  accentColor: 'accent-color',
  accentHover: 'accent-hover',
  accentText: 'accent-text',
  bgColor: 'bg-color',
  surfaceColor: 'surface-color',
  textColor: 'text-color',
  mutedColor: 'muted-color',
  borderColor: 'border-color',
  userBg: 'user-bg',
  userText: 'user-text',
  assistantBg: 'assistant-bg',
  radius: 'radius',
  width: 'width',
  maxHeight: 'max-height',
  zIndex: 'z-index',
};

const CHAT_ICON_SVG = `
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
  </svg>
`;

const CLOSE_ICON_SVG = `
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
`;

const WIDGET_STYLES = `
  :host {
    --ceii-bg: #ffffff;
    --ceii-surface: #f8fafc;
    --ceii-border: #e2e8f0;
    --ceii-text: #0f172a;
    --ceii-muted: #475569;
    --ceii-accent: #1d4ed8;
    --ceii-accent-hover: #1e40af;
    --ceii-accent-text: #ffffff;
    --ceii-user-bg: var(--ceii-accent);
    --ceii-user-text: var(--ceii-accent-text);
    --ceii-assistant-bg: #f1f5f9;
    --ceii-error-bg: #fef2f2;
    --ceii-error-border: #fecaca;
    --ceii-error-text: #991b1b;
    --ceii-warn-bg: #fffbeb;
    --ceii-warn-border: #fde68a;
    --ceii-warn-text: #92400e;
    --ceii-code-bg: #e2e8f0;
    --ceii-radius: 14px;
    --ceii-z-index: 9999;
    display: block;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: var(--ceii-text);
  }

  :host([theme="dark"]) {
    --ceii-bg: #0f172a;
    --ceii-surface: #1e293b;
    --ceii-border: #334155;
    --ceii-text: #f8fafc;
    --ceii-muted: #94a3b8;
    --ceii-accent: #3b82f6;
    --ceii-accent-hover: #2563eb;
    --ceii-accent-text: #ffffff;
    --ceii-user-bg: var(--ceii-accent);
    --ceii-user-text: var(--ceii-accent-text);
    --ceii-assistant-bg: #1e293b;
    --ceii-error-bg: #450a0a;
    --ceii-error-border: #7f1d1d;
    --ceii-error-text: #fecaca;
    --ceii-warn-bg: #451a03;
    --ceii-warn-border: #78350f;
    --ceii-warn-text: #fde68a;
    --ceii-code-bg: #334155;
  }

  @media (prefers-color-scheme: dark) {
    :host([theme="auto"]),
    :host(:not([theme])) {
      --ceii-bg: #0f172a;
      --ceii-surface: #1e293b;
      --ceii-border: #334155;
      --ceii-text: #f8fafc;
      --ceii-muted: #94a3b8;
      --ceii-accent: #3b82f6;
      --ceii-accent-hover: #2563eb;
      --ceii-accent-text: #ffffff;
      --ceii-user-bg: var(--ceii-accent);
      --ceii-user-text: var(--ceii-accent-text);
      --ceii-assistant-bg: #1e293b;
      --ceii-error-bg: #450a0a;
      --ceii-error-border: #7f1d1d;
      --ceii-error-text: #fecaca;
      --ceii-warn-bg: #451a03;
      --ceii-warn-border: #78350f;
      --ceii-warn-text: #fde68a;
      --ceii-code-bg: #334155;
    }
  }

  * {
    box-sizing: border-box;
  }

  .floating-panel {
    position: fixed;
    bottom: 88px;
    right: 20px;
    width: var(--ceii-width, min(390px, calc(100vw - 32px)));
    z-index: var(--ceii-z-index);
    animation: ceii-pop-in 0.18s ease-out;
  }

  .floating-panel.pos-left {
    right: auto;
    left: 20px;
  }

  @keyframes ceii-pop-in {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .fab {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: var(--ceii-z-index);
    width: 56px;
    height: 56px;
    border-radius: 9999px;
    border: none;
    background: var(--ceii-accent);
    color: var(--ceii-accent-text);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-family: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.22);
    transition: transform 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
  }

  .fab.has-label {
    width: auto;
    padding: 0 18px;
  }

  .fab.pos-left {
    right: auto;
    left: 20px;
  }

  .fab:hover {
    background: var(--ceii-accent-hover);
    transform: translateY(-2px);
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.28);
  }

  .fab:focus-visible {
    outline: 3px solid var(--ceii-accent);
    outline-offset: 3px;
  }

  .card {
    background: var(--ceii-bg);
    border: 1px solid var(--ceii-border);
    border-radius: var(--ceii-radius);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-height: 360px;
    max-height: var(--ceii-max-height, min(560px, calc(100vh - 116px)));
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 16px;
    background: var(--ceii-surface);
    border-bottom: 1px solid var(--ceii-border);
  }

  .header-titles {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .title {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--ceii-text);
  }

  .subtitle {
    margin: 0;
    font-size: 0.76rem;
    color: var(--ceii-muted);
  }

  .clear-btn,
  .close-btn {
    background: transparent;
    border: 1px solid var(--ceii-border);
    color: var(--ceii-muted);
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 0.78rem;
    cursor: pointer;
    line-height: 1.2;
  }

  .clear-btn:hover:not(:disabled),
  .close-btn:hover {
    color: var(--ceii-text);
    border-color: var(--ceii-muted);
  }

  .banner {
    margin: 12px 16px 0;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 0.85rem;
    line-height: 1.4;
  }

  .banner-warn {
    background: var(--ceii-warn-bg);
    border: 1px solid var(--ceii-warn-border);
    color: var(--ceii-warn-text);
  }

  .banner-error {
    background: var(--ceii-error-bg);
    border: 1px solid var(--ceii-error-border);
    color: var(--ceii-error-text);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .retry-btn {
    background: transparent;
    border: 1px solid currentColor;
    color: inherit;
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }

  .messages {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .empty {
    margin: auto;
    text-align: center;
    color: var(--ceii-muted);
    font-size: 0.88rem;
    max-width: 320px;
  }

  .msg {
    max-width: 85%;
    padding: 10px 14px;
    border-radius: 12px;
    font-size: 0.9rem;
    line-height: 1.5;
    word-break: break-word;
  }

  .msg-user {
    align-self: flex-end;
    background: var(--ceii-user-bg);
    color: var(--ceii-user-text);
    border-bottom-right-radius: 4px;
  }

  .msg-assistant {
    align-self: flex-start;
    background: var(--ceii-assistant-bg);
    color: var(--ceii-text);
    border-bottom-left-radius: 4px;
  }

  .msg-assistant p {
    margin: 0 0 8px;
  }

  .msg-assistant p:last-child {
    margin-bottom: 0;
  }

  .msg-assistant ul {
    margin: 6px 0;
    padding-left: 18px;
  }

  .msg-assistant pre {
    background: var(--ceii-code-bg);
    padding: 8px 10px;
    border-radius: 6px;
    overflow-x: auto;
    font-size: 0.82rem;
    margin: 8px 0;
  }

  .msg-assistant code {
    background: var(--ceii-code-bg);
    padding: 1px 4px;
    border-radius: 4px;
    font-size: 0.84em;
  }

  .msg-assistant pre code {
    background: transparent;
    padding: 0;
  }

  .msg-assistant a {
    color: var(--ceii-accent);
    text-decoration: underline;
  }

  .sources {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--ceii-border);
    font-size: 0.78rem;
    color: var(--ceii-muted);
  }

  .sources-title {
    font-weight: 600;
    margin-bottom: 4px;
  }

  .sources ul {
    margin: 0;
    padding-left: 16px;
  }

  .loading {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 10px;
    background: var(--ceii-assistant-bg);
    color: var(--ceii-muted);
    font-size: 0.85rem;
  }

  .composer {
    display: flex;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--ceii-border);
    background: var(--ceii-surface);
  }

  .input {
    flex: 1;
    border: 1px solid var(--ceii-border);
    background: var(--ceii-bg);
    color: var(--ceii-text);
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 0.9rem;
    font-family: inherit;
    outline: none;
  }

  .input:focus {
    border-color: var(--ceii-accent);
  }

  .send-btn,
  .cancel-btn {
    border: none;
    border-radius: 8px;
    padding: 8px 14px;
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }

  .send-btn {
    background: var(--ceii-accent);
    color: var(--ceii-accent-text);
  }

  .send-btn:hover:not(:disabled) {
    background: var(--ceii-accent-hover);
  }

  .send-btn:disabled,
  .input:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .cancel-btn {
    background: var(--ceii-error-bg);
    color: var(--ceii-error-text);
    border: 1px solid var(--ceii-error-border);
  }
`;

export class CeiiAiWidget extends HTMLElement {
  static get observedAttributes(): string[] {
    return [
      'endpoint',
      'title',
      'subtitle',
      'placeholder',
      'welcome-message',
      'send-label',
      'clear-label',
      'loading-text',
      'bubble-label',
      'theme',
      'headers',
      'timeout',
      'mode',
      'position',
      'open',
      'show-sources',
      'max-history',
      ...Object.keys(STYLE_ATTR_TO_CSS_VAR),
    ];
  }

  private shadow: ShadowRoot;
  private client: CeiiAiClient;
  private messages: ChatMessage[] = [];
  private loading = false;
  private errorMessage: string | null = null;
  private lastFailedQuestion: string | null = null;
  private activeController: AbortController | null = null;
  private customHeaders: Record<string, string> = {};

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
    this.shadow.addEventListener('keydown', (event) => {
      if (
        event instanceof KeyboardEvent &&
        event.key === 'Escape' &&
        this.mode === 'floating' &&
        this.open
      ) {
        this.hide();
      }
    });
    this.client = new CeiiAiClient({
      endpoint: this.endpoint,
      headers: this.customHeaders,
      timeoutMs: this.timeout,
    });
  }

  get endpoint(): string {
    return (this.getAttribute('endpoint') ?? '').trim();
  }

  set endpoint(value: string) {
    if (value) this.setAttribute('endpoint', value);
    else this.removeAttribute('endpoint');
  }

  get widgetTitle(): string {
    return this.getAttribute('title')?.trim() || DEFAULT_TITLE;
  }

  set widgetTitle(value: string) {
    this.setAttribute('title', value);
  }

  get subtitle(): string {
    return this.getAttribute('subtitle')?.trim() ?? '';
  }

  set subtitle(value: string) {
    if (value) this.setAttribute('subtitle', value);
    else this.removeAttribute('subtitle');
  }

  get placeholder(): string {
    return this.getAttribute('placeholder')?.trim() || DEFAULT_PLACEHOLDER;
  }

  set placeholder(value: string) {
    this.setAttribute('placeholder', value);
  }

  get welcomeMessage(): string {
    return this.getAttribute('welcome-message')?.trim() || DEFAULT_WELCOME;
  }

  set welcomeMessage(value: string) {
    this.setAttribute('welcome-message', value);
  }

  get sendLabel(): string {
    return this.getAttribute('send-label')?.trim() || DEFAULT_SEND_LABEL;
  }

  set sendLabel(value: string) {
    this.setAttribute('send-label', value);
  }

  get clearLabel(): string {
    return this.getAttribute('clear-label')?.trim() || DEFAULT_CLEAR_LABEL;
  }

  set clearLabel(value: string) {
    this.setAttribute('clear-label', value);
  }

  get loadingText(): string {
    return this.getAttribute('loading-text')?.trim() || DEFAULT_LOADING_TEXT;
  }

  set loadingText(value: string) {
    this.setAttribute('loading-text', value);
  }

  get bubbleLabel(): string {
    return this.getAttribute('bubble-label')?.trim() ?? '';
  }

  set bubbleLabel(value: string) {
    if (value) this.setAttribute('bubble-label', value);
    else this.removeAttribute('bubble-label');
  }

  get theme(): WidgetTheme {
    const val = this.getAttribute('theme');
    if (val === 'light' || val === 'dark' || val === 'auto') return val;
    return 'auto';
  }

  set theme(value: WidgetTheme) {
    this.setAttribute('theme', value);
  }

  get mode(): WidgetMode {
    return this.getAttribute('mode') === 'inline' ? 'inline' : 'floating';
  }

  set mode(value: WidgetMode) {
    this.setAttribute('mode', value);
  }

  get position(): WidgetPosition {
    return this.getAttribute('position') === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  }

  set position(value: WidgetPosition) {
    this.setAttribute('position', value);
  }

  get open(): boolean {
    return this.hasAttribute('open');
  }

  set open(value: boolean) {
    if (value) this.setAttribute('open', '');
    else this.removeAttribute('open');
  }

  get showSources(): boolean {
    return this.getAttribute('show-sources') !== 'false';
  }

  set showSources(value: boolean) {
    this.setAttribute('show-sources', value ? 'true' : 'false');
  }

  get maxHistory(): number | undefined {
    const raw = Number(this.getAttribute('max-history'));
    return Number.isInteger(raw) && raw >= 0 ? raw : undefined;
  }

  set maxHistory(value: number | undefined) {
    if (value === undefined) this.removeAttribute('max-history');
    else this.setAttribute('max-history', String(value));
  }

  get headers(): Record<string, string> {
    return { ...this.customHeaders };
  }

  set headers(value: Record<string, string>) {
    this.customHeaders = { ...value };
    this.client.setHeaders(this.customHeaders);
  }

  get timeout(): number {
    const raw = Number(this.getAttribute('timeout'));
    return Number.isFinite(raw) && raw > 0 ? raw : 30_000;
  }

  set timeout(value: number) {
    this.setAttribute('timeout', String(value));
  }

  /**
   * Aplica múltiples opciones de configuración en una sola llamada desde JS/TS.
   */
  configure(config: CeiiWidgetConfig): void {
    for (const [key, value] of Object.entries(config) as Array<
      [keyof CeiiWidgetConfig, CeiiWidgetConfig[keyof CeiiWidgetConfig]]
    >) {
      if (value === undefined) continue;
      if (key === 'headers' && typeof value === 'object') {
        this.headers = value as Record<string, string>;
        continue;
      }
      const attr = CONFIG_PROP_TO_ATTR[key];
      if (!attr) continue;
      if (key === 'open') {
        this.open = Boolean(value);
      } else if (typeof value === 'boolean') {
        this.setAttribute(attr, value ? 'true' : 'false');
      } else {
        this.setAttribute(attr, String(value));
      }
    }
  }

  connectedCallback(): void {
    this.syncClientConfig();
    this.syncStyleVars();
    this.render();
  }

  disconnectedCallback(): void {
    this.cancelPendingRequest();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue === newValue) return;
    if (name === 'headers') {
      this.parseHeadersAttribute(newValue);
    }
    if (name in STYLE_ATTR_TO_CSS_VAR) {
      this.syncStyleVars();
    }
    this.syncClientConfig();
    if (this.isConnected) {
      this.render();
    }
  }

  show(): void {
    this.open = true;
    const input = this.shadow.querySelector<HTMLInputElement>('input.input');
    input?.focus();
  }

  hide(): void {
    this.open = false;
  }

  toggle(): void {
    if (this.open) this.hide();
    else this.show();
  }

  clearHistory(): void {
    this.messages = [];
    this.errorMessage = null;
    this.lastFailedQuestion = null;
    this.render();
  }

  cancelPendingRequest(): void {
    if (this.activeController) {
      this.activeController.abort();
      this.activeController = null;
    }
  }

  async ask(question: string): Promise<void> {
    const trimmed = question.trim();
    if (!trimmed || this.loading) return;

    if (this.mode === 'floating' && !this.open) {
      this.open = true;
    }

    if (!this.endpoint) {
      this.errorMessage =
        'Configuración pendiente: define el atributo endpoint para consultar al asistente.';
      this.render();
      return;
    }

    const allHistory: HistoryItem[] = this.messages.map(({ role, content }) => ({
      role,
      content,
    }));
    const limit = this.maxHistory;
    const historySnapshot =
      limit !== undefined ? (limit === 0 ? [] : allHistory.slice(-limit)) : allHistory;

    if (this.lastFailedQuestion !== trimmed) {
      this.messages.push({ role: 'user', content: trimmed });
    }

    this.loading = true;
    this.errorMessage = null;
    this.lastFailedQuestion = null;
    this.render();

    const controller = new AbortController();
    this.activeController = controller;

    try {
      const response = await this.client.ask(
        { question: trimmed, history: historySnapshot },
        { signal: controller.signal, timeoutMs: this.timeout }
      );

      this.messages.push({
        role: 'assistant',
        content: response.answer,
        ...(response.sources ? { sources: response.sources } : {}),
        ...(response.model ? { model: response.model } : {}),
      });
    } catch (error) {
      this.lastFailedQuestion = trimmed;
      if (error instanceof CeiiAiClientError) {
        this.errorMessage = error.message;
      } else {
        this.errorMessage = 'Ocurrió un error inesperado al consultar el asistente.';
      }
    } finally {
      if (this.activeController === controller) {
        this.activeController = null;
      }
      this.loading = false;
      this.render();
    }
  }

  private parseHeadersAttribute(raw: string | null): void {
    if (!raw) {
      this.customHeaders = {};
      return;
    }
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string') clean[k] = v;
        }
        this.customHeaders = clean;
      }
    } catch {
      this.customHeaders = {};
    }
  }

  private syncClientConfig(): void {
    this.client = new CeiiAiClient({
      endpoint: this.endpoint,
      headers: this.customHeaders,
      timeoutMs: this.timeout,
    });
  }

  private syncStyleVars(): void {
    for (const [attr, cssVar] of Object.entries(STYLE_ATTR_TO_CSS_VAR)) {
      const val = this.getAttribute(attr)?.trim();
      if (val) {
        this.style.setProperty(cssVar, val);
      } else {
        this.style.removeProperty(cssVar);
      }
    }

    const accent = this.getAttribute('accent-color')?.trim();
    if (accent && !this.getAttribute('accent-hover')?.trim()) {
      this.style.setProperty('--ceii-accent-hover', accent);
    }
  }

  private renderSourcesHtml(sources: SourceRef[] | undefined): string {
    if (!this.showSources || !sources || sources.length === 0) return '';
    const items = sources
      .map((src) => {
        const label = escapeHtml(src.title || src.path);
        const path = escapeHtml(src.path);
        const safeUrl = src.url ? sanitizeUrl(src.url) : null;
        if (safeUrl) {
          return `<li><a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${label}</a> <span>(${path})</span></li>`;
        }
        return `<li><strong>${label}</strong> <span>(${path})</span></li>`;
      })
      .join('');

    return `
      <div class="sources" aria-label="Fuentes citadas">
        <div class="sources-title">Fuentes citadas:</div>
        <ul>${items}</ul>
      </div>
    `;
  }

  private renderMessagesHtml(): string {
    if (this.messages.length === 0 && !this.loading) {
      return `<div class="empty">${escapeHtml(this.welcomeMessage)}</div>`;
    }

    const items = this.messages
      .map((msg) => {
        if (msg.role === 'user') {
          return `<div class="msg msg-user">${escapeHtml(msg.content)}</div>`;
        }
        const safeBody = renderSafeMarkdown(msg.content);
        const sourcesHtml = this.renderSourcesHtml(msg.sources);
        return `<div class="msg msg-assistant">${safeBody}${sourcesHtml}</div>`;
      })
      .join('');

    const loadingHtml = this.loading
      ? `<div class="loading" role="status" aria-live="polite">${escapeHtml(this.loadingText)}</div>`
      : '';

    return items + loadingHtml;
  }

  private renderCardHtml(isFloating: boolean): string {
    const hasEndpoint = Boolean(this.endpoint);
    const configBanner = !hasEndpoint
      ? `<div class="banner banner-warn" role="alert">
          Configuración pendiente: asigna el atributo <code>endpoint</code> (ej. <code>endpoint="https://api.tu-backend.com/ask"</code>) para conectar el minibackend.
        </div>`
      : '';

    const errorBanner = this.errorMessage
      ? `<div class="banner banner-error" role="alert">
          <span>${escapeHtml(this.errorMessage)}</span>
          ${
            this.lastFailedQuestion
              ? `<button type="button" class="retry-btn" data-action="retry">Reintentar</button>`
              : ''
          }
        </div>`
      : '';

    const subtitleHtml = this.subtitle
      ? `<p class="subtitle">${escapeHtml(this.subtitle)}</p>`
      : '';

    return `
      <section class="card" aria-label="${escapeHtml(this.widgetTitle)}">
        <header class="header">
          <div class="header-titles">
            <h2 class="title">${escapeHtml(this.widgetTitle)}</h2>
            ${subtitleHtml}
          </div>
          <div class="header-actions">
            <button type="button" class="clear-btn" data-action="clear" ${
              this.messages.length === 0 && !this.errorMessage ? 'disabled' : ''
            }>${escapeHtml(this.clearLabel)}</button>
            ${
              isFloating
                ? `<button type="button" class="close-btn" data-action="close" aria-label="Cerrar asistente">✕</button>`
                : ''
            }
          </div>
        </header>
        ${configBanner}
        ${errorBanner}
        <div class="messages" part="messages">
          ${this.renderMessagesHtml()}
        </div>
        <form class="composer" part="composer">
          <input
            class="input"
            type="text"
            name="question"
            placeholder="${escapeHtml(this.placeholder)}"
            aria-label="Pregunta para el asistente"
            ${!hasEndpoint || this.loading ? 'disabled' : ''}
            autocomplete="off"
          />
          ${
            this.loading
              ? `<button type="button" class="cancel-btn" data-action="cancel">Cancelar</button>`
              : `<button type="submit" class="send-btn" ${!hasEndpoint ? 'disabled' : ''}>${escapeHtml(this.sendLabel)}</button>`
          }
        </form>
      </section>
    `;
  }

  private render(): void {
    const isFloating = this.mode === 'floating';
    const posClass = this.position === 'bottom-left' ? 'pos-left' : '';
    const hasBubbleLabel = !this.open && Boolean(this.bubbleLabel);

    const panelHtml = isFloating
      ? this.open
        ? `<div class="floating-panel ${posClass}">${this.renderCardHtml(true)}</div>`
        : ''
      : this.renderCardHtml(false);

    const fabHtml = isFloating
      ? `<button
          type="button"
          class="fab ${posClass} ${hasBubbleLabel ? 'has-label' : ''}"
          data-action="toggle"
          aria-label="${this.open ? 'Cerrar asistente' : escapeHtml(this.bubbleLabel || 'Abrir asistente')}"
          aria-expanded="${this.open ? 'true' : 'false'}"
        >
          ${this.open ? CLOSE_ICON_SVG : CHAT_ICON_SVG}
          ${hasBubbleLabel ? `<span>${escapeHtml(this.bubbleLabel)}</span>` : ''}
        </button>`
      : '';

    this.shadow.innerHTML = `
      <style>${WIDGET_STYLES}</style>
      ${panelHtml}
      ${fabHtml}
    `;

    this.bindEvents();
    const msgContainer = this.shadow.querySelector('.messages');
    if (msgContainer) {
      msgContainer.scrollTop = msgContainer.scrollHeight;
    }
  }

  private bindEvents(): void {
    const form = this.shadow.querySelector<HTMLFormElement>('form.composer');
    const input = this.shadow.querySelector<HTMLInputElement>('input.input');
    const clearBtn = this.shadow.querySelector<HTMLButtonElement>('[data-action="clear"]');
    const cancelBtn = this.shadow.querySelector<HTMLButtonElement>('[data-action="cancel"]');
    const retryBtn = this.shadow.querySelector<HTMLButtonElement>('[data-action="retry"]');
    const toggleBtn = this.shadow.querySelector<HTMLButtonElement>('[data-action="toggle"]');
    const closeBtn = this.shadow.querySelector<HTMLButtonElement>('[data-action="close"]');

    toggleBtn?.addEventListener('click', () => {
      this.toggle();
    });

    closeBtn?.addEventListener('click', () => {
      this.hide();
    });

    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = input?.value ?? '';
      if (!value.trim()) return;
      if (input) input.value = '';
      void this.ask(value);
    });

    clearBtn?.addEventListener('click', () => {
      this.clearHistory();
    });

    cancelBtn?.addEventListener('click', () => {
      this.cancelPendingRequest();
    });

    retryBtn?.addEventListener('click', () => {
      if (this.lastFailedQuestion) {
        void this.ask(this.lastFailedQuestion);
      }
    });
  }
}

export function registerCeiiAiWidget(tagName = 'ceii-ai-widget'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, CeiiAiWidget);
  }
}

registerCeiiAiWidget();

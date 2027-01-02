import { CeiiAiClient, CeiiApiError } from "./client.js";
import { escapeHtml, renderSafeMarkdown, sanitizeSourcePath } from "./sanitize.js";
import type { AskResponse, ChatMessage, SourceRef } from "./types.js";

export type WidgetTheme = "light" | "dark" | "auto";

interface WidgetEntry {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: SourceRef[];
  model?: string;
}

const DEFAULT_TITLE = "Asistente CEII-UNET";
const DEFAULT_PLACEHOLDER = "Pregunta sobre materias, pensum o apuntes...";
const DEFAULT_MAX_HISTORY = 10;

const WIDGET_STYLES = `
:host {
  --ceii-bg: #ffffff;
  --ceii-surface: #f8fafc;
  --ceii-border: #e2e8f0;
  --ceii-text: #0f172a;
  --ceii-muted: #64748b;
  --ceii-accent: #1d4ed8;
  --ceii-accent-hover: #1e40af;
  --ceii-accent-text: #ffffff;
  --ceii-user-bg: #1d4ed8;
  --ceii-user-text: #ffffff;
  --ceii-assistant-bg: #f1f5f9;
  --ceii-assistant-text: #0f172a;
  --ceii-error-bg: #fef2f2;
  --ceii-error-border: #fecaca;
  --ceii-error-text: #991b1b;
  --ceii-warn-bg: #fffbeb;
  --ceii-warn-border: #fde68a;
  --ceii-warn-text: #92400e;
  --ceii-code-bg: #e2e8f0;
  --ceii-radius: 12px;
  display: block;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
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
  --ceii-user-bg: #2563eb;
  --ceii-user-text: #ffffff;
  --ceii-assistant-bg: #1e293b;
  --ceii-assistant-text: #f1f5f9;
  --ceii-error-bg: #450a0a;
  --ceii-error-border: #7f1d1d;
  --ceii-error-text: #fecaca;
  --ceii-warn-bg: #451a03;
  --ceii-warn-border: #78350f;
  --ceii-warn-text: #fde68a;
  --ceii-code-bg: #334155;
}

@media (prefers-color-scheme: dark) {
  :host(:not([theme="light"])) {
    --ceii-bg: #0f172a;
    --ceii-surface: #1e293b;
    --ceii-border: #334155;
    --ceii-text: #f8fafc;
    --ceii-muted: #94a3b8;
    --ceii-accent: #3b82f6;
    --ceii-accent-hover: #2563eb;
    --ceii-accent-text: #ffffff;
    --ceii-user-bg: #2563eb;
    --ceii-user-text: #ffffff;
    --ceii-assistant-bg: #1e293b;
    --ceii-assistant-text: #f1f5f9;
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

.widget {
  display: flex;
  flex-direction: column;
  background: var(--ceii-bg);
  border: 1px solid var(--ceii-border);
  border-radius: var(--ceii-radius);
  overflow: hidden;
  min-height: 380px;
  max-height: 640px;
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

.title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--ceii-text);
}

.clear-btn {
  background: transparent;
  border: 1px solid var(--ceii-border);
  color: var(--ceii-muted);
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 0.75rem;
  cursor: pointer;
}

.clear-btn:hover:not(:disabled) {
  color: var(--ceii-text);
  border-color: var(--ceii-muted);
}

.clear-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--ceii-error-bg);
  border: 1px solid var(--ceii-error-border);
  color: var(--ceii-error-text);
}

.retry-btn {
  flex-shrink: 0;
  background: transparent;
  border: 1px solid currentColor;
  color: inherit;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.empty-state {
  margin: auto 0;
  text-align: center;
  color: var(--ceii-muted);
  font-size: 0.9rem;
  padding: 20px 12px;
}

.message {
  max-width: 88%;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 0.9rem;
  line-height: 1.5;
  word-wrap: break-word;
}

.message-user {
  align-self: flex-end;
  background: var(--ceii-user-bg);
  color: var(--ceii-user-text);
  border-bottom-right-radius: 2px;
}

.message-assistant {
  align-self: flex-start;
  background: var(--ceii-assistant-bg);
  color: var(--ceii-assistant-text);
  border-bottom-left-radius: 2px;
}

.message-content p {
  margin: 0 0 8px;
}

.message-content p:last-child {
  margin-bottom: 0;
}

.message-content ul,
.message-content ol {
  margin: 6px 0;
  padding-left: 20px;
}

.message-content code {
  background: var(--ceii-code-bg);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 0.84em;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.message-content pre {
  background: var(--ceii-code-bg);
  padding: 10px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 8px 0;
}

.message-content pre code {
  background: transparent;
  padding: 0;
}

.message-content a {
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

.sources-list {
  margin: 0;
  padding-left: 16px;
}

.sources-list li {
  margin: 2px 0;
}

.source-path {
  opacity: 0.85;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.9em;
}

.loading {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--ceii-assistant-bg);
  color: var(--ceii-muted);
  font-size: 0.85rem;
}

.cancel-btn {
  background: transparent;
  border: 1px solid var(--ceii-border);
  color: var(--ceii-text);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 0.75rem;
  cursor: pointer;
}

.form {
  display: flex;
  gap: 8px;
  padding: 12px 16px;
  background: var(--ceii-surface);
  border-top: 1px solid var(--ceii-border);
}

.input {
  flex: 1;
  min-width: 0;
  padding: 9px 12px;
  border: 1px solid var(--ceii-border);
  border-radius: 8px;
  background: var(--ceii-bg);
  color: var(--ceii-text);
  font-size: 0.9rem;
  font-family: inherit;
}

.input:focus {
  outline: 2px solid var(--ceii-accent);
  outline-offset: 1px;
}

.input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.submit-btn {
  padding: 9px 16px;
  border: none;
  border-radius: 8px;
  background: var(--ceii-accent);
  color: var(--ceii-accent-text);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
}

.submit-btn:hover:not(:disabled) {
  background: var(--ceii-accent-hover);
}

.submit-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
`;

/**
 * Framework-agnostic Web Component `<ceii-ai-widget>` using Shadow DOM.
 */
export class CeiiAiWidget extends HTMLElement {
  static get observedAttributes(): string[] {
    return ["endpoint", "title", "placeholder", "theme", "headers", "max-history"];
  }

  private shadow: ShadowRoot;
  private client: CeiiAiClient;
  private entries: WidgetEntry[] = [];
  private nextId = 1;
  private isLoading = false;
  private errorMessage: string | null = null;
  private lastFailedQuestion: string | null = null;
  private activeAbortController: AbortController | null = null;
  private customHeaders: Record<string, string> = {};

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
    this.client = new CeiiAiClient({ endpoint: "" });
  }

  get endpoint(): string {
    return this.getAttribute("endpoint") ?? "";
  }

  set endpoint(value: string) {
    if (value) {
      this.setAttribute("endpoint", value);
    } else {
      this.removeAttribute("endpoint");
    }
  }

  get widgetTitle(): string {
    return this.getAttribute("title") ?? DEFAULT_TITLE;
  }

  set widgetTitle(value: string) {
    this.setAttribute("title", value);
  }

  get placeholder(): string {
    return this.getAttribute("placeholder") ?? DEFAULT_PLACEHOLDER;
  }

  set placeholder(value: string) {
    this.setAttribute("placeholder", value);
  }

  get theme(): WidgetTheme {
    const val = this.getAttribute("theme");
    if (val === "light" || val === "dark" || val === "auto") {
      return val;
    }
    return "auto";
  }

  set theme(value: WidgetTheme) {
    this.setAttribute("theme", value);
  }

  get headers(): Record<string, string> {
    return { ...this.customHeaders };
  }

  set headers(value: Record<string, string>) {
    this.customHeaders = { ...(value ?? {}) };
    this.client.setHeaders(this.customHeaders);
  }

  get maxHistory(): number {
    const raw = Number(this.getAttribute("max-history"));
    return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : DEFAULT_MAX_HISTORY;
  }

  set maxHistory(value: number) {
    this.setAttribute("max-history", String(value));
  }

  connectedCallback(): void {
    this.syncClientConfig();
    this.render();
  }

  disconnectedCallback(): void {
    this.cancelRequest();
  }

  attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    if (oldValue === newValue) return;
    this.syncClientConfig();
    if (name !== "theme") {
      this.render();
    }
  }

  /** Clears conversation history and any active error state. */
  clearHistory(): void {
    this.cancelRequest();
    this.entries = [];
    this.errorMessage = null;
    this.lastFailedQuestion = null;
    this.render();
  }

  /** Cancels any in-flight HTTP request. */
  cancelRequest(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
  }

  /** Programmatically sends a question to the configured minibackend. */
  async ask(questionText: string): Promise<AskResponse | null> {
    const trimmed = questionText.trim();
    if (!trimmed || this.isLoading) {
      return null;
    }

    if (!this.endpoint.trim()) {
      this.errorMessage =
        "Falta configurar el atributo endpoint para conectar con el minibackend.";
      this.render();
      return null;
    }

    const history = this.buildHistoryPayload();
    this.entries.push({
      id: this.nextId++,
      role: "user",
      content: trimmed
    });

    this.errorMessage = null;
    this.lastFailedQuestion = null;
    this.isLoading = true;
    this.activeAbortController = new AbortController();
    this.render();

    try {
      const response = await this.client.ask(
        { question: trimmed, history },
        { signal: this.activeAbortController.signal }
      );

      this.entries.push({
        id: this.nextId++,
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        model: response.model
      });

      this.dispatchEvent(
        new CustomEvent<AskResponse>("ceii-response", {
          detail: response,
          bubbles: true,
          composed: true
        })
      );

      return response;
    } catch (error) {
      const apiError =
        error instanceof CeiiApiError
          ? error
          : new CeiiApiError(
              "Ocurrió un error inesperado al consultar el asistente.",
              "INTERNAL_ERROR"
            );

      this.errorMessage = apiError.message;
      this.lastFailedQuestion = trimmed;

      this.dispatchEvent(
        new CustomEvent<CeiiApiError>("ceii-error", {
          detail: apiError,
          bubbles: true,
          composed: true
        })
      );

      return null;
    } finally {
      this.isLoading = false;
      this.activeAbortController = null;
      this.render();
    }
  }

  private syncClientConfig(): void {
    this.client.setEndpoint(this.endpoint);
    const headersAttr = this.getAttribute("headers");
    if (headersAttr) {
      try {
        const parsed = JSON.parse(headersAttr) as unknown;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          this.customHeaders = Object.fromEntries(
            Object.entries(parsed).map(([k, v]) => [k, String(v)])
          );
        }
      } catch {
        // Ignore malformed JSON in headers attribute
      }
    }
    this.client.setHeaders(this.customHeaders);
  }

  private buildHistoryPayload(): ChatMessage[] {
    if (this.maxHistory <= 0) return [];
    return this.entries
      .slice(-this.maxHistory)
      .map((entry) => ({ role: entry.role, content: entry.content }));
  }

  private renderSources(sources?: SourceRef[]): string {
    if (!sources || sources.length === 0) return "";
    const items = sources
      .map((src) => {
        const safeTitle = escapeHtml(src.title || "Fuente");
        const safePath = sanitizeSourcePath(src.path || "");
        return `<li><strong>${safeTitle}</strong>${
          safePath ? ` <span class="source-path">(${safePath})</span>` : ""
        }</li>`;
      })
      .join("");

    return `
      <div class="sources" part="sources">
        <div class="sources-title">Fuentes consultadas:</div>
        <ul class="sources-list">${items}</ul>
      </div>
    `;
  }

  private renderMessages(): string {
    if (this.entries.length === 0 && !this.isLoading) {
      return `<div class="empty-state">Haz una pregunta sobre el pensum, materias o apuntes del CEII-UNET.</div>`;
    }

    const items = this.entries
      .map((entry) => {
        if (entry.role === "user") {
          return `<div class="message message-user" data-role="user">${escapeHtml(
            entry.content
          )}</div>`;
        }
        return `
          <div class="message message-assistant" data-role="assistant">
            <div class="message-content">${renderSafeMarkdown(entry.content)}</div>
            ${this.renderSources(entry.sources)}
          </div>
        `;
      })
      .join("");

    const loadingHtml = this.isLoading
      ? `<div class="loading" role="status" aria-live="polite">
           <span>Consultando al asistente...</span>
           <button type="button" class="cancel-btn" data-action="cancel">Cancelar</button>
         </div>`
      : "";

    return `${items}${loadingHtml}`;
  }

  private render(): void {
    const hasEndpoint = this.endpoint.trim().length > 0;
    const configBanner = !hasEndpoint
      ? `<div class="banner banner-warn" role="alert">
           <strong>Configuración pendiente:</strong> Define el atributo <code>endpoint</code> con la URL de tu minibackend (ej. <code>endpoint="https://api.tu-backend.com/ask"</code>).
         </div>`
      : "";

    const errorBanner = this.errorMessage
      ? `<div class="banner banner-error" role="alert">
           <span>${escapeHtml(this.errorMessage)}</span>
           ${
             this.lastFailedQuestion
               ? `<button type="button" class="retry-btn" data-action="retry">Reintentar</button>`
               : ""
           }
         </div>`
      : "";

    this.shadow.innerHTML = `
      <style>${WIDGET_STYLES}</style>
      <section class="widget" part="container">
        <header class="header" part="header">
          <h2 class="title">${escapeHtml(this.widgetTitle)}</h2>
          <button
            type="button"
            class="clear-btn"
            data-action="clear"
            ${this.entries.length === 0 && !this.errorMessage ? "disabled" : ""}
          >Limpiar</button>
        </header>
        ${configBanner}
        ${errorBanner}
        <div class="messages" part="messages">
          ${this.renderMessages()}
        </div>
        <form class="form" part="form">
          <input
            type="text"
            class="input"
            name="question"
            placeholder="${escapeHtml(this.placeholder)}"
            maxlength="2000"
            autocomplete="off"
            ${!hasEndpoint || this.isLoading ? "disabled" : ""}
          />
          <button
            type="submit"
            class="submit-btn"
            ${!hasEndpoint || this.isLoading ? "disabled" : ""}
          >${this.isLoading ? "Enviando..." : "Enviar"}</button>
        </form>
      </section>
    `;

    this.bindEvents();
    this.scrollToBottom();
  }

  private bindEvents(): void {
    const form = this.shadow.querySelector<HTMLFormElement>("form.form");
    const input = this.shadow.querySelector<HTMLInputElement>("input.input");

    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!input) return;
      const value = input.value;
      if (!value.trim()) return;
      input.value = "";
      void this.ask(value);
    });

    this.shadow
      .querySelector<HTMLButtonElement>('[data-action="clear"]')
      ?.addEventListener("click", () => this.clearHistory());

    this.shadow
      .querySelector<HTMLButtonElement>('[data-action="cancel"]')
      ?.addEventListener("click", () => this.cancelRequest());

    this.shadow
      .querySelector<HTMLButtonElement>('[data-action="retry"]')
      ?.addEventListener("click", () => {
        if (this.lastFailedQuestion) {
          const question = this.lastFailedQuestion;
          this.lastFailedQuestion = null;
          void this.ask(question);
        }
      });
  }

  private scrollToBottom(): void {
    const container = this.shadow.querySelector<HTMLElement>(".messages");
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }
}

/**
 * Registers `<ceii-ai-widget>` (or a custom tag name) in `customElements` if not already defined.
 */
export function registerCeiiAiWidget(tagName = "ceii-ai-widget"): void {
  if (typeof customElements !== "undefined" && !customElements.get(tagName)) {
    customElements.define(tagName, CeiiAiWidget);
  }
}

registerCeiiAiWidget();

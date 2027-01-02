import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/index.js";
import type { CeiiAiWidget } from "../src/widget.js";

describe("<ceii-ai-widget>", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is registered in customElements", () => {
    expect(customElements.get("ceii-ai-widget")).toBeDefined();
  });

  it("shows pending configuration banner and disables input when endpoint is missing", () => {
    const widget = document.createElement("ceii-ai-widget") as CeiiAiWidget;
    document.body.appendChild(widget);

    const shadow = widget.shadowRoot!;
    expect(shadow.querySelector(".banner-warn")?.textContent).toContain(
      "Configuración pendiente"
    );
    expect(shadow.querySelector<HTMLInputElement>("input.input")?.disabled).toBe(true);
    expect(shadow.querySelector<HTMLButtonElement>("button.submit-btn")?.disabled).toBe(
      true
    );
  });

  it("submits a question, renders sanitized Markdown response and cited sources", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          answer: "**Unidad 1**: Álgebra <script>alert(1)</script>",
          sources: [
            { title: "Matemática I", path: "Semestre I/Matemática I/Matemática I.md" }
          ]
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const widget = document.createElement("ceii-ai-widget") as CeiiAiWidget;
    widget.setAttribute("endpoint", "https://api.example.com/ask");
    document.body.appendChild(widget);

    const input = widget.shadowRoot!.querySelector<HTMLInputElement>("input.input")!;
    const form = widget.shadowRoot!.querySelector<HTMLFormElement>("form.form")!;

    input.value = "¿Qué veo en Matemática 1?";
    form.dispatchEvent(new Event("submit", { cancelable: true }));

    await vi.waitFor(() => {
      const assistant = widget.shadowRoot!.querySelector('[data-role="assistant"]');
      expect(assistant).not.toBeNull();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const assistantHtml =
      widget.shadowRoot!.querySelector('[data-role="assistant"]')?.innerHTML ?? "";
    expect(assistantHtml).toContain("<strong>Unidad 1</strong>");
    expect(assistantHtml).not.toContain("<script>");
    expect(assistantHtml).toContain("Fuentes consultadas:");
    expect(assistantHtml).toContain("Matemática I");
    expect(assistantHtml).toContain("Semestre I/Matemática I/Matemática I.md");
  });

  it("shows Spanish error banner and retries when clicking Reintentar", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new TypeError("Network error"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ answer: "Respuesta recuperada." }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        })
      );

    const widget = document.createElement("ceii-ai-widget") as CeiiAiWidget;
    widget.setAttribute("endpoint", "https://api.example.com/ask");
    document.body.appendChild(widget);

    await widget.ask("Hola");

    const retryBtn = widget.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-action="retry"]'
    );
    expect(retryBtn).not.toBeNull();
    expect(widget.shadowRoot!.querySelector(".banner-error")?.textContent).toContain(
      "No se pudo conectar"
    );

    retryBtn!.click();

    await vi.waitFor(() => {
      const assistant = widget.shadowRoot!.querySelector('[data-role="assistant"]');
      expect(assistant?.textContent).toContain("Respuesta recuperada.");
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

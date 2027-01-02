import { describe, expect, it, vi } from "vitest";
import { CeiiAiClient, CeiiApiError } from "../src/client.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

describe("CeiiAiClient", () => {
  it("throws MISSING_ENDPOINT when endpoint is empty", async () => {
    const client = new CeiiAiClient({ endpoint: "  " });
    await expect(client.ask({ question: "Hola" })).rejects.toMatchObject({
      name: "CeiiApiError",
      code: "MISSING_ENDPOINT",
      retryable: false
    });
  });

  it("throws INVALID_REQUEST when question is blank", async () => {
    const client = new CeiiAiClient({ endpoint: "https://api.example.com/ask" });
    await expect(client.ask({ question: "   " })).rejects.toMatchObject({
      code: "INVALID_REQUEST",
      retryable: false
    });
  });

  it("sends POST JSON with history and custom headers and returns AskResponse", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        answer: "En Matemática I ves límites y derivadas.",
        sources: [{ title: "Matemática I", path: "Semestre I/Matemática I.md" }],
        model: "google/gemini-2.0-flash-001"
      })
    );

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      headers: { Authorization: "Bearer secret-token" },
      fetchFn: fetchMock
    });

    const result = await client.ask({
      question: "¿Qué veo en Matemática 1?",
      history: [{ role: "user", content: "Hola" }]
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.example.com/ask");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      "Content-Type": "application/json",
      Authorization: "Bearer secret-token"
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      question: "¿Qué veo en Matemática 1?",
      history: [{ role: "user", content: "Hola" }]
    });
    expect(result.answer).toContain("Matemática I");
    expect(result.sources).toHaveLength(1);
  });

  it("parses standard ApiErrorResponse on HTTP >= 400", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse(
        {
          error: {
            code: "RATE_LIMIT",
            message: "Demasiadas consultas seguidas. Intenta de nuevo."
          }
        },
        429
      )
    );

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      fetchFn: fetchMock
    });

    await expect(client.ask({ question: "Hola" })).rejects.toMatchObject({
      code: "RATE_LIMIT",
      status: 429,
      message: "Demasiadas consultas seguidas. Intenta de nuevo.",
      retryable: true
    });
  });

  it("falls back to readable Spanish message on non-JSON HTTP error", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("Bad Gateway", { status: 502 }));

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      fetchFn: fetchMock
    });

    await expect(client.ask({ question: "Hola" })).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: 502,
      retryable: true
    });
  });

  it("wraps network/CORS TypeError into NETWORK_ERROR", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      fetchFn: fetchMock
    });

    await expect(client.ask({ question: "Hola" })).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      retryable: true
    });
  });

  it("aborts and throws TIMEOUT when timeoutMs expires", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementationOnce((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    });

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      timeoutMs: 20,
      fetchFn: fetchMock
    });

    await expect(client.ask({ question: "Hola" })).rejects.toMatchObject({
      code: "TIMEOUT",
      retryable: true
    });
  });

  it("aborts and throws ABORTED when external signal aborts", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn<typeof fetch>().mockImplementationOnce((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    });

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      timeoutMs: 5000,
      fetchFn: fetchMock
    });

    const promise = client.ask({ question: "Hola" }, { signal: controller.signal });
    controller.abort();

    try {
      await promise;
      expect.fail("Expected CeiiApiError");
    } catch (err) {
      expect(err).toBeInstanceOf(CeiiApiError);
      expect((err as CeiiApiError).code).toBe("ABORTED");
    }
  });

  it("derives /health from /ask endpoint", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ status: "ok", vault_notes: 515 }));

    const client = new CeiiAiClient({
      endpoint: "https://api.example.com/ask",
      fetchFn: fetchMock
    });

    const health = await client.health();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.example.com/health");
    expect(health).toEqual({ status: "ok", vault_notes: 515 });
  });
});

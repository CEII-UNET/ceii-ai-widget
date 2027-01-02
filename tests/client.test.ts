import { describe, expect, it, vi } from 'vitest';
import { CeiiAiClient, CeiiAiClientError } from '../src/client';

describe('CeiiAiClient', () => {
  it('throws MISSING_ENDPOINT when endpoint is empty', async () => {
    const client = new CeiiAiClient({ endpoint: '' });
    await expect(client.ask({ question: 'Hola' })).rejects.toMatchObject({
      name: 'CeiiAiClientError',
      code: 'MISSING_ENDPOINT',
    });
  });

  it('sends POST JSON with question and history and parses response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          answer: 'Matemática 1 cubre límites y derivadas.',
          sources: [{ title: 'Matemática 1', path: 'pensum/mat1.md' }],
          model: 'openrouter/free',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const client = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      headers: { 'X-Client': 'web' },
      fetchImpl: fetchMock,
    });

    const res = await client.ask({
      question: '¿Qué contenido veo en Matemática 1?',
      history: [{ role: 'user', content: 'Hola' }],
    });

    expect(res).toEqual({
      answer: 'Matemática 1 cubre límites y derivadas.',
      sources: [{ title: 'Matemática 1', path: 'pensum/mat1.md' }],
      model: 'openrouter/free',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.ceii.test/ask');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Client': 'web',
    });
    expect(JSON.parse(String(init.body))).toEqual({
      question: '¿Qué contenido veo en Matemática 1?',
      history: [{ role: 'user', content: 'Hola' }],
    });
  });

  it('handles HTTP >= 400 errors with backend message', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const client = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      fetchImpl: fetchMock,
    });

    await expect(client.ask({ question: 'Hola' })).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 429,
      details: 'Rate limit exceeded',
    });
  });

  it('handles network / CORS errors as NETWORK_ERROR', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const client = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      fetchImpl: fetchMock,
    });

    await expect(client.ask({ question: 'Hola' })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('aborts request on timeout', async () => {
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted', 'AbortError'));
          });
        })
    );

    const client = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      timeoutMs: 25,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await expect(client.ask({ question: 'Hola' })).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
  });

  it('aborts request when external AbortSignal aborts', async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        })
    );

    const client = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const promise = client.ask({ question: 'Hola' }, { signal: controller.signal });
    controller.abort();

    await expect(promise).rejects.toBeInstanceOf(CeiiAiClientError);
    await expect(promise).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('throws INVALID_RESPONSE when answer is missing', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const client = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      fetchImpl: fetchMock,
    });

    await expect(client.ask({ question: 'Hola' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('parses rel_path sources and nested ApiErrorResponse error.message', async () => {
    const okMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          answer: 'Temario listo.',
          sources: [{ title: 'Matemática I', rel_path: 'Semestre I/Matemática I/Matemática I.md' }],
        }),
        { status: 200 }
      )
    );

    const okClient = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      fetchImpl: okMock as unknown as typeof fetch,
    });
    const res = await okClient.ask({ question: 'mate 1' });
    expect(res.sources).toEqual([
      { title: 'Matemática I', path: 'Semestre I/Matemática I/Matemática I.md' },
    ]);

    const errMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 'RATE_LIMIT', message: 'Demasiadas consultas seguidas.' },
        }),
        { status: 429 }
      )
    );
    const errClient = new CeiiAiClient({
      endpoint: 'https://api.ceii.test/ask',
      fetchImpl: errMock as unknown as typeof fetch,
    });
    await expect(errClient.ask({ question: 'mate 1' })).rejects.toMatchObject({
      code: 'HTTP_ERROR',
      status: 429,
      details: 'Demasiadas consultas seguidas.',
    });
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CeiiAiWidget, registerCeiiAiWidget } from '../src/widget';

describe('CeiiAiWidget', () => {
  beforeEach(() => {
    registerCeiiAiWidget();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('renders a floating bubble by default and opens/closes the assistant panel on click', () => {
    const el = document.createElement('ceii-ai-widget') as CeiiAiWidget;
    document.body.appendChild(el);

    const shadow = el.shadowRoot!;
    const fab = shadow.querySelector<HTMLButtonElement>('button.fab');
    expect(fab).not.toBeNull();
    expect(fab?.getAttribute('aria-expanded')).toBe('false');
    expect(shadow.querySelector('.floating-panel')).toBeNull();

    fab?.click();
    expect(el.open).toBe(true);
    expect(shadow.querySelector('.floating-panel')).not.toBeNull();
    expect(shadow.querySelector('button.fab')?.getAttribute('aria-expanded')).toBe('true');

    const closeBtn = shadow.querySelector<HTMLButtonElement>('[data-action="close"]');
    closeBtn?.click();
    expect(el.open).toBe(false);
    expect(shadow.querySelector('.floating-panel')).toBeNull();
  });

  it('shows pending configuration banner when endpoint is missing in inline mode', () => {
    const el = document.createElement('ceii-ai-widget') as CeiiAiWidget;
    el.setAttribute('mode', 'inline');
    document.body.appendChild(el);

    const shadow = el.shadowRoot;
    expect(shadow).not.toBeNull();
    expect(shadow?.querySelector('button.fab')).toBeNull();
    expect(shadow?.textContent).toContain('Configuración pendiente');

    const input = shadow?.querySelector<HTMLInputElement>('input.input');
    const sendBtn = shadow?.querySelector<HTMLButtonElement>('button.send-btn');
    expect(input?.disabled).toBe(true);
    expect(sendBtn?.disabled).toBe(true);
  });

  it('submits question to configured endpoint, renders sanitized answer and sources', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          answer: 'Contenido: **Límites** <script>alert(1)</script>',
          sources: [
            { title: 'Matemática 1', path: 'pensum/mat1.md', url: 'https://ceii.test/mat1' },
            { title: 'XSS Link', path: 'bad.md', url: 'javascript:alert(1)' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const el = document.createElement('ceii-ai-widget') as CeiiAiWidget;
    el.setAttribute('endpoint', 'https://api.ceii.test/ask');
    el.setAttribute('theme', 'dark');
    document.body.appendChild(el);

    await el.ask('¿Qué contenido veo en Matemática 1?');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const shadow = el.shadowRoot!;
    expect(el.open).toBe(true);
    expect(shadow.querySelector('.msg-user')?.textContent).toBe(
      '¿Qué contenido veo en Matemática 1?'
    );
    const assistantHtml = shadow.querySelector('.msg-assistant')?.innerHTML ?? '';
    expect(assistantHtml).toContain('<strong>Límites</strong>');
    expect(assistantHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(assistantHtml).not.toContain('<script>');
    expect(assistantHtml).toContain('Fuentes citadas:');
    expect(assistantHtml).toContain('https://ceii.test/mat1');
    expect(assistantHtml).not.toContain('javascript:alert(1)');
  });

  it('displays error banner with retry button on HTTP failure and retries successfully', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Backend caído' }), { status: 503 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ answer: 'Respuesta recuperada' }), { status: 200 })
      );

    const el = document.createElement('ceii-ai-widget') as CeiiAiWidget;
    el.endpoint = 'https://api.ceii.test/ask';
    document.body.appendChild(el);

    await el.ask('Prueba de error');

    const shadow = el.shadowRoot!;
    const errorBanner = shadow.querySelector('.banner-error');
    expect(errorBanner?.textContent).toContain('Backend caído');

    const retryBtn = shadow.querySelector<HTMLButtonElement>('[data-action="retry"]');
    expect(retryBtn).not.toBeNull();
    retryBtn?.click();

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(shadow.querySelector('.msg-assistant')?.textContent).toContain(
        'Respuesta recuperada'
      );
    });
  });

  it('applies custom colors, texts, subtitle, bubble-label and configure() options', () => {
    const el = document.createElement('ceii-ai-widget') as CeiiAiWidget;
    document.body.appendChild(el);

    el.configure({
      endpoint: 'https://api.ceii.test/ask',
      title: 'Soporte UNET',
      subtitle: 'Pensum e Ingeniería',
      welcomeMessage: '¡Hola! Pregunta lo que necesites.',
      bubbleLabel: '¿Dudas?',
      sendLabel: 'Preguntar',
      clearLabel: 'Reiniciar',
      accentColor: '#10b981',
      bgColor: '#111827',
      textColor: '#f9fafb',
      radius: '18px',
      showSources: false,
      open: true,
    });

    expect(el.style.getPropertyValue('--ceii-accent')).toBe('#10b981');
    expect(el.style.getPropertyValue('--ceii-bg')).toBe('#111827');
    expect(el.style.getPropertyValue('--ceii-text')).toBe('#f9fafb');
    expect(el.style.getPropertyValue('--ceii-radius')).toBe('18px');

    const shadow = el.shadowRoot!;
    expect(shadow.querySelector('.title')?.textContent).toBe('Soporte UNET');
    expect(shadow.querySelector('.subtitle')?.textContent).toBe('Pensum e Ingeniería');
    expect(shadow.querySelector('.empty')?.textContent).toBe('¡Hola! Pregunta lo que necesites.');
    expect(shadow.querySelector('.send-btn')?.textContent).toBe('Preguntar');
    expect(shadow.querySelector('.clear-btn')?.textContent).toBe('Reiniciar');

    el.hide();
    expect(shadow.querySelector('button.fab')?.textContent).toContain('¿Dudas?');
  });
});

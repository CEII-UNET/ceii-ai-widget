'use client';

import { useEffect } from 'react';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'ceii-ai-widget': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          endpoint?: string;
          title?: string;
          placeholder?: string;
          theme?: 'light' | 'dark' | 'auto';
          timeout?: string | number;
        },
        HTMLElement
      >;
    }
  }
}

export function CeiiAssistant() {
  useEffect(() => {
    // Registra <ceii-ai-widget> solo en el navegador (compatible con SSR de Next.js).
    void import('ceii-ai-widget/widget');
  }, []);

  const endpoint =
    process.env.NEXT_PUBLIC_CEII_AI_ENDPOINT ?? 'https://tu-minibackend.ejemplo.com/ask';

  return (
    <section style={{ maxWidth: 720, margin: '0 auto', padding: '1rem' }}>
      <ceii-ai-widget
        endpoint={endpoint}
        title="Asistente CEII-UNET"
        placeholder="Pregunta sobre materias, horarios o reglamentos..."
        theme="auto"
      />
    </section>
  );
}

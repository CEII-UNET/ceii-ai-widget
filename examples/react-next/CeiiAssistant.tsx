"use client";

import { useEffect, useRef } from "react";
import "@ceii-unet/ai-widget";
import type { AskResponse, CeiiAiWidget } from "@ceii-unet/ai-widget";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "ceii-ai-widget": React.DetailedHTMLProps<
        React.HTMLAttributes<CeiiAiWidget>,
        CeiiAiWidget
      > & {
        endpoint?: string;
        title?: string;
        placeholder?: string;
        theme?: "light" | "dark" | "auto";
        "max-history"?: number | string;
      };
    }
  }
}

interface CeiiAssistantProps {
  endpoint?: string;
  token?: string;
  theme?: "light" | "dark" | "auto";
}

export function CeiiAssistant({
  endpoint = process.env.NEXT_PUBLIC_CEII_AI_ENDPOINT ?? "",
  token,
  theme = "auto"
}: CeiiAssistantProps) {
  const widgetRef = useRef<CeiiAiWidget | null>(null);

  useEffect(() => {
    const el = widgetRef.current;
    if (!el) return;

    if (token) {
      el.headers = { Authorization: `Bearer ${token}` };
    }

    const onResponse = (event: Event) => {
      const detail = (event as CustomEvent<AskResponse>).detail;
      console.debug("CEII AI response:", detail);
    };

    el.addEventListener("ceii-response", onResponse);
    return () => el.removeEventListener("ceii-response", onResponse);
  }, [token]);

  return (
    <ceii-ai-widget
      ref={widgetRef}
      endpoint={endpoint}
      title="Asistente CEII-UNET"
      placeholder="Pregunta sobre materias o el pensum..."
      theme={theme}
    />
  );
}

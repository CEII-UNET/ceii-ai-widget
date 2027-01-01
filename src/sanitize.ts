const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapa caracteres HTML peligrosos para prevenir inyección XSS.
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

/**
 * Valida y normaliza una URL para asegurar que solo use protocolos seguros (`http:`, `https:`)
 * o rutas relativas sin esquemas ejecutables (`javascript:`, `data:`, `vbscript:`).
 */
export function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Rechaza caracteres de control o espacios que intenten evadir validación de esquema.
  const normalized = trimmed.replace(/[\u0000-\u001F\u007F\s]+/g, '');
  if (!normalized) return null;

  if (normalized.startsWith('/') || normalized.startsWith('./') || normalized.startsWith('../')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatInlineMarkdown(escapedLine: string): string {
  // Código en línea (`...`)
  let out = escapedLine.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Enlaces Markdown [texto](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, rawHref: string) => {
    const decodedHref = rawHref
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    const safeHref = sanitizeUrl(decodedHref);
    if (!safeHref) {
      return label;
    }
    return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Negrita (**texto**) y cursiva (*texto*)
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  return out;
}

/**
 * Renderiza Markdown básico a HTML seguro.
 * Todo el texto de entrada se escapa primero con `escapeHtml`, garantizando
 * que ninguna etiqueta HTML o script arbitrario del backend sea ejecutada.
 */
export function renderSafeMarkdown(markdown: string): string {
  if (!markdown) return '';

  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      closeList();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        htmlParts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        inCodeBlock = false;
        codeLines = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      closeList();
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      closeList();
      const level = Math.min(headingMatch[1]?.length ?? 3, 3) + 2; // h3..h5 dentro del widget
      const content = formatInlineMarkdown(escapeHtml(headingMatch[2] ?? ''));
      htmlParts.push(`<h${level}>${content}</h${level}>`);
      continue;
    }

    const listMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (listMatch) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      const content = formatInlineMarkdown(escapeHtml(listMatch[1] ?? ''));
      htmlParts.push(`<li>${content}</li>`);
      continue;
    }

    closeList();
    htmlParts.push(`<p>${formatInlineMarkdown(escapeHtml(rawLine))}</p>`);
  }

  if (inCodeBlock) {
    htmlParts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }
  closeList();

  return htmlParts.join('');
}

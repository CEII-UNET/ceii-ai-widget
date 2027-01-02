const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

/** Escapes HTML special characters to prevent XSS injection. */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Validates that a URL uses a safe protocol (http, https, mailto) or a safe relative path.
 * Returns null for dangerous schemes like javascript:, data:, or vbscript:.
 */
export function sanitizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject control characters and whitespace-obfuscated schemes
  const normalized = trimmed.replace(/[\u0000-\u0020]+/g, "").toLowerCase();
  if (
    normalized.startsWith("javascript:") ||
    normalized.startsWith("data:") ||
    normalized.startsWith("vbscript:")
  ) {
    return null;
  }

  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("mailto:") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("#")
  ) {
    return escapeHtml(trimmed);
  }

  return null;
}

/**
 * Sanitizes a Vault-relative source path for safe display (strips traversal segments).
 */
export function sanitizeSourcePath(rawPath: string): string {
  const cleaned = rawPath
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== "." && segment !== "..")
    .join("/");
  return escapeHtml(cleaned);
}

/**
 * Renders basic Markdown into XSS-safe HTML.
 * Escapes all raw HTML first, then applies safe formatting rules.
 */
export function renderSafeMarkdown(markdown: string): string {
  const codeBlocks: string[] = [];
  const inlineCodes: string[] = [];

  // 1. Extract fenced code blocks before escaping/formatting
  let text = markdown.replace(/```[\w-]*\n?([\s\S]*?)```/g, (_match, code: string) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code>${escapeHtml(code.replace(/\n$/, ""))}</code></pre>`);
    return `\u0000CODEBLOCK_${idx}\u0000`;
  });

  // 2. Extract inline code
  text = text.replace(/`([^`\n]+)`/g, (_match, code: string) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000INLINECODE_${idx}\u0000`;
  });

  // 3. Escape all remaining HTML
  text = escapeHtml(text);

  // 4. Markdown links [label](url) -> safe <a> or plain label
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, url: string) => {
    const safeHref = sanitizeUrl(url.replace(/&amp;/g, "&"));
    if (!safeHref) {
      return label;
    }
    return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // 5. Bold and italic
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

  // 6. Line-by-line block formatting (lists & paragraphs)
  const lines = text.split(/\r?\n/);
  const htmlParts: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const closeList = () => {
    if (listType) {
      htmlParts.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      closeList();
      continue;
    }

    const codeBlockMatch = line.match(/^\u0000CODEBLOCK_(\d+)\u0000$/);
    if (codeBlockMatch) {
      closeList();
      htmlParts.push(codeBlocks[Number(codeBlockMatch[1])] ?? "");
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== "ol") {
        closeList();
        listType = "ol";
        htmlParts.push("<ol>");
      }
      htmlParts.push(`<li>${olMatch[1]}</li>`);
      continue;
    }

    const ulMatch = line.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (listType !== "ul") {
        closeList();
        listType = "ul";
        htmlParts.push("<ul>");
      }
      htmlParts.push(`<li>${ulMatch[1]}</li>`);
      continue;
    }

    closeList();
    htmlParts.push(`<p>${line}</p>`);
  }

  closeList();

  let result = htmlParts.join("");
  result = result.replace(/\u0000CODEBLOCK_(\d+)\u0000/g, (_m, i: string) => codeBlocks[Number(i)] ?? "");
  result = result.replace(/\u0000INLINECODE_(\d+)\u0000/g, (_m, i: string) => inlineCodes[Number(i)] ?? "");

  return result;
}

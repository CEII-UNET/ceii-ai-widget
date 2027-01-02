import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  renderSafeMarkdown,
  sanitizeSourcePath,
  sanitizeUrl
} from "../src/sanitize.js";

describe("sanitize helpers", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<script>alert("xss")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("allows safe URLs and blocks javascript/data schemes", () => {
    expect(sanitizeUrl("https://unet.edu.ve/pensum")).toBe(
      "https://unet.edu.ve/pensum"
    );
    expect(sanitizeUrl("/docs/guia")).toBe("/docs/guia");
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("  java\tscript:alert(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
  });

  it("strips path traversal segments from source paths", () => {
    expect(sanitizeSourcePath("../../etc/passwd")).toBe("etc/passwd");
    expect(sanitizeSourcePath("Semestre I/Matemática I/<img src=x>.md")).toBe(
      "Semestre I/Matemática I/&lt;img src=x&gt;.md"
    );
  });

  it("renders safe Markdown while neutralizing XSS payloads", () => {
    const md = [
      "**Matemática I** (`0826101T`):",
      "1. Límites",
      "2. Derivadas",
      "",
      `<img src=x onerror="alert(1)">`,
      `[Click](javascript:alert(1))`,
      `[UNET](https://unet.edu.ve)`
    ].join("\n");

    const html = renderSafeMarkdown(md);
    expect(html).toContain("<strong>Matemática I</strong>");
    expect(html).toContain("<code>0826101T</code>");
    expect(html).toContain("<ol><li>Límites</li><li>Derivadas</li></ol>");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("javascript:");
    expect(html).toContain(
      `<a href="https://unet.edu.ve" target="_blank" rel="noopener noreferrer">UNET</a>`
    );
  });
});

import { describe, expect, it } from 'vitest';
import { escapeHtml, renderSafeMarkdown, sanitizeUrl } from '../src/sanitize';

describe('sanitize helpers', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<script>alert("xss")</script> & 'test'`)).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
    );
  });

  it('allows http, https and relative paths in sanitizeUrl, blocking javascript:', () => {
    expect(sanitizeUrl('https://ceii.unet.edu.ve/docs')).toBe('https://ceii.unet.edu.ve/docs');
    expect(sanitizeUrl('/pensum/mat1')).toBe('/pensum/mat1');
    expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeUrl('  java\nscript:alert(1)')).toBeNull();
    expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('renders basic markdown safely without executing raw HTML or dangerous links', () => {
    const md = [
      '### Tema principal',
      'Texto con **negrita** y <img src=x onerror=alert(1)>.',
      '- [Link seguro](https://unet.edu.ve)',
      '- [Link malicioso](javascript:alert(1))',
    ].join('\n');

    const html = renderSafeMarkdown(md);
    expect(html).toContain('<h5>Tema principal</h5>');
    expect(html).toContain('<strong>negrita</strong>');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img');
    expect(html).toContain('href="https://unet.edu.ve/"');
    expect(html).not.toContain('javascript:');
  });
});

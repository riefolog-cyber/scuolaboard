import { describe, it, expect } from 'vitest';
import { urlImmagineSicura, cssUrlSicura } from './format.ts';

describe('urlImmagineSicura e cssUrlSicura', () => {
  it('accetta URL https://, http://, data:image/ e blob:', () => {
    expect(urlImmagineSicura('https://example.com/img.png')).toBe('https://example.com/img.png');
    expect(urlImmagineSicura('http://localhost:5173/a.webp')).toBe('http://localhost:5173/a.webp');
    expect(urlImmagineSicura('data:image/png;base64,iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(urlImmagineSicura('blob:http://localhost:5173/1234')).toBe('blob:http://localhost:5173/1234');
  });

  it('blocca schemi pericolosi, SVG inline o valori non stringa', () => {
    expect(urlImmagineSicura('javascript:alert(1)')).toBe('');
    expect(urlImmagineSicura('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(urlImmagineSicura('data:image/svg+xml,<svg onload=alert(1)></svg>')).toBe('');
    expect(urlImmagineSicura('')).toBe('');
    expect(urlImmagineSicura(null)).toBe('');
  });

  it('cssUrlSicura previene CSS injection con breakout', () => {
    expect(cssUrlSicura('https://example.com/a.png')).toBe('url("https://example.com/a.png")');
    expect(cssUrlSicura('https://example.com/a.png");background:red;/*')).toBe('none');
    expect(cssUrlSicura("https://example.com/a.png'")).toBe('none');
    expect(cssUrlSicura('javascript:alert(1)')).toBe('none');
  });
});

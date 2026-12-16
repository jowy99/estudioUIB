import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test, expect } from 'vitest';

const root = dirname(fileURLToPath(import.meta.url));

function ruta(rel: string) {
  return join(root, '..', rel);
}

test('vite.config.ts: campos PWA añadidos', () => {
  const cfg = readFileSync(ruta('vite.config.ts'), 'utf-8');
  expect(cfg).toContain("id: '/'");
  expect(cfg).toContain('screenshots:');
  expect(cfg).toContain('shortcuts:');
  expect(cfg).toContain("'**/arranque/**'");
  expect(cfg).not.toContain('#f2f2f6');
});

test('index.html: 26 links de arranque apuntan a archivos existentes', () => {
  const html = readFileSync(ruta('index.html'), 'utf-8');
  const hrefs = html.match(/href="\/arranque\/[^"]+\.png"/g) ?? [];
  expect(hrefs).toHaveLength(26);
  for (const h of hrefs) {
    const file = h.slice(7, -1); // quita href="/arranque/ y "
    expect(existsSync(ruta(`public/${file}`))).toBe(true);
  }
});

test('vite.config.ts: screenshots apuntan a archivos existentes', () => {
  const cfg = readFileSync(ruta('vite.config.ts'), 'utf-8');
  const srcs = cfg.match(/src: '\/capturas\/[^']+'/g) ?? [];
  for (const s of srcs) {
    const file = s.slice(7, -1); // quita src: '/capturas/
    expect(existsSync(ruta(`public/${file}`))).toBe(true);
  }
});

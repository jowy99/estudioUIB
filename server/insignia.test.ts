import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const raiz = new URL('../public/', import.meta.url);

describe('insignia de la notificación', () => {
  it('el service worker usa una insignia distinta del icono', () => {
    const sw = readFileSync(new URL('push-sw.js', raiz), 'utf8');
    expect(sw).toContain("badge: '/iconos/insignia-96.png'");
    expect(sw).toContain("icon: '/iconos/icono-192.png'");
  });
  it('es un PNG de 96x96 con canal alfa y las esquinas transparentes', () => {
    const png = readFileSync(new URL('iconos/insignia-96.png', raiz));
    expect(png.readUInt32BE(16)).toBe(96);
    expect(png.readUInt32BE(20)).toBe(96);
    expect(png[25]).toBe(6);   // tipo de color RGBA
    const trozos: Buffer[] = [];
    for (let i = 8; i < png.length; i += 12 + png.readUInt32BE(i)) {
      if (png.toString('latin1', i + 4, i + 8) === 'IDAT') trozos.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)));
    }
    const filtrado = inflateSync(Buffer.concat(trozos));
    // Primera fila: con cualquier filtro, el alfa del primer píxel es el byte 4 (no tiene vecinos).
    expect(filtrado[4]).toBe(0);
  });
});

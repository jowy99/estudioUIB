import { expect, test } from '@playwright/test';
import paquete from '../contenido/22123-ciencies-experimentals-1/paquete.json' with { type: 'json' };

// Con todo el tema leído, el día de repaso del plan lleva a repasar los fallos de sus temas.
test.use({ actionTimeout: 8000 });

test('plan con el tema leído: Inicio y Exámenes enlazan a repasar los fallos', async ({ page }) => {
  const apartados = paquete.temas.find(t => t.id === 't4')!.subtemas.flatMap(s => s.apartados.map(a => a.id));
  await page.goto('/');
  await expect(page.locator('#examen')).toBeVisible();

  await page.evaluate(async apartados => {
    const db = await new Promise<IDBDatabase>((ok, mal) => { const r = indexedDB.open('brot'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
    const tx = db.transaction(['ajustes', 'eventos'], 'readwrite');
    const d = new Date(Date.now() + 3 * 86_400_000);
    const fecha = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    tx.objectStore('ajustes').put({ clave: 'examenes', valor: [{ id: 's1', asignatura: 'ce1', titulo: 'Simulacro de prueba', fecha, temas: ['t4'] }] });
    const evento = (id: string, tipo: string, datos: unknown) => tx.objectStore('eventos').put({ id, tipo, fecha: new Date().toISOString(), dispositivo: 'e2e', datos });
    for (const a of apartados) evento(`leido-${a}`, 'apartado-leido', { apartado: a });
    evento('fallo', 'respuesta', { actividad: 't8-vf1', acierto: false, conceptos: [] });
    await new Promise<void>((ok, mal) => { tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error); });
    db.close();
  }, apartados);

  const href = '/jugar?tipo=test&solo=errores&temas=t4&n=1';
  await page.reload();
  const hoy = page.locator('#examen .ex-hoy');
  await expect(hoy).toContainText('Repasar 1 fallo');
  await expect(hoy).toHaveAttribute('href', href);

  await page.goto('/examenes');
  await page.getByText(/Ver plan/).click();
  const fallos = page.locator('.ex-fallos');
  await expect(fallos).toHaveText('Repasar 1 fallo');
  await expect(fallos).toHaveAttribute('href', href);
  await fallos.click();
  await expect(page.locator('.p-juego .count').last()).toHaveText('1/1');
});

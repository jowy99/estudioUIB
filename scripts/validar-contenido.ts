// Uso: pnpm validar [ruta/al/paquete.json ...]   (sin rutas: todos los contenido/*/paquete.json)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { validarPaquete } from '../src/contenido/validar.ts';

const rutas = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync('contenido').map(d => join('contenido', d, 'paquete.json')).filter(existsSync);
if (!rutas.length) { console.log('No hay paquetes en contenido/.'); process.exit(0); }
let fallos = 0;
for (const ruta of rutas) {
  let datos: unknown;
  try { datos = JSON.parse(readFileSync(ruta, 'utf8')); }
  catch (e) { console.log(`✗ ${ruta}: JSON no válido (${(e as Error).message})`); fallos++; continue; }
  const r = validarPaquete(datos);
  if (r.ok) {
    const p = r.paquete;
    const n = p.temas.reduce((a, t) => a + t.subtemas.reduce((b, s) => b + s.apartados.length, 0), 0);
    console.log(`✓ ${ruta}: ${p.asignatura.nombreCorto} · ${p.temas.length} temas · ${n} apartados · ${p.conceptos.length} conceptos · ${p.actividades.length} actividades`);
  } else { fallos++; console.log(`✗ ${ruta}`); r.errores.forEach(e => console.log(`   error  ${e.ruta}: ${e.mensaje}`)); }
  const porMensaje = new Map<string, string[]>();
  r.avisos.forEach(a => porMensaje.set(a.mensaje, [...(porMensaje.get(a.mensaje) ?? []), a.ruta]));
  for (const [m, rs] of porMensaje) console.log(`   aviso  ${m} (${rs.length}${rs.length > 1 ? ': ' + rs.slice(0, 4).join(', ') + (rs.length > 4 ? '…' : '') : ': ' + rs[0]})`);
}
process.exit(fallos ? 1 : 0);

// Juego «Explícalo a un niño»: escribes con tus palabras qué es un concepto, comparas con la definición
// (y la versión sencilla, si los apuntes la traen) y te autoevalúas. Nunca pone nota.
import './juego.css';
import './clasifica.css';
import { useEffect, useState } from 'preact/hooks';
import type { Concepto } from '../contenido/esquema.ts';
import { trocear } from '../contenido/markdown.ts';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { barajar, conceptos } from '../estudio/juego.ts';
import { navegar } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Resultado } from '../ui/Resultado.tsx';

function Md({ md }: { md: string }) {
  return <>{trocear(md).map(t => { let el: preact.ComponentChild = t.texto; if (t.cursiva) el = <em>{el}</em>; if (t.negrita) el = <strong>{el}</strong>; return el; })}</>;
}
const COMPROBAR = ['Usé palabras que entendería un niño', 'Puse un ejemplo de la vida diaria', 'Dije para qué sirve o por qué importa'];

export function Explica({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const temas = q.get('temas')?.split(',').filter(Boolean);
  const [lista] = useState<Concepto[]>(() => barajar(conceptos(datos.paquetes, temas ? { temas } : {})).slice(0, Math.min(Number(q.get('n')) || 5, 5)));
  const [i, setI] = useState(0);
  const [texto, setTexto] = useState('');
  const [visto, setVisto] = useState(false);
  const [marcas, setMarcas] = useState<Set<number>>(new Set());
  const [resultados, setResultados] = useState<boolean[]>([]);
  const volver = '/juegos/explica';
  const acabado = lista.length > 0 && resultados.length === lista.length;

  useEffect(() => {
    if (acabado) void registrar('sesion', { juego: 'explica', aciertos: resultados.filter(Boolean).length, total: resultados.length }).then(recargarDatos);
  }, [acabado]);

  if (!lista.length) return <Estado tipo="vacio" titulo="No hay conceptos para explicar" texto="Prueba con otros temas." acciones={[{ texto: 'Volver', href: volver, principal: true }]} />;
  const estilo = { '--c': '#b03a48', '--cd': '#f0a3ad' } as Record<string, string>;
  if (acabado) return <div class="p-juego" style={estilo}><Resultado aciertos={resultados.filter(Boolean).length} total={resultados.length} volver={volver} nombre="Explícalo a un niño" /></div>;

  const c = lista[i]!;
  function valorar(bien: boolean) {
    setResultados(r => [...r, bien]);
    setTexto(''); setVisto(false); setMarcas(new Set());
    if (i + 1 < lista.length) setI(i + 1);
  }
  const alternar = (k: number) => setMarcas(m => { const s = new Set(m); if (s.has(k)) s.delete(k); else s.add(k); return s; });

  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del juego" onClick={() => navegar(volver)}>✕</button>
        <div class="segs" aria-hidden="true">{lista.map((_, k) => <i class={k < resultados.length ? (resultados[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''} />)}</div>
        <span class="count" aria-live="polite">{i + 1}/{lista.length}</span>
      </div>
      <div class="card qcard">
        <div class="qmeta"><span>Explícaselo a un niño de 10 años</span><span>Sin nota</span></div>
        <h1 class="qtext">{c.termino}</h1>
        <textarea class="ex-texto" rows={5} value={texto} disabled={visto} aria-label={`Tu explicación de ${c.termino}`}
          placeholder="Con tus palabras, como si se lo contaras a alguien que no sabe nada del tema." onInput={e => setTexto((e.target as HTMLTextAreaElement).value)} />
        {!visto && <button class="btn primary or-comprobar" onClick={() => setVisto(true)}>{texto.trim() ? 'Comparar' : 'Ver la explicación'}</button>}
        {visto && <div class="xp-comparar">
          {c.sencilla && <div class="xp-caja"><b>Así de sencillo</b><p><Md md={c.sencilla} /></p></div>}
          <div class="xp-caja"><b>Definición de los apuntes</b><p><Md md={c.definicion} /></p></div>
          {(c.ejemplos ?? []).length > 0 && <div class="xp-caja"><b>Ejemplos</b><ul>{(c.ejemplos ?? []).map(e => <li><Md md={e} /></li>)}</ul></div>}
          {texto.trim() && <><b class="xp-h">¿Qué hiciste bien?</b>
            <ul class="ex-rub">{COMPROBAR.map((t, k) => <li><label><input type="checkbox" checked={marcas.has(k)} onChange={() => alternar(k)} />{t}</label></li>)}</ul></>}
          <div class="xp-botones">
            <button class="btn soft" onClick={() => valorar(false)}>Me costó</button>
            <button class="btn primary" onClick={() => valorar(true)}>Me salió bien</button>
          </div>
        </div>}
      </div>
    </div>
  );
}

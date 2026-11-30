// Pantalla del buscador.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import './buscar.css';
import { Icono } from '../ui/Iconos.tsx';
import { alPulsarEnlace } from '../router.ts';
import { buscar } from '../estudio/buscar.ts';
import type { Datos } from '../datos/useDatos.ts';
import type { Resultado } from '../estudio/buscar.ts';

export function Buscar({ datos }: { datos: Datos }): preact.JSX.Element {
  const [q, setQ] = useState<string>(new URLSearchParams(location.search).get('q') ?? '');

  // Al llegar desde la lupa (sin recargar) el foco va al campo para escribir directamente
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { campo.current?.focus(); }, []);
  const res = useMemo(() => buscar(datos.paquetes, q), [datos.paquetes, q]);

  function cambiar(e: Event): void {
    const texto = (e.target as HTMLInputElement).value;
    setQ(texto);
    history.replaceState(null, '', texto ? '/buscar?q=' + encodeURIComponent(texto) : '/buscar');
  }

  const terminos = res.filter((r: Resultado) => r.tipo === 'termino');
  const apartados = res.filter((r: Resultado) => r.tipo === 'apartado');
  const preguntas = res.filter((r: Resultado) => r.tipo === 'pregunta');

  return (
    <div class="p-buscar">
      <h1 class="sr">Buscar</h1>
      <label class="bx-campo">
        <Icono id="i-search" />
        <input type="search" placeholder="Busca un término, un apartado o una pregunta" ref={campo} value={q} onInput={cambiar} aria-label="Buscar" />
      </label>
      {q.trim().length < 2
        ? <p class="bx-ayuda">Escribe al menos dos letras. Busca en todas tus asignaturas, sin importar los acentos.</p>
        : res.length === 0
          ? <p class="bx-ayuda">Nada con «{q}». Prueba con otra palabra.</p>
          : <>
              {terminos.length > 0 && (
                <section>
                  <h2 class="bx-h">Términos</h2>
                  <ul class="bx-lista">
                    {terminos.map((r: Resultado) => (
                      <li key={r.id}>
                        {r.apartado
                          ? <a class="card bx-item" href={`/teoria/${r.apartado}`} onClick={alPulsarEnlace}><b>{r.titulo}</b><small>{r.extracto}</small><span class="bx-asig">{r.asignatura}</span></a>
                          : <div class="card bx-item"><b>{r.titulo}</b><small>{r.extracto}</small><span class="bx-asig">{r.asignatura}</span></div>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {apartados.length > 0 && (
                <section>
                  <h2 class="bx-h">Apartados</h2>
                  <ul class="bx-lista">
                    {apartados.map((r: Resultado) => (
                      <li key={r.id}>
                        {r.apartado
                          ? <a class="card bx-item" href={`/teoria/${r.apartado}`} onClick={alPulsarEnlace}><b>{r.titulo}</b><small>{r.extracto}</small><span class="bx-asig">{r.asignatura}</span></a>
                          : <div class="card bx-item"><b>{r.titulo}</b><small>{r.extracto}</small><span class="bx-asig">{r.asignatura}</span></div>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {preguntas.length > 0 && (
                <section>
                  <h2 class="bx-h">Preguntas</h2>
                  <ul class="bx-lista">
                    {preguntas.map((r: Resultado) => (
                      <li key={r.id}>
                        {r.apartado
                          ? <a class="card bx-item" href={`/teoria/${r.apartado}`} onClick={alPulsarEnlace}><b>{r.titulo}</b><small>{r.extracto}</small><span class="bx-asig">{r.asignatura}</span></a>
                          : <div class="card bx-item"><b>{r.titulo}</b><small>{r.extracto}</small><span class="bx-asig">{r.asignatura}</span></div>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
      }
    </div>
  );
}

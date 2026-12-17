// Construye el paquete de 22123 a partir de Apunts_Biologia_Brot.md (6 temas).
// Uso: node scripts/construir-22123.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { importarMarkdown, slug } from './importar-md.ts';

const FUENTE = 'fuentes/22123/Apunts_Biologia_Brot.md';
const DESTINO = 'contenido/22123-ciencies-experimentals-1/paquete.json';

const VOCABULARIO: [string, string][] = [
  ['Creacionisme', 'la vida es va originar per un acte diví.'],
  ['Generació espontània', 'la vida pot sorgir de manera sobtada a partir de matèria inert en descomposició.'],
  ['Panspèrmia', 'La vida té un origen extraterrestre.'],
  ['Unicel·lular', 'format per una sola cèl·lula.'],
  ['Procariota', 'sense nucli.'],
  ['Heteròtrof', 'captura aliment de l\'exterior.'],
  ['Anaeròbic', 'no pot viure amb oxigen.'],
  ['Homeòstasi', 'manteniment de les condicions internes estables, com la temperatura, el pH, les sals minerals i la hidratació.'],
  ['Membrana cel·lular', 'Delimita la cèl·lula respecte de l\'exterior i participa en el transport de substàncies entre l\'interior i l\'exterior.'],
  ['Citoplasma', 'Solució aquosa que conté el citoesquelet (microtúbuls) i els orgànuls cel·lulars.'],
  ['Nucli', 'Conté el material genètic.'],
  ['Paret cel·lular', 'Present en vegetals i bacteris; dona forma i rigidesa.'],
  ['Reticle endoplasmàtic rugós', 'té ribosomes adossats i és responsable de la síntesi de proteïnes.'],
  ['Reticle endoplasmàtic llis', 'no té ribosomes i és responsable de la síntesi i el transport de lípids.'],
  ['Ribosomes', 'responsables de la síntesi de proteïnes.'],
  ['Aparell de Golgi', 'Modifica i transporta les proteïnes i els lípids fabricats al reticle endoplasmàtic mitjançant vesícules cap a l\'interior o l\'exterior de la cèl·lula.'],
  ['Vacúol', 'Emmagatzema substàncies com H₂O, sucres i substàncies de rebuig.'],
  ['Lisosomes', 'Contenen enzims digestius per digerir les substàncies complexes que entren a la cèl·lula i transformar-les en nutrients.'],
  ['Centríols', 'Intervenen en la divisió cel·lular (mitosi).'],
  ['Cloroplasts', 'Presents a les plantes, organismes autòtrofs. Són responsables de la fotosíntesi, mitjançant la qual sintetitzen els seus propis nutrients.'],
  ['Taxonomia', 'la ciència encarregada de la classificació dels éssers vius.'],
  ['Espècie', 'un conjunt d\'organismes o poblacions naturals capaços d\'entrecreuar-se i produir descendència fèrtil.'],
  ['Biodiversitat', 'comprèn els organismes vius de qualsevol font (tots els ecosistemes i espècies) i la varietat d\'espècies animals i vegetals en el seu medi ambient.'],
  ['Espècie autòctona', 'És un ésser viu originari de l\'ecosistema en què viu.'],
  ['Espècie al·lòctona', 'És una espècie no nativa del lloc en què es considera introduïda.'],
  ['Espècie endèmica', 'un ésser viu (flora o fauna) la distribució del qual es restringeix a una determinada zona geogràfica, ja sigui una regió, un país o un continent.'],
  ['Endemisme', 'el terme usat en biologia per indicar que la distribució d\'un tàxon està limitada a un àmbit geogràfic reduït i que no es troba de manera natural en cap altra part del món.'],
  ['Espècie invasora', 'És una planta o un animal introduït, de manera intencional o casual, en un ecosistema diferent del seu origen.'],
  ['Ecologia', 'la ciència que estudia les relacions entre uns éssers vius i altres i el medi físic on viuen.'],
  ['Medi ambient', 'el conjunt de característiques físiques, químiques i biològiques que defineixen la qualitat del medi on habiten els éssers vius i el condicionen.'],
  ['Factors biòtics', 'apareixen com a conseqüència de la presència d\'altres éssers vius.'],
  ['Factors abiòtics', 'no depenen directament dels éssers vius.'],
  ['Ecosistema', 'una porció de la biosfera (interfase de la geosfera, la hidrosfera i l\'atmosfera) formada per un conjunt d\'éssers vius, la biocenosi, i l\'espai físic on viuen, el biòtop.'],
  ['Biòtop', 'És l\'espai físic on viuen els éssers vius.'],
  ['Biocenosi', 'És el conjunt d\'éssers vius que habiten un ecosistema.'],
  ['Homeoterms', 'Mantenen constant la temperatura del cos.'],
  ['Poiquiloterms', 'No mantenen constant la temperatura corporal, sinó que depenen de l\'ambient i del clima'],
  ['Hàbitat', 'lloc físic on viu una població i on troba les condicions adequades per desenvolupar-se.'],
  ['Nínxol ecològic', 'funció que compleix una espècie a l\'ecosistema.'],
  ['Cadena tròfica', 'el sistema alimentari que hi ha en un ecosistema.'],
  ['Xarxes tròfiques', 'el conjunt de cadenes tròfiques.'],
  ['Eritròcits', 'Transporten l\'O₂ unit a l\'hemoglobina (proteïna).'],
  ['Leucòcits', 'Són les nostres defenses.'],
  ['Trombòcits', 'Són trossos de cèl·lules que participen en la coagulació sanguínia.'],
  ['Alvèols', 'Són saquets situats a cada cap d\'un bronquíol'],
  ['Epiglotis', 'impedeix que el menjar vagi a la tràquea.'],
  ['Venes', 'Sempre entren al cor.'],
  ['Artèries', 'Sempre surten del cor.'],
];

// ── Utilidades ──

const escaparRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function normalizarTexto(s: string): string {
  return s.normalize('NFD').replace(/\*\*/g, '').toLowerCase();
}

// ── Paso 1: Leer y limpiar la fuente ──

const fuenteRaw = readFileSync(FUENTE, 'utf8');

// Quitar comentarios HTML
const sinComentarios = fuenteRaw.replace(/<!--[\s\S]*?-->/g, '');

// Quitar líneas "---" solo fuera de tablas
const lineas = sinComentarios.split(/\r?\n/);
const lineasFiltradas: string[] = [];
let dentroTabla = false;
for (let i = 0; i < lineas.length; i++) {
  const l = lineas[i]!;
  const trimL = l.trim();

  if (trimL.startsWith('|')) {
    dentroTabla = true;
    lineasFiltradas.push(l);
    // Verificar si la siguiente línea es separador de tabla
    if (i + 1 < lineas.length && /^\|[\s:|-]+\|$/.test(lineas[i + 1]!.trim())) {
      dentroTabla = true;
    }
    continue;
  }

  if (dentroTabla && trimL === '') {
    dentroTabla = false;
    lineasFiltradas.push(l);
    continue;
  }

  // Si es "---" y no estamos dentro de una tabla, saltar
  if (trimL === '---' && !dentroTabla) continue;

  dentroTabla = false;
  lineasFiltradas.push(l);
}

// ── Paso 2: Partir por temas y convertir ──

const temaRegex = /^## Tema (\d+) — (.*)$/;
const temasCrudos: { num: number; titulo: string; lineas: string[] }[] = [];
let temaAct: { num: number; titulo: string; lineas: string[] } | null = null;

for (const l of lineasFiltradas) {
  const m = temaRegex.exec(l);
  if (m) {
    if (temaAct) temasCrudos.push(temaAct);
    temaAct = { num: Number(m[1]!), titulo: m[2]!.trim(), lineas: [] };
    continue;
  }
  if (temaAct) temaAct.lineas.push(l);
}
if (temaAct) temasCrudos.push(temaAct);

// ── Paso 3: Para cada tema, convertir encabezados e insertar -0 ──

function convertirEncabezados(lineasTema: string[], temaNum: number, temaTitulo: string): string {
  // Primera pasada: ### N.M. X → ## M. X (solo dos partes, no N.M.K.)
  const afterH3 = lineasTema.map(l => {
    const m = /^###\s+([\d.]+?)\.\s+(.*)$/.exec(l);
    if (m) {
      const partes = m[1]!.split('.');
      if (partes.length === 2 && Number(partes[0]) === temaNum) {
        return `## ${partes[1]}. ${m[2]!.trim()}`;
      }
    }
    return l;
  });

  // Segunda pasada: #### N.M.K. Y → ### M.K Y
  const afterH4 = afterH3.map(l => {
    const m = /^####\s+([\d.]+?)\.\s+(.*)$/.exec(l);
    if (m) {
      const partes = m[1]!.split('.');
      if (partes.length >= 3 && Number(partes[0]) === temaNum) {
        return `### ${partes[1]}.${partes[2]} ${m[2]!.trim()}`;
      }
    }
    return l;
  });

  // Tercera pasada: apartado M.0 cuando un subtema tiene texto antes de su primer ###
  const resultado: string[] = [];
  for (let i = 0; i < afterH4.length; i++) {
    resultado.push(afterH4[i]!);
    const mSub = /^##\s+(\d+)\.\s+(.*)$/.exec(afterH4[i]!);
    if (!mSub) continue;
    let textoPrevio = false;
    for (let j = i + 1; j < afterH4.length; j++) {
      const l2 = afterH4[j]!.trim();
      if (l2.startsWith('### ')) {
        if (textoPrevio) resultado.push(`### ${mSub[1]!}.0 ${mSub[2]!}`);
        break;
      }
      if (l2.startsWith('## ')) break;
      if (l2) textoPrevio = true;
    }
  }

  return resultado.join('\n');
}

// ── Paso 4: Importar cada tema ──

const todosConceptos: Array<{ id: string; termino: string; definicion: string; apartado?: string }> = [];
const todosApartados: Map<string, boolean> = new Map();
const temasResultado: Array<{ id: string; numero: number; titulo: string; subtemas: Array<{ id: string; numero: string; titulo: string; ideas: string[]; apartados: Array<{ id: string; numero: string; titulo: string; bloques: unknown[]; esencial: string[]; origen: string; estado: string }> }> }> = [];

for (const tema of temasCrudos) {
  const contenidoConvertido = convertirEncabezados(tema.lineas, tema.num, tema.titulo);

  // Construir un documento markdown completo para importarMarkdown
  const docMarkdown = `# Tema ${tema.num}. ${tema.titulo}\n\n${contenidoConvertido}`;

  const importado = importarMarkdown(docMarkdown, `t${tema.num}`);

  // Ajustar los subtemas: los subtemas -0 (insertados) tienen numero = M.0, quitar el .0
  const subtemasAjustados = importado.tema.subtemas.map(st => {
    // Si el subtema es -0, ajustar su numero de M.0 a M
    const esCeroSt = st.id.endsWith('-0');
    const numero = esCeroSt ? st.numero.replace(/\.0$/, '') : st.numero;
    return {
      ...st,
      numero,
      apartados: st.apartados.map(a => {
        // Si el apartado es -0, ajustar su numero de M.K.0 a M.K
        const esCeroA = a.id.endsWith('-0');
        const numeroA = esCeroA ? a.numero.replace(/\.0$/, '') : a.numero;
        return {
          ...a,
          numero: numeroA,
          origen: 'original' as const,
          estado: 'aprobado' as const,
        };
      }),
    };
  });

  // Registrar apartados
  for (const st of subtemasAjustados) {
    for (const a of st.apartados) {
      todosApartados.set(a.id, true);
    }
  }

  temasResultado.push({
    id: importado.tema.id,
    numero: tema.num,
    titulo: tema.titulo,
    subtemas: subtemasAjustados,
  });
}

// ── Paso 5: Vocabulario → conceptos ──

const fuenteNormalizada = normalizarTexto(sinComentarios);

for (const [termino, definicion] of VOCABULARIO) {
  const defNormalizada = normalizarTexto(definicion);
  if (!fuenteNormalizada.includes(defNormalizada)) {
    throw new Error(`Definición no encontrada en la fuente: "${termino}" → "${definicion}"`);
  }

  // Primera letra mayúscula, punto final siempre
  const defFormateada = definicion.charAt(0).toUpperCase() + definicion.slice(1);

  todosConceptos.push({
    id: slug(termino),
    termino,
    definicion: defFormateada.replace(/[.\s]+$/, '') + '.',
  });
}

// Cada concepto va al apartado que contiene su definición (o, si no, su término)
const textos = temasResultado.flatMap(t => t.subtemas.flatMap(s => s.apartados.map(a => ({ id: a.id, texto: normalizarTexto(JSON.stringify(a)) }))));
for (const c of todosConceptos) {
  const def = normalizarTexto(c.definicion).replace(/\.$/, '');
  const donde = textos.find(a => a.texto.includes(def)) ?? textos.find(a => a.texto.includes(normalizarTexto(c.termino)));
  if (!donde) throw new Error(`Concepto sin apartado: ${c.termino}`);
  c.apartado = donde.id;
}

// ── Paso 6: Enlaces de vocabulario ──

const terminosOrdenados = [...VOCABULARIO].sort((a, b) => b[0].length - a[0].length);
const terminosRegex = terminosOrdenados.map(([t]) => ({
  id: slug(t),
  termino: t,
  re: new RegExp(`(?<![\\p{L}·\\[|])(${escaparRegex(t)})(?![\\p{L}·\\]])`, 'gu'),
}));


for (const tema of temasResultado) {
  for (const st of tema.subtemas) {
    for (const a of st.apartados) {
      const usados = new Set<string>();

      const enlazar = (md: string): string => {
        // Primera pasada: marcar IDs ya enlazados
        for (const m of md.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]*)?\]\]/g)) {
          usados.add(m[1]!);
        }

        // Segunda pasada: enlazar términos no usados
        for (const t of terminosRegex) {
          if (usados.has(t.id)) continue;
          const nuevo = md.replace(t.re, (match, grupo1) => {
            if (usados.has(t.id)) return match;
            usados.add(t.id);
            return `[[${t.id}|${grupo1}]]`;
          });
          if (nuevo !== md) md = nuevo;
        }
        return md;
      };

      for (const b of a.bloques as Record<string, unknown>[]) {
        if (b.tipo === 'texto' && typeof b.md === 'string') b.md = enlazar(b.md);
        if (b.tipo === 'idea' && typeof b.md === 'string') b.md = enlazar(b.md);
        if (b.tipo === 'lista' && Array.isArray(b.items)) {
          b.items = (b.items as string[]).map(enlazar);
        }
      }
    }
  }
}

// ── Paso 7: Actividades ──

const APROBADAS: Record<string, string> = {
  't8-q1': 't3-9-1', 't8-q3': 't2-3-1', 't8-q9': 't3-2-1', 't8-q11': 't3-1-1',
  't8-q16': 't1-3-1', 't8-q22': 't4-2-1', 't8-q23': 't3-4-3', 't8-q30': 't4-3-1',
  't8-q35': 't4-3-1', 't8-q37': 't4-3-1', 't8-q50': 't2-6-1',
  't8-vf1': 't3-4-2', 't8-vf2': 't3-4-1', 't8-vf4': 't1-3-1', 't8-vf9': 't4-2-1',
  't8-vf12': 't4-3-1', 't8-vf13': 't4-3-1', 't8-vf14': 't4-3-1', 't8-vf19': 't4-4-1',
  't8-vf31': 't2-6-1',
  't4-vf01': 't2-4-1', 't4-vf02': 't1-1-2', 't4-vf05': 't1-3-1', 't4-vf06': 't3-4-1',
  't4-vf08': 't4-2-1', 't4-vf11': 't4-2-1', 't4-vf12': 't4-3-1', 't4-vf13': 't4-3-1',
  't4-vf18': 't4-4-1', 't4-vf19': 't4-4-1', 't4-vf20': 't4-4-2', 't4-vf22': 't4-4-3',
  't4-vf23': 't4-5-0', 't4-vf25': 't4-5-1', 't4-vf28': 't4-1-1', 't4-vf29': 't4-3-1',
  't4-vf31': 't4-5-1', 't4-vf32': 't4-5-1',
};

const EXPLICACIONES: Record<string, string> = {
  "t8-q1": "Són formes acel·lulars: no compleixen la teoria cel·lular i no tenen metabolisme propi.",
  "t8-q3": "Les cèl·lules s'originen exclusivament per divisió d'altres cèl·lules.",
  "t8-q9": "Archaea, Bacteria i Eukarya (animals, plantes, fongs i protists).",
  "t8-q11": "Com Turdus merula: gènere i espècie, en lletra cursiva.",
  "t8-q16": "Són bacteris unicel·lulars, procariotes, autòtrofs i aeròbics, que omplen l'aire atmosfèric d'O₂.",
  "t8-q22": "Protozous (pseudoanimals), algues (pseudoplantes) i mixomicets (pseudofongs).",
  "t8-q23": "Els paramecis són protists ciliats, de forma ovalada, que viuen en aigua dolça estancada.",
  "t8-q30": "Els fongs són heteròtrofs i presenten digestió extracel·lular.",
  "t8-q35": "Els apunts posen els llevats dins els ascomicets, amb Candida albicans i la penicil·lina.",
  "t8-q37": "Simbiosi entre una alga i un fong: el fong digereix la roca i dona nutrients a l'alga, que fa la fotosíntesi.",
  "t8-q50": "La paret cel·lular és present en vegetals i bacteris; el dibuix de la cèl·lula animal no en té.",
  "t8-vf1": "Fals: poden ser patògens, però els apunts també anoten els sapròfits com a «bacteris bons per a la vida».",
  "t8-vf2": "Fals: vivien en ambients extrems, però ara n'hi ha pertot.",
  "t8-vf4": "Fals: són bacteris, procariotes, que fan la fotosíntesi.",
  "t8-vf9": "Fals: n'hi ha d'unicel·lulars i de pluricel·lulars.",
  "t8-vf12": "Fals: els fongs poden ser unicel·lulars o pluricel·lulars.",
  "t8-vf13": "Fals: els bolets són basidiomicets; també hi ha floridures i llevats.",
  "t8-vf14": "Fals: els apunts els posen dins el regne dels fongs; són una simbiosi entre una alga i un fong.",
  "t8-vf19": "Fals: els briòfits i els pteridòfits no tenen flors.",
  "t8-vf31": "Fals: la paret cel·lular és present en vegetals i bacteris, no en animals.",
  "t4-vf01": "Cert: la cèl·lula procariota no té nucli.",
  "t4-vf02": "Cert: l'heteròtrof captura aliment de l'exterior.",
  "t4-vf05": "Cert: amb els cianobacteris apareix la fotosíntesi, i omplen l'aire atmosfèric d'O₂.",
  "t4-vf06": "Cert: abans vivien en ambients extrems; ara n'hi ha pertot.",
  "t4-vf08": "Cert: els protoctists són organismes eucariotes, unicel·lulars o pluricel·lulars.",
  "t4-vf11": "Cert: els mixomicets són pseudofongs i els apunts els posen dins els protoctists.",
  "t4-vf12": "Cert: els fongs tenen paret cel·lular de quitina.",
  "t4-vf13": "Cert: els fongs presenten digestió extracel·lular.",
  "t4-vf18": "Cert: els briòfits, com la molsa, no tenen vasos conductors.",
  "t4-vf19": "Cert: els pteridòfits, com la falguera, tenen vasos conductors i no tenen flors ni llavors.",
  "t4-vf20": "Cert: amb CO₂ atmosfèric, llum solar, sals minerals i H₂O la planta obté nutrients i O₂.",
  "t4-vf22": "Cert: la part masculina és l'estam, amb antera (pol·len).",
  "t4-vf23": "Cert: els animals són pluricel·lulars, eucariotes i heteròtrofs; la paret cel·lular és de vegetals i bacteris.",
  "t4-vf25": "Cert: són animals invertebrats amb esquelet extern i apèndixs articulats.",
  "t4-vf28": "Fals: els eubacteris no tenen orgànuls, només paret cel·lular.",
  "t4-vf29": "Fals: els fongs són heteròtrofs.",
  "t4-vf31": "Fals: el cuc de terra és un anèl·lid.",
  "t4-vf32": "Fals: els coralls són cnidaris, que són animals.",
};

// Validar que todos los ids de APROBADAS tienen entrada en EXPLICACIONES
for (const id of Object.keys(APROBADAS)) {
  if (!(id in EXPLICACIONES)) {
    throw new Error(`Actividad «${id}» está en APROBADAS pero no tiene entrada en EXPLICACIONES`);
  }
}

const vocabIds = new Set(todosConceptos.map(c => c.id));

// Leer actividades antiguas para conservar ids y textos
const viejo = JSON.parse(readFileSync(DESTINO, 'utf8')) as {
  formato: number;
  generado: { por: string; fecha: string; fuentes: string[] };
  asignatura: Record<string, unknown>;
  actividades: Record<string, unknown>[];
  diagramas: unknown[];
};

const actividades: Record<string, unknown>[] = [];

for (const [id, apartado] of Object.entries(APROBADAS)) {
  const antigua = viejo.actividades.find(a => a.id === id);
  if (!antigua) {
    throw new Error(`Actividad «${id}» no encontrada en el paquete antiguo`);
  }

  // Filtrar conceptos: solo los que existen en el vocabulario nuevo
  const conceptosOriginales = (antigua.conceptos as string[]) ?? [];
  const conceptosFiltrados = conceptosOriginales.filter(c => vocabIds.has(c));

  // Sustituir [[id]] de ids inexistentes por el texto o el id
  const limpiarEnlaces = (texto: string): string => {
    return texto.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]*))?\]\]/g, (_, id, texto) => {
      if (vocabIds.has(id)) return `[[${id}|${texto || id}]]`;
      return texto || id;
    });
  };

  const act: Record<string, unknown> = {
    ...antigua,
    id,
    apartado,
    estado: 'aprobado',
    conceptos: conceptosFiltrados,
  };

  // Quitar pasaje y limpiar enlaces en textos
  delete (act as Record<string, unknown>).pasaje;

  // Limpiar enlaces en campos de texto de la actividad
  for (const key of Object.keys(act)) {
    const val = (act as Record<string, unknown>)[key];
    if (typeof val === 'string') {
      (act as Record<string, unknown>)[key] = limpiarEnlaces(val);
    }
  }

  // Sustituir explicacion por el texto de EXPLICACIONES (filtrando enlaces)
  if (id in EXPLICACIONES) {
    (act as Record<string, unknown>).explicacion = limpiarEnlaces(EXPLICACIONES[id]!);
  }

  actividades.push(act);
}

// Las actividades que no están en APROBADAS van en borrador
for (const antigua of viejo.actividades) {
  const id = (antigua as Record<string, string>).id!;
  if (APROBADAS[id]) continue;

  const conceptosFiltrados = ((antigua.conceptos as string[]) ?? []).filter(c => vocabIds.has(c));

  const act: Record<string, unknown> = {
    ...antigua,
    id,
    apartado: 't4-1-1',
    estado: 'borrador',
    conceptos: conceptosFiltrados,
  };

  delete (act as Record<string, unknown>).pasaje;

  actividades.push(act);
}

// Validar apartados de APROBADAS
for (const [id, apartado] of Object.entries(APROBADAS)) {
  if (!todosApartados.has(apartado)) {
    throw new Error(`Apartado «${apartado}» referenced by activity «${id}» does not exist`);
  }
}

// ── Paso 8: Diagramas ──

const DONDE: Record<string, string[]> = {
  't2-4-1': ['cel-procariota'],
  't4-1-1': ['cel-procariota'],
  't2-5-1': ['cel-animal'],
  't2-5-2': ['cel-vegetal'],
  't4-3-1': ['bolet'],
  't4-4-2': ['saba'],
  't4-4-3': ['flor'],
};

// Validar apartados de DONDE
for (const apartado of Object.keys(DONDE)) {
  if (!todosApartados.has(apartado)) {
    throw new Error(`Apartado «${apartado}» referenced by DONDE does not exist`);
  }
}

// Cargar diagramas de los JSON existentes
const diagramas = [
  ...JSON.parse(readFileSync('contenido/22123-ciencies-experimentals-1/diagramas-celulas.json', 'utf8')),
  ...JSON.parse(readFileSync('contenido/22123-ciencies-experimentals-1/diagramas-t4.json', 'utf8')),
] as Record<string, unknown>[];

// Insertar bloques de diagrama en los apartados
for (const tema of temasResultado) {
  for (const st of tema.subtemas) {
    for (const a of st.apartados) {
      for (const d of DONDE[a.id] ?? []) {
        (a.bloques as Record<string, unknown>[]).push({ tipo: 'diagrama', diagrama: d });
      }
    }
  }
}

// ── Paso 9: Paquete final ──

const paquete = {
  ...viejo,
  generado: { por: 'importación de los apuntes + actividades recolocadas', fecha: '2026-12-17', fuentes: [FUENTE] },
  temas: temasResultado,
  conceptos: todosConceptos,
  actividades,
  diagramas,
};

writeFileSync(DESTINO, JSON.stringify(paquete, null, 2) + '\n');

// Salida por consola
const nTemas = temasResultado.length;
const nApartados = temasResultado.reduce((a, t) => a + t.subtemas.reduce((b, s) => b + s.apartados.length, 0), 0);
const nConceptos = todosConceptos.length;
const nAprobadas = actividades.filter(a => a.estado === 'aprobado').length;
const nBorrador = actividades.filter(a => a.estado === 'borrador').length;

console.log(`Temas: ${nTemas}`);
console.log(`Apartados: ${nApartados}`);
console.log(`Conceptos: ${nConceptos}`);
console.log(`Aprobadas: ${nAprobadas}`);
console.log(`Borrador: ${nBorrador}`);

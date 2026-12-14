// Organiza una rutina de skincare escrita o pegada por la persona:
// detecta mañana / noche, reconoce el tipo de cada producto y lo ordena
// en el orden recomendado (de lo más ligero a lo más denso, SPF al final).

const CATEGORIES = [
  { key: 'oil-cleanser', rank: 1, period: 'pm', note: 'Primera limpieza', words: ['desmaquill', 'micelar', 'aceite limpiador', 'balsamo limpiador', 'bálsamo limpiador', 'cleansing oil', 'cleansing balm', 'makeup remover', 'doble limpieza'] },
  { key: 'cleanser', rank: 2, period: 'both', note: 'Limpieza', words: ['limpiador', 'limpieza', 'gel limpiador', 'espuma', 'jabon', 'jabón', 'cleanser', 'face wash', 'lavado'] },
  { key: 'exfoliant', rank: 3, period: 'pm', note: 'Exfoliación · 2 a 3 veces por semana', words: ['exfolia', 'peeling', 'aha', 'bha', 'pha', 'glicolic', 'glicólic', 'salicilic', 'salicílic', 'lactic', 'láctic', 'mandelic', 'mandélic', 'scrub'] },
  { key: 'toner', rank: 4, period: 'both', note: 'Tónico', words: ['tonico', 'tónico', 'toner', 'esencia', 'essence', 'bruma', 'mist', 'agua termal'] },
  { key: 'mask', rank: 5, period: 'pm', note: 'Mascarilla · 1 a 2 veces por semana', words: ['mascarilla', 'mask', 'sheet'] },
  { key: 'vitc', rank: 6, period: 'am', note: 'Antioxidante · mejor de mañana', words: ['vitamina c', 'vit c', 'vitamin c', 'ascorbic', 'ascórbic'] },
  { key: 'retinoid', rank: 7, period: 'pm', note: 'Retinoide · solo de noche', words: ['retinol', 'retinal', 'retinoid', 'retinoide', 'tretinoin', 'tretinoín', 'adapalen', 'bakuchiol'] },
  { key: 'serum', rank: 6.5, period: 'both', note: 'Sérum', words: ['serum', 'sérum', 'ampolla', 'niacinamid', 'hialuronic', 'hialurónic', 'hyaluronic', 'peptid', 'péptid', 'azelaic', 'azelaic', 'azelaico', 'centella', 'tratamiento', 'booster'] },
  { key: 'spot', rank: 7.5, period: 'pm', note: 'Tratamiento localizado', words: ['granito', 'granos', 'parche', 'spot', 'acne', 'acné'] },
  { key: 'eye', rank: 8, period: 'both', note: 'Contorno de ojos', words: ['contorno', 'ojos', 'ojeras', 'eye'] },
  { key: 'moisturizer', rank: 9, period: 'both', note: 'Hidratación', words: ['hidratante', 'crema', 'moistur', 'gel crema', 'aquagel', 'cerave', 'emulsion', 'emulsión', 'locion', 'loción', 'cream'] },
  { key: 'face-oil', rank: 10, period: 'pm', note: 'Sella la hidratación', words: ['aceite facial', 'face oil', 'rosa mosqueta', 'aceite de'] },
  { key: 'lips', rank: 11, period: 'both', note: 'Labios', words: ['labial', 'labios', 'lip'] },
  { key: 'spf', rank: 12, period: 'am', note: 'Última capa', words: ['protector', 'spf', 'fps', 'bloqueador', 'solar', 'sunscreen', 'sunblock', 'anthelios', 'heliocare', 'fusion water', 'uv', 'sun'] },
];

const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const AM_RE = /^(rutina\s+(de\s+)?)?(mañana|manana|am|dia|día|morning|por la mañana|de dia|de día)\b/i;
const PM_RE = /^(rutina\s+(de\s+)?)?(noche|pm|night|tarde|por la noche|antes de dormir)\b/i;
const BOTH_RE = /^(ambas|ambos|mañana y noche|am\s*\/\s*pm|am y pm)\b/i;

function classify(text) {
  const n = normalize(text);
  // El SPF y la vitamina C ganan aunque el nombre diga "crema" o "sérum".
  const order = ['spf', 'oil-cleanser', 'retinoid', 'vitc', 'exfoliant', 'eye', 'mask', 'spot', 'face-oil', 'lips', 'toner', 'cleanser', 'serum', 'moisturizer'];
  for (const key of order) {
    const cat = CATEGORIES.find((c) => c.key === key);
    if (cat.words.some((w) => {
      const nw = normalize(w);
      return nw.length <= 3 ? new RegExp(`(^|[^a-z])${nw}([^a-z]|$)`).test(n) : n.includes(nw);
    })) return cat;
  }
  return null;
}

// Marca de momento dentro de la línea: "(noche)", "- solo mañana", "am/pm".
function inlinePeriod(line) {
  const n = normalize(line);
  const hasAm = /(\(|\s|-|,|\/)(am|manana|dia|de dia|morning)(\)|\s|$|,|\/)/.test(` ${n} `);
  const hasPm = /(\(|\s|-|,|\/)(pm|noche|night)(\)|\s|$|,|\/)/.test(` ${n} `);
  if (hasAm && hasPm) return 'both';
  if (hasAm) return 'am';
  if (hasPm) return 'pm';
  return null;
}

function cleanName(line) {
  let t = line
    .replace(/^\s*(?:[-*•·▪◦–—>]+|\d+\s*[.)-]|paso\s*\d+\s*[:.)-]?)\s*/i, '')
    .replace(/\((?:\s*(?:am|pm|mañana|manana|noche|día|dia|ambas|am\s*\/\s*pm|solo\s+\w+)\s*)\)/gi, '')
    .replace(/\s+-\s+(?:solo\s+)?(?:am|pm|mañana|noche|de noche|de día|de dia)\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  t = t.replace(/[.;,:]+$/, '').trim();
  t = t.replace(/\b(spf|fps|bha|aha|pha)\b/gi, (m) => m.toUpperCase());
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DAY_WORDS = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// "Lunes y jueves", "Martes", "Lunes a viernes".
export function daysLabel(days) {
  if (!days || days.length === 7) return 'Todos los días';
  const order = [1, 2, 3, 4, 5, 6, 0];
  const names = order.filter((d) => days.includes(d)).map((d) => DAY_NAMES[d]);
  if (names.length === 1) return names[0];
  const txt = `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return txt.charAt(0) + txt.slice(1).toLowerCase();
}

// Quita emojis y adornos ("☀️ RUTINA DE MAÑANA" -> "RUTINA DE MAÑANA").
const stripSymbols = (t) =>
  t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{2E3B}\u{2E3A}]/gu, '').trim();

const titleCase = (t) => {
  const low = t.toLowerCase();
  return low.charAt(0).toUpperCase() + low.slice(1);
};

// Encabezado de días: "LUNES – RETINOL", "Martes y viernes: hidratación",
// "Lunes a viernes", "Todos los días".
function parseDaysHeader(line) {
  const n = normalize(line).replace(/[*#]/g, '').trim();
  if (/^(todos los dias|diario|cada dia|a diario)\b/.test(n)) {
    const rest = line.replace(/^[^–—:\-]*/, '').replace(/^[\s–—:\-]+/, '').trim();
    return { days: ALL_DAYS, label: rest ? titleCase(rest) : '' };
  }
  const m = n.match(/^((?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)(?:\s*(?:,|y|e|\/|a|al)\s*(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo))*)\s*(?:[–—:\-]\s*(.*))?$/);
  if (!m) return null;
  const words = m[1].split(/\s*(?:,|\by\b|\be\b|\/)\s*/);
  const days = new Set();
  words.forEach((w) => {
    const range = w.match(/^(\w+)\s+(?:a|al)\s+(\w+)$/);
    if (range && range[1] in DAY_WORDS && range[2] in DAY_WORDS) {
      let d = DAY_WORDS[range[1]];
      const end = DAY_WORDS[range[2]];
      for (let k = 0; k < 7; k++) {
        days.add(d);
        if (d === end) break;
        d = (d + 1) % 7;
      }
    } else if (w.trim() in DAY_WORDS) days.add(DAY_WORDS[w.trim()]);
  });
  if (!days.size) return null;
  // La etiqueta conserva acentos: se toma del texto original tras el guion.
  const dash = line.search(/[–—:]|\s-\s/);
  const label = dash >= 0 ? line.slice(dash).replace(/^[\s–—:\-]+/, '').trim() : '';
  return { days: [...days].sort(), label: label ? titleCase(label) : '' };
}

// Convierte el texto en { am, pm, tips, notes, themes }. Cada paso es
// { text, note, days? } (days solo si no es todos los días), ya ordenado.
export function organizeSkinRoutine(raw) {
  const items = [];
  const notes = [];
  const themes = { am: {}, pm: {} };
  let section = null;
  let days = null;
  let label = '';
  let block = 0;
  let inNotes = false;
  let lines = raw.replace(/\r/g, '').split('\n');
  // Un solo renglón con comas: "limpiador, sérum, crema, protector".
  if (lines.filter((l) => l.trim()).length === 1 && lines.join('').includes(',')) lines = lines.join('').split(',');

  const startBlock = () => { block += 1; };

  for (const rawLine of lines) {
    const line = stripSymbols(rawLine.trim());
    if (!line || /^[-_=~.·•*\s]+$/.test(line)) continue;
    const head = line.replace(/^[#*\-•\s]+/, '').replace(/[*]/g, '').trim();
    const nHead = normalize(head);

    if (/^(notas|nota|tips|consejos|recomendaciones|importante)\b/.test(nHead)) { inNotes = true; continue; }
    if (/^objetivo\b/.test(nHead)) { notes.push(cleanName(head)); continue; }
    if (inNotes) {
      const n = cleanName(head);
      if (n) notes.push(n);
      continue;
    }
    // Título general: "MI RUTINA DE SKINCARE".
    if (/^(mi\s+)?rutina(\s+de)?\s+(skin\s*care|skincare|cuidado|facial|de la piel)\b/.test(nHead)) continue;

    const headerMatch = head.match(AM_RE) ? 'am' : head.match(PM_RE) ? 'pm' : head.match(BOTH_RE) ? 'both' : null;
    if (headerMatch) {
      section = headerMatch;
      days = null;
      label = '';
      startBlock();
      // "Mañana: limpiador, sérum, protector" en un solo renglón.
      const rest = head.replace(AM_RE, '').replace(PM_RE, '').replace(BOTH_RE, '').replace(/^[\s:.\-–—]+/, '').trim();
      if (rest.length >= 3) {
        rest.split(/[,;+]/).map(cleanName).filter(Boolean).forEach((name) => {
          items.push({ name, period: headerMatch, days: null, block, numbered: false });
        });
      }
      continue;
    }

    const dh = parseDaysHeader(head);
    if (dh) {
      days = dh.days;
      label = dh.label;
      startBlock();
      const per = section || 'pm';
      if (label && days.length < 7) days.forEach((d) => { themes[per][d] = label; });
      continue;
    }

    const name = cleanName(line);
    if (!name || name.length < 2) continue;
    items.push({ name, period: inlinePeriod(line) || section, days, block, numbered: /^\s*\d+\s*[.)-]/.test(line) });
  }

  // Posición relativa dentro de su bloque (0 = primero, 1 = último).
  const blockLen = {};
  items.forEach((it) => { blockLen[it.block] = (blockLen[it.block] || 0) + 1; });
  const seenInBlock = {};
  items.forEach((it, idx) => {
    const k = seenInBlock[it.block] || 0;
    seenInBlock[it.block] = k + 1;
    it.pos = blockLen[it.block] > 1 ? k / (blockLen[it.block] - 1) : 0.5;
    it.idx = idx;
  });

  const build = (period) => {
    const list = items.filter((it) => {
      const per = it.period || (classify(it.name) || { period: 'both' }).period;
      return per === period || per === 'both';
    });
    // Junta el mismo producto de distintos días ("CeraVe" y "CeraVe Moisturising Cream").
    const merged = [];
    list.forEach((it) => {
      const n = normalize(it.name).replace(/[^a-z0-9% ]/g, '').trim();
      const found = merged.find((m) => m.key === n || m.key.startsWith(`${n} `) || n.startsWith(`${m.key} `));
      if (found) {
        if (n.length > found.key.length) { found.key = n; found.text = it.name; }
        found.allDays = found.allDays || !it.days;
        (it.days || []).forEach((d) => found.days.add(d));
        found.pos.push(it.pos);
        found.numbered = found.numbered && it.numbered;
      } else {
        merged.push({ key: n, text: it.name, days: new Set(it.days || []), allDays: !it.days, pos: [it.pos], idx: it.idx, numbered: it.numbered });
      }
    });
    const keepUserOrder = merged.length > 0 && merged.filter((m) => m.numbered).length >= merged.length / 2;
    const steps = merged.map((m) => {
      const cat = classify(m.text);
      const d = m.allDays || m.days.size === 7 ? null : [...m.days].sort();
      const catNote = cat ? cat.note : 'Paso personalizado';
      return {
        text: m.text,
        note: d ? `${daysLabel(d)}${cat ? ` · ${catNote.split(' · ')[0]}` : ''}` : catNote,
        days: d,
        cat: cat ? cat.key : null,
        rank: cat ? cat.rank : 8.7,
        pos: m.pos.reduce((a, b) => a + b, 0) / m.pos.length,
        idx: m.idx,
      };
    });
    // Con pasos numerados se respeta el orden de la persona, pero la
    // limpieza siempre va primero y el protector solar siempre al final.
    const pin = (st) => (st.cat === 'oil-cleanser' ? -2 : st.cat === 'cleanser' ? -1 : st.cat === 'spf' ? 2 : 0);
    steps.sort(keepUserOrder ? (a, b) => pin(a) - pin(b) || a.pos - b.pos || a.idx - b.idx : (a, b) => a.rank - b.rank || a.idx - b.idx);
    return steps;
  };

  const am = build('am');
  const pm = build('pm');

  const tips = [];
  const find = (list, key) => list.filter((s) => s.cat === key);
  const overlap = (a, b) => a.some((x) => b.some((y) => !x.days || !y.days || x.days.some((d) => y.days.includes(d))));
  if (am.length && !find(am, 'spf').length) tips.push('No encontramos protector solar en tu mañana. Es el paso que más protege tu piel.');
  if (find(am, 'retinoid').length) tips.push('El retinol va mejor de noche: el sol lo vuelve menos efectivo y puede irritar.');
  if (overlap(find(pm, 'retinoid'), find(pm, 'exfoliant'))) tips.push('Usa el exfoliante y el retinol en noches distintas para no irritar la piel.');
  if (find(pm, 'spf').length) tips.push('El protector solar no hace falta de noche.');

  const strip = (list) => list.map(({ text, note, days: d }) => (d ? { text, note, days: d } : { text, note }));
  return { am: strip(am), pm: strip(pm), tips, notes, themes };
}

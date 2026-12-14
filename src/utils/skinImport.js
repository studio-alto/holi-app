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
  { key: 'moisturizer', rank: 9, period: 'both', note: 'Hidratación', words: ['hidratante', 'crema', 'moistur', 'gel crema', 'emulsion', 'emulsión', 'locion', 'loción', 'cream'] },
  { key: 'face-oil', rank: 10, period: 'pm', note: 'Sella la hidratación', words: ['aceite facial', 'face oil', 'rosa mosqueta', 'aceite de'] },
  { key: 'lips', rank: 11, period: 'both', note: 'Labios', words: ['labial', 'labios', 'lip'] },
  { key: 'spf', rank: 12, period: 'am', note: 'Última capa', words: ['protector', 'spf', 'fps', 'bloqueador', 'solar', 'sunscreen', 'sunblock', 'anthelios', 'heliocare', 'fusion water', 'uv', 'sun'] },
];

const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const AM_RE = /^(rutina\s+(de\s+)?)?(mañana|manana|am|dia|día|morning|por la mañana|de dia|de día)\b/i;
const PM_RE = /^(rutina\s+(de\s+)?)?(noche|pm|night|tarde|por la noche|antes de dormir)\b/i;
const BOTH_RE = /^(ambas|ambos|mañana y noche|am\s*\/\s*pm|am y pm|siempre|diario|todos los dias|todos los días)\b/i;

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

// Convierte el texto en { am: [...], pm: [...], tips: [...] } con pasos
// { text, note } ya ordenados.
export function organizeSkinRoutine(raw) {
  const items = [];
  let section = null;
  let lines = raw.replace(/\r/g, '').split('\n');
  // Un solo renglón con comas: "limpiador, sérum, crema, protector".
  if (lines.filter((l) => l.trim()).length === 1 && lines.join('').includes(',')) lines = lines.join('').split(',');

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;
    const head = line.replace(/^[#*\-•\s]+/, '').replace(/[*]/g, '');
    const headerMatch = head.match(AM_RE) ? 'am' : head.match(PM_RE) ? 'pm' : head.match(BOTH_RE) ? 'both' : null;
    if (headerMatch) {
      // "Mañana: limpiador, sérum, protector" en un solo renglón.
      const rest = head.replace(AM_RE, '').replace(PM_RE, '').replace(BOTH_RE, '').replace(/^[\s:.\-–—]+/, '').trim();
      if (!rest || rest.length < 3) {
        section = headerMatch;
        continue;
      }
      section = headerMatch;
      for (const part of rest.split(/[,;+]/)) {
        const name = cleanName(part);
        if (name) items.push({ name, period: headerMatch });
      }
      continue;
    }
    const name = cleanName(line);
    if (!name || name.length < 2) continue;
    items.push({ name, period: inlinePeriod(line) || section });
  }

  const am = [];
  const pm = [];
  items.forEach((it, idx) => {
    const cat = classify(it.name);
    const period = it.period || (cat ? cat.period : 'both');
    const step = { text: it.name, note: cat ? cat.note : 'Paso personalizado', rank: cat ? cat.rank : 8.7, cat: cat ? cat.key : null, idx };
    if (period === 'am' || period === 'both') am.push({ ...step });
    if (period === 'pm' || period === 'both') pm.push({ ...step });
  });

  const tidy = (list) => {
    const seen = new Set();
    return list
      .filter((s) => {
        const k = normalize(s.text);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => a.rank - b.rank || a.idx - b.idx);
  };

  const amSorted = tidy(am);
  const pmSorted = tidy(pm);

  const tips = [];
  const has = (list, key) => list.some((s) => s.cat === key);
  if (amSorted.length && !has(amSorted, 'spf')) tips.push('No encontramos protector solar en tu mañana. Es el paso que más protege tu piel.');
  if (has(amSorted, 'retinoid')) tips.push('El retinol va mejor de noche: el sol lo vuelve menos efectivo y puede irritar.');
  if (has(pmSorted, 'retinoid') && has(pmSorted, 'exfoliant')) tips.push('Usa el exfoliante y el retinol en noches distintas para no irritar la piel.');
  if (has(pmSorted, 'spf')) tips.push('El protector solar no hace falta de noche.');

  const strip = (list) => list.map(({ text, note }) => ({ text, note }));
  return { am: strip(amSorted), pm: strip(pmSorted), tips };
}

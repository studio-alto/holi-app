export const MOODS = [
  { emoji: '😊', label: 'Feliz', key: 'happy' },
  { emoji: '😌', label: 'Tranquila', key: 'calm' },
  { emoji: '😐', label: 'Neutral', key: 'neutral' },
  { emoji: '😔', label: 'Triste', key: 'sad' },
  { emoji: '😴', label: 'Cansada', key: 'sleepy' },
];

const MOOD_COLOR_MAP = {
  '😊': { c: '#4c9a6a', bg: '#e3f3e7' },
  '😌': { c: '#5b9bd5', bg: '#e7f1fb' },
  '😐': { c: '#c4954a', bg: '#f7ecdb' },
  '😔': { c: '#5b7ea3', bg: '#e6edf4' },
  '😴': { c: '#9b8ec4', bg: '#eeeafa' },
};

const MOOD_KEY_BY_EMOJI = Object.fromEntries(MOODS.map((m) => [m.emoji, m.key]));

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// "hoy", "ayer", "hace 3 días" o la fecha, según cuándo se escribió.
export function entryDateLabel(e, now = new Date()) {
  if (!e.ts) return e.date || '';
  const d = new Date(e.ts);
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diff <= 0) return 'hoy';
  if (diff === 1) return 'ayer';
  if (diff < 7) return `hace ${diff} días`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function computeDiaryDerived(state) {
  const moods = MOODS.map((m) => {
    const selected = state.diary.mood === m.emoji;
    const colors = MOOD_COLOR_MAP[m.emoji];
    return {
      emoji: m.emoji,
      label: m.label,
      moodKey: m.key,
      selected,
      iconColor: selected ? colors.c : 'var(--text-2)',
      bg: selected ? colors.bg : 'var(--surface2)',
      border: selected ? colors.c : 'var(--border)',
    };
  });

  const entries = state.diary.entries.map((e) => ({ ...e, date: entryDateLabel(e), moodKey: MOOD_KEY_BY_EMOJI[e.mood] || 'neutral' }));

  return { moods, entries };
}

// Tendencias de ánimo de las últimas 4 semanas, a partir de las entradas del
// diario (la última de cada día manda).
export function computeMoodTrends(state, now = new Date()) {
  const entries = (state.diary.entries || []).filter((e) => e.ts && e.mood);
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const today = startOf(now);
  // Cuadrícula de 4 semanas que termina hoy, empezando en lunes.
  const offset = (today.getDay() + 6) % 7; // días desde el lunes
  const first = new Date(today);
  first.setDate(first.getDate() - offset - 21);

  const byDay = {};
  entries
    .slice()
    .sort((a, b) => a.ts - b.ts)
    .forEach((e) => {
      byDay[startOf(new Date(e.ts)).getTime()] = e.mood;
    });

  const cells = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(first);
    d.setDate(first.getDate() + i);
    const future = d > today;
    const mood = byDay[d.getTime()] || null;
    return { key: d.getTime(), day: d.getDate(), future, isToday: d.getTime() === today.getTime(), mood, color: mood ? MOOD_COLOR_MAP[mood].c : null, bg: mood ? MOOD_COLOR_MAP[mood].bg : null };
  });

  const counts = MOODS.map((m) => ({ ...m, count: cells.filter((c) => c.mood === m.emoji).length, color: MOOD_COLOR_MAP[m.emoji].c }));
  const total = counts.reduce((a, c) => a + c.count, 0);
  const top = total ? counts.reduce((a, c) => (c.count > a.count ? c : a)) : null;
  const goodDays = counts.filter((c) => c.key === 'happy' || c.key === 'calm').reduce((a, c) => a + c.count, 0);

  return { cells, counts, total, top, goodPct: total ? Math.round((goodDays / total) * 100) : 0 };
}

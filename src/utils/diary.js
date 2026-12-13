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

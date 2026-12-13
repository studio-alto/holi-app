// Horarios reales de medicamentos: varias tomas al día y días de la semana.
//
// Modelo de cada medicamento:
//   freq:       'Diario' | 'Cada 8 horas' | 'Cada 12 horas' | 'Semanal'
//   times:      ['08:00', '16:00', ...]   horas de cada toma
//   weekday:    0-6 (domingo = 0)          solo para 'Semanal'
//   takenTimes: ['08:00']                  tomas marcadas hoy
// Medicamentos guardados antes (solo `time` y `taken`) siguen funcionando.

export const WEEKDAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const WEEKDAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const STEP_HOURS = { 'Cada 8 horas': 8, 'Cada 12 horas': 12 };

export const toMin = (t) => {
  const [h, m] = String(t || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const fromMin = (min) => {
  const v = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

export function formatTime12h(time) {
  const [h, m] = String(time || '00:00').split(':').map(Number);
  const period = h >= 12 ? 'pm' : 'am';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

// Horas que corresponden a una frecuencia a partir de la primera toma.
export function timesForFreq(freq, first, current = []) {
  const step = STEP_HOURS[freq];
  if (step) {
    const n = 24 / step;
    return Array.from({ length: n }, (_, i) => fromMin(toMin(first) + i * step * 60));
  }
  if (freq === 'Semanal') return [first];
  // Diario: conserva las horas extra que la persona haya agregado.
  const rest = current.slice(1).filter((t) => t !== first);
  return [first, ...rest];
}

export function medTimes(m) {
  const list = Array.isArray(m.times) && m.times.length ? m.times : m.time ? [m.time] : [];
  return [...new Set(list)].sort((a, b) => toMin(a) - toMin(b));
}

export function isDueOn(m, date = new Date()) {
  if (m.freq !== 'Semanal') return true;
  return (typeof m.weekday === 'number' ? m.weekday : date.getDay()) === date.getDay();
}

export function takenTimesOf(m) {
  if (Array.isArray(m.takenTimes)) return m.takenTimes;
  return m.taken ? medTimes(m) : [];
}

// Tomas de hoy: [{ time, taken }]. Vacío si hoy no toca.
export function dosesToday(m, date = new Date()) {
  if (!isDueOn(m, date)) return [];
  const taken = takenTimesOf(m);
  const times = medTimes(m);
  if (times.length === 0) return [{ time: null, taken: taken.length > 0 || !!m.taken }];
  return times.map((time) => ({ time, taken: taken.includes(time) }));
}

export function doseCounts(meds, date = new Date()) {
  let total = 0;
  let taken = 0;
  (meds || []).forEach((m) => {
    dosesToday(m, date).forEach((d) => {
      total += 1;
      if (d.taken) taken += 1;
    });
  });
  return { total, taken };
}

export function scheduleLabel(m) {
  const times = medTimes(m).map(formatTime12h).join(', ');
  if (m.freq === 'Semanal') {
    const day = typeof m.weekday === 'number' ? WEEKDAY_NAMES[m.weekday] : '';
    return `Cada ${day} · ${times}`;
  }
  if (m.freq === 'Diario') return medTimes(m).length > 1 ? `${medTimes(m).length} veces al día · ${times}` : `Diario · ${times}`;
  return `${m.freq} · ${times}`;
}

// La próxima toma pendiente (hoy o el próximo día que toque).
export function getNextDose(meds, now = new Date()) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let offset = 0; offset < 8; offset++) {
    const day = new Date(now);
    day.setDate(day.getDate() + offset);
    const candidates = [];
    (meds || []).forEach((m) => {
      const doses = offset === 0 ? dosesToday(m, day) : isDueOn(m, day) ? medTimes(m).map((time) => ({ time, taken: false })) : [];
      doses.forEach((d) => {
        if (!d.time || d.taken) return;
        if (offset === 0 && toMin(d.time) < nowMin - 60) return; // ya pasó hace rato
        candidates.push({ med: m, time: d.time });
      });
    });
    if (candidates.length) {
      candidates.sort((a, b) => toMin(a.time) - toMin(b.time));
      return { ...candidates[0], offset };
    }
  }
  return null;
}

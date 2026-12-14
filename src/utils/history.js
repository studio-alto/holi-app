import { stepsForDay } from './skincare';
import { doseCounts } from './medSchedule';
// Registro diario real de Holí.
//
// Cada día se guarda un resumen en state.history['YYYY-MM-DD'] y, al cambiar
// de día, se reinician los contadores (agua, medicamentos tomados, pasos de
// piel y series de ejercicio). Con ese historial se calculan la racha, los
// porcentajes semanales y los gráficos, en lugar de usar datos de ejemplo.

const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAY_LETTER_MON_FIRST = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const HISTORY_KEEP_DAYS = 400;

function pad(n) {
  return String(n).padStart(2, '0');
}

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

const isRoutineDone = (r) => r.exercises.length > 0 && r.exercises.every((ex) => ex.done >= ex.sets);

// Resumen del día en curso, a partir del estado "vivo".
export function snapshotToday(state) {
  const meds = state.meds || [];
  const am = stepsForDay((state.skincare && state.skincare.am) || []);
  const pm = stepsForDay((state.skincare && state.skincare.pm) || []);
  const activeRoutines = (state.routines || []).filter((r) => (state.selectedRoutineIds || []).includes(r.id));
  const today = dateKey();

  return {
    water: state.waterTodayMl || 0,
    waterGoal: state.waterGoalMl || 2000,
    medsTotal: doseCounts(meds).total,
    medsTaken: doseCounts(meds).taken,
    skinAm: am.length > 0 && am.every((s) => s.done),
    skinPm: pm.length > 0 && pm.every((s) => s.done),
    exercise: activeRoutines.length > 0 && activeRoutines.every(isRoutineDone),
    frase: typeof state.devocionalReadKey === 'string' && state.devocionalReadKey.startsWith(today),
  };
}

// Un día "cuenta" para la racha si se cumplió al menos un hábito completo.
export function dayCounts(s) {
  if (!s) return false;
  return (
    s.water >= s.waterGoal ||
    (s.medsTotal > 0 && s.medsTaken === s.medsTotal) ||
    s.skinAm ||
    s.skinPm ||
    s.exercise ||
    s.frase
  );
}

// Si cambió el día desde la última vez, guarda el resumen y reinicia los
// contadores diarios. Devuelve el parche a aplicar, o null si no hay cambio.
export function rolloverPatch(state, now = new Date()) {
  const today = dateKey(now);
  if (state.currentDay === today) return null;
  if (!state.currentDay) return { currentDay: today };

  const history = { ...(state.history || {}), [state.currentDay]: snapshotToday(state) };
  const cutoff = dateKey(addDays(now, -HISTORY_KEEP_DAYS));
  Object.keys(history).forEach((k) => {
    if (k < cutoff) delete history[k];
  });

  return {
    currentDay: today,
    history,
    waterTodayMl: 0,
    waterLog: [],
    meds: (state.meds || []).map((m) => ({ ...m, taken: false, takenTimes: [] })),
    skincare: {
      ...state.skincare,
      am: (state.skincare.am || []).map((s) => ({ ...s, done: false })),
      pm: (state.skincare.pm || []).map((s) => ({ ...s, done: false })),
    },
    routines: (state.routines || []).map((r) => ({ ...r, exercises: r.exercises.map((ex) => ({ ...ex, done: 0 })) })),
  };
}

// Últimos n días (del más antiguo a hoy). Hoy usa los datos en vivo.
export function lastDays(state, n, now = new Date()) {
  const history = state.history || {};
  return Array.from({ length: n }, (_, i) => {
    const d = addDays(now, i - (n - 1));
    const key = dateKey(d);
    const isToday = i === n - 1;
    return { key, date: d, isToday, snap: isToday ? snapshotToday(state) : history[key] || null };
  });
}

export function computeStreaks(state, now = new Date()) {
  const history = state.history || {};
  const todaySnap = snapshotToday(state);
  const todayCounts = dayCounts(todaySnap);

  // Racha actual: si hoy todavía no cuenta, no se rompe hasta que termine el día.
  let streak = todayCounts ? 1 : 0;
  for (let i = 1; i < 1000; i++) {
    const key = dateKey(addDays(now, -i));
    if (!dayCounts(history[key])) break;
    streak++;
  }

  // Racha más larga registrada.
  const keys = Object.keys(history).filter((k) => dayCounts(history[k])).sort();
  if (todayCounts) keys.push(dateKey(now));
  let longest = 0;
  let run = 0;
  let prev = null;
  keys.forEach((k) => {
    const [y, m, d] = k.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    run = prev && dateKey(addDays(prev, 1)) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = cur;
  });

  return { streak, longestStreak: Math.max(longest, streak) };
}

// Estado "para mostrar": reemplaza los datos de ejemplo por valores reales.
export function withRealStats(state, now = new Date()) {
  const week = lastDays(state, 7, now);

  const waterHistory = week.map((d) => ({
    day: DAY_SHORT[d.date.getDay()],
    ml: d.snap ? d.snap.water : 0,
    goal: d.snap ? d.snap.waterGoal : state.waterGoalMl,
  }));

  const medDays = week.filter((d) => d.snap && d.snap.medsTotal > 0);
  const medsTotal = medDays.reduce((a, d) => a + d.snap.medsTotal, 0);
  const medsTaken = medDays.reduce((a, d) => a + d.snap.medsTaken, 0);
  const medWeekPct = medsTotal ? Math.round((medsTaken / medsTotal) * 100) : 0;

  const skinHistory = week.map((d) => ({
    day: DAY_SHORT[d.date.getDay()],
    am: !!(d.snap && d.snap.skinAm),
    pm: !!(d.snap && d.snap.skinPm),
  }));

  // Semana de ejercicio de lunes a domingo.
  const mondayOffset = (now.getDay() + 6) % 7;
  const exWeek = DAY_LETTER_MON_FIRST.map((day, i) => {
    const d = addDays(now, i - mondayOffset);
    const key = dateKey(d);
    const isToday = key === dateKey(now);
    const snap = isToday ? snapshotToday(state) : (state.history || {})[key];
    return { day, done: !!(snap && snap.exercise) };
  });

  const { streak, longestStreak } = computeStreaks(state, now);

  return {
    ...state,
    streak,
    longestStreak,
    medWeekPct,
    waterHistory,
    exWeek,
    skincare: { ...state.skincare, history: skinHistory },
  };
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 365];

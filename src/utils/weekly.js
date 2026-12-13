// Resumen semanal: últimos 7 días (hoy incluido) comparados con los 7 anteriores.
import { lastDays, dayCounts } from './history';

function summarize(days) {
  const withData = days.filter((d) => d.snap);
  const s = (fn) => withData.reduce((acc, d) => acc + (fn(d.snap) ? 1 : 0), 0);
  const medsDays = withData.filter((d) => d.snap.medsTotal > 0);
  const medsTaken = medsDays.reduce((a, d) => a + d.snap.medsTaken, 0);
  const medsTotal = medsDays.reduce((a, d) => a + d.snap.medsTotal, 0);
  const waterTotal = withData.reduce((a, d) => a + (d.snap.water || 0), 0);
  return {
    activeDays: s(dayCounts),
    waterGoalDays: s((x) => x.water >= x.waterGoal),
    waterAvg: withData.length ? Math.round(waterTotal / withData.length) : 0,
    medsPct: medsTotal ? Math.round((medsTaken / medsTotal) * 100) : null,
    skinDays: s((x) => x.skinAm || x.skinPm),
    exerciseDays: s((x) => x.exercise),
    fraseDays: s((x) => x.frase),
  };
}

const WEEKDAY = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function computeWeekly(state, now = new Date()) {
  const fourteen = lastDays(state, 14, now);
  const prev = fourteen.slice(0, 7);
  const week = fourteen.slice(7);
  const cur = summarize(week);
  const before = summarize(prev);

  const days = week.map((d) => ({
    key: d.key,
    label: WEEKDAY[d.date.getDay()],
    isToday: d.isToday,
    done: dayCounts(d.snap),
    score: d.snap
      ? [d.snap.water >= d.snap.waterGoal, d.snap.medsTotal > 0 && d.snap.medsTaken === d.snap.medsTotal, d.snap.skinAm || d.snap.skinPm, d.snap.exercise, d.snap.frase].filter(Boolean).length
      : 0,
  }));
  const best = days.reduce((b, d) => (d.score > (b ? b.score : 0) ? d : b), null);

  let message;
  if (cur.activeDays === 7) message = '¡Siete de siete! Te cuidaste todos los días 💙';
  else if (cur.activeDays >= 6) message = 'Una semana preciosa. Te cuidaste casi todos los días 💙';
  else if (cur.activeDays >= 4) message = 'Vas muy bien. La constancia se está volviendo hábito.';
  else if (cur.activeDays >= 1) message = 'Cada día cuenta. Esta semana es una nueva oportunidad.';
  else message = 'Esta semana empieza contigo. Un pequeño paso hoy ya es un buen comienzo.';

  const diff = cur.activeDays - before.activeDays;
  const range = `${week[0].date.toLocaleDateString('es', { day: 'numeric', month: 'short' })} – ${week[6].date.toLocaleDateString('es', { day: 'numeric', month: 'short' })}`;

  return { cur, before, diff, days, best: best && best.score > 0 ? best : null, message, range };
}

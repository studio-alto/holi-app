import { scheduleLabel } from './medSchedule';
// Reporte en PDF: arma una página de resumen y abre el diálogo de impresión
// del sistema. En iPhone, desde ahí se elige "Guardar en Archivos" o se
// comparte como PDF; en computador, "Guardar como PDF".

import { lastDays, computeStreaks } from './history';
import { entryDateLabel } from './diary';

const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const check = (b) => (b ? '✓' : '—');

export function buildReportHtml(state, now = new Date()) {
  const days = lastDays(state, 14, now);
  const { streak, longestStreak } = computeStreaks(state, now);
  const counted = days.filter((d) => d.snap);
  const waterAvg = counted.length ? Math.round(counted.reduce((a, d) => a + d.snap.water, 0) / counted.length) : 0;
  const medT = counted.reduce((a, d) => a + d.snap.medsTotal, 0);
  const medK = counted.reduce((a, d) => a + d.snap.medsTaken, 0);
  const exDays = counted.filter((d) => d.snap.exercise).length;
  const skinDays = counted.filter((d) => d.snap.skinAm || d.snap.skinPm).length;

  const rows = days
    .slice()
    .reverse()
    .map((d) => {
      const s = d.snap;
      const label = `${DAY_SHORT[d.date.getDay()]} ${d.date.getDate()}/${d.date.getMonth() + 1}${d.isToday ? ' (hoy)' : ''}`;
      if (!s) return `<tr><td>${label}</td><td colspan="5" class="muted">Sin registro</td></tr>`;
      return `<tr><td>${label}</td><td>${s.water} ml</td><td>${s.medsTotal ? `${s.medsTaken}/${s.medsTotal}` : '—'}</td><td>${check(s.skinAm)} / ${check(s.skinPm)}</td><td>${check(s.exercise)}</td><td>${check(s.frase)}</td></tr>`;
    })
    .join('');

  const meds = (state.meds || [])
    .map((m) => `<li><b>${esc(m.name)}</b> · ${esc(m.dose || '')} · ${esc(scheduleLabel(m))}</li>`)
    .join('');

  const diary = (state.diary.entries || [])
    .slice(0, 10)
    .map((e) => `<li><span class="muted">${esc(entryDateLabel(e, now))}</span> ${esc(e.mood)} ${esc(e.text)}</li>`)
    .join('');

  return `
    <div class="r-head">
      <div class="r-brand">Holí</div>
      <div class="muted">Reporte de bienestar · ${now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
      ${state.obName ? `<div class="r-name">${esc(state.obName)}</div>` : ''}
    </div>
    <div class="r-kpis">
      <div><b>${streak}</b><span>días de racha</span></div>
      <div><b>${longestStreak}</b><span>racha más larga</span></div>
      <div><b>${waterAvg} ml</b><span>agua promedio</span></div>
      <div><b>${medT ? Math.round((medK / medT) * 100) : 0}%</b><span>medicamentos</span></div>
      <div><b>${exDays}</b><span>días de ejercicio</span></div>
      <div><b>${skinDays}</b><span>días de skincare</span></div>
    </div>
    <h2>Últimos 14 días</h2>
    <table>
      <thead><tr><th>Día</th><th>Agua</th><th>Medicamentos</th><th>Piel AM / PM</th><th>Ejercicio</th><th>Frase</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    ${meds ? `<h2>Medicamentos</h2><ul>${meds}</ul>` : ''}
    ${diary ? `<h2>Diario</h2><ul>${diary}</ul>` : ''}
    <div class="muted r-foot">Generado por Holí. Este reporte no reemplaza la opinión de un profesional de la salud.</div>
  `;
}

export function printReport(state) {
  let el = document.getElementById('print-report');
  if (!el) {
    el = document.createElement('div');
    el.id = 'print-report';
    document.body.appendChild(el);
  }
  el.innerHTML = buildReportHtml(state);
  const prevTitle = document.title;
  document.title = `Holí - reporte ${new Date().toISOString().slice(0, 10)}`;
  const cleanup = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // Un pequeño respiro para que el navegador pinte el reporte antes de imprimir.
  setTimeout(() => window.print(), 50);
}

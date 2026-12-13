import { BackIcon } from '../icons/Icons';
import { computeWeekly } from '../../utils/weekly';

function Row({ emoji, label, value, sub, last }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: last ? 'none' : '0.5px solid var(--border)' }}>
      <div style={{ width: 36, height: 36, borderRadius: 12, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>{emoji}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>{label}</div>
        {sub && <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 1 }}>{sub}</div>}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', flexShrink: 0 }}>{value}</div>
    </div>
  );
}

export default function SemanaScreen({ state, onNavigate }) {
  const w = computeWeekly(state);
  const { cur } = w;
  const trend =
    w.diff > 0 ? `↑ ${w.diff} ${w.diff === 1 ? 'día más' : 'días más'} que la semana pasada` : w.diff < 0 ? `${Math.abs(w.diff)} ${Math.abs(w.diff) === 1 ? 'día menos' : 'días menos'} que la semana pasada` : 'Igual que la semana pasada';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          onClick={() => onNavigate('progreso')}
          aria-label="Volver"
          style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
        >
          <BackIcon />
        </button>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>Tu semana</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{w.range}</div>
        </div>
      </div>

      <div style={{ borderRadius: 22, padding: 20, background: 'linear-gradient(140deg,#91C2F4 0%,#3788D3 100%)', color: '#fff', boxShadow: '0 8px 24px rgba(55,136,211,0.28)' }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.6, opacity: 0.85 }}>DÍAS QUE TE CUIDASTE</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
          <span style={{ fontSize: 44, fontWeight: 700, lineHeight: 1 }}>{cur.activeDays}</span>
          <span style={{ fontSize: 16, fontWeight: 600, opacity: 0.9 }}>de 7</span>
        </div>
        <div style={{ fontSize: 12, opacity: 0.9, marginTop: 4 }}>{trend}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          {w.days.map((d) => (
            <div key={d.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
                  background: d.done ? '#fff' : 'rgba(255,255,255,0.18)', color: d.done ? '#3788D3' : '#fff',
                  border: d.isToday ? '2px solid #fff' : '2px solid transparent', fontWeight: 700,
                }}
              >
                {d.done ? '✓' : ''}
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 600, opacity: d.isToday ? 1 : 0.85 }}>{d.isToday ? 'Hoy' : d.label}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 13.5, lineHeight: 1.5, marginTop: 16, fontWeight: 500 }}>{w.message}</div>
      </div>

      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '4px 16px' }}>
        <Row emoji="💧" label="Agua" value={`${cur.waterGoalDays}/7`} sub={`Meta cumplida · promedio ${(cur.waterAvg / 1000).toFixed(1)} L al día`} />
        <Row emoji="💊" label="Medicamentos" value={cur.medsPct === null ? '—' : `${cur.medsPct}%`} sub={cur.medsPct === null ? 'Sin medicamentos registrados' : 'Tomas registradas esta semana'} />
        <Row emoji="✨" label="Cuidado de piel" value={`${cur.skinDays}/7`} sub="Días con rutina completa" />
        <Row emoji="💪" label="Ejercicio" value={`${cur.exerciseDays}/7`} sub="Días con rutina terminada" />
        <Row emoji="🌙" label="Hoy Importa" value={`${cur.fraseDays}/7`} sub="Frases leídas" last />
      </div>

      {w.best && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>
          🌟 Tu mejor día fue el <b style={{ color: 'var(--text)' }}>{w.best.isToday ? 'de hoy' : w.best.label.toLowerCase()}</b>, con {w.best.score} {w.best.score === 1 ? 'hábito cumplido' : 'hábitos cumplidos'}.
        </div>
      )}
    </div>
  );
}

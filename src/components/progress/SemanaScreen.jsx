import { BackIcon, BarChartIcon, CheckIcon, DropIcon, PillIcon, SkinIcon, ExerciseIcon, SparkleIcon, StarIcon } from '../icons/Icons';
import { computeWeekly } from '../../utils/weekly';

// Mismos colores de ícono que las tarjetas de Progreso.
const ROW_ICONS = {
  agua: { Icon: DropIcon, color: '#93C4F5' },
  meds: { Icon: PillIcon, color: '#A093C6' },
  piel: { Icon: SkinIcon, color: '#FDB7A1' },
  ejercicio: { Icon: ExerciseIcon, color: '#86DA21' },
  frase: { Icon: SparkleIcon, color: '#91C2F4' },
};

function Row({ kind, label, value, sub, last }) {
  const { Icon, color } = ROW_ICONS[kind];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: last ? 'none' : '0.5px solid var(--border)' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={19} color={color} strokeWidth={1.7} />
      </div>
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
          style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-2)', flexShrink: 0 }}
        >
          <BackIcon />
        </button>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8, lineHeight: 1.2 }}>
            Tu semana
            <BarChartIcon />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{w.range}</div>
        </div>
      </div>

      <div style={{ borderRadius: 20, padding: 18, background: '#C9E4F0', color: '#000000' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>Días que te cuidaste</div>
          <BarChartIcon size={18} color="#1B5C7A" />
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
          <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1 }}>{cur.activeDays}</span>
          <span style={{ fontSize: 15, fontWeight: 600, opacity: 0.75 }}>de 7</span>
        </div>
        <div style={{ fontSize: 12, color: '#1B5C7A', marginTop: 4 }}>{trend}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          {w.days.map((d) => (
            <div key={d.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
                  background: d.done ? '#1B5C7A' : 'rgba(255,255,255,0.7)',
                  border: d.isToday ? '2px solid #1B5C7A' : 'none',
                }}
              >
                {d.done && <CheckIcon size={14} color="#ffffff" />}
              </div>
              <div style={{ fontSize: 10.5, fontWeight: d.isToday ? 700 : 500, opacity: d.isToday ? 1 : 0.75 }}>{d.isToday ? 'Hoy' : d.label}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 16, padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.65)' }}>{w.message}</div>
      </div>

      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '4px 16px' }}>
        <Row kind="agua" label="Agua" value={`${cur.waterGoalDays}/7`} sub={`Meta cumplida · promedio ${(cur.waterAvg / 1000).toFixed(1)} L al día`} />
        <Row kind="meds" label="Medicamentos" value={cur.medsPct === null ? '—' : `${cur.medsPct}%`} sub={cur.medsPct === null ? 'Sin medicamentos registrados' : 'Tomas registradas esta semana'} />
        <Row kind="piel" label="Cuidado de piel" value={`${cur.skinDays}/7`} sub="Días con rutina completa" />
        <Row kind="ejercicio" label="Ejercicio" value={`${cur.exerciseDays}/7`} sub="Días con rutina terminada" />
        <Row kind="frase" label="Hoy Importa" value={`${cur.fraseDays}/7`} sub="Frases leídas" last />
      </div>

      {w.best && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <StarIcon size={19} color="#91C2F4" />
          </div>
          <div>Tu mejor día fue el <b style={{ color: 'var(--text)' }}>{w.best.isToday ? 'de hoy' : w.best.label.toLowerCase()}</b>, con {w.best.score} {w.best.score === 1 ? 'hábito cumplido' : 'hábitos cumplidos'}.</div>
        </div>
      )}
    </div>
  );
}

import { BackIcon, PillIcon, CheckIcon, CloseIcon } from '../icons/Icons';
import { useMedsActions } from '../../state/useMedsActions';
import { formatTime12h, getNextDose, dosesToday, scheduleLabel, WEEKDAY_NAMES } from '../../utils/medSchedule';

// Una burbuja por toma de hoy; si hoy no toca (semanal), un aviso suave.
function DoseToggles({ med, onToggle }) {
  const doses = dosesToday(med);
  if (doses.length === 0) {
    return <div style={{ fontSize: 11, color: 'var(--text-3)', flex: 'none', textAlign: 'right' }}>Hoy no<br />toca</div>;
  }
  if (doses.length === 1) {
    const d = doses[0];
    return (
      <button
        aria-label="Marcar tomado"
        role="checkbox"
        aria-checked={d.taken}
        onClick={() => onToggle(med.id, d.time)}
        style={{ width: 26, height: 26, flex: 'none', borderRadius: '50%', border: `1.5px solid ${d.taken ? 'var(--violet)' : 'var(--border)'}`, background: d.taken ? 'var(--violet)' : 'transparent', color: '#fff', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
      >
        {d.taken && <CheckIcon size={14} />}
      </button>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 'none' }}>
      {doses.map((d) => (
        <button
          key={d.time}
          role="checkbox"
          aria-checked={d.taken}
          aria-label={`Toma de las ${formatTime12h(d.time)}`}
          onClick={() => onToggle(med.id, d.time)}
          style={{ padding: '5px 10px', borderRadius: 999, border: `1.5px solid ${d.taken ? 'var(--violet)' : 'var(--border)'}`, background: d.taken ? 'var(--violet)' : 'transparent', color: d.taken ? '#fff' : 'var(--text-2)', fontSize: 11.5, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 4 }}
        >
          {d.taken && <CheckIcon size={12} />}{formatTime12h(d.time)}
        </button>
      ))}
    </div>
  );
}

export default function MedsScreen({ state, update, addToast, onNavigate }) {
  const { editMed, openAddMed, toggleMedTaken, removeMed, toggleMedEdit } = useMedsActions(state, update, addToast);
  const nextMed = getNextDose(state.meds);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            onClick={() => onNavigate('home')}
            aria-label="Volver"
            style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-2)', flexShrink: 0 }}
          >
            <BackIcon />
          </button>
          <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>
            Medicamentos
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flex: 'none', marginLeft: 8 }}>
          {state.meds.length > 0 && <button
            aria-label="Editar lista"
            onClick={toggleMedEdit}
            style={{ width: 66, height: 38, borderRadius: 999, background: 'var(--surface2)', color: 'var(--text-2)', border: '1px solid var(--border)', fontSize: 10.5, fontWeight: 600, cursor: 'pointer' }}
          >
            {state.medEditMode ? 'Listo' : 'Editar'}
          </button>}
          <button
            aria-label="Agregar medicamento"
            onClick={openAddMed}
            style={{ width: 38, height: 38, borderRadius: '50%', color: '#5B3E82', border: 'none', fontSize: 19, cursor: 'pointer', backgroundColor: '#DED2EE' }}
          >
            +
          </button>
        </div>
      </div>

      {nextMed && (
        <div style={{ background: '#DED2EE', borderRadius: 18, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <PillIcon size={19} color="#5B3E82" strokeWidth={1.8} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#5B3E82', letterSpacing: '0.03em' }}>
              PRÓXIMA TOMA{nextMed.offset === 1 ? ' · MAÑANA' : nextMed.offset > 1 ? ` · EL ${WEEKDAY_NAMES[(new Date().getDay() + nextMed.offset) % 7].toUpperCase()}` : ''}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#141414', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {nextMed.med.name}
            </div>
            <div style={{ fontSize: 12.5, color: '#5B3E82', marginTop: 1 }}>
              {formatTime12h(nextMed.time)}{nextMed.med.dose ? ` · ${nextMed.med.dose}` : ''}
            </div>
          </div>
        </div>
      )}

      {state.meds.length > 0 && <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-2)' }}>
          <span>Cumplimiento semanal</span>
          <b style={{ color: 'var(--violet-text)' }}>{state.medWeekPct}%</b>
        </div>
        <div style={{ height: 8, background: 'var(--surface2)', borderRadius: 4, marginTop: 8, overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${state.medWeekPct}%`,
              background: 'linear-gradient(90deg, #9b8ec4, #e3ccef, #9B8EC4)',
              backgroundSize: '200% 100%',
              animation: 'barShimmer 2.5s linear infinite',
              borderRadius: 4,
            }}
          />
        </div>
      </div>}

      {state.meds.map((m) => (
        <div key={m.id} style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
          <div
            onClick={state.medEditMode ? () => editMed(m.id) : undefined}
            style={{ flex: 1, paddingLeft: 6, cursor: state.medEditMode ? 'pointer' : 'default' }}
          >
            <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text)' }}>{m.name}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-2)', marginTop: 2 }}>{[m.dose, scheduleLabel(m)].filter(Boolean).join(' · ')}</div>
            {m.notes && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{m.notes}</div>}
          </div>
          {state.medEditMode ? (
            <button
              aria-label="Eliminar medicamento"
              onClick={() => removeMed(m.id)}
              style={{ width: 32, height: 32, flex: 'none', borderRadius: '50%', border: 'none', background: 'var(--rose-dark)', color: '#fff', fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
            >
              <CloseIcon size={14} />
            </button>
          ) : (
            <DoseToggles med={m} onToggle={toggleMedTaken} />
          )}
        </div>
      ))}

      {state.meds.length === 0 && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '22px 18px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#DED2EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PillIcon size={24} color="#5B3E82" strokeWidth={1.8} />
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text)' }}>Aún no tienes medicamentos</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.5 }}>Agrégalos con su hora y Holí te avisará con una notificación.</div>
          <button onClick={openAddMed} style={{ marginTop: 4, padding: '11px 22px', background: '#5B3E82', color: '#fff', border: 'none', borderRadius: 999, fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}>
            + Agregar medicamento
          </button>
        </div>
      )}
    </div>
  );
}

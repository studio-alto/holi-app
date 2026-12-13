import { useState } from 'react';
import FixedOverlayLayer from '../shared/FixedOverlayLayer';
import { CloseIcon } from '../icons/Icons';
import RoutineIcon from './RoutineIcon';

export const ROUTINE_TYPES = [
  { key: 'body', label: 'Full body' },
  { key: 'legs', label: 'Piernas' },
  { key: 'arm', label: 'Brazos' },
  { key: 'pilates', label: 'Pilates' },
  { key: 'yoga', label: 'Yoga' },
];

const inputStyle = {
  width: '100%', padding: '12px 14px', borderRadius: 14, border: '0.5px solid var(--border)', fontSize: 16,
  background: 'var(--surface)', color: 'var(--text)', fontFamily: 'inherit',
};

function NumberBox({ label, value, onChange }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minWidth: 0 }}>
      <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-3)', letterSpacing: 0.3 }}>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min="1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ ...inputStyle, padding: '9px 10px', borderRadius: 12, textAlign: 'center' }}
      />
    </label>
  );
}

const emptyExercise = () => ({ name: '', sets: 3, reps: 12, unit: 'reps' });

// Crear o editar una rutina: nombre + ejercicios con series y repeticiones.
export default function RoutineEditor({ routine, canDelete, onSave, onDelete, onCancel }) {
  const [name, setName] = useState(routine ? routine.name : '');
  const [exercises, setExercises] = useState(
    routine && routine.exercises.length ? routine.exercises.map((e) => ({ name: e.name, sets: e.sets, reps: e.reps, unit: e.unit === 'seg' ? 'seg' : 'reps' })) : [emptyExercise()]
  );
  const [kind, setKind] = useState(routine ? routine.key || 'body' : 'body');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const setEx = (i, key, value) => setExercises((list) => list.map((e, j) => (j === i ? { ...e, [key]: value } : e)));
  const valid = exercises.filter((e) => e.name.trim());
  const canSave = name.trim() && valid.length > 0;

  const save = () => {
    if (!canSave) return;
    onSave({
      name: name.trim(),
      key: kind,
      exercises: valid.map((e) => ({
        ...(e.unit === 'seg' ? { unit: 'seg' } : {}),
        name: e.name.trim(),
        sets: Math.max(1, Math.min(20, Math.round(Number(e.sets) || 1))),
        reps: Math.max(1, Math.min(500, Math.round(Number(e.reps) || 1))),
      })),
    });
  };

  return (
    <FixedOverlayLayer zIndex={70}>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pointerEvents: 'auto' }}>
        <div style={{ background: 'var(--bg)', width: '100%', maxWidth: 600, borderRadius: '22px 22px 0 0', padding: '18px 20px 28px', maxHeight: '90%', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <button onClick={onCancel} style={{ background: 'none', border: 'none', color: 'var(--text-2)', fontSize: 14, cursor: 'pointer', padding: 0 }}>Cancelar</button>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{routine ? 'Editar rutina' : 'Nueva rutina'}</div>
            <button onClick={save} disabled={!canSave} style={{ background: 'none', border: 'none', color: canSave ? '#5c8a68' : 'var(--text-3)', fontSize: 14, fontWeight: 700, cursor: canSave ? 'pointer' : 'default', padding: 0 }}>Guardar</button>
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>Nombre</div>
          <input aria-label="Nombre de la rutina" placeholder="Ej. Glúteos y abdomen" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} style={inputStyle} />

          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', margin: '18px 0 8px' }}>Tipo</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {ROUTINE_TYPES.map((t) => {
              const sel = kind === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setKind(t.key)}
                  aria-pressed={sel}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 13px', borderRadius: 999, border: sel ? '1px solid var(--ink)' : '1px solid var(--border)', background: sel ? 'var(--ink)' : 'var(--surface)', color: sel ? 'var(--on-ink)' : 'var(--text-2)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >
                  <RoutineIcon routineKey={t.key} size={15} color={sel ? 'currentColor' : '#6FAE82'} />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)', margin: '18px 0 8px' }}>Ejercicios</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {exercises.map((ex, i) => (
              <div key={i} style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    aria-label={`Ejercicio ${i + 1}`}
                    placeholder={`Ejercicio ${i + 1} (ej. Sentadillas)`}
                    value={ex.name}
                    onChange={(e) => setEx(i, 'name', e.target.value)}
                    maxLength={40}
                    style={{ ...inputStyle, padding: '10px 12px', borderRadius: 12, background: 'var(--surface2)' }}
                  />
                  {exercises.length > 1 && (
                    <button aria-label={`Quitar ejercicio ${i + 1}`} onClick={() => setExercises((l) => l.filter((_, j) => j !== i))} style={{ width: 32, height: 32, flex: 'none', borderRadius: '50%', border: '1px solid var(--border)', background: 'transparent', color: 'var(--rose-dark)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}><CloseIcon size={14} /></button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <NumberBox label="SERIES" value={ex.sets} onChange={(v) => setEx(i, 'sets', v)} />
                  <NumberBox label={ex.unit === 'seg' ? 'SEGUNDOS' : 'REPETICIONES'} value={ex.reps} onChange={(v) => setEx(i, 'reps', v)} />
                </div>
                <div style={{ display: 'flex', background: 'var(--surface2)', borderRadius: 999, padding: 3, alignSelf: 'flex-start' }}>
                  {[['reps', 'Repeticiones'], ['seg', 'Segundos']].map(([u, l]) => (
                    <button
                      key={u}
                      onClick={() => setEx(i, 'unit', u)}
                      aria-pressed={ex.unit === u}
                      style={{ padding: '5px 12px', borderRadius: 999, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: ex.unit === u ? 'var(--surface)' : 'transparent', color: ex.unit === u ? 'var(--text)' : 'var(--text-3)' }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {exercises.length < 12 && (
              <button onClick={() => setExercises((l) => [...l, emptyExercise()])} style={{ padding: 11, borderRadius: 999, border: '1px dashed var(--border)', background: 'transparent', color: 'var(--text-2)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}>
                + Agregar ejercicio
              </button>
            )}
          </div>

          {routine && canDelete && (
            <div style={{ marginTop: 22 }}>
              {confirmDelete ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setConfirmDelete(false)} style={{ flex: 1, padding: 11, borderRadius: 999, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)', fontSize: 13, cursor: 'pointer' }}>No, conservar</button>
                  <button onClick={onDelete} style={{ flex: 1, padding: 11, borderRadius: 999, border: 'none', background: 'var(--rose-dark)', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Sí, eliminar</button>
                </div>
              ) : (
                <button onClick={() => setConfirmDelete(true)} style={{ width: '100%', padding: 11, borderRadius: 999, border: '1px solid var(--border)', background: 'transparent', color: 'var(--rose-dark)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  Eliminar rutina
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </FixedOverlayLayer>
  );
}

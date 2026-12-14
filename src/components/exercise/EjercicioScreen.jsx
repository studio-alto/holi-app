import { BackIcon, ExerciseIcon, CheckIcon } from '../icons/Icons';
import RoutineIcon from './RoutineIcon';
import RingProgress from '../shared/RingProgress';
import { computeExerciseDerived } from '../../utils/exercise';
import { useExerciseActions } from '../../state/useExerciseActions';
import { useState } from 'react';
import RoutineEditor from './RoutineEditor';
import SwipeToDelete from '../shared/SwipeToDelete';
import { useUndo, UndoBar, SwipeHint } from '../shared/UndoBar';

export default function EjercicioScreen({ state, update, addToast, onNavigate }) {
  const { routineCards, activeRoutineBlocks, exWeekDaysCount, exWeekPct, exLongestStreak, exDoneCount, exTotalCount } = computeExerciseDerived(state);
  const { toggleRoutineSelection, incrementExercise, completeRoutine, saveRoutine, deleteRoutine } = useExerciseActions(state, update, addToast);
  const undo = useUndo();
  // Eliminar desde la lista (deja Deshacer). Siempre queda al menos una rutina.
  const removeRoutine = (id) => {
    if (state.routines.length <= 1) {
      addToast('Necesitas al menos una rutina');
      return;
    }
    const index = state.routines.findIndex((r) => r.id === id);
    const routine = state.routines[index];
    const wasSelected = state.selectedRoutineIds.includes(id);
    const prevSelected = state.selectedRoutineIds;
    deleteRoutine(id, { silent: true });
    undo.offer(routine.name, () =>
      update((prev) => {
        const routines = [...prev.routines];
        routines.splice(Math.min(index, routines.length), 0, routine);
        return { routines, selectedRoutineIds: wasSelected ? prevSelected : prev.selectedRoutineIds };
      })
    );
  };
  const [editing, setEditing] = useState(null); // null | 'new' | id de rutina
  const editingRoutine = editing && editing !== 'new' ? state.routines.find((r) => r.id === editing) : null;
  const allDone = exTotalCount > 0 && exDoneCount === exTotalCount;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          onClick={() => onNavigate('home')}
          aria-label="Volver"
          style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-2)', flexShrink: 0 }}
        >
          <BackIcon />
        </button>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
          Ejercicio
          <ExerciseIcon size={20} color="#456022" strokeWidth={1.8} />
        </div>
      </div>

      <div style={{ background: '#D8E8C4', borderRadius: 20, padding: 18, display: 'flex', alignItems: 'center', gap: 16 }}>
        <RingProgress size={76} strokeWidth={7} pct={exWeekPct} color="#456022" trackColor="rgba(255,255,255,0.6)">
          <div style={{ position: 'absolute', inset: 7, borderRadius: '50%', background: '#EEF6E2', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#141414', lineHeight: 1 }}>{exWeekDaysCount}</div>
            <div style={{ fontSize: 9.5, color: '#141414', opacity: 0.65 }}>Días</div>
          </div>
        </RingProgress>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#141414' }}>¡Has mantenido el ritmo!</div>
          <div style={{ fontSize: 12, color: '#141414', opacity: 0.7, marginTop: 4, lineHeight: 1.4 }}>Entrenaste {exWeekDaysCount} de 7 días esta semana.</div>
          <div style={{ display: 'inline-block', marginTop: 8, background: 'rgba(255,255,255,0.6)', borderRadius: 20, padding: '4px 10px', fontSize: 11, color: '#141414' }}>
            Racha más larga: <b>{exLongestStreak} días</b>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-2)' }}>ELEGIR RUTINA</div>
        <button onClick={() => setEditing('new')} style={{ background: 'none', border: 'none', padding: 0, color: '#5c8a68', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>+ Crear rutina</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {routineCards.map((r) => (
          <SwipeToDelete key={r.id} radius={18} onEdit={() => setEditing(r.id)} onDelete={() => removeRoutine(r.id)}>
            <div style={{ background: 'var(--surface)', border: `1.5px solid ${r.border}`, borderRadius: 18, padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>{r.name}</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-3)', marginTop: 2 }}>{r.desc}</div>
              </div>
              <button
                onClick={() => toggleRoutineSelection(r.id)}
                style={{ padding: '9px 14px', background: r.btnBg, color: r.btnColor, border: 'none', borderRadius: 999, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
              >
                {r.btnLabel}
              </button>
            </div>
          </SwipeToDelete>
        ))}
        {!undo.pending && <SwipeHint />}
        <UndoBar undo={undo} />
      </div>

      {activeRoutineBlocks.length > 0 && <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />}

      {activeRoutineBlocks.map((rb) => (
        <div key={rb.id} style={{ display: 'flex', flexDirection: 'column', gap: 12, background: 'var(--surface2)', borderRadius: 18, padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
            <RoutineIcon routineKey={rb.key} />
            {rb.name}
          </div>
          <div style={{ background: 'linear-gradient(135deg, #8FC79E16, #6FAE8216)', borderRadius: 14, padding: '12px 14px', fontSize: 16, color: 'var(--text)', fontStyle: 'italic', fontWeight: 400, lineHeight: 1.5 }}>
            {rb.motivation}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{rb.exDone}/{rb.exTotal} ejercicios</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{rb.exPct}%</div>
          </div>
          <div style={{ height: 8, background: 'var(--surface)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${rb.exPct}%`, background: 'linear-gradient(90deg, #8FC79E, #6FAE82)' }} />
          </div>

          {rb.exercises.map((ex) => (
            <div key={ex.idx} style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 22, height: 22, flex: 'none', borderRadius: '50%',
                  border: `1.5px solid ${ex.isDone ? '#6FAE82' : 'var(--border)'}`,
                  background: ex.isDone ? '#6FAE82' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {ex.isDone && <CheckIcon size={13} strokeWidth={2.5} />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{ex.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>Completado: {ex.done}/{ex.sets} series</div>
              </div>
              <button
                onClick={() => incrementExercise(rb.id, ex.idx)}
                disabled={ex.isDone}
                style={{
                  padding: '8px 12px',
                  background: ex.isDone ? 'var(--surface2)' : 'var(--ink)',
                  color: ex.isDone ? 'var(--text-3)' : 'var(--on-ink)',
                  border: 'none', borderRadius: 999, fontSize: 12, fontWeight: 500,
                  cursor: ex.isDone ? 'default' : 'pointer',
                }}
              >
                {ex.isDone ? <CheckIcon size={14} color="currentColor" /> : 'Serie'}
              </button>
            </div>
          ))}

          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 14, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>{rb.timeMin} min</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Tiempo estimado</div>
            </div>
            <div style={{ flex: 1, background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 14, padding: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>{rb.kcal} kcal</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Estimadas</div>
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={completeRoutine}
        disabled={allDone}
        style={{ padding: 15, background: allDone ? 'var(--surface2)' : 'var(--ink)', color: allDone ? 'var(--text-3)' : 'var(--on-ink)', border: 'none', borderRadius: 999, fontWeight: 500, cursor: allDone ? 'default' : 'pointer' }}
      >
        {allDone ? 'Rutina(s) completada(s)' : 'Completar rutina(s)'}
      </button>
      {editing && (
        <RoutineEditor
          routine={editingRoutine}
          canDelete={state.routines.length > 1}
          onCancel={() => setEditing(null)}
          onSave={(data) => {
            saveRoutine(editingRoutine ? editingRoutine.id : null, data);
            setEditing(null);
          }}
          onDelete={() => {
            deleteRoutine(editingRoutine.id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

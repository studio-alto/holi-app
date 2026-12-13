import { playSound } from '../utils/sound';
const isRoutineDone = (r) => r.exercises.every((ex) => ex.done >= ex.sets);

export function useExerciseActions(state, update, addToast) {
  const toggleRoutineSelection = (id) => {
    const has = state.selectedRoutineIds.includes(id);
    if (has && state.selectedRoutineIds.length === 1) {
      addToast('Elige al menos una rutina');
      return;
    }
    update((prev) => ({
      selectedRoutineIds: has ? prev.selectedRoutineIds.filter((x) => x !== id) : [...prev.selectedRoutineIds, id],
    }));
  };

  const incrementExercise = (routineId, idx) => {
    const r = state.routines.find((x) => x.id === routineId);
    const ex = r && r.exercises[idx];
    if (ex && ex.done < ex.sets) playSound('tap');
    update((prev) => {
      const routines = prev.routines.map((r) =>
        r.id !== routineId
          ? r
          : { ...r, exercises: r.exercises.map((ex, i) => (i === idx ? { ...ex, done: Math.min(ex.sets, ex.done + 1) } : ex)) }
      );
      return { routines };
    });
  };

  const completeRoutine = () => {
    const active = state.routines.filter((r) => state.selectedRoutineIds.includes(r.id));
    if (active.every(isRoutineDone)) {
      addToast('Ya completaste tu rutina de hoy ✓');
      return;
    }
    update((prev) => {
      const routines = prev.routines.map((r) =>
        prev.selectedRoutineIds.includes(r.id) ? { ...r, exercises: r.exercises.map((ex) => ({ ...ex, done: ex.sets })) } : r
      );
      return { routines };
    });
    playSound('goal');
    addToast('✓ ¡Rutina completada! 💪');
  };

  return { toggleRoutineSelection, incrementExercise, completeRoutine };
}

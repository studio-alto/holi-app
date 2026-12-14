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
    addToast('✓ ¡Rutina completada!');
  };

  // Crear (id null) o editar una rutina. Conserva el avance de hoy de los
  // ejercicios que siguen teniendo el mismo nombre.
  const saveRoutine = (id, { name, key = 'body', exercises }) => {
    const desc = exercises.map((e) => e.name).slice(0, 3).join(', ') + (exercises.length > 3 ? '…' : '');
    if (!id) {
      const newId = `r${Date.now()}`;
      update((prev) => ({
        routines: [...prev.routines, { id: newId, key, custom: true, name, desc, exercises: exercises.map((e) => ({ ...e, done: 0 })) }],
        selectedRoutineIds: [...prev.selectedRoutineIds, newId],
      }));
      playSound('success');
      addToast('✓ Rutina creada');
      return;
    }
    update((prev) => ({
      routines: prev.routines.map((r) => {
        if (r.id !== id) return r;
        const done = Object.fromEntries(r.exercises.map((e) => [e.name, e.done]));
        return { ...r, name, key, desc, exercises: exercises.map((e) => ({ ...e, done: Math.min(e.sets, done[e.name] || 0) })) };
      }),
    }));
    addToast('✓ Rutina actualizada');
  };

  const deleteRoutine = (id, { silent = false } = {}) => {
    update((prev) => {
      const routines = prev.routines.filter((r) => r.id !== id);
      let selected = prev.selectedRoutineIds.filter((x) => x !== id);
      if (selected.length === 0 && routines.length) selected = [routines[0].id];
      return { routines, selectedRoutineIds: selected };
    });
    if (!silent) addToast('Rutina eliminada');
  };

  return { toggleRoutineSelection, incrementExercise, completeRoutine, saveRoutine, deleteRoutine };
}

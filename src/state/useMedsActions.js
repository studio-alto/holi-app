import { medTimes, takenTimesOf, doseCounts } from '../utils/medSchedule';
import { playSound } from '../utils/sound';
import { emptyMedForm } from '../data/medOptions';

export function useMedsActions(state, update, addToast) {
  const openAddMed = () => update({ medModalOpen: true, editingMedId: null, medForm: emptyMedForm() });

  const editMed = (id) => {
    const m = state.meds.find((x) => x.id === id);
    if (!m) return;
    update({
      medModalOpen: true,
      editingMedId: id,
      medForm: { name: m.name, type: m.type, dose: m.dose, freq: m.freq, time: medTimes(m)[0] || m.time, times: medTimes(m), weekday: typeof m.weekday === 'number' ? m.weekday : new Date().getDay(), notes: m.notes, color: m.color },
    });
  };

  const closeMedModal = () => update({ medModalOpen: false });

  const saveMed = () => {
    update((prev) => {
      if (!prev.medForm.name.trim()) return { medModalOpen: false };
      const times = medTimes(prev.medForm);
      const form = { ...prev.medForm, times, time: times[0] || prev.medForm.time };
      if (prev.editingMedId) {
        return {
          meds: prev.meds.map((m) =>
            m.id === prev.editingMedId ? { ...m, ...form, takenTimes: takenTimesOf(m).filter((t) => times.includes(t)) } : m
          ),
          medModalOpen: false,
        };
      }
      const newMed = { id: Date.now(), taken: false, takenTimes: [], ...form };
      return { meds: [...prev.meds, newMed], medModalOpen: false };
    });
    addToast('✓ Medicamento guardado');
  };

  const setMedForm = (form) => update({ medForm: form });

  // Marca o desmarca una toma (time) de hoy. Sin time: la única toma.
  const toggleMedTaken = (id, time) => {
    const med = state.meds.find((m) => m.id === id);
    if (!med) return;
    const slot = time || medTimes(med)[0] || '—';
    const wasTaken = takenTimesOf(med).includes(slot);
    if (!wasTaken) {
      const { total, taken } = doseCounts(state.meds);
      playSound(taken + 1 >= total && total > 1 ? 'goal' : 'success');
    }
    update((prev) => ({
      meds: prev.meds.map((m) => {
        if (m.id !== id) return m;
        const cur = takenTimesOf(m);
        const takenTimes = wasTaken ? cur.filter((t) => t !== slot) : [...cur, slot];
        const due = medTimes(m).length || 1;
        return { ...m, takenTimes, taken: takenTimes.length >= due };
      }),
    }));
  };

  const removeMed = (id) => {
    update((prev) => ({ meds: prev.meds.filter((m) => m.id !== id) }));
    addToast('✓ Medicamento eliminado');
  };

  const toggleMedEdit = () => update((prev) => ({ medEditMode: !prev.medEditMode }));

  return {
    openAddMed,
    editMed,
    closeMedModal,
    saveMed,
    setMedForm,
    toggleMedTaken,
    removeMed,
    toggleMedEdit,
  };
}

// Pasos que tocan un día (0 = domingo). Los pasos sin "days" van todos los días.
export const stepsForDay = (list, day = new Date().getDay()) => (list || []).filter((st) => !Array.isArray(st.days) || st.days.includes(day));

export function computeSkinDerived(state, day = new Date().getDay()) {
  const period = state.skincare.period;
  const skinList = stepsForDay(state.skincare[period], day);
  const skinDoneCount = skinList.filter((st) => st.done).length;
  const skinPct = skinList.length ? Math.round((skinDoneCount / skinList.length) * 100) : 0;

  const skinSteps = skinList.map((st, i) => ({
    id: st.id,
    done: st.done,
    text: `${i + 1}. ${st.text}`,
    note: st.note,
    days: st.days,
  }));

  const amToday = stepsForDay(state.skincare.am);
  const nextSkinStep = amToday.find((st) => !st.done);
  const homeSkinNextText = amToday.length === 0
    ? 'Configura tu rutina'
    : nextSkinStep
      ? `${nextSkinStep.text} próximo paso`
      : 'Rutina de mañana completa';

  return {
    period,
    periodLabel: period === 'am' ? 'MAÑANA' : 'NOCHE',
    skinDone: skinDoneCount,
    skinTotal: skinList.length,
    skinPct,
    skinSteps,
    homeSkinNextText,
  };
}

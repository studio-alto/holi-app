export function goalLabel(state) {
  const thermo = Number(state.customThermoInput) || Number(state.thermoSize) || 1000;
  if (state.obWaterUnit === 'vasos') return '8 vasos (2000 ml)';
  const refills = Math.max(1, Math.ceil(2000 / thermo));
  return `${refills} termos de ${thermo} ml (2000 ml)`;
}

export function waterMood(pct) {
  if (pct >= 100) return { mood: 'happy', msg: '¡Meta cumplida! Sigue así' };
  if (pct >= 60) return { mood: 'calm', msg: 'Vas muy bien hoy' };
  if (pct >= 30) return { mood: 'neutral', msg: 'Puedes tomar un poco más' };
  return { mood: 'sad', msg: 'Recuerda hidratarte' };
}

// waterHistory: últimos 7 días reales [{ day, ml, goal }] (ver utils/history.js).
export function buildWaterHistory(waterHistory) {
  return (waterHistory || []).map((d) => ({
    day: d.day,
    pct: Math.max(4, Math.min(100, Math.round((d.ml / (d.goal || 2000)) * 100))),
  }));
}

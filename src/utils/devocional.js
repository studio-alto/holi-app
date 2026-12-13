import { useEffect, useState } from 'react';
import { FRASES_MANANA, FRASES_NOCHE } from '../data/devocionales';
import { todayLabel } from './date';

// La mañana va de 5:00 a 17:59; la noche de 18:00 a 4:59. La madrugada
// (0:00–4:59) sigue perteneciendo a la noche del día anterior, así que la
// frase de la noche no cambia a medianoche.
const MORNING_START = 5;
const NIGHT_START = 18;

export const MOMENTS = {
  manana: {
    key: 'manana',
    label: 'Mañana',
    greeting: 'Buenos días',
    emoji: '☀️',
    bg: 'linear-gradient(160deg,#FFF1E2 0%,#FFD6C2 48%,#C8ECFB 100%)',
    stops: ['#FFF1E2', '#FFD6C2', '#C8ECFB'],
    text: '#2B2622',
    text2: 'rgba(43,38,34,0.72)',
    accent: '#C2683F',
    chipBg: 'rgba(255,255,255,0.6)',
    line: 'rgba(43,38,34,0.12)',
  },
  noche: {
    key: 'noche',
    label: 'Noche',
    greeting: 'Buenas noches',
    emoji: '🌙',
    bg: 'linear-gradient(160deg,#141A33 0%,#28305E 55%,#5A5AA0 100%)',
    stops: ['#141A33', '#28305E', '#5A5AA0'],
    text: '#FFFFFF',
    text2: 'rgba(255,255,255,0.75)',
    accent: '#C9C6FF',
    chipBg: 'rgba(255,255,255,0.14)',
    line: 'rgba(255,255,255,0.16)',
  },
};

const ALL_FRASES = [...FRASES_MANANA, ...FRASES_NOCHE];

export function findFrase(id) {
  return ALL_FRASES.find((f) => f.id === id) || null;
}

export function momentOfFrase(id) {
  return id && id.startsWith('n') ? MOMENTS.noche : MOMENTS.manana;
}

function pad(n) {
  return String(n).padStart(2, '0');
}

// Devuelve la frase que toca ahora, según la fecha y el momento del día.
// Es determinista: todas las usuarias ven la misma frase el mismo día y no
// se repite hasta recorrer todo el banco.
export function getFraseActual(now = new Date()) {
  const h = now.getHours();
  const moment = h >= MORNING_START && h < NIGHT_START ? 'manana' : 'noche';
  // Día "lógico": la madrugada cuenta como el día anterior.
  const logical = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (h < MORNING_START ? 1 : 0));
  const dayNumber = Math.floor(Date.UTC(logical.getFullYear(), logical.getMonth(), logical.getDate()) / 86400000);
  const bank = moment === 'manana' ? FRASES_MANANA : FRASES_NOCHE;
  const frase = bank[dayNumber % bank.length];
  const dayKey = `${logical.getFullYear()}-${pad(logical.getMonth() + 1)}-${pad(logical.getDate())}`;

  return {
    frase,
    moment: MOMENTS[moment],
    // Identifica "la frase de esta mañana/noche" para marcarla como leída.
    readKey: `${dayKey}:${moment}`,
    date: todayLabel(logical),
  };
}

// Re-renderiza cuando cambia de mañana a noche (o de día) con la app
// abierta, y al volver a la app desde segundo plano.
export function useFraseActual() {
  const [current, setCurrent] = useState(() => getFraseActual());

  useEffect(() => {
    const refresh = () => {
      const next = getFraseActual();
      setCurrent((prev) => (prev.readKey === next.readKey ? prev : next));
    };
    const id = setInterval(refresh, 60 * 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return current;
}

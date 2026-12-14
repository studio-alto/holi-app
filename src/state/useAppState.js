import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'mdb_state_v1';

export const defaultState = {
  onboardingDone: false,
  onboardingStep: 0,
  screen: 'home',

  obName: '',
  obEmail: '',
  obAge: '',
  obCountry: '',

  obWaterUnit: 'vasos',
  thermoSize: '1000',
  customThermoInput: '',

  obMedsOn: false,
  obMedTypes: [],
  obMedQty: null,
  obMedReminders: true,

  obSkinOn: false,
  obSkinAM: null,
  obSkinPM: null,
  obSpfOn: false,
  obSpfTimes: [],
  obSpfReminder: true,
  obSkinType: null,

  obExOn: false,
  obExerciseTypes: [],
  obExFreq: null,
  obExDuration: null,
  obExTimes: [],
  obExGoals: [],
  obExReminders: true,

  obPlan: 'annual',
  obPlanType: '',

  // Registro diario real (ver utils/history.js): racha, porcentajes y
  // gráficos semanales se calculan a partir de history + el día en curso.
  dataVersion: 2,
  routinesVersion: 2,
  currentDay: null,
  history: {},
  lastCelebratedStreak: 0,
  waterTodayMl: 0,
  waterGoalMl: 2000,
  waterQuickAmount: 250,
  waterLog: [],
  waterPresets: null,
  // Only used when notif.cats.water is on — daily push reminder time
  waterReminderTime: '12:00',

  // Replaced with the real personalized list once onboarding completes
  // (see personalizeMeds in utils/templates.js) — stays empty until then,
  // since Medicamentos isn't reachable before onboardingDone anyway.
  meds: [],
  medEditMode: false,
  medModalOpen: false,
  editingMedId: null,
  medForm: { name: '', type: 'Vitamina', dose: '', freq: 'Diario', time: '08:00', notes: '', color: '#d4847a' },

  routines: [
    {
      id: 'glutes', key: 'legs', name: 'Piernas fuertes', desc: 'Sentadillas, hip thrusts, escaladoras',
      exercises: [
        { name: 'Sentadillas', sets: 4, reps: 15, done: 0 },
        { name: 'Hip thrusts', sets: 3, reps: 12, done: 0 },
        { name: 'Escaladoras', sets: 3, reps: 20, done: 0 },
      ],
    },
    {
      id: 'arms', key: 'arm', name: 'Brazos de acero', desc: 'Flexiones, mancuernas, poleas',
      exercises: [
        { name: 'Flexiones', sets: 4, reps: 15, done: 0 },
        { name: 'Mancuernas', sets: 3, reps: 12, done: 0 },
        { name: 'Poleas', sets: 3, reps: 15, done: 0 },
      ],
    },
    {
      id: 'full', key: 'body', name: 'Full body', desc: 'Combinado, todo tu cuerpo',
      exercises: [
        { name: 'Sentadillas', sets: 3, reps: 15, done: 0 },
        { name: 'Flexiones', sets: 3, reps: 12, done: 0 },
        { name: 'Plancha', sets: 3, reps: 30, unit: 'seg', done: 0 },
        { name: 'Zancadas', sets: 3, reps: 12, done: 0 },
      ],
    },
    {
      id: 'pilates', key: 'pilates', name: 'Pilates', desc: 'Core, postura y control',
      exercises: [
        { name: 'The Hundred', sets: 1, reps: 100, done: 0 },
        { name: 'Roll up', sets: 3, reps: 8, done: 0 },
        { name: 'Puente de hombros', sets: 3, reps: 12, done: 0 },
        { name: 'Círculos de pierna', sets: 2, reps: 10, done: 0 },
        { name: 'Plancha', sets: 3, reps: 30, unit: 'seg', done: 0 },
      ],
    },
    {
      id: 'yoga', key: 'yoga', name: 'Yoga', desc: 'Flexibilidad y respiración',
      exercises: [
        { name: 'Saludo al sol', sets: 1, reps: 3, done: 0 },
        { name: 'Perro boca abajo', sets: 3, reps: 30, unit: 'seg', done: 0 },
        { name: 'Guerrero II', sets: 2, reps: 30, unit: 'seg', done: 0 },
        { name: 'Árbol', sets: 2, reps: 30, unit: 'seg', done: 0 },
        { name: 'Postura del niño', sets: 1, reps: 60, unit: 'seg', done: 0 },
      ],
    },
  ],
  selectedRoutineIds: ['arms'],
  // Only used when notif.cats.exercise is on — daily push reminder time
  exerciseReminderTime: '18:00',
  // "Hoy Importa": horas del recordatorio de la frase (notif.cats.diary)
  fraseMorningTime: '08:00',
  fraseNightTime: '20:30',

  skincare: {
    period: 'am',
    // Only used when notif.cats.sun is on — daily push reminder time
    spfReminderTime: '08:00',
    // Replaced with the real personalized routine once onboarding completes
    // (see personalizeSkincare in utils/templates.js) — stays empty until
    // then, since Piel isn't reachable before onboardingDone anyway.
    am: [],
    pm: [],
    // Tema de cada noche por día (0 = domingo), p. ej. { 1: 'Retinol' }, y notas propias.
    themes: { am: {}, pm: {} },
    notes: [],
  },
  newStepText: '',

  // Settings
  acctEmail: '',
  legalOpen: null,
  lastUpdateCheck: '09 ago 2026',
  soundVolume: 50,
  soundOn: true,
  settingsOpen: { cuenta: false, notif: false, sonido: false, general: false, soporte: false, acerca: false },
  generalSubOpen: { backup: false, export: false, delete: false },
  lastBackupAt: null,
  weeklyTime: '19:00',
  notif: {
    master: true,
    dnd: true,
    dndFrom: '22:00',
    dndTo: '08:00',
    dndDays: { L: true, M: true, X: true, J: true, V: true, S: true, D: true },
    // Personalized from onboarding answers once onboarding completes (see personalizeNotifCats)
    cats: { meds: true, sun: true, water: false, exercise: true, diary: false, weekly: true },
    vib: { meds: false, sun: false, water: false, exercise: false, diary: false },
  },

  // Hoy Importa (devocional)
  // La frase se elige por fecha y hora (utils/devocional.js); aquí solo se
  // guarda cuál fue la última marcada como leída y las favoritas.
  devocionalReadKey: null,
  devocionalFavs: [],

  // Diario & emociones
  diary: {
    mood: null,
    text: '',
    entries: [],
  },

  // Salud bottom sheet
  saludModalOpen: false,

  // Notificaciones
  // (La pantalla de Notificaciones ahora muestra los recordatorios reales del día.)
};

function loadInitialState() {
  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    // Usuarias que vienen de la versión con datos de ejemplo: se quitan las
    // entradas de diario de muestra y los datos semanales inventados.
    if (parsed.dataVersion !== 2) {
      if (parsed.diary && Array.isArray(parsed.diary.entries)) {
        parsed.diary = { ...parsed.diary, entries: parsed.diary.entries.filter((e) => e.id !== 1 && e.id !== 2) };
      }
      ['streak', 'longestStreak', 'medWeekPct', 'waterHistoryMl', 'exWeek', 'notifFeed'].forEach((k) => delete parsed[k]);
      if (parsed.skincare) delete parsed.skincare.history;
      // La versión anterior nunca reiniciaba el día: esos contadores no son reales.
      parsed.waterTodayMl = 0;
      if (Array.isArray(parsed.routines)) {
        parsed.routines = parsed.routines.map((r) => ({ ...r, exercises: r.exercises.map((ex) => ({ ...ex, done: 0 })) }));
      }
      parsed.dataVersion = 2;
    }
    // Agrega Pilates y Yoga una sola vez (si luego se eliminan, no vuelven).
    if ((parsed.routinesVersion || 1) < 2 && Array.isArray(parsed.routines)) {
      const have = new Set(parsed.routines.map((r) => r.id));
      const extra = defaultState.routines.filter((r) => (r.id === 'pilates' || r.id === 'yoga') && !have.has(r.id));
      parsed.routines = [...parsed.routines, ...extra.map((r) => ({ ...r, exercises: r.exercises.map((e) => ({ ...e })) }))];
      parsed.routinesVersion = 2;
    }
    return {
      ...defaultState,
      ...parsed,
      // Nested objects need their own merge so newly added default fields
      // (e.g. skincare.history) survive over older persisted state shapes.
      skincare: { ...defaultState.skincare, ...(parsed.skincare || {}) },
      settingsOpen: { ...defaultState.settingsOpen, ...(parsed.settingsOpen || {}) },
      generalSubOpen: { ...defaultState.generalSubOpen, ...(parsed.generalSubOpen || {}) },
      notif: {
        ...defaultState.notif,
        ...(parsed.notif || {}),
        dndDays: { ...defaultState.notif.dndDays, ...((parsed.notif && parsed.notif.dndDays) || {}) },
        cats: { ...defaultState.notif.cats, ...((parsed.notif && parsed.notif.cats) || {}) },
        vib: { ...defaultState.notif.vib, ...((parsed.notif && parsed.notif.vib) || {}) },
      },
    };
  } catch {
    return defaultState;
  }
}

export function useAppState() {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // localStorage unavailable (private mode, etc.) — persistence is best-effort
    }
  }, [state]);

  const update = useCallback((patch) => {
    setState((prev) => {
      const p = typeof patch === 'function' ? patch(prev) : patch;
      // Sin cambios (p. ej. la revisión de "cambio de día"): no re-renderizar ni guardar.
      if (!p || Object.keys(p).length === 0) return prev;
      return { ...prev, ...p };
    });
  }, []);

  const toggleInArray = useCallback((key, value) => {
    setState((prev) => {
      const arr = prev[key] || [];
      const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
      return { ...prev, [key]: next };
    });
  }, []);

  const resetState = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // localStorage unavailable (private mode, etc.) — reset still applies in-memory
    }
    setState(defaultState);
  }, []);

  return { state, update, toggleInArray, resetState };
}

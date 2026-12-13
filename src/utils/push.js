// Real browser push notifications via a small Cloudflare Worker (see /worker).
// No accounts, no email — a device's push subscription endpoint IS its id.
import { medTimes } from './medSchedule';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';
const WORKER_URL = import.meta.env.VITE_PUSH_WORKER_URL || '';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export function isPushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

// Builds the list of real per-item reminder times currently configured.
// Only medications have a genuinely per-item time today; agua/piel/ejercicio
// use one daily reminder time each, gated by their "Recordatorios por
// categoría" toggle in Configuración.
export function buildReminderSchedule(state) {
  // Master switch off = an empty schedule, so the Worker stops sending
  // anything to this device (it keeps the last schedule it was given).
  if (!state.notif.master) return [];

  const schedule = [];

  if (state.notif.cats.meds) {
    state.meds.forEach((m) => {
      const weekly = m.freq === 'Semanal' && typeof m.weekday === 'number';
      medTimes(m).forEach((time) => {
        schedule.push({ type: 'med', time, label: m.name, dose: m.dose, notes: m.notes, ...(weekly ? { day: m.weekday } : {}) });
      });
    });
  }

  if (state.notif.cats.sun) {
    schedule.push({ type: 'sun', time: state.skincare.spfReminderTime || '08:00', label: 'Bloqueador solar' });
  }
  if (state.notif.cats.water) {
    schedule.push({ type: 'water', time: state.waterReminderTime || '12:00', label: 'Agua' });
  }
  if (state.notif.cats.diary) {
    // "Hoy Importa": frase de la mañana y de la noche.
    schedule.push({ type: 'frase', time: state.fraseMorningTime || '08:00', label: 'manana' });
    schedule.push({ type: 'frase', time: state.fraseNightTime || '20:30', label: 'noche' });
  }
  if (state.notif.cats.weekly) {
    // day: 0 = domingo (el worker lo revisa en la zona horaria del celular).
    schedule.push({ type: 'weekly', time: state.weeklyTime || '19:00', label: 'semana', day: 0 });
  }
  if (state.notif.cats.exercise) {
    schedule.push({ type: 'exercise', time: state.exerciseReminderTime || '18:00', label: 'Ejercicio' });
  }

  return schedule;
}

export async function syncSubscription(state) {
  if (!WORKER_URL || !isPushSupported()) return;
  if (Notification.permission !== 'granted') return;

  const reg = await registerServiceWorker();
  const sub = reg && (await reg.pushManager.getSubscription());
  if (!sub) return;

  try {
    const res = await fetch(`${WORKER_URL}/api/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        schedule: buildReminderSchedule(state),
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.ok) {
      const info = { at: Date.now(), count: data.count ?? 0 };
      try { localStorage.setItem('holi_push_sync', JSON.stringify(info)); } catch { /* sin espacio */ }
      window.dispatchEvent(new CustomEvent('holi-push-sync', { detail: info }));
    }
  } catch {
    // Offline or Worker unreachable — best-effort, will retry on next sync
  }
}

// Última vez que el servidor confirmó los recordatorios de este dispositivo.
export function lastPushSync() {
  try { return JSON.parse(localStorage.getItem('holi_push_sync')) || null; } catch { return null; }
}

// Estado del permiso en este dispositivo: 'unsupported' | 'default' | 'granted' | 'denied'.
export function pushPermissionState() {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

// Envía una notificación de prueba inmediata a este dispositivo.
// Devuelve { ok, message } con un texto para mostrar a la persona.
export async function sendTestPush(state) {
  if (!isPushSupported()) return { ok: false, message: 'Abre Holí desde el ícono de tu pantalla de inicio para usar notificaciones.' };
  if (!WORKER_URL || !VAPID_PUBLIC_KEY) return { ok: false, message: 'Las notificaciones no están configuradas en esta versión.' };
  const granted = await subscribeToPush(state);
  if (!granted) return { ok: false, message: 'Permiso denegado. Actívalo en Ajustes del iPhone → Notificaciones → Holí.' };
  const reg = await registerServiceWorker();
  const sub = reg && (await reg.pushManager.getSubscription());
  if (!sub) return { ok: false, message: 'No se pudo registrar este dispositivo. Intenta de nuevo.' };
  try {
    const res = await fetch(`${WORKER_URL}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.ok) return { ok: true, message: '✓ Prueba enviada. Debería llegarte en unos segundos.' };
    return { ok: false, message: `El servidor no pudo enviarla (${data.status || res.status}${data.error ? `: ${data.error}` : ''}).` };
  } catch {
    return { ok: false, message: 'Sin conexión con el servidor de notificaciones.' };
  }
}

// Requests permission (if needed), subscribes this device, and sends the
// current reminder schedule to the Worker. Call whenever the person turns
// notifications on.
export async function subscribeToPush(state) {
  if (!isPushSupported() || !VAPID_PUBLIC_KEY) return false;

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') return false;

  const reg = await registerServiceWorker();
  if (!reg) return false;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  await syncSubscription(state);
  return true;
}

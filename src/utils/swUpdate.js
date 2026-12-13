/* global __BUILD_ID__ */
// Aviso de "nueva versión": cada publicación lleva un número (BUILD_ID, ver
// vite.config.js) incrustado en la app y escrito en /version.json. La app
// revisa ese archivo al abrirse, al volver a primer plano y cada 30 minutos;
// si el número del servidor es distinto al suyo, avisa para recargar.
//
// Además se mantiene la detección por cambio de service worker (cuando sw.js
// cambia, el nuevo toma el control de inmediato).

const CURRENT_BUILD = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : null;
const CHECK_EVERY_MS = 30 * 60 * 1000;

async function hasNewerBuild() {
  if (!CURRENT_BUILD) return false; // en desarrollo no hay version.json
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const { build } = await res.json();
    return !!build && build !== CURRENT_BUILD;
  } catch {
    return false; // sin conexión: se vuelve a intentar más tarde
  }
}

// Para la pantalla de Configuración: fecha de esta versión y revisión manual.
export const BUILD_ID = CURRENT_BUILD;
export { hasNewerBuild };

export function watchServiceWorkerUpdates(onUpdateReady) {
  let notified = false;
  const notify = () => {
    if (notified) return;
    notified = true;
    onUpdateReady();
  };

  const check = () => {
    hasNewerBuild().then((newer) => newer && notify());
  };

  // Revisión por número de versión.
  setTimeout(check, 3000);
  setInterval(check, CHECK_EVERY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });

  if (!('serviceWorker' in navigator)) return;

  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) notify();
  });

  navigator.serviceWorker.getRegistration().then((reg) => {
    if (!reg) return;
    reg.update();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update();
    });
  });
}

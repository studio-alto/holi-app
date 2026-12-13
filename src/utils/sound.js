// Sonidos de la app, sintetizados con Web Audio API (sin archivos de audio).
// - Respetan el volumen y el interruptor de Configuración → Sonido.
// - Cambian con el momento del día: en la mañana más brillantes, en la noche
//   más graves y suaves (como "Hoy Importa").
// - En iPhone, el interruptor de silencio físico también los silencia.
//
// El volumen se guarda aquí (setSoundSettings) para no tener que pasarlo por
// cada pantalla; MainApp lo sincroniza con el estado.

let audioCtx;
let settings = { on: true, volume: 50 };

export function setSoundSettings({ on, volume }) {
  settings = { on: on !== false, volume: typeof volume === 'number' ? volume : 50 };
}

// iPhone: por defecto el audio web se silencia con el interruptor de
// silencio. Con la sesión de audio en modo "playback" (Safari 17+) Holí
// suena igual, como un video. Pero ese modo pausa otros videos o música, así
// que solo se activa en el momento de sonar y se suelta unos segundos después.
let releaseTimer;
function setSession(type) {
  try {
    if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== type) {
      navigator.audioSession.type = type;
    }
  } catch {
    /* navegador sin soporte */
  }
}
function claimAudioForSound(ms = 2500) {
  setSession('playback');
  playSilentHtmlAudio();
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(() => setSession('auto'), ms);
}

// Respaldo para iOS más antiguos: reproducir un <audio> mudo una vez cambia
// la sesión de audio a modo "reproducción" y el Web Audio deja de respetar
// el interruptor de silencio.
let silentEl;
function playSilentHtmlAudio() {
  try {
    if (!silentEl) {
      const rate = 8000, n = 800; // 0.1 s de silencio
      const buf = new ArrayBuffer(44 + n);
      const v = new DataView(buf);
      const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
      w(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      silentEl = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
      silentEl.setAttribute('playsinline', '');
    }
    const p = silentEl.play();
    if (p && p.catch) p.catch(() => {});
  } catch {
    /* sin soporte */
  }
}

function getCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = audioCtx || new Ctx();
  // iOS suspende el contexto hasta un toque del usuario, y lo deja
  // "interrupted" cada vez que la app pasa a segundo plano.
  if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  return audioCtx;
}

// iOS solo permite audio después de una interacción: lo "despertamos" con el
// primer toque para que el primer sonido no se pierda.
export function unlockAudioOnFirstTouch() {
  if (typeof window === 'undefined') return;
  // No solo el primer toque: iOS vuelve a bloquear el audio cada vez que la
  // app sale a segundo plano, así que lo reactivamos en cualquier toque.
  // Solo despierta el Web Audio (modo mezclable): no toma el audio del
  // iPhone, así que no pausa videos ni música al abrir o tocar la app.
  const unlock = () => {
    if (!settings.on) return;
    if (audioCtx && audioCtx.state === 'running') return;
    const ctx = getCtx();
    if (!ctx) return;
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  };
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('touchend', unlock, { passive: true });
  window.addEventListener('click', unlock);
}

function isNight() {
  const h = new Date().getHours();
  return h >= 18 || h < 5;
}

// Una nota con envolvente suave (sin "clicks"), con un armónico leve para
// que suene a campanita y no a pitido.
function note(ctx, out, { freq, start, dur, type = 'sine', gain = 1 }) {
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  const g2 = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;
  osc2.type = 'sine';
  osc2.frequency.value = freq * 2;
  g2.gain.value = 0.18;

  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(g);
  osc2.connect(g2);
  g2.connect(g);
  g.connect(out);

  osc.start(start);
  osc2.start(start);
  osc.stop(start + dur + 0.05);
  osc2.stop(start + dur + 0.05);
}

// Notas en Hz (escala pentatónica de Do, siempre suena armoniosa).
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G4: 392, A4: 440, C4: 261.63, E4: 329.63 };

const PATTERNS = {
  // Toque corto: agregar agua, marcar un paso o una serie.
  tap: [{ f: N.E6, t: 0, d: 0.18 }],
  // Logro: tomar un medicamento, guardar el diario, completar la frase.
  success: [
    { f: N.C6, t: 0, d: 0.25 },
    { f: N.E6, t: 0.09, d: 0.35 },
  ],
  // Meta cumplida: meta de agua, rutina completa, todos los pasos de piel.
  goal: [
    { f: N.C5, t: 0, d: 0.3 },
    { f: N.E5, t: 0.1, d: 0.3 },
    { f: N.G5, t: 0.2, d: 0.35 },
    { f: N.C6, t: 0.32, d: 0.7 },
  ],
  // Fin del cronómetro: campanita que se repite.
  timer: [
    { f: N.A5, t: 0, d: 0.5 },
    { f: N.E5, t: 0.22, d: 0.5 },
    { f: N.A5, t: 0.6, d: 0.5 },
    { f: N.E5, t: 0.82, d: 0.8 },
  ],
};

export function playSound(kind = 'success', opts = {}) {
  const volume = opts.volume ?? settings.volume;
  if (!opts.force && (!settings.on || volume <= 0)) return;
  const pattern = PATTERNS[kind] || PATTERNS.success;

  try {
    claimAudioForSound();
    const ctx = getCtx();
    if (!ctx) return;
    const night = opts.night ?? isNight();
    const out = ctx.createGain();
    // Noche: una octava abajo, más suave y con un poco más de cola.
    out.gain.value = Math.min(1, volume / 100) * (night ? 0.22 : 0.28);
    out.connect(ctx.destination);

    const now = ctx.currentTime + 0.02;
    pattern.forEach(({ f, t, d }) => {
      note(ctx, out, {
        freq: night ? f / 2 : f,
        start: now + t * (night ? 1.15 : 1),
        dur: d * (night ? 1.4 : 1),
        type: night ? 'triangle' : 'sine',
      });
    });
  } catch {
    // Web Audio no disponible: se omite en silencio.
  }
}

// Compatibilidad con el nombre anterior.
export function playChime(volume = settings.volume) {
  playSound('success', { volume });
}

import { BackIcon, BellIcon, PillIcon, SunIcon, DropIcon, ExerciseIcon, MoonIcon } from '../icons/Icons';
import { dosesToday } from '../../utils/medSchedule';
import { snapshotToday } from '../../utils/history';
import { isPushSupported } from '../../utils/push';

const toMin = (t) => {
  const [h, m] = (t || '00:00').split(':').map(Number);
  return h * 60 + m;
};

function fmt(t) {
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'p.m.' : 'a.m.';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

// Recordatorios reales de hoy según lo configurado, con su estado.
function buildTodayReminders(state) {
  const snap = snapshotToday(state);
  const cats = state.notif.cats;
  const list = [];

  if (cats.meds) {
    state.meds.forEach((m) =>
      dosesToday(m)
        .filter((d) => d.time)
        .forEach((d) =>
          list.push({ key: `med-${m.id}-${d.time}`, Icon: PillIcon, time: d.time, title: m.name, desc: [m.dose, m.notes].filter(Boolean).join(' · ') || 'Medicamento', done: d.taken, screen: 'meds' })
        )
    );
  }
  if (cats.sun) {
    list.push({ key: 'sun', Icon: SunIcon, time: state.skincare.spfReminderTime || '08:00', title: 'Bloqueador solar', desc: 'Aplica tu SPF antes de salir', done: snap.skinAm, screen: 'piel' });
  }
  if (cats.water) {
    list.push({ key: 'water', Icon: DropIcon, time: state.waterReminderTime || '12:00', title: 'Agua', desc: `${snap.water} de ${snap.waterGoal} ml`, done: snap.water >= snap.waterGoal, screen: 'agua' });
  }
  if (cats.exercise) {
    list.push({ key: 'exercise', Icon: ExerciseIcon, time: state.exerciseReminderTime || '18:00', title: 'Ejercicio', desc: 'Tu rutina de hoy', done: snap.exercise, screen: 'ejercicio' });
  }
  if (cats.diary) {
    const today = state.currentDay || '';
    list.push({ key: 'frase-m', Icon: SunIcon, time: state.fraseMorningTime || '08:00', title: 'Frase de la mañana', desc: 'Hoy Importa', done: state.devocionalReadKey === `${today}:manana`, screen: 'devocional' });
    list.push({ key: 'frase-n', Icon: MoonIcon, time: state.fraseNightTime || '20:30', title: 'Frase de la noche', desc: 'Hoy Importa', done: state.devocionalReadKey === `${today}:noche`, screen: 'devocional' });
  }

  return list.sort((a, b) => toMin(a.time) - toMin(b.time));
}

export default function NotificacionesScreen({ state, onNavigate }) {
  const reminders = state.notif.master ? buildTodayReminders(state) : [];
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const permission = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  const pushReady = isPushSupported() && permission === 'granted';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          onClick={() => onNavigate('home')}
          aria-label="Volver"
          style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-2)', flexShrink: 0 }}
        >
          <BackIcon />
        </button>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
          Notificaciones
          <BellIcon size={20} color="#91C2F4" strokeWidth={1.8} />
        </div>
      </div>

      {(!state.notif.master || !pushReady) && (
        <button
          onClick={() => onNavigate('settings')}
          style={{ textAlign: 'left', background: '#FFF6E8', border: '1px solid #F3DDB5', borderRadius: 16, padding: '12px 14px', cursor: 'pointer', fontSize: 12.5, color: '#7a6120', lineHeight: 1.5 }}
        >
          {!state.notif.master
            ? 'Tus recordatorios están apagados. Toca aquí para activarlos en Configuración.'
            : isPushSupported()
              ? 'Para recibir avisos con la app cerrada, activa las notificaciones en Configuración y acepta el permiso.'
              : 'Para recibir avisos en iPhone, agrega Holí a tu pantalla de inicio y ábrela desde ahí.'}
        </button>
      )}

      {state.notif.master && (
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: 0.4 }}>RECORDATORIOS DE HOY</div>
      )}

      {state.notif.master && reminders.length === 0 && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 22, textAlign: 'center', color: 'var(--text-2)', fontSize: 13.5, lineHeight: 1.6 }}>
          No tienes recordatorios para hoy.
          <br />
          Actívalos por categoría en Configuración → Notificaciones.
        </div>
      )}

      {reminders.map((r) => {
        const past = toMin(r.time) <= nowMin;
        const status = r.done ? 'Hecho' : past ? 'Pendiente' : 'Más tarde';
        const statusColor = r.done ? '#3f6950' : past ? '#b15442' : 'var(--text-3)';
        return (
          <button
            key={r.key}
            onClick={() => onNavigate(r.screen)}
            style={{ textAlign: 'left', background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer', opacity: r.done ? 0.7 : 1 }}
          >
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: r.done ? '#DDEFE3' : '#C9E4F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <r.Icon size={17} color={r.done ? '#3f6950' : '#1B5C7A'} strokeWidth={1.7} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text)', textDecoration: r.done ? 'line-through' : 'none' }}>{r.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-3)', flex: 'none' }}>{fmt(r.time)}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 3 }}>
                <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{r.desc}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: statusColor, flex: 'none' }}>{status}</div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

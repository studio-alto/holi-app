import { useEffect, useState } from 'react';
import {
  BackIcon,
  SettingsIcon,
  UserIcon,
  BellIcon,
  SoundIcon,
  GearIcon,
  SupportIcon,
  InfoIcon,
  ChevronDownIcon,
} from '../icons/Icons';
import Switch from '../shared/Switch';
import { computeAccountInfo, getDndDayChips, getLegalItems, getNotifCats, exportStateAsCsv } from '../../utils/settings';
import { downloadTextFile } from '../../utils/download';
import { BUILD_ID, hasNewerBuild } from '../../utils/swUpdate';
import { subscribeToPush, syncSubscription, pushPermissionState, sendTestPush, lastPushSync } from '../../utils/push';
import { playSound } from '../../utils/sound';
import { printReport } from '../../utils/report';

function AccordionButton({ icon, label, extra, open, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', textAlign: 'left', background: 'var(--surface)', border: '0.5px solid var(--border)',
        borderRadius: 14, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 600, color: 'var(--text)', letterSpacing: 0.2 }}>
        {icon}
        {label}
        {extra}
      </span>
      <span style={{ color: 'var(--text-3)', display: 'flex', transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
        <ChevronDownIcon />
      </span>
    </button>
  );
}

function Panel({ children, style }) {
  return (
    <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, ...style }}>
      {children}
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: 'var(--border)' }} />;
}

function SubAccordionRow({ label, badge, open, onToggle, children }) {
  return (
    <div style={{ borderBottom: '0.5px solid var(--border)' }}>
      <button onClick={onToggle} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '15px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
          {label}
          {badge}
        </span>
        <span style={{ color: 'var(--text-3)', display: 'flex', transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
          <ChevronDownIcon size={14} />
        </span>
      </button>
      {open && <div style={{ padding: '0 16px 16px' }}>{children}</div>}
    </div>
  );
}

export default function SettingsScreen({ state, update, addToast, onNavigate, resetState }) {
  const account = computeAccountInfo(state);
  const dndDayChips = getDndDayChips(state.notif.dndDays);
  const notifCats = getNotifCats(state);
  const legalItems = getLegalItems(state.legalOpen);

  const toggleSec = (key) => update((prev) => ({ settingsOpen: { ...prev.settingsOpen, [key]: !prev.settingsOpen[key] } }));
  const toggleSub = (key) => update((prev) => ({ generalSubOpen: { ...prev.generalSubOpen, [key]: !prev.generalSubOpen[key] } }));

  const toggleMaster = () => {
    const turningOn = !state.notif.master;
    update((prev) => ({ notif: { ...prev.notif, master: !prev.notif.master } }));
    if (turningOn) {
      subscribeToPush({ ...state, notif: { ...state.notif, master: true } }).then((granted) => {
        if (!granted) addToast('Activa los permisos de notificación en tu navegador');
      });
    }
  };

  // Permiso real del iPhone/navegador (independiente del interruptor general).
  const [permState, setPermState] = useState(pushPermissionState);
  const [testing, setTesting] = useState(false);
  const [syncInfo, setSyncInfo] = useState(lastPushSync);
  useEffect(() => {
    const onSync = (e) => setSyncInfo(e.detail);
    window.addEventListener('holi-push-sync', onSync);
    if (pushPermissionState() === 'granted') syncSubscription(state);
    return () => window.removeEventListener('holi-push-sync', onSync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const allowNotifications = async () => {
    const ok = await subscribeToPush({ ...state, notif: { ...state.notif, master: true } });
    if (ok && !state.notif.master) update((prev) => ({ notif: { ...prev.notif, master: true } }));
    setPermState(pushPermissionState());
    addToast(ok ? '✓ Notificaciones activadas en este dispositivo' : 'No se dio el permiso de notificaciones');
  };
  const runTest = async () => {
    setTesting(true);
    const res = await sendTestPush({ ...state, notif: { ...state.notif, master: true } });
    setPermState(pushPermissionState());
    setTesting(false);
    addToast(res.message);
  };

  const toggleDnd = () => update((prev) => ({ notif: { ...prev.notif, dnd: !prev.notif.dnd } }));
  const setDndFrom = (e) => update((prev) => ({ notif: { ...prev.notif, dndFrom: e.target.value } }));
  const setDndTo = (e) => update((prev) => ({ notif: { ...prev.notif, dndTo: e.target.value } }));
  const toggleDndDay = (day) => update((prev) => ({ notif: { ...prev.notif, dndDays: { ...prev.notif.dndDays, [day]: !prev.notif.dndDays[day] } } }));

  const toggleCat = (key) => {
    const turningOn = !state.notif.cats[key];
    update((prev) => ({ notif: { ...prev.notif, cats: { ...prev.notif.cats, [key]: !prev.notif.cats[key] } } }));
    if (turningOn && state.notif.master) syncSubscription(state);
  };

  // Horas de recordatorio editables (agua, bloqueador, ejercicio, frase).
  const setReminderTime = (field, value) => {
    if (field === 'spfReminderTime') update((prev) => ({ skincare: { ...prev.skincare, spfReminderTime: value } }));
    else update({ [field]: value });
  };

  const setSoundVolume = (e) => update({ soundVolume: Number(e.target.value) });
  const soundOn = state.soundOn !== false;
  const toggleSound = (on) => {
    update({ soundOn: on });
    if (on) playSound('success', { force: true, volume: state.soundVolume || 50 });
  };
  // Al soltar el control, suena una muestra con el volumen elegido.
  const previewVolume = () => playSound('tap', { force: true, volume: state.soundVolume });
  const toggleLegal = (key) => update((prev) => ({ legalOpen: prev.legalOpen === key ? null : key }));

  const exportCsv = () => {
    downloadTextFile(`holi-datos-${new Date().toISOString().slice(0, 10)}.csv`, exportStateAsCsv(state));
    addToast('✓ CSV descargado');
  };

  const deleteLocalData = () => {
    // The Worker keeps the last schedule it was given (medication names
    // included) — clear it before the local copy is gone.
    syncSubscription({ ...state, notif: { ...state.notif, master: false } });
    resetState();
    addToast('✓ Datos locales borrados');
  };

  const so = state.settingsOpen;
  const gs = state.generalSubOpen;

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
          Configuración
          <SettingsIcon color="#91C2F4" />
        </div>
      </div>

      {/* CUENTA */}
      <AccordionButton icon={<UserIcon size={17} strokeWidth={1.8} />} label="Cuenta" open={so.cuenta} onClick={() => toggleSec('cuenta')} />
      {so.cuenta && (
        <Panel>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{account.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{account.email}</div>
            </div>
            <button onClick={() => addToast('Editar perfil próximamente')} style={{ padding: '8px 12px', background: 'var(--surface2)', color: 'var(--text)', border: 'none', borderRadius: 999, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
              Editar
            </button>
          </div>
          <Divider />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{account.planLabel}</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{account.planStatus} · {account.planPrice}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 1 }}>{account.planRenewal}</div>
            </div>
            <button onClick={() => addToast('Abriendo planes…')} style={{ padding: '8px 12px', background: '#91C2F4', color: '#fff', border: 'none', borderRadius: 999, fontSize: 12, fontWeight: 500, cursor: 'pointer', flex: 'none' }}>
              Cambiar plan
            </button>
          </div>
          {account.isPremium && (
            <button onClick={() => addToast('Abriendo encuesta de cancelación…')} style={{ textAlign: 'left', background: 'none', border: 'none', color: 'var(--text-3)', fontSize: 12, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
              Cancelar suscripción
            </button>
          )}
          <Divider />
          <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-2)' }}>Historial de pagos</div>
          {account.paymentHistory.length === 0 && (
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Sin pagos registrados</div>
          )}
          {account.paymentHistory.map((p, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-2)' }}>
              <div>{p.date} · {p.plan}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: 'var(--text)' }}>{p.amount}</span>
                <span style={{ color: '#6FAE82' }}>{p.status}</span>
              </div>
            </div>
          ))}
          <button onClick={() => addToast('Abriendo historial completo…')} style={{ textAlign: 'left', background: 'none', border: 'none', color: '#91C2F4', fontSize: 12, cursor: 'pointer', padding: 0 }}>
            Ver historial completo
          </button>
          <Divider />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Sesión activa</div>
            <button onClick={() => addToast('Sesión cerrada')} style={{ padding: '8px 12px', background: 'none', color: '#b8624f', border: '1px solid var(--border)', borderRadius: 999, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
              Cerrar sesión
            </button>
          </div>
        </Panel>
      )}

      {/* NOTIFICACIONES */}
      <AccordionButton icon={<BellIcon size={17} strokeWidth={1.8} color="#91C2F4" />} label="Notificaciones" open={so.notif} onClick={() => toggleSec('notif')} />
      {so.notif && (
        <Panel>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Activar notificaciones</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Interruptor general</div>
            </div>
            <Switch checked={state.notif.master} onChange={toggleMaster} ariaLabel="Activar notificaciones" />
          </div>
          <div style={{ background: permState === 'granted' ? '#EAF6EE' : '#FFF6E8', border: `1px solid ${permState === 'granted' ? '#CBE7D4' : '#F3DDB5'}`, borderRadius: 14, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: permState === 'granted' ? '#3f6950' : '#7a6120' }}>
              {permState === 'granted' && '✓ Este dispositivo puede recibir notificaciones, aunque Holí esté cerrada.'}
              {permState === 'granted' && syncInfo && (
                <div style={{ marginTop: 4 }}>
                  {state.notif.master
                    ? `${syncInfo.count} ${syncInfo.count === 1 ? 'recordatorio programado' : 'recordatorios programados'} en el servidor`
                    : 'Interruptor general apagado: no se enviarán recordatorios'}
                  {' · '}actualizado {new Date(syncInfo.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
                </div>
              )}
              {permState === 'default' && 'Falta dar permiso para que Holí te envíe notificaciones en este dispositivo.'}
              {permState === 'denied' && 'Las notificaciones están bloqueadas. Actívalas en Ajustes del iPhone → Notificaciones → Holí.'}
              {permState === 'unsupported' && 'Para recibir notificaciones en iPhone, agrega Holí a tu pantalla de inicio y ábrela desde ese ícono.'}
            </div>
            {permState === 'default' && (
              <button onClick={allowNotifications} style={{ padding: 10, background: '#141414', color: '#fff', border: 'none', borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                Permitir notificaciones
              </button>
            )}
            {permState === 'granted' && (
              <button onClick={runTest} disabled={testing} style={{ padding: 10, background: '#fff', color: '#141414', border: '1px solid var(--border)', borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: testing ? 'default' : 'pointer' }}>
                {testing ? 'Enviando…' : 'Enviar notificación de prueba'}
              </button>
            )}
          </div>
          <Divider />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>No molestar</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>De {state.notif.dndFrom} a {state.notif.dndTo}</div>
            </div>
            <Switch checked={state.notif.dnd} onChange={toggleDnd} ariaLabel="No molestar" />
          </div>
          {state.notif.dnd && (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <input aria-label="Hora desde" type="time" value={state.notif.dndFrom} onChange={setDndFrom} style={{ flex: 1, minWidth: 0, padding: 10, borderRadius: 10, border: '0.5px solid var(--border)', fontSize: 16, background: 'var(--surface2)' }} />
                <input aria-label="Hora hasta" type="time" value={state.notif.dndTo} onChange={setDndTo} style={{ flex: 1, minWidth: 0, padding: 10, borderRadius: 10, border: '0.5px solid var(--border)', fontSize: 16, background: 'var(--surface2)' }} />
              </div>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
                {dndDayChips.map((dd) => (
                  <button
                    key={dd.day}
                    aria-pressed={dd.on}
                    onClick={() => toggleDndDay(dd.day)}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: `1.5px solid ${dd.on ? '#91C2F4' : 'var(--border)'}`, background: dd.on ? 'rgba(145,194,244,0.12)' : 'var(--surface)', color: dd.on ? '#3a6a8f' : 'var(--text-2)', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                  >
                    {dd.day}
                  </button>
                ))}
              </div>
            </>
          )}
          <Divider />
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: 0.4 }}>RECORDATORIOS POR CATEGORÍA</div>
          {notifCats.map((c) => (
            <div
              key={c.key}
              style={{ borderRadius: 12, padding: '8px 10px', background: c.on ? 'rgba(200,236,251,0.4)' : 'transparent' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>{c.label}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{c.sub}</div>
                </div>
                <Switch checked={!!c.on} onChange={() => toggleCat(c.key)} ariaLabel={`Recordatorio: ${c.label}`} />
              </div>
              {c.on && c.times.length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {c.times.map((t) => (
                    <label key={t.field} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-2)', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 999, padding: '4px 6px 4px 12px' }}>
                      {t.label}
                      <input
                        type="time"
                        aria-label={`${c.label}: ${t.label}`}
                        value={t.value}
                        onChange={(e) => e.target.value && setReminderTime(t.field, e.target.value)}
                        style={{ border: 'none', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--text)', padding: 2 }}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </Panel>
      )}

      {/* SONIDO */}
      <AccordionButton icon={<SoundIcon />} label="Sonido" open={so.sonido} onClick={() => toggleSec('sonido')} />
      {so.sonido && (
        <Panel style={{ gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>Sonidos de la app</div>
              <div style={{ fontSize: 12, color: 'var(--text-2)' }}>Al tomar agua, completar pasos y lograr metas</div>
            </div>
            <Switch checked={soundOn} onChange={toggleSound} ariaLabel="Sonidos de la app" />
          </div>
          <div style={{ opacity: soundOn ? 1 : 0.45, pointerEvents: soundOn ? 'auto' : 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: 0.4 }}>
              <span>VOLUMEN</span>
              <span>{state.soundVolume}%</span>
            </div>
            <input aria-label="Volumen de los sonidos" type="range" min="0" max="100" value={state.soundVolume} onChange={setSoundVolume} onPointerUp={previewVolume} onKeyUp={previewVolume} style={{ width: '100%', accentColor: '#91C2F4' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
              {[
                ['tap', 'Toque'],
                ['success', 'Logro'],
                ['goal', 'Meta cumplida'],
                ['timer', 'Cronómetro'],
              ].map(([kind, label]) => (
                <button
                  key={kind}
                  onClick={() => playSound(kind, { force: true, volume: state.soundVolume })}
                  style={{ padding: '9px 10px', background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 999, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                >
                  ▶ {label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-3)', lineHeight: 1.5 }}>
            De día suenan más brillantes y de noche más suaves. Si tu iPhone está en modo silencio, no sonarán. Las notificaciones usan el sonido del iPhone (se cambia en Ajustes → Notificaciones → Holí).
          </div>
        </Panel>
      )}

      {/* GENERAL */}
      <AccordionButton icon={<GearIcon />} label="General" open={so.general} onClick={() => toggleSec('general')} />
      {so.general && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, overflow: 'hidden' }}>
          <SubAccordionRow label="Exportar datos" open={gs.export} onToggle={() => toggleSub('export')}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => printReport(state)} style={{ flex: 1, padding: 10, background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 999, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}>
                Descargar PDF
              </button>
              <button onClick={exportCsv} style={{ flex: 1, padding: 10, background: 'var(--surface2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 999, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}>
                Descargar CSV
              </button>
            </div>
          </SubAccordionRow>
          <div>
            <button onClick={() => toggleSub('delete')} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '15px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#b8624f' }}>Borrar datos locales</span>
              <span style={{ color: 'var(--text-3)', display: 'flex', transform: gs.delete ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                <ChevronDownIcon size={14} />
              </span>
            </button>
            {gs.delete && (
              <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Esta acción no se puede revertir.</div>
                <button onClick={deleteLocalData} style={{ textAlign: 'left', padding: 10, background: 'none', border: '1px solid var(--border)', color: '#b8624f', borderRadius: 999, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}>
                  Borrar datos locales
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SOPORTE & LEGAL */}
      <AccordionButton icon={<SupportIcon />} label="Soporte & Legal" open={so.soporte} onClick={() => toggleSec('soporte')} />
      {so.soporte && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '6px 16px' }}>
          {legalItems.map((li) => (
            <div key={li.key} style={{ borderBottom: '1px solid var(--border)' }}>
              <button onClick={() => toggleLegal(li.key)} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '13px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                <span style={{ fontSize: 14, color: 'var(--text)' }}>{li.label}</span>
                <span style={{ color: 'var(--text-3)', display: 'flex', transform: li.open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                  <ChevronDownIcon size={14} />
                </span>
              </button>
              {li.open && <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6, paddingBottom: 13, whiteSpace: 'pre-line' }}>{li.content}</div>}
            </div>
          ))}
        </div>
      )}

      {/* ACERCA DE */}
      <AccordionButton icon={<InfoIcon size={17} />} label="Acerca de" open={so.acerca} onClick={() => toggleSec('acerca')} />
      {so.acerca && (
        <Panel>
          <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>HOLÍ · v1.0.0<br />Build 2026.08.01 · PWA</div>
          <Divider />
          <div style={{ fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.6 }}>Hecho para acompañarte cada día.</div>
          <Divider />
          <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-2)' }}>Síguenos</div>
          <div style={{ display: 'flex', gap: 14, fontSize: 12.5 }}>
            <a href="#" style={{ color: '#3a6a8f', textDecoration: 'none' }}>Instagram</a>
            <a href="#" style={{ color: '#3a6a8f', textDecoration: 'none' }}>TikTok</a>
            <a href="mailto:hello@holi-wellness.com" style={{ color: '#3a6a8f', textDecoration: 'none' }}>Email</a>
          </div>
          <Divider />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>
              Versión: {BUILD_ID ? new Date(BUILD_ID).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'desarrollo'}
            </div>
            <button
              onClick={async () => {
                if (await hasNewerBuild()) {
                  addToast('Hay una versión nueva. Actualizando…');
                  setTimeout(() => window.location.reload(), 900);
                } else addToast('✓ Estás en la última versión');
              }} style={{ padding: '8px 12px', background: 'var(--surface2)', color: 'var(--text)', border: 'none', borderRadius: 999, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
              Verificar
            </button>
          </div>
        </Panel>
      )}
    </div>
  );
}

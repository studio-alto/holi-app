import { useState } from 'react';
import { BackIcon, MomentIcon, CheckIcon } from '../icons/Icons';
import { useFraseActual, findFrase, momentOfFrase } from '../../utils/devocional';
import { useDevocionalActions } from '../../state/useDevocionalActions';
import { shareFrase } from '../../utils/shareFrase';
import { snapshotToday } from '../../utils/history';

// Resumen del día que acompaña la frase de la noche.
function ResumenDelDia({ state }) {
  const s = snapshotToday(state);
  const items = [
    { label: 'Agua', value: `${s.water} / ${s.waterGoal} ml`, ok: s.water >= s.waterGoal },
    s.medsTotal > 0 && { label: 'Medicamentos', value: `${s.medsTaken} de ${s.medsTotal}`, ok: s.medsTaken === s.medsTotal },
    { label: 'Piel', value: [s.skinAm && 'mañana', s.skinPm && 'noche'].filter(Boolean).join(' y ') || 'pendiente', ok: s.skinAm || s.skinPm },
    { label: 'Ejercicio', value: s.exercise ? 'completado' : 'pendiente', ok: s.exercise },
  ].filter(Boolean);
  const okCount = items.filter((i) => i.ok).length;
  const msg =
    okCount === items.length
      ? '¡Cumpliste todo hoy! Descansa orgullosa.'
      : okCount > 0
        ? `Lograste ${okCount} de ${items.length}. Cada paso cuenta.`
        : 'Hoy fue un día para ir con calma. Mañana es otra oportunidad.';

  return (
    <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '16px 18px' }}>
      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.5, color: 'var(--text-3)' }}><MomentIcon moment="noche" size={12} />TU DÍA</div>
      <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, color: 'var(--text)', marginTop: 4 }}>{msg}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
        {items.map((i) => (
          <div key={i.label} style={{ background: i.ok ? '#EAF6EE' : 'var(--surface2)', borderRadius: 12, padding: '9px 11px' }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{i.ok && <span style={{ display: 'inline-flex', verticalAlign: '-2px', marginRight: 3 }}><CheckIcon size={11} color="var(--sage)" /></span>}{i.label}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: i.ok ? '#3f6950' : 'var(--text)', marginTop: 2 }}>{i.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeartIcon({ size = 18, filled = false, color = 'currentColor' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? color : 'none'} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

function ShareIcon({ size = 18, color = 'currentColor' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V4" />
      <path d="M8 8l4-4 4 4" />
      <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
    </svg>
  );
}

// Estrellitas decorativas para la noche (posiciones fijas).
export function Stars({ count = 22 }) {
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="frase-star"
          style={{
            position: 'absolute',
            left: `${(i * 37 + 11) % 100}%`,
            top: `${(i * 53 + 7) % 70}%`,
            width: (i % 3) + 2,
            height: (i % 3) + 2,
            borderRadius: '50%',
            background: '#fff',
            opacity: 0.35 + (i % 5) / 10,
            animationDelay: `${(i % 7) * 0.6}s`,
          }}
        />
      ))}
    </div>
  );
}

export function SunGlow() {
  return (
    <div
      aria-hidden
      style={{ position: 'absolute', top: -70, right: -60, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,205,160,0.9) 0%, rgba(255,205,160,0) 70%)', pointerEvents: 'none' }}
    />
  );
}

function RoundAction({ onClick, label, children, moment }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 999, border: 'none', background: moment.chipBg, color: moment.text, fontSize: 12.5, fontWeight: 500, cursor: 'pointer', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
    >
      {children}
    </button>
  );
}

function FraseCard({ frase, moment, date, isFav, onFav, onShare }) {
  return (
    <div
      style={{ position: 'relative', overflow: 'hidden', background: moment.bg, borderRadius: 24, padding: '26px 22px 20px', minHeight: 420, display: 'flex', flexDirection: 'column', boxShadow: '0 10px 30px rgba(20,26,51,0.12)' }}
    >
      {moment.key === 'noche' ? <Stars /> : <SunGlow />}

      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: 0.6, color: moment.text2 }}>
          <MomentIcon moment={moment.key} />{moment.greeting.toUpperCase()}
        </div>
        <div style={{ fontSize: 11.5, fontWeight: 500, color: moment.text2 }}>{date}</div>
      </div>

      <div className="frase-reveal" style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '28px 0 18px' }}>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 64, lineHeight: 0.6, color: moment.accent, opacity: 0.6, height: 30 }}>&ldquo;</div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 500, fontSize: 27, lineHeight: 1.3, color: moment.text, marginTop: 8 }}>
          {frase.quote}
        </div>
        <div style={{ fontSize: 14, lineHeight: 1.65, color: moment.text2, marginTop: 16 }}>{frase.text}</div>
      </div>

      <div className="frase-reveal-late" style={{ position: 'relative', borderTop: `1px solid ${moment.line}`, paddingTop: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.6, color: moment.text2 }}>PARA REFLEXIONAR</div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic', fontSize: 16.5, lineHeight: 1.45, color: moment.text, marginTop: 6 }}>
          {frase.reflection}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <RoundAction onClick={onFav} label={isFav ? 'Quitar de favoritas' : 'Guardar en favoritas'} moment={moment}>
            <HeartIcon size={16} filled={isFav} color={isFav ? '#E86A7A' : moment.text} />
            {isFav ? 'Guardada' : 'Guardar'}
          </RoundAction>
          <RoundAction onClick={onShare} label="Compartir como imagen" moment={moment}>
            <ShareIcon size={16} color={moment.text} />
            Compartir
          </RoundAction>
        </div>
      </div>
    </div>
  );
}

function FavoritasList({ favs, onOpen, onRemove }) {
  if (!favs.length) {
    return (
      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 26, textAlign: 'center', color: 'var(--text-2)', fontSize: 14, lineHeight: 1.6 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}><HeartIcon size={28} color="var(--text-3)" /></div>
        Aún no tienes favoritas.
        <br />
        Toca <b>Guardar</b> en una frase que te inspire para tenerla siempre aquí.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {favs.map((f) => {
        const m = momentOfFrase(f.id);
        return (
          <div key={f.id} style={{ position: 'relative', overflow: 'hidden', background: m.bg, borderRadius: 18, padding: '16px 16px 14px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {m.key === 'noche' && <Stars count={10} />}
            <button onClick={() => onOpen(f.id)} style={{ position: 'relative', flex: 1, textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: 0.5, color: m.text2 }}><MomentIcon moment={m.key} size={12} />{m.label.toUpperCase()}</div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, lineHeight: 1.35, color: m.text, marginTop: 4 }}>{f.quote}</div>
            </button>
            <button onClick={() => onRemove(f.id)} aria-label="Quitar de favoritas" style={{ position: 'relative', background: m.chipBg, border: 'none', borderRadius: '50%', width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
              <HeartIcon size={16} filled color="#E86A7A" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default function DevocionalScreen({ state, update, addToast, onNavigate }) {
  const actual = useFraseActual();
  const { markDevocionalRead, toggleFav } = useDevocionalActions(update, addToast);
  const [tab, setTab] = useState('hoy');
  // Frase abierta desde Favoritas (null = la del momento actual).
  const [openId, setOpenId] = useState(null);

  const favIds = state.devocionalFavs || [];
  const favs = favIds.map(findFrase).filter(Boolean);

  const showing = openId ? findFrase(openId) : actual.frase;
  const showingMoment = openId ? momentOfFrase(openId) : actual.moment;
  const isFav = favIds.includes(showing.id);
  const isRead = state.devocionalReadKey === actual.readKey;

  const onShare = async () => {
    try {
      const res = await shareFrase(showing, showingMoment);
      if (res === 'downloaded') addToast('✓ Imagen descargada');
    } catch {
      addToast('No se pudo crear la imagen');
    }
  };

  const tabBtn = (key, label) => (
    <button
      onClick={() => {
        setTab(key);
        setOpenId(null);
      }}
      style={{ flex: 1, padding: '9px 0', borderRadius: 999, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, background: tab === key ? 'var(--surface)' : 'transparent', color: tab === key ? 'var(--text)' : 'var(--text-2)', boxShadow: tab === key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none' }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          onClick={() => (openId ? (setOpenId(null), setTab('favs')) : onNavigate('home'))}
          aria-label="Volver"
          style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-2)', flexShrink: 0 }}
        >
          <BackIcon />
        </button>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>Hoy Importa</div>
      </div>

      {!openId && (
        <div style={{ display: 'flex', background: 'var(--surface2)', borderRadius: 999, padding: 4 }}>
          {tabBtn('hoy', <><MomentIcon moment={actual.moment.key} />Frase de hoy</>)}
          {tabBtn('favs', <><span style={{ display: 'inline-flex', verticalAlign: '-3px', marginRight: 5 }}><HeartIcon size={14} /></span>Favoritas{favs.length ? ` (${favs.length})` : ''}</>)}
        </div>
      )}

      {tab === 'favs' && !openId ? (
        <FavoritasList favs={favs} onOpen={setOpenId} onRemove={(id) => toggleFav(id, true)} />
      ) : (
        <>
          <FraseCard
            key={showing.id}
            frase={showing}
            moment={showingMoment}
            date={openId ? 'Favorita' : actual.date}
            isFav={isFav}
            onFav={() => toggleFav(showing.id, isFav)}
            onShare={onShare}
          />

          {!openId && (
            <>
              {actual.moment.key === 'noche' && <ResumenDelDia state={state} />}
              <button
                onClick={() => markDevocionalRead(actual.readKey)}
                disabled={isRead}
                style={{ padding: 15, background: isRead ? 'var(--surface2)' : actual.moment.key === 'noche' ? 'linear-gradient(90deg,#28305E,#5A5AA0)' : 'linear-gradient(90deg,#91C2F4,#3788D3)', color: isRead ? 'var(--text-3)' : '#fff', border: 'none', borderRadius: 999, fontWeight: 500, cursor: isRead ? 'default' : 'pointer' }}
              >
                {isRead ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CheckIcon size={15} color="currentColor" />Completada</span> : 'Marcar como leída'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-3)' }}>
                {actual.moment.key === 'manana' ? <><MomentIcon moment="noche" size={12} />A las 6 p.m. llega tu frase de la noche</> : <><MomentIcon moment="manana" size={12} />Mañana a las 5 a.m. llega una frase nueva</>}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

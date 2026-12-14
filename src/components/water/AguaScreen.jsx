import { useState } from 'react';
import { playSound } from '../../utils/sound';
import { DropIcon, BackIcon, CloseIcon, PencilIcon } from '../icons/Icons';
import SwipeToDelete from '../shared/SwipeToDelete';
import { useUndo, UndoBar, SwipeHint } from '../shared/UndoBar';
import EditSheet from '../shared/EditSheet';
import { waterMood, buildWaterHistory } from '../../utils/water';

const DEFAULT_PRESETS = [250, 500, 750];
const GLASS_ML = 250;
const MIN_ML = 10;
const MAX_ML = 3000;

const fmtMl = (ml) => (ml >= 1000 ? `${(ml / 1000).toLocaleString('es', { maximumFractionDigits: 2 })} L` : `${ml} ml`);
const timeOf = (ts) => new Date(ts).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });

function presetsOf(state) {
  if (Array.isArray(state.waterPresets) && state.waterPresets.length) return state.waterPresets;
  const thermo = Number(state.customThermoInput) || Number(state.thermoSize) || 0;
  const list = [...DEFAULT_PRESETS];
  if (thermo >= MIN_ML && thermo <= MAX_ML && !list.includes(thermo)) list.push(thermo);
  return list.sort((a, b) => a - b);
}

// Botellas y termos (500 ml o más) se pueden registrar por partes.
const BOTTLE_MIN = 500;
const FRACTIONS = [
  { v: 0.25, label: '¼' },
  { v: 0.5, label: '½' },
  { v: 0.75, label: '¾' },
  { v: 1, label: 'Completo' },
];

const chip = (selected) => ({
  padding: '8px 14px',
  background: selected ? 'var(--ink)' : 'var(--surface)',
  border: selected ? '1px solid var(--ink)' : '1px solid var(--border)',
  color: selected ? 'var(--on-ink)' : 'var(--text-2)',
  cursor: 'pointer',
  fontSize: 13.5,
  fontWeight: 600,
  borderRadius: 999,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
});

export default function AguaScreen({ state, update, addToast, onNavigate }) {
  const waterTodayMl = state.waterTodayMl;
  const waterGoalMl = state.waterGoalMl;
  const waterPct = Math.min(100, Math.round((waterTodayMl / waterGoalMl) * 100));

  const history = buildWaterHistory(state.waterHistory);
  // Estadísticas solo con los días que tienen registro (más hoy).
  const allMl = (state.waterHistory || []).map((d) => d.ml).filter((ml, i, arr) => ml > 0 || i === arr.length - 1);
  const avgMl = allMl.length ? Math.round(allMl.reduce((sum, v) => sum + v, 0) / allMl.length) : 0;
  const minMl = allMl.length ? Math.min(...allMl) : 0;
  const maxMl = allMl.length ? Math.max(...allMl) : 0;

  const { msg } = waterMood(waterPct);

  const glassesTotal = Math.max(1, Math.round(waterGoalMl / GLASS_ML));
  const glassesDone = Math.min(glassesTotal, Math.round(waterTodayMl / GLASS_ML));
  const glassesLeft = Math.max(0, glassesTotal - glassesDone);

  const presets = presetsOf(state);
  const log = Array.isArray(state.waterLog) ? state.waterLog : [];
  const loggedMl = log.reduce((a, e) => a + e.ml, 0);
  const earlierMl = Math.max(0, waterTodayMl - loggedMl); // registrado antes de que existiera el historial

  const [customOpen, setCustomOpen] = useState(false);
  const [customMl, setCustomMl] = useState('');
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [editPresets, setEditPresets] = useState(false);
  const [fraction, setFraction] = useState(1);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(waterGoalMl));

  const drink = (ml) => {
    const amount = Math.round(Number(ml));
    if (!Number.isFinite(amount) || amount < MIN_ML || amount > MAX_ML) {
      addToast?.(`Escribe una cantidad entre ${MIN_ML} y ${MAX_ML} ml`);
      return false;
    }
    const before = state.waterTodayMl;
    playSound(before < state.waterGoalMl && before + amount >= state.waterGoalMl ? 'goal' : 'tap');
    update((prev) => ({
      waterTodayMl: prev.waterTodayMl + amount,
      waterLog: [...(Array.isArray(prev.waterLog) ? prev.waterLog : []), { id: Date.now(), ml: amount, ts: Date.now() }],
    }));
    addToast?.(`✓ +${fmtMl(amount)} agregados`);
    return true;
  };

  const isBottle = state.waterQuickAmount >= BOTTLE_MIN;
  const quickMl = isBottle ? Math.round(state.waterQuickAmount * fraction) : state.waterQuickAmount;
  const drinkQuick = () => {
    if (drink(quickMl)) setFraction(1);
  };

  const addCustom = () => {
    const amount = Math.round(Number(customMl));
    if (!drink(amount)) return;
    if (saveAsPreset && !presets.includes(amount)) {
      update({ waterPresets: [...presets, amount].sort((a, b) => a - b).slice(-6), waterQuickAmount: amount });
    }
    setCustomMl('');
    setSaveAsPreset(false);
    setCustomOpen(false);
  };

  const removePreset = (ml) => {
    const next = presets.filter((p) => p !== ml);
    if (next.length === 0) return;
    update({ waterPresets: next, waterQuickAmount: state.waterQuickAmount === ml ? next[0] : state.waterQuickAmount });
  };

  const undo = useUndo();
  const [editingEntry, setEditingEntry] = useState(null);

  const removeEntry = (entry) => {
    update((prev) => ({
      waterTodayMl: Math.max(0, prev.waterTodayMl - entry.ml),
      waterLog: (prev.waterLog || []).filter((e) => e.id !== entry.id),
    }));
    undo.offer(fmtMl(entry.ml), () =>
      update((prev) => ({
        waterTodayMl: prev.waterTodayMl + entry.ml,
        waterLog: [...(prev.waterLog || []), entry].sort((a, b) => a.ts - b.ts),
      }))
    );
  };

  const editEntry = ({ ml }) => {
    const entry = editingEntry;
    update((prev) => ({
      waterTodayMl: Math.max(0, prev.waterTodayMl - entry.ml + ml),
      waterLog: (prev.waterLog || []).map((e) => (e.id === entry.id ? { ...e, ml } : e)),
    }));
    setEditingEntry(null);
    addToast?.(`✓ Cambiado a ${fmtMl(ml)}`);
  };

  const removeEarlier = () => {
    const amount = earlierMl;
    update((prev) => ({ waterTodayMl: Math.max(0, prev.waterTodayMl - amount) }));
    undo.offer(fmtMl(amount), () => update((prev) => ({ waterTodayMl: prev.waterTodayMl + amount })));
  };

  const saveGoal = () => {
    const g = Math.round(Number(goalDraft));
    if (!Number.isFinite(g) || g < 500 || g > 6000) {
      addToast?.('La meta debe estar entre 500 y 6000 ml');
      return;
    }
    update({ waterGoalMl: g });
    setGoalOpen(false);
    addToast?.(`✓ Nueva meta: ${fmtMl(g)} al día`);
  };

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
          Agua
          <DropIcon size={20} color="var(--water)" strokeWidth={1.8} />
        </div>
      </div>

      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 20, padding: 20 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8A8F8C', letterSpacing: 0.3 }}>AGUA HOY</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: 'var(--text)', lineHeight: 1 }}>{fmtMl(waterTodayMl)}</div>
          <div style={{ fontSize: 14, fontWeight: 500, color: '#8A8F8C' }}>de {fmtMl(waterGoalMl)}</div>
          <div style={{ marginLeft: 'auto', fontSize: 15, fontWeight: 700, color: '#1B5C7A' }}>{waterPct}%</div>
        </div>
        <div style={{ height: 8, background: 'var(--surface2)', borderRadius: 4, marginTop: 12, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${waterPct}%`, background: 'linear-gradient(90deg,#a9d3ea,#4c85ab)', borderRadius: 4, transition: 'width .4s ease' }} />
        </div>
        <div style={{ fontSize: 13, color: '#8A8F8C', marginTop: 10, lineHeight: 1.5 }}>
          {waterTodayMl >= waterGoalMl
            ? `¡Meta cumplida! ${msg === '¡Meta cumplida! Sigue así' ? 'Sigue así.' : ''}`
            : `Te faltan ${fmtMl(waterGoalMl - waterTodayMl)} para tu meta${glassesLeft === 1 ? ' (un vaso)' : glassesLeft > 1 ? ` (unos ${glassesLeft} vasos)` : ''}.`}{' '}
          <button onClick={() => { setGoalDraft(String(waterGoalMl)); setGoalOpen((o) => !o); }} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--water-dark)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Cambiar meta
          </button>
        </div>
        {goalOpen && (
          <div style={{ display: 'flex', gap: 8, marginTop: 10, minWidth: 0 }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', background: 'var(--surface2)', borderRadius: 12, padding: '0 12px', border: '1px solid var(--border)' }}>
              <input aria-label="Meta diaria en ml" type="number" inputMode="numeric" value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveGoal()} style={{ flex: 1, minWidth: 0, width: '100%', border: 'none', background: 'transparent', padding: '10px 0', fontSize: 16, color: 'var(--text)', fontFamily: 'inherit', outline: 'none' }} />
              <span style={{ fontSize: 13, color: 'var(--text-3)' }}>ml / día</span>
            </div>
            <button onClick={saveGoal} style={{ padding: '0 16px', background: 'var(--ink)', color: 'var(--on-ink)', border: 'none', borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Guardar</button>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
          {Array.from({ length: glassesTotal }).map((_, i) => {
            const filled = i < glassesDone;
            return (
              <div
                key={i}
                style={{
                  width: 34, height: 34, borderRadius: '50%', flex: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: filled ? '#C9E4F0' : 'transparent',
                  border: filled ? 'none' : '1.5px solid var(--border)',
                }}
              >
                <DropIcon size={16} color={filled ? '#1B5C7A' : 'var(--border)'} strokeWidth={1.8} />
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8A8F8C', letterSpacing: 0.3 }}>¿CUÁNTO TOMASTE?</div>
        <button onClick={() => setEditPresets((v) => !v)} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--water-dark)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
          {editPresets ? 'Listo' : 'Editar'}
        </button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: -4 }}>
        {presets.map((amount) => {
          const selected = !customOpen && state.waterQuickAmount === amount;
          return (
            <button
              key={amount}
              onClick={() => (editPresets ? removePreset(amount) : (setCustomOpen(false), setFraction(1), update({ waterQuickAmount: amount })))}
              aria-label={editPresets ? `Quitar ${amount} ml` : `${amount} ml`}
              style={chip(selected && !editPresets)}
            >
              {fmtMl(amount)}
              {editPresets && presets.length > 1 && <CloseIcon size={12} color="var(--rose-dark)" />}
            </button>
          );
        })}
        {!editPresets && (
          <button onClick={() => setCustomOpen((o) => !o)} style={chip(customOpen)}>
            <PencilIcon size={13} /> Otra
          </button>
        )}
      </div>

      {customOpen ? (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, minWidth: 0 }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', background: 'var(--surface2)', borderRadius: 12, padding: '0 12px', border: '1px solid var(--border)' }}>
              <input
                aria-label="Cantidad de agua en ml"
                type="number"
                inputMode="numeric"
                autoFocus
                placeholder="Ej. 330"
                value={customMl}
                onChange={(e) => setCustomMl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustom()}
                style={{ flex: 1, minWidth: 0, width: '100%', border: 'none', background: 'transparent', padding: '12px 0', fontSize: 18, fontWeight: 600, color: 'var(--text)', fontFamily: 'inherit', outline: 'none' }}
              />
              <span style={{ fontSize: 14, color: 'var(--text-3)', fontWeight: 600 }}>ml</span>
            </div>
            <button onClick={addCustom} style={{ flex: 'none', padding: '0 18px', background: 'var(--ink)', color: 'var(--on-ink)', border: 'none', borderRadius: 999, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              Agregar
            </button>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-2)', cursor: 'pointer' }}>
            <input type="checkbox" checked={saveAsPreset} onChange={(e) => setSaveAsPreset(e.target.checked)} style={{ width: 17, height: 17, accentColor: '#1B5C7A' }} />
            Guardar como botón rápido (por ejemplo, tu botella)
          </label>
        </div>
      ) : (
        <>
        {isBottle && (
          <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8A8F8C', letterSpacing: 0.3 }}>¿CUÁNTO DE {fmtMl(state.waterQuickAmount).toUpperCase()}?</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {FRACTIONS.map((f) => {
                const on = fraction === f.v;
                return (
                  <button
                    key={f.v}
                    onClick={() => setFraction(f.v)}
                    aria-pressed={on}
                    aria-label={f.v === 1 ? 'Completo' : `${f.label} (${fmtMl(Math.round(state.waterQuickAmount * f.v))})`}
                    style={{ flex: f.v === 1 ? 1.6 : 1, minWidth: 0, padding: '8px 0', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 13.5, lineHeight: 1.15, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: on ? '#C9E4F0' : 'var(--surface2)', color: on ? '#1B5C7A' : 'var(--text-2)', border: on ? '1px solid #4c85ab' : '1px solid var(--border)' }}
                  >
                    <span style={{ fontSize: f.v === 1 ? 13.5 : 15 }}>{f.v === 1 ? 'Completo' : f.v === 0.25 ? '1/4' : f.v === 0.5 ? '1/2' : '3/4'}</span>
                    <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.75 }}>{fmtMl(Math.round(state.waterQuickAmount * f.v))}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <button
          onClick={drinkQuick}
          style={{ padding: 15, background: 'var(--ink)', color: 'var(--on-ink)', border: 'none', borderRadius: 999, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
        >
          ＋ Tomar {fmtMl(quickMl)}
        </button>
        </>
      )}

      {(log.length > 0 || earlierMl > 0) && (
        <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: '6px 16px' }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8A8F8C', letterSpacing: 0.3, padding: '8px 0 4px' }}>REGISTRO DE HOY</div>
          {[...log].reverse().map((e, i, arr) => (
            <SwipeToDelete key={e.id} radius={0} onEdit={() => setEditingEntry(e)} onDelete={() => removeEntry(e)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', background: 'var(--surface)', borderBottom: i === arr.length - 1 && earlierMl === 0 ? 'none' : '0.5px solid var(--border)' }}>
                <DropIcon size={15} color="#1B5C7A" strokeWidth={1.8} />
                <div style={{ flex: 1, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{fmtMl(e.ml)}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{timeOf(e.ts)}</div>
              </div>
            </SwipeToDelete>
          ))}
          {earlierMl > 0 && (
            <SwipeToDelete radius={0} onDelete={removeEarlier}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', background: 'var(--surface)' }}>
                <DropIcon size={15} color="#8A8F8C" strokeWidth={1.8} />
                <div style={{ flex: 1, fontSize: 14, fontWeight: 600, color: 'var(--text-2)' }}>{fmtMl(earlierMl)}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>antes</div>
              </div>
            </SwipeToDelete>
          )}
          {!undo.pending && <div style={{ padding: '6px 0 8px' }}><SwipeHint /></div>}
        </div>
      )}
      <UndoBar undo={undo} />
      {editingEntry && (
        <EditSheet
          title="Editar registro"
          fields={[{ key: 'ml', label: 'Cantidad (ml)', type: 'number', value: editingEntry.ml, min: 10, max: 3000, hint: 'Entre 10 y 3000 ml' }]}
          onSave={editEntry}
          onCancel={() => setEditingEntry(null)}
        />
      )}

      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#C9E4F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <DropIcon size={20} color="#1B5C7A" strokeWidth={1.8} />
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{avgMl}</div>
            <div style={{ fontSize: 10.5, color: '#8A8F8C', marginTop: 2 }}>PROMEDIO</div>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{minMl}</div>
            <div style={{ fontSize: 10.5, color: '#8A8F8C', marginTop: 2 }}>MÍNIMO</div>
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{maxMl}</div>
            <div style={{ fontSize: 10.5, color: '#8A8F8C', marginTop: 2 }}>MÁXIMO</div>
          </div>
        </div>
      </div>

      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 4 }}>Últimos 7 días</div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
        {history.map((d, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
            <div style={{ width: '100%', height: 60, background: 'var(--surface2)', borderRadius: 6, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
              <div style={{ width: '100%', height: `${d.pct}%`, background: '#C9E4F0' }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{d.day}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

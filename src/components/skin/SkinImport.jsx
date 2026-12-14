import { useRef, useState } from 'react';
import FixedOverlayLayer from '../shared/FixedOverlayLayer';
import { CloseIcon, SunIcon, MoonIcon, InfoIcon } from '../icons/Icons';
import { organizeSkinRoutine, DAY_NAMES } from '../../utils/skinImport';

const PEACH = '#F3E1CC';
const PEACH_TEXT = '#8A5A24';

const EXAMPLE = `Mañana
Limpiador
Sérum de vitamina C
Crema hidratante
Protector solar

Noche
Agua micelar
Limpiador
Retinol
Crema hidratante`;

function StepList({ title, Icon, steps, onRemove }) {
  return (
    <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 16, padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: PEACH_TEXT, marginBottom: 8 }}>
        <Icon size={15} color={PEACH_TEXT} /> {title}
        <span style={{ marginLeft: 'auto', fontSize: 12, fontWeight: 500, color: 'var(--text-3)' }}>{steps.length} {steps.length === 1 ? 'paso' : 'pasos'}</span>
      </div>
      {steps.length === 0 && <div style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Sin pasos</div>}
      {steps.map((s, i) => (
        <div key={`${s.text}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i ? '0.5px solid var(--border)' : 'none' }}>
          <div style={{ width: 22, height: 22, flex: 'none', borderRadius: '50%', background: PEACH, color: PEACH_TEXT, fontSize: 11.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, color: 'var(--text)' }}>{s.text}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{s.note}</div>
          </div>
          <button aria-label={`Quitar ${s.text}`} onClick={() => onRemove(i)} style={{ width: 28, height: 28, flex: 'none', borderRadius: '50%', border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-3)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
            <CloseIcon size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}

// Pegar o escribir la rutina de skincare; Holí la separa en mañana y noche
// y la ordena. La persona revisa el resultado antes de guardarlo.
export default function SkinImport({ hasRoutine, onSave, onCancel }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState(hasRoutine ? 'replace' : 'replace');

  // En iPhone, leer el portapapeles muestra una burbuja "Pegar/Paste" que hay
  // que tocar para confirmar. Se avisa con un texto; si se cierra la burbuja,
  // se deja el cursor en el recuadro para pegar a mano.
  const [pasteHint, setPasteHint] = useState('');
  const taRef = useRef(null);
  const pasteFromClipboard = async () => {
    setPasteHint('Toca la burbuja «Pegar» (o «Paste») que aparece para traer tu rutina.');
    try {
      const t = await navigator.clipboard.readText();
      if (t && t.trim()) {
        setText(t);
        setPasteHint('');
      } else {
        setPasteHint('No hay texto copiado. Copia tu rutina primero y vuelve a intentar.');
      }
    } catch {
      taRef.current?.focus();
      setPasteHint('Mantén presionado dentro del recuadro y elige «Pegar».');
    }
  };

  const organize = () => setResult(organizeSkinRoutine(text));
  const remove = (period, i) => setResult((r) => ({ ...r, [period]: r[period].filter((_, j) => j !== i) }));
  const total = result ? result.am.length + result.pm.length : 0;

  return (
    <FixedOverlayLayer zIndex={70}>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pointerEvents: 'auto' }}>
        <div style={{ background: 'var(--bg)', width: '100%', maxWidth: 600, borderRadius: '22px 22px 0 0', padding: '18px 20px 28px', maxHeight: '90%', overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <button onClick={result ? () => setResult(null) : onCancel} style={{ background: 'none', border: 'none', color: 'var(--text-2)', fontSize: 14, cursor: 'pointer', padding: 0 }}>
              {result ? 'Atrás' : 'Cancelar'}
            </button>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Importar mi rutina</div>
            <span style={{ width: 52 }} />
          </div>

          {!result && (
            <>
              <div style={{ fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.55, marginBottom: 10 }}>
                Pega o escribe tus productos, uno por renglón. Si los tienes separados en <b>Mañana</b> y <b>Noche</b>, Holí lo respeta; si no, los reparte y los ordena por ti.
              </div>
              <textarea
                ref={taRef}
                aria-label="Tu rutina de skincare"
                value={text}
                onChange={(e) => { setText(e.target.value); setPasteHint(''); }}
                placeholder={EXAMPLE}
                rows={11}
                style={{ width: '100%', padding: '12px 14px', borderRadius: 16, border: '0.5px solid var(--border)', fontSize: 16, background: 'var(--field)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical', lineHeight: 1.5 }}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {navigator.clipboard?.readText && (
                  <button onClick={pasteFromClipboard} style={{ flex: 1, padding: 12, borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}>
                    Pegar
                  </button>
                )}
                <button
                  onClick={organize}
                  disabled={!text.trim()}
                  style={{ flex: 2, padding: 12, borderRadius: 999, border: 'none', background: text.trim() ? PEACH : 'var(--surface2)', color: text.trim() ? PEACH_TEXT : 'var(--text-3)', fontSize: 13.5, fontWeight: 700, cursor: text.trim() ? 'pointer' : 'default' }}
                >
                  Organizar mi rutina
                </button>
              </div>
              {pasteHint && (
                <div style={{ marginTop: 8, fontSize: 12.5, color: '#8A5A24', background: '#F3E1CC', borderRadius: 12, padding: '8px 12px', lineHeight: 1.45 }}>{pasteHint}</div>
              )}
            </>
          )}

          {result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.5 }}>
                Así quedaría, en el orden en que se aplica. Quita lo que no vaya y guarda.
              </div>
              <StepList title="Mañana" Icon={SunIcon} steps={result.am} onRemove={(i) => remove('am', i)} />
              <StepList title="Noche" Icon={MoonIcon} steps={result.pm} onRemove={(i) => remove('pm', i)} />

              {Object.keys(result.themes.pm).length > 0 && (
                <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 16, padding: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: PEACH_TEXT, marginBottom: 6 }}>Cada noche</div>
                  {[1, 2, 3, 4, 5, 6, 0].filter((d) => result.themes.pm[d]).map((d) => (
                    <div key={d} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '3px 0', color: 'var(--text-2)' }}>
                      <span>{DAY_NAMES[d]}</span>
                      <span style={{ color: 'var(--text)', fontWeight: 600 }}>{result.themes.pm[d]}</span>
                    </div>
                  ))}
                </div>
              )}

              {result.notes.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--text-3)', lineHeight: 1.5 }}>
                  También guardamos tus {result.notes.length} notas; las verás al final de Piel.
                </div>
              )}

              {result.tips.map((t) => (
                <div key={t} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: 'var(--gold-light)', borderRadius: 14, padding: '10px 12px', fontSize: 12.5, color: 'var(--gold-text)', lineHeight: 1.5 }}>
                  <span style={{ display: 'flex', marginTop: 2 }}><InfoIcon size={14} color="var(--gold-text)" /></span>
                  {t}
                </div>
              ))}

              {hasRoutine && (
                <div style={{ display: 'flex', background: 'var(--surface2)', borderRadius: 999, padding: 4 }}>
                  {[['replace', 'Reemplazar mi rutina'], ['append', 'Agregar a la actual']].map(([k, l]) => (
                    <button key={k} onClick={() => setMode(k)} aria-pressed={mode === k} style={{ flex: 1, padding: '8px 0', borderRadius: 999, border: 'none', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', background: mode === k ? 'var(--surface)' : 'transparent', color: mode === k ? 'var(--text)' : 'var(--text-3)' }}>
                      {l}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => onSave(result, mode)}
                disabled={total === 0}
                style={{ padding: 14, borderRadius: 999, border: 'none', background: total ? 'var(--ink)' : 'var(--surface2)', color: total ? 'var(--on-ink)' : 'var(--text-3)', fontSize: 14, fontWeight: 600, cursor: total ? 'pointer' : 'default' }}
              >
                Guardar rutina
              </button>
            </div>
          )}
        </div>
      </div>
    </FixedOverlayLayer>
  );
}

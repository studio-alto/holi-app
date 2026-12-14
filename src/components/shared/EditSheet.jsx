import { useState } from 'react';
import FixedOverlayLayer from './FixedOverlayLayer';

const inputStyle = {
  width: '100%', padding: '12px 14px', borderRadius: 14, border: '0.5px solid var(--border)', fontSize: 16,
  background: 'var(--field)', color: 'var(--text)', fontFamily: 'inherit',
};

// Hoja inferior para editar uno o varios campos de texto o número.
// fields: [{ key, label, value, type: 'text'|'number'|'textarea', min, max, placeholder }]
export default function EditSheet({ title, fields, onSave, onCancel }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.value ?? ''])));
  const valid = fields.every((f) => {
    const v = values[f.key];
    if (f.type === 'number') {
      const n = Number(v);
      return v !== '' && Number.isFinite(n) && (f.min == null || n >= f.min) && (f.max == null || n <= f.max);
    }
    return f.optional || String(v).trim().length > 0;
  });

  const save = () => {
    if (!valid) return;
    onSave(Object.fromEntries(fields.map((f) => [f.key, f.type === 'number' ? Math.round(Number(values[f.key])) : String(values[f.key]).trim()])));
  };

  return (
    <FixedOverlayLayer zIndex={75}>
      <div onClick={onCancel} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pointerEvents: 'auto' }}>
        <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--bg)', width: '100%', maxWidth: 600, borderRadius: '22px 22px 0 0', padding: '18px 20px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <button onClick={onCancel} style={{ background: 'none', border: 'none', color: 'var(--text-2)', fontSize: 14, cursor: 'pointer', padding: 0 }}>Cancelar</button>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{title}</div>
            <button onClick={save} disabled={!valid} style={{ background: 'none', border: 'none', color: valid ? 'var(--sky-dark)' : 'var(--text-3)', fontSize: 14, fontWeight: 700, cursor: valid ? 'pointer' : 'default', padding: 0 }}>Guardar</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {fields.map((f, i) => (
              <label key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{f.label}</span>
                {f.type === 'textarea' ? (
                  <textarea
                    autoFocus={i === 0}
                    rows={5}
                    value={values[f.key]}
                    placeholder={f.placeholder}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
                  />
                ) : (
                  <input
                    autoFocus={i === 0}
                    type={f.type === 'number' ? 'number' : 'text'}
                    inputMode={f.type === 'number' ? 'numeric' : undefined}
                    value={values[f.key]}
                    placeholder={f.placeholder}
                    maxLength={f.type === 'number' ? undefined : 80}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && save()}
                    style={inputStyle}
                  />
                )}
                {f.hint && <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{f.hint}</span>}
              </label>
            ))}
          </div>
        </div>
      </div>
    </FixedOverlayLayer>
  );
}

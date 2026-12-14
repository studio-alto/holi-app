import { useRef, useState } from 'react';

// Guarda la última eliminación durante 6 segundos para poder deshacerla.
export function useUndo() {
  const [pending, setPending] = useState(null);
  const timer = useRef(null);
  const offer = (label, restore) => {
    clearTimeout(timer.current);
    setPending({ label, restore });
    timer.current = setTimeout(() => setPending(null), 6000);
  };
  const run = () => {
    if (!pending) return;
    clearTimeout(timer.current);
    pending.restore();
    setPending(null);
  };
  return { pending, offer, run };
}

export function UndoBar({ undo }) {
  if (!undo.pending) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: 'var(--ink)', color: 'var(--on-ink)', borderRadius: 14, padding: '10px 14px', fontSize: 13 }}>
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Eliminaste «{undo.pending.label}»</span>
      <button onClick={undo.run} style={{ flex: 'none', background: 'none', border: 'none', color: '#E9AF6E', fontWeight: 700, fontSize: 13, cursor: 'pointer', padding: 0 }}>
        Deshacer
      </button>
    </div>
  );
}

export function SwipeHint({ edit = true }) {
  return (
    <div style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--text-3)' }}>
      Desliza a la izquierda para {edit ? 'editar o eliminar' : 'eliminar'}
    </div>
  );
}

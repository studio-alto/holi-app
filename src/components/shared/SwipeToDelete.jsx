import { useRef, useState } from 'react';

const BTN = 84; // ancho de cada botón que queda a la vista
const FULL = 0.6; // deslizar más de esto elimina directo

// Fila que se desliza a la izquierda para mostrar "Editar" y "Eliminar".
// Un toque accidental no borra nada: hay que deslizar y tocar el botón
// (o deslizar hasta el fondo para eliminar).
export default function SwipeToDelete({ onDelete, onEdit, children, radius = 16 }) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef(null);
  const width = useRef(320);
  const base = useRef(0);
  const open = onEdit ? BTN * 2 : BTN;

  const onTouchStart = (e) => {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, dir: null };
    base.current = dx;
    width.current = e.currentTarget.offsetWidth || 320;
  };

  const onTouchMove = (e) => {
    if (!start.current) return;
    const t = e.touches[0];
    const mx = t.clientX - start.current.x;
    const my = t.clientY - start.current.y;
    if (!start.current.dir) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      start.current.dir = Math.abs(mx) > Math.abs(my) ? 'h' : 'v';
      if (start.current.dir === 'h') setDragging(true);
    }
    if (start.current.dir !== 'h') return;
    setDx(Math.min(0, Math.max(-width.current, base.current + mx)));
  };

  const onTouchEnd = () => {
    if (!start.current) return;
    const wasH = start.current.dir === 'h';
    start.current = null;
    setDragging(false);
    if (!wasH) return;
    if (-dx > Math.max(width.current * FULL, open + 40)) {
      setDx(-width.current);
      setTimeout(onDelete, 160);
    } else if (-dx > open / 3) setDx(-open);
    else setDx(0);
  };

  const close = () => setDx(0);
  const isOpen = dx !== 0;
  const revealed = Math.max(open, -dx);
  const btn = { border: 'none', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 };

  return (
    <div style={{ position: 'relative', borderRadius: radius, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: revealed, display: 'flex', borderRadius: radius, overflow: 'hidden' }} aria-hidden={!isOpen}>
        {onEdit && (
          <button tabIndex={isOpen ? 0 : -1} onClick={() => { close(); onEdit(); }} style={{ ...btn, width: BTN, flex: 'none', background: 'var(--sky-dark)' }}>
            Editar
          </button>
        )}
        <button tabIndex={isOpen ? 0 : -1} onClick={onDelete} style={{ ...btn, flex: 1, background: 'var(--rose-dark)' }}>
          Eliminar
        </button>
      </div>
      <div
        data-swipe-row
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        onClickCapture={(e) => {
          // Con la fila abierta, un toque la cierra en vez de actuar.
          if (isOpen) {
            e.stopPropagation();
            e.preventDefault();
            close();
          }
        }}
        style={{ position: 'relative', transform: `translateX(${dx}px)`, transition: dragging ? 'none' : 'transform 0.22s ease', touchAction: 'pan-y' }}
      >
        {children}
      </div>
    </div>
  );
}

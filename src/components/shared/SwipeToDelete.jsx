import { useRef, useState } from 'react';
import { PencilIcon, TrashIcon } from '../icons/Icons';

const BTN = 58; // espacio de cada botón circular que queda a la vista
const CIRCLE = 44;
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
  const open = (onEdit ? BTN * 2 : BTN) + 6;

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
  const circle = { width: CIRCLE, height: CIRCLE, flex: 'none', borderRadius: '50%', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'transform 0.18s ease', transform: isOpen ? 'scale(1)' : 'scale(0.6)' };

  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: revealed, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, paddingRight: 4 }} aria-hidden={!isOpen}>
        {onEdit && (
          <button aria-label="Editar" tabIndex={isOpen ? 0 : -1} onClick={() => { close(); onEdit(); }} style={{ ...circle, background: '#C9E4F0', color: '#1B5C7A' }}>
            <PencilIcon size={18} />
          </button>
        )}
        <button aria-label="Eliminar" tabIndex={isOpen ? 0 : -1} onClick={onDelete} style={{ ...circle, background: 'var(--rose-light)', color: 'var(--rose-dark)' }}>
          <TrashIcon size={18} />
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

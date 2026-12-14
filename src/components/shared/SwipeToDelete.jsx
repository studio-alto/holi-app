import { useRef, useState } from 'react';

const OPEN = 92; // ancho del botón "Eliminar" que queda a la vista
const FULL = 0.55; // deslizar más de la mitad elimina directo

// Fila que se desliza a la izquierda para mostrar "Eliminar". Un toque
// accidental ya no borra nada: hay que deslizar y luego tocar Eliminar
// (o deslizar hasta el fondo).
export default function SwipeToDelete({ onDelete, children, radius = 16, label = 'Eliminar' }) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef(null);
  const width = useRef(320);
  const base = useRef(0);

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
    if (-dx > width.current * FULL) {
      setDx(-width.current);
      setTimeout(onDelete, 160);
    } else if (-dx > OPEN / 2) setDx(-OPEN);
    else setDx(0);
  };

  const open = dx !== 0;

  return (
    <div style={{ position: 'relative', borderRadius: radius, overflow: 'hidden' }}>
      <button
        onClick={onDelete}
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        style={{
          position: 'absolute', top: 0, bottom: 0, right: 0, width: Math.max(OPEN, -dx),
          border: 'none', background: 'var(--rose-dark)', color: '#fff', fontSize: 13, fontWeight: 600,
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: radius,
        }}
      >
        {label}
      </button>
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        onClickCapture={(e) => {
          // Con la fila abierta, un toque la cierra en vez de marcar el paso.
          if (open) {
            e.stopPropagation();
            e.preventDefault();
            setDx(0);
          }
        }}
        style={{ position: 'relative', transform: `translateX(${dx}px)`, transition: dragging ? 'none' : 'transform 0.22s ease', touchAction: 'pan-y' }}
      >
        {children}
      </div>
    </div>
  );
}

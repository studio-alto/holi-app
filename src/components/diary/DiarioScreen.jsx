import { BackIcon, MoodIcon } from '../icons/Icons';
import { computeDiaryDerived, computeMoodTrends } from '../../utils/diary';
import { useDiaryActions } from '../../state/useDiaryActions';
import { useState } from 'react';
import SwipeToDelete from '../shared/SwipeToDelete';
import { useUndo, UndoBar, SwipeHint } from '../shared/UndoBar';
import EditSheet from '../shared/EditSheet';

function DiaryIcon({ size = 20, color = '#91C2F4', strokeWidth = 1.8 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
      <path d="M4 20l1-4 11-11 3 3-11 11z" />
      <path d="M14 6l3 3" />
    </svg>
  );
}

function MoodTrends({ state }) {
  const t = computeMoodTrends(state);
  if (t.total === 0) return null;
  return (
    <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>Tu ánimo · últimas 4 semanas</div>
        <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
          {t.top ? `Te has sentido más ${t.top.label.toLowerCase()}` : ''}{t.goodPct ? ` · ${t.goodPct}% días buenos o tranquilos` : ''}
        </div>
      </div>
      <div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 4 }}>
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
            <div key={d} style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-3)', textAlign: 'center' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {t.cells.map((c) => (
            <div
              key={c.key}
              title={c.mood || ''}
              style={{
                aspectRatio: '1', borderRadius: '50%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 600,
                background: c.bg || (c.future ? 'transparent' : 'var(--surface2)'),
                color: c.color || 'var(--text-3)',
                border: c.isToday ? `2px solid ${c.color || 'var(--text-2)'}` : c.future ? '1px dashed var(--border)' : c.color ? `1.5px solid ${c.color}` : 'none',
                opacity: c.future ? 0.5 : 1,
              }}
            >
              {c.day}
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {t.counts.filter((c) => c.count > 0).sort((a, b) => b.count - a.count).map((c) => (
          <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MoodIcon mood={c.key} size={18} color={c.color} />
            <div style={{ width: 66, fontSize: 12, color: 'var(--text-2)' }}>{c.label}</div>
            <div style={{ flex: 1, height: 8, background: 'var(--surface2)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.round((c.count / t.total) * 100)}%`, background: c.color, borderRadius: 4 }} />
            </div>
            <div style={{ width: 44, textAlign: 'right', fontSize: 11.5, color: 'var(--text-3)' }}>{c.count} {c.count === 1 ? 'día' : 'días'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DiarioScreen({ state, update, addToast, onNavigate }) {
  const { moods, entries } = computeDiaryDerived(state);
  const { setMood, setDiaryText, saveDiaryEntry } = useDiaryActions(state, update, addToast);
  const undo = useUndo();
  const [editingEntry, setEditingEntry] = useState(null);
  const removeEntry = (id) => {
    const list = state.diary.entries;
    const index = list.findIndex((x) => x.id === id);
    if (index < 0) return;
    const entry = list[index];
    update((prev) => ({ diary: { ...prev.diary, entries: prev.diary.entries.filter((x) => x.id !== id) } }));
    const preview = entry.text.length > 24 ? `${entry.text.slice(0, 24)}…` : entry.text;
    undo.offer(preview, () =>
      update((prev) => {
        const entries = [...prev.diary.entries];
        entries.splice(Math.min(index, entries.length), 0, entry);
        return { diary: { ...prev.diary, entries } };
      })
    );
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
          Diario &amp; emociones
          <DiaryIcon />
        </div>
      </div>

      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 18, padding: 18, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-2)' }}>¿Cómo te sientes hoy?</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          {moods.map((mo) => (
            <button
              key={mo.emoji}
              aria-label={mo.label}
              aria-pressed={mo.selected}
              onClick={() => setMood(mo.emoji)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '10px 0', borderRadius: 999, border: `1.5px solid ${mo.border}`, background: mo.bg, color: mo.iconColor, cursor: 'pointer' }}
            >
              <MoodIcon mood={mo.moodKey} size={26} />
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 5 }}>
          {moods.map((mo) => (
            <div key={mo.emoji} style={{ flex: 1, textAlign: 'center', fontSize: 10.5, fontWeight: mo.selected ? 700 : 500, color: mo.selected ? mo.iconColor : 'var(--text-3)' }}>{mo.label}</div>
          ))}
        </div>
        <textarea
          aria-label="Escribe tu entrada"
          placeholder="Escribe lo que quieras recordar de hoy..."
          value={state.diary.text}
          onChange={setDiaryText}
          style={{ width: '100%', marginTop: 12, minHeight: 90, padding: '12px 14px', borderRadius: 12, border: '1px solid var(--border)', fontFamily: 'inherit', fontSize: 16, resize: 'vertical', background: 'var(--surface2)' }}
        />
        <button
          onClick={saveDiaryEntry}
          disabled={!state.diary.text.trim()}
          style={{ marginTop: 10, width: '100%', padding: 13, background: state.diary.text.trim() ? 'var(--grad-sky)' : 'var(--border)', color: '#fff', border: 'none', borderRadius: 999, fontWeight: 500, cursor: state.diary.text.trim() ? 'pointer' : 'not-allowed' }}
        >
          Guardar entrada
        </button>
      </div>

      <MoodTrends state={state} />

      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-2)', marginTop: 4 }}>ENTRADAS ANTERIORES</div>
      {entries.length === 0 && (
        <div style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Aún no tienes entradas guardadas.</div>
      )}
      {entries.map((e) => (
        <SwipeToDelete key={e.id} onEdit={() => setEditingEntry(e)} onDelete={() => removeEntry(e.id)}>
          <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 16, padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', color: 'var(--text-2)' }}>
                <MoodIcon mood={e.moodKey} size={20} />
              </span>
              <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{e.date}</span>
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--text-2)', marginTop: 6, lineHeight: 1.5 }}>{e.text}</div>
          </div>
        </SwipeToDelete>
      ))}
      {entries.length > 0 && !undo.pending && <SwipeHint />}
      <UndoBar undo={undo} />
      {editingEntry && (
        <EditSheet
          title="Editar entrada"
          fields={[{ key: 'text', label: 'Lo que escribiste', type: 'textarea', value: editingEntry.text }]}
          onSave={({ text }) => {
            update((prev) => ({ diary: { ...prev.diary, entries: prev.diary.entries.map((x) => (x.id === editingEntry.id ? { ...x, text } : x)) } }));
            setEditingEntry(null);
            addToast('✓ Entrada actualizada');
          }}
          onCancel={() => setEditingEntry(null)}
        />
      )}
    </div>
  );
}

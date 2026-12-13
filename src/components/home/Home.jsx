import CategoryCard from './CategoryCard';
import { DropIcon, PillIcon, ExerciseIcon, SkinIcon, ArrowRightIcon, SparkleIcon, MomentIcon } from '../icons/Icons';
import { computeExerciseDerived } from '../../utils/exercise';
import { computeSkinDerived } from '../../utils/skincare';
import { useFraseActual } from '../../utils/devocional';
import { Stars, SunGlow } from '../devocional/DevocionalScreen';

export default function Home({ state, onNavigate }) {
  const medWeekPct = state.medWeekPct;
  const { exDoneCount, exTotalCount } = computeExerciseDerived(state);
  const { homeSkinNextText } = computeSkinDerived(state);
  const { frase, moment, readKey } = useFraseActual();
  const firstName = (state.obName || '').trim().split(/\s+/)[0];
  const h = new Date().getHours();
  const saludo = h >= 5 && h < 12 ? 'Buenos días' : h >= 12 && h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const greeting = firstName ? `${saludo}, ${firstName}` : saludo;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
        {greeting}
        <SparkleIcon />
      </div>

      <button
        onClick={() => onNavigate('devocional')}
        style={{ position: 'relative', overflow: 'hidden', textAlign: 'left', border: 'none', borderRadius: 20, padding: 18, cursor: 'pointer', background: moment.bg, boxShadow: '0 6px 20px rgba(20,26,51,0.10)' }}
      >
        {moment.key === 'noche' ? <Stars count={14} /> : <SunGlow />}
        <div style={{ position: 'relative', fontSize: 11.5, fontWeight: 700, color: moment.text2, letterSpacing: 0.5 }}>
          <MomentIcon moment={moment.key} />HOY IMPORTA · {moment.label.toUpperCase()}
        </div>
        <div className="frase-reveal" style={{ position: 'relative', fontFamily: "'Playfair Display', serif", fontWeight: 500, fontSize: 20, color: moment.text, marginTop: 8, lineHeight: 1.35 }}>
          &ldquo;{frase.quote}&rdquo;
        </div>
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12, background: moment.key === 'noche' ? '#fff' : '#2B2622', color: moment.key === 'noche' ? '#141A33' : '#fff', padding: '7px 16px', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
            {state.devocionalReadKey === readKey ? 'Ver de nuevo' : 'Leer'} <ArrowRightIcon />
          </div>
        </div>
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <CategoryCard
          title="Agua"
          value={`${state.waterTodayMl} ml`}
          unit="hoy"
          bg="#C9E4F0"
          icon={<DropIcon size={19} color="#1B5C7A" strokeWidth={1.8} />}
          onClick={() => onNavigate('agua')}
        />
        <CategoryCard
          title="Medicamentos"
          value={`${medWeekPct}%`}
          unit="semana"
          bg="#DED2EE"
          icon={<PillIcon size={19} color="#5B3E82" strokeWidth={1.8} />}
          onClick={() => onNavigate('meds')}
        />
        <CategoryCard
          title="Ejercicio"
          value={`${exDoneCount}/${exTotalCount}`}
          unit="hoy"
          bg="#D8E8C4"
          icon={<ExerciseIcon size={19} color="#456022" strokeWidth={1.8} />}
          onClick={() => onNavigate('ejercicio')}
        />
        <CategoryCard
          title="Piel"
          value={homeSkinNextText}
          bg="#F3E1CC"
          icon={<SkinIcon size={19} color="#8A5A24" strokeWidth={1.8} />}
          onClick={() => onNavigate('piel')}
        />
      </div>

      <button
        onClick={() => onNavigate('diario')}
        style={{ textAlign: 'left', border: '0.5px solid var(--border)', borderRadius: 18, padding: 16, cursor: 'pointer', backgroundColor: 'var(--surface)' }}
      >
        <div style={{ fontSize: 14, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 8 }}>
          ¿Cómo te sientes hoy? Escribe en tu diario
          <ArrowRightIcon size={16} color="var(--text-2)" />
        </div>
      </button>
    </div>
  );
}

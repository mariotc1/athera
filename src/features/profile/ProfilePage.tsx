import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Download, Moon, Plus, Settings, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { measurementRepository } from '@/db/repositories';
import { todayKey, weekStartOf } from '@/domain/dates';
import { kgToUnit } from '@/domain/units';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { isStandalone } from '@/lib/install';
import { TOTAL_MEDALS } from '@/domain/achievements';
import type { BodyMeasurement, MeasurementKind } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDecimal, formatInt } from '@/lib/format';
import { MEASUREMENT_LIMITS } from '@/services/measurementService';
import { AtlasTip, HeroGlow, IconButton, PageSkeleton } from '@/ui';
import { useAchievements, useStreak, useTrainingData } from '@/features/coach/hooks/useCoach';
import { AchievementsStrip } from '@/features/home/components/AchievementsStrip';
import { WeekRings } from '@/features/home/components/WeekRings';
import { useWeekRings } from '@/features/home/hooks/useHome';
import { useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { InstallGuide } from './InstallGuide';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';

/** Medidas que se enseñan primero, si las tienes. */
const BODY_ORDER: MeasurementKind[] = ['weight', 'body_fat', 'waist', 'arm', 'chest', 'hips', 'thigh'];

function SectionHead({ title, to, action }: { title: string; to: string; action: string }) {
  return (
    <div className="mb-2 flex items-center justify-between px-1">
      <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">{title}</h2>
      <Link to={to} className="-mr-1 flex min-h-9 items-center gap-0.5 px-1 text-caption font-semibold text-accent">
        {action} <ChevronRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

/** Sol o luna: cambia entre claro y oscuro de un toque (el modo «sistema» está en Ajustes). */
function ThemeToggle() {
  const update = useUpdatePreferences();
  // Desde las preferencias, no desde el documento: así el icono y el siguiente toque van al día.
  const dark = useResolvedTheme() === 'dark';
  return (
    <IconButton label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} onClick={() => void update({ theme: dark ? 'light' : 'dark' })}>
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </IconButton>
  );
}

/** Tu cuerpo: la última medida de cada tipo y cuánto ha cambiado desde la primera. */
function BodyCard({ all, unit }: { all: BodyMeasurement[]; unit: 'kg' | 'lb' }) {
  const kinds = BODY_ORDER.filter((k) => all.some((m) => m.kind === k)).slice(0, 3);
  if (!kinds.length) {
    return (
      <Link to="/perfil/medidas" className="flex items-center gap-3 rounded-[24px] border-2 border-dashed border-border px-4 py-5 active:bg-surface-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Plus className="size-5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-text">Apunta tu primera medida</span>
          <span className="block text-caption text-text-2">Peso, cintura, brazo… y verás cómo cambias.</span>
        </span>
      </Link>
    );
  }
  return (
    <Link to="/perfil/medidas" className={cn('grid divide-x divide-border rounded-[24px] border border-border bg-surface/70 py-4 active:bg-surface-2', kinds.length === 1 ? 'grid-cols-1' : kinds.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
      {kinds.map((k) => {
        const series = all.filter((m) => m.kind === k).sort((a, b) => a.date.localeCompare(b.date));
        const show = (v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);
        const last = show(series[series.length - 1]!.value);
        const diff = series.length > 1 ? last - show(series[0]!.value) : null;
        const u = k === 'weight' ? unit : MEASUREMENT_LIMITS[k].unit;
        return (
          <div key={k} className="min-w-0 px-2 text-center">
            <p className="truncate text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{t.measurements[k]}</p>
            <p className="mt-1 text-[1.375rem] leading-none font-bold tracking-[-0.03em] text-text tabular">
              {formatDecimal(last)}
              <span className="ml-0.5 text-caption font-semibold text-text-3">{u}</span>
            </p>
            {diff !== null && Math.abs(diff) >= 0.05 ? (
              <p className="mt-1 flex items-center justify-center gap-0.5 text-micro font-semibold text-text-2 tabular">
                {diff > 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
                {diff > 0 ? '+' : ''}
                {formatDecimal(diff)}
              </p>
            ) : (
              <p className="mt-1 text-micro text-text-3">{series.length > 1 ? 'igual' : 'primera'}</p>
            )}
          </div>
        );
      })}
    </Link>
  );
}

/**
 * Perfil: tú, no la app. Tu nombre y tus cifras, tu cuerpo, tus objetivos de la semana y tus
 * medallas. La configuración vive tras el engranaje; la apariencia, en el sol / luna.
 */
export default function ProfilePage() {
  const prefs = usePreferences();
  const streak = useStreak();
  const achievements = useAchievements();
  const data = useTrainingData();
  const measures = useLiveQuery(() => measurementRepository.listAll(), []);
  const weekStart = weekStartOf(todayKey());
  const sessions = useWeekSessions(weekStart);
  const rings = useWeekRings(prefs, weekStart, sessions);
  const [install, setInstall] = useState(false);
  if (!prefs || !measures) return <PageSkeleton />;

  const initial = (prefs.displayName || 'A').charAt(0).toUpperCase();
  const workouts = data?.workouts.filter((w) => w.status === 'completed').length ?? 0;
  const stats = [
    { label: 'Racha', value: `${streak?.current ?? 0}`, unit: 'sem', to: '/objetivos' },
    { label: 'Entrenos', value: formatInt(workouts), unit: '', to: '/historial' },
    { label: 'Medallas', value: `${achievements?.unlocked.length ?? 0}`, unit: `/${TOTAL_MEDALS}`, to: '/perfil/logros' },
  ];

  return (
    <div className="relative">
      <HeroGlow height={380} />
      <div className="relative pb-6">
        <header className="flex items-center justify-end gap-1 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] lg:px-0 lg:pt-8">
          {/* Solo en la web: ya instalada no hace falta. */}
          {!isStandalone() ? (
            <IconButton label="Descargar la app" onClick={() => setInstall(true)}>
              <Download className="size-5" />
            </IconButton>
          ) : null}
          <ThemeToggle />
          <Link to="/perfil/ajustes" aria-label="Ajustes" className="flex size-11 items-center justify-center rounded-[13px] text-text-2 active:bg-surface-2">
            <Settings className="size-5" />
          </Link>
        </header>
        <div className="space-y-6 px-5 lg:max-w-2xl lg:px-0">
          <section aria-label="Tu perfil" className="flex flex-col items-center text-center">
            <span className="flex size-24 items-center justify-center rounded-full bg-accent text-[2.5rem] font-bold text-accent-text ring-4 ring-accent/20 ring-offset-4 ring-offset-bg">{initial}</span>
            <h1 className="mt-4 text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-text">{prefs.displayName || 'Sin nombre'}</h1>
            <p className="mt-1 text-caption text-text-2">
              {t.experience[prefs.experience]}
              {prefs.objectives.length ? ` · ${prefs.objectives.map((o) => t.objectives[o]).join(', ')}` : ''}
            </p>
            <dl className="mt-5 grid w-full grid-cols-3 divide-x divide-border rounded-[24px] border border-border bg-surface/70 py-4">
              {stats.map((st) => (
                <Link key={st.label} to={st.to} className="px-2 active:opacity-70">
                  <dt className="text-micro font-semibold tracking-[0.1em] text-text-3 uppercase">{st.label}</dt>
                  <dd className="mt-1 text-[1.375rem] leading-none font-bold tracking-[-0.03em] text-text tabular">
                    {st.value}
                    {st.unit ? <span className="ml-0.5 text-caption font-semibold text-text-3">{st.unit}</span> : null}
                  </dd>
                </Link>
              ))}
            </dl>
          </section>

          <section aria-label="Tu cuerpo">
            <SectionHead title="Tu cuerpo" to="/perfil/medidas" action={measures.length ? 'Medidas' : 'Empezar'} />
            <BodyCard all={measures} unit={prefs.weightUnit} />
            {measures.length ? null : <AtlasTip className="mt-3">Mídete cada dos o cuatro semanas, siempre en las mismas condiciones: así se ve el cambio de verdad.</AtlasTip>}
          </section>

          {rings ? (
            <section aria-label="Tus objetivos">
              <SectionHead title="Tus objetivos esta semana" to="/objetivos" action="Ajustar" />
              <WeekRings rings={rings} />
            </section>
          ) : null}

          <section aria-label="Tus medallas">
            <AchievementsStrip />
          </section>
        </div>
      </div>
      <InstallGuide open={install} onClose={() => setInstall(false)} />
    </div>
  );
}

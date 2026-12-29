import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Download, Dumbbell, Flame, Medal as MedalIcon, Moon, Pencil, Plus, RefreshCw, Ruler, Settings, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { measurementRepository } from '@/db/repositories';
import { daysBetween, todayKey, weekStartOf } from '@/domain/dates';
import { summarize, type TrendTone } from '@/domain/bodyTrend';
import type { BodyAnalysis } from '@/domain/bodyAnalysis';
import { kgToUnit } from '@/domain/units';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { isStandalone } from '@/lib/install';
import { useUpdateStore } from '@/stores/updateStore';
import { TOTAL_MEDALS } from '@/domain/achievements';
import type { BodyMeasurement, MeasurementKind, TrainingObjective } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDecimal, formatInt, formatRelativeDays } from '@/lib/format';
import { MEASUREMENT_LIMITS } from '@/services/measurementService';
import { Button, HeroGlow, IconButton, PageSkeleton } from '@/ui';
import { Avatar } from '@/ui/Avatar';
import { useAchievements, useStreak, useTrainingData } from '@/features/coach/hooks/useCoach';
import { AchievementsStrip } from '@/features/home/components/AchievementsStrip';
import { WeekRings } from '@/features/home/components/WeekRings';
import { useWeekRings } from '@/features/home/hooks/useHome';
import { useWeekSessions } from '@/features/planner/hooks/usePlanner';
import { AddMeasurementSheet } from '@/features/measurements/AddMeasurementSheet';
import { MiniSpark } from '@/features/measurements/MiniSpark';
import { AtlasVerdictRow } from '@/features/measurements/AtlasVerdict';
import { useBodyAnalysis } from '@/features/measurements/hooks/useBodyAnalysis';
import { AvatarSheet } from './components/AvatarSheet';
import { InstallGuide } from './InstallGuide';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';

/** Medidas que se enseñan primero, si las tienes. */
const BODY_ORDER: MeasurementKind[] = ['weight', 'body_fat', 'waist', 'arm', 'chest', 'hips', 'thigh'];
const TONE_TEXT: Record<TrendTone, string> = { good: 'text-success', bad: 'text-warning', neutral: 'text-text-2' };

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

/** Si hay una versión nueva (aunque se cerrara el aviso), un toque la aplica. */
function UpdateButton() {
  const apply = useUpdateStore((st) => st.apply);
  if (!apply) return null;
  return (
    <IconButton label="Actualizar ATHÉRA" onClick={apply}>
      <span className="relative">
        <RefreshCw className="size-5 text-accent" />
        <span className="absolute -top-0.5 -right-0.5 size-2 animate-pulse rounded-full bg-accent ring-2 ring-bg" />
      </span>
    </IconButton>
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

/**
 * Tu cuerpo: tus tres medidas principales con su cambio desde la primera y su mini tendencia, y
 * cuándo te mediste. Toda la tarjeta abre tus medidas; «Medir» abre la medición directamente.
 */
function BodyCard({ all, unit, objectives, verdict, onMeasure }: { all: BodyMeasurement[]; unit: 'kg' | 'lb'; objectives: TrainingObjective[]; verdict: BodyAnalysis | null | undefined; onMeasure: () => void }) {
  const kinds = BODY_ORDER.filter((k) => all.some((m) => m.kind === k)).slice(0, 3);
  if (!kinds.length) {
    return (
      <div className="flex items-center gap-3.5 rounded-[24px] border border-border bg-surface/70 p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Ruler className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-text">Peso y medidas</span>
          <span className="block text-caption text-text-2">Apúntalas y verás cómo cambias.</span>
        </span>
        <Button size="sm" icon={<Plus className="size-4" />} onClick={onMeasure}>
          Medir
        </Button>
      </div>
    );
  }
  const latestDate = all.reduce((d, m) => (m.date > d ? m.date : d), all[0]!.date);
  return (
    <div className="overflow-hidden rounded-[24px] border border-border bg-surface/70">
      <Link to="/perfil/medidas" aria-label="Tus medidas" className={cn('grid divide-x divide-border/70 py-3.5 active:bg-surface-2', kinds.length === 1 ? 'grid-cols-1' : kinds.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
        {kinds.map((k) => {
          const series = all.filter((m) => m.kind === k).sort((a, b) => a.date.localeCompare(b.date));
          const sum = summarize(series, objectives, todayKey())!;
          const show = (v: number) => (k === 'weight' ? kgToUnit(v, unit) : v);
          const u = k === 'weight' ? unit : MEASUREMENT_LIMITS[k].unit;
          const diff = sum.sinceFirst === null ? null : show(sum.sinceFirst);
          return (
            <span key={k} className="min-w-0 px-3.5">
              <span className="block truncate text-micro font-semibold tracking-[0.08em] text-text-3 uppercase">{k === 'weight' ? 'Peso' : k === 'body_fat' ? 'Grasa' : t.measurements[k]}</span>
              <span className="mt-1 block truncate text-[1.375rem] leading-none font-bold tracking-[-0.03em] text-text tabular">
                {formatDecimal(show(sum.latest.value))}
                <span className="ml-0.5 text-caption font-semibold text-text-3">{u}</span>
              </span>
              <span className="mt-2 flex h-4 items-center justify-between gap-1">
                {diff !== null && Math.abs(diff) >= 0.05 ? (
                  <span className={cn('flex items-center gap-0.5 text-micro font-semibold tabular', TONE_TEXT[sum.tone])}>
                    {diff > 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
                    {diff > 0 ? '+' : ''}
                    {formatDecimal(diff)}
                  </span>
                ) : (
                  <span className="text-micro text-text-3">{series.length > 1 ? 'Igual' : 'Primera'}</span>
                )}
                <MiniSpark values={series.slice(-8).map((m) => m.value)} className="h-4 w-10 shrink-0" />
              </span>
            </span>
          );
        })}
      </Link>
      {verdict ? (
        <AtlasVerdictRow analysis={verdict} />
      ) : (
        <Link to="/perfil/medidas" className="flex items-center justify-between border-t border-border/70 px-3.5 py-2.5 text-caption text-text-2 active:bg-surface-2">
          Última medición {formatRelativeDays(daysBetween(latestDate, todayKey()))}
          <ChevronRight className="size-4 text-text-3" aria-hidden />
        </Link>
      )}
    </div>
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
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const verdict = useBodyAnalysis(measures, prefs);
  if (!prefs || !measures) return <PageSkeleton />;

  const workouts = data?.workouts.filter((w) => w.status === 'completed').length ?? 0;
  const name = prefs.displayName || 'Sin nombre';
  const stats = [
    { label: 'Racha', value: `${streak?.current ?? 0}`, unit: 'sem', to: '/objetivos', icon: Flame, tone: 'bg-warning-soft text-warning' },
    { label: 'Entrenos', value: formatInt(workouts), unit: '', to: '/historial', icon: Dumbbell, tone: 'bg-accent-soft text-accent' },
    { label: 'Medallas', value: `${achievements?.unlocked.length ?? 0}`, unit: `/${TOTAL_MEDALS}`, to: '/perfil/logros', icon: MedalIcon, tone: 'bg-surface-2 text-text' },
  ];

  return (
    <div className="relative">
      <HeroGlow height={260} />
      <div className="relative space-y-6 pb-6">
        {/* Tú, en una línea: avatar (toca para cambiarlo), nombre y, a la derecha, descargar, tema y ajustes. */}
        <header className="flex items-center gap-3 pr-3 pl-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:px-0 lg:pt-8">
          <button type="button" aria-label="Cambiar avatar" onClick={() => setAvatarOpen(true)} className="relative shrink-0 rounded-full transition-transform active:scale-95">
            <Avatar avatar={prefs.avatar} name={prefs.displayName} className="size-14 ring-2 ring-accent/25 ring-offset-2 ring-offset-bg" />
            <span className="absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full bg-surface text-text-2 shadow-card ring-2 ring-bg">
              <Pencil className="size-3" aria-hidden />
            </span>
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[1.625rem] leading-tight font-bold tracking-[-0.03em] text-text">{name}</h1>
          <div className="flex shrink-0 items-center">
            {/* Solo en la web: ya instalada no hace falta. */}
            {!isStandalone() ? (
              <IconButton label="Descargar la app" onClick={() => setInstall(true)}>
                <Download className="size-5" />
              </IconButton>
            ) : null}
            <UpdateButton />
            <ThemeToggle />
            <Link to="/perfil/ajustes" aria-label="Ajustes" className="flex size-11 items-center justify-center rounded-[13px] text-text-2 active:bg-surface-2">
              <Settings className="size-5" />
            </Link>
          </div>
        </header>
        <div className="space-y-6 px-5 lg:max-w-2xl lg:px-0">
          <div aria-label="Tus cifras" role="group" data-tour="profile-stats" className="-mt-2 grid grid-cols-3 gap-2.5">
            {stats.map((st) => (
              <Link key={st.label} to={st.to} className="flex min-w-0 items-center gap-2.5 rounded-[18px] border border-border bg-surface/70 px-2.5 py-2.5 transition-transform active:scale-[0.97]">
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', st.tone)}>
                  <st.icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[1.125rem] leading-none font-bold tracking-[-0.02em] text-text tabular">
                    {st.value}
                    {st.unit ? <span className="ml-0.5 text-micro font-semibold text-text-3">{st.unit}</span> : null}
                  </span>
                  <span className="mt-1 block truncate text-micro text-text-3">{st.label}</span>
                </span>
              </Link>
            ))}
          </div>

          <section aria-label="Tu cuerpo">
            <div className="mb-2 flex h-6 items-center justify-between px-1">
              <h2 className="text-micro font-semibold tracking-[0.14em] text-text-3 uppercase">Tu cuerpo</h2>
              {measures.length ? (
                <button type="button" onClick={() => setMeasuring(true)} className="-my-1.5 -mr-1 flex min-h-9 items-center gap-1 px-1 text-caption font-semibold text-accent">
                  <Plus className="size-3.5" aria-hidden /> Medir
                </button>
              ) : null}
            </div>
            <BodyCard all={measures} unit={prefs.weightUnit} objectives={prefs.objectives} verdict={verdict} onMeasure={() => setMeasuring(true)} />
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
      <AddMeasurementSheet
        open={measuring}
        onClose={() => setMeasuring(false)}
        all={measures}
        customLabels={[...new Set(measures.filter((m) => m.kind === 'custom').map((m) => m.customLabel ?? ''))].filter(Boolean)}
        unit={prefs.weightUnit}
        objectives={prefs.objectives}
      />
      <AvatarSheet open={avatarOpen} onClose={() => setAvatarOpen(false)} avatar={prefs.avatar} name={prefs.displayName} />
    </div>
  );
}

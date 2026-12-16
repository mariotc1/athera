import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Database, Download, Dumbbell, Info, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import type { BodyFigure, ExperienceLevel, HomeWidget, ThemePreference, TrainingObjective, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { formatDecimal } from '@/lib/format';
import { isStandalone } from '@/lib/install';
import { requestNotificationPermission } from '@/lib/notify';
import { toast } from '@/stores/uiStore';
import { Card, ChipGroup, Field, IconButton, InfoTip, ListRow, NumberStepper, PageHeader, PageSkeleton, SectionTitle, Segmented, Sheet, Switch, TextInput } from '@/ui';
import { LogoMark } from '@/ui/Logo';
import { ILLUSTRATION_CREDIT } from '@/domain/illustration';
import { DB_SCHEMA_VERSION } from '@/db/database';
import { AppIconPicker } from './components/AppIconPicker';
import { InstallGuide } from './InstallGuide';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';

const WIDGET_LABELS: Record<HomeWidget, string> = {
  streak: 'Tus objetivos y logros',
  today: 'Entrenamiento de hoy',
  coach: 'Atlas, tu coach',
  week: 'Tu semana',
  upcoming: 'Próximas sesiones',
  summary: 'Resumen de 7 días',
};
const ALL_WIDGETS = Object.keys(WIDGET_LABELS) as HomeWidget[];
const OBJECTIVES: TrainingObjective[] = ['hypertrophy', 'strength', 'fat_loss', 'endurance', 'health', 'performance'];
const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Automático' },
];

/** «2 min», «90 s». */
const restLabel = (sec: number) => (sec >= 60 && sec % 60 === 0 ? `${sec / 60} min` : `${sec} s`);

type Panel = 'training' | 'home' | 'method' | 'about' | 'install';

/** Miniatura de una pantalla en claro u oscuro (con los colores reales de cada tema). */
function ThemeThumb({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <span data-theme={theme} className="flex h-full flex-col gap-1 bg-bg p-2">
      <span className="h-1.5 w-8 rounded-full bg-text/80" />
      <span className="mt-0.5 flex-1 rounded-md bg-surface p-1.5">
        <span className="block size-3 rounded-full bg-accent" />
        <span className="mt-1.5 block h-1 w-10 rounded-full bg-text-3/50" />
      </span>
      <span className="h-3 rounded-md bg-surface" />
    </span>
  );
}

/** Apariencia: tres miniaturas en vez de un selector de texto. */
function ThemePicker({ value, onChange }: { value: ThemePreference; onChange: (v: ThemePreference) => void }) {
  return (
    <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-3">
      {THEMES.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} aria-label={o.label} onClick={() => onChange(o.value)} className="flex flex-col items-center gap-2">
            <span className={cn('relative block h-24 w-full overflow-hidden rounded-[16px] border-2 transition-colors', on ? 'border-accent' : 'border-border')}>
              {o.value === 'system' ? (
                <span className="absolute inset-0 grid grid-cols-2">
                  <ThemeThumb theme="light" />
                  <ThemeThumb theme="dark" />
                </span>
              ) : (
                <span className="absolute inset-0">
                  <ThemeThumb theme={o.value} />
                </span>
              )}
            </span>
            <span className={cn('flex items-center gap-1 text-caption font-medium', on ? 'text-text' : 'text-text-2')}>
              {on ? <Check className="size-3.5 text-accent" strokeWidth={3} aria-hidden /> : null}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Ajustes, sin abrumar: arriba lo tuyo (nombre, experiencia, objetivos) y la apariencia con su
 * icono; el resto, agrupado en filas que abren su hoja y ya dicen lo que tienes puesto.
 */
export default function SettingsPage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  if (!prefs) return <PageSkeleton />;

  const name = nameDraft ?? prefs.displayName;
  const nameError = name.trim().length > 40 ? 'Máximo 40 caracteres' : undefined;
  const hidden = ALL_WIDGETS.filter((w) => !prefs.homeWidgets.includes(w));
  const close = () => setPanel(null);

  const moveWidget = (i: number, d: number) => {
    const next = [...prefs.homeWidgets];
    const [w] = next.splice(i, 1);
    if (!w) return;
    next.splice(i + d, 0, w);
    void update({ homeWidgets: next });
  };

  return (
    <div>
      <PageHeader back="/perfil" title="Ajustes" />
      <div className="space-y-7 px-4 pb-6 lg:max-w-2xl lg:px-0">
        <section aria-label="Tu perfil" className="space-y-4 overflow-hidden rounded-[24px] border border-border bg-surface/70 p-4">
          <Field label="Nombre" htmlFor="s-name" error={nameError}>
            <TextInput
              id="s-name"
              value={name}
              invalid={!!nameError}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => {
                if (!nameError && nameDraft !== null) void update({ displayName: nameDraft.trim() });
                setNameDraft(null);
              }}
            />
          </Field>
          <Field label="Experiencia">
            <Segmented<ExperienceLevel> options={(['beginner', 'intermediate', 'advanced'] as const).map((v) => ({ value: v, label: t.experience[v] }))} value={prefs.experience} onChange={(experience) => void update({ experience })} ariaLabel="Experiencia" />
          </Field>
          <Field label="Figura del mapa muscular">
            <Segmented<BodyFigure>
              options={[
                { value: 'male', label: 'Hombre' },
                { value: 'female', label: 'Mujer' },
              ]}
              value={prefs.bodyFigure ?? 'male'}
              onChange={(bodyFigure) => void update({ bodyFigure })}
              ariaLabel="Figura del mapa muscular"
            />
          </Field>
          <Field label="Objetivos">
            <ChipGroup scroll options={OBJECTIVES.map((o) => ({ value: o, label: t.objectives[o] }))} value={prefs.objectives} onChange={(objectives) => void update({ objectives })} />
          </Field>
        </section>

        <section className="space-y-4">
          <SectionTitle className="mb-0">Apariencia</SectionTitle>
          <ThemePicker value={prefs.theme} onChange={(theme) => void update({ theme })} />
          <div className="flex items-center justify-between gap-4 rounded-[20px] border border-border bg-surface/70 px-4 py-3">
            <span className="min-w-0">
              <span className="block font-semibold text-text">Icono de la app</span>
              <span className="block text-caption text-text-2">El de tu pantalla de inicio. Se aplica al instalarla.</span>
            </span>
            <AppIconPicker size="sm" />
          </div>
        </section>

        <section>
          <SectionTitle>Preferencias</SectionTitle>
          <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
            <ListRow
              onClick={() => setPanel('training')}
              icon={<Dumbbell className="size-4" />}
              title="Entrenamiento y unidades"
              subtitle={`${prefs.weightUnit} · ${prefs.weeklyActiveTarget} días a la semana · descanso ${restLabel(prefs.defaultRestSec)}`}
            />
            <ListRow onClick={() => setPanel('home')} icon={<LayoutGrid className="size-4" />} title="Pantalla de inicio" subtitle={`${prefs.homeWidgets.length} de ${ALL_WIDGETS.length} bloques visibles`} />
            <ListRow
              onClick={() => setPanel('method')}
              icon={<SlidersHorizontal className="size-4" />}
              title="Cómo se analizan tus series"
              subtitle={`RIR ≤ ${prefs.effectiveRirThreshold} · secundarios ×${formatDecimal(prefs.secondaryMuscleWeight)}`}
            />
          </div>
        </section>

        <section>
          <SectionTitle>Aplicación</SectionTitle>
          <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
            <ListRow to="/perfil/datos" icon={<Database className="size-4" />} title="Datos y copias de seguridad" subtitle="Exportar, importar o restablecer" />
            {!isStandalone() ? <ListRow onClick={() => setPanel('install')} icon={<Download className="size-4" />} title="Descargar la app" subtitle="En tu pantalla de inicio, sin conexión" /> : null}
            <ListRow onClick={() => setPanel('about')} icon={<Info className="size-4" />} title="Acerca de ATHÉRA" subtitle={`Versión ${__APP_VERSION__}`} />
          </div>
        </section>
      </div>

      <Sheet open={panel === 'training'} onClose={close} title="Entrenamiento y unidades">
        <div className="space-y-5">
          <Field label="Unidad de peso" hint="Tus datos se guardan en kg; solo cambia cómo se muestran.">
            <Segmented<WeightUnit> options={[{ value: 'kg', label: 'Kilogramos' }, { value: 'lb', label: 'Libras' }]} value={prefs.weightUnit} onChange={(weightUnit) => void update({ weightUnit })} ariaLabel="Unidad" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Días activos / semana" hint="Base de tu racha.">
              <NumberStepper label="días activos" value={prefs.weeklyActiveTarget} min={1} max={7} onChange={(weeklyActiveTarget) => void update({ weeklyActiveTarget })} />
            </Field>
            <Field label="Descanso por defecto (s)" hint="Ejercicios nuevos.">
              <NumberStepper label="descanso" value={prefs.defaultRestSec} step={15} min={0} max={600} onChange={(defaultRestSec) => void update({ defaultRestSec })} />
            </Field>
          </div>
          <Field label="Altura (cm)" hint={prefs.heightCm === null ? 'Sin definir (opcional). Tu peso va en Medidas, con su historial.' : 'Opcional. Tu peso va en Medidas, con su historial.'}>
            <NumberStepper label="altura" value={prefs.heightCm ?? 170} min={100} max={250} onChange={(heightCm) => void update({ heightCm })} />
          </Field>
          <Card className="divide-y divide-border px-4">
            <Switch checked={prefs.restTimerSound} onChange={(restTimerSound) => void update({ restTimerSound })} label="Sonido al terminar el descanso" />
            <Switch checked={prefs.restTimerVibration} onChange={(restTimerVibration) => void update({ restTimerVibration })} label="Vibración" description="Solo en dispositivos compatibles (no disponible en iPhone)." />
            <Switch
              checked={prefs.notificationsEnabled}
              onChange={async (on) => {
                if (!on) return void update({ notificationsEnabled: false });
                const r = await requestNotificationPermission();
                if (r === 'granted') void update({ notificationsEnabled: true });
                else toast.error(r === 'unsupported' ? 'Este navegador no admite notificaciones' : 'Permiso de notificaciones denegado');
              }}
              label="Notificaciones del temporizador"
              description="Avisan si la app está en segundo plano y el navegador lo permite. En iPhone requieren la app instalada."
            />
          </Card>
        </div>
      </Sheet>

      <Sheet open={panel === 'home'} onClose={close} title="Pantalla de inicio" description="Ordena los bloques u oculta los que no uses.">
        <Card className="divide-y divide-border overflow-hidden">
          {prefs.homeWidgets.map((w, i) => (
            <div key={w} className="flex items-center gap-1 py-1 pr-1.5 pl-4">
              <span className="flex-1 font-medium text-text">{WIDGET_LABELS[w]}</span>
              <IconButton label="Subir" size="sm" disabled={i === 0} onClick={() => moveWidget(i, -1)}>
                <ArrowUp className="size-4" />
              </IconButton>
              <IconButton label="Bajar" size="sm" disabled={i === prefs.homeWidgets.length - 1} onClick={() => moveWidget(i, 1)}>
                <ArrowDown className="size-4" />
              </IconButton>
              <button type="button" className="h-9 rounded-lg px-2.5 text-caption font-semibold text-danger disabled:opacity-40" disabled={w === 'today'} onClick={() => void update({ homeWidgets: prefs.homeWidgets.filter((x) => x !== w) })}>
                Ocultar
              </button>
            </div>
          ))}
          {hidden.map((w) => (
            <div key={w} className="flex items-center gap-2 py-1 pr-1.5 pl-4">
              <span className="flex-1 text-text-3">{WIDGET_LABELS[w]}</span>
              <button type="button" className="h-9 rounded-lg px-2.5 text-caption font-semibold text-accent" onClick={() => void update({ homeWidgets: [...prefs.homeWidgets, w] })}>
                Mostrar
              </button>
            </div>
          ))}
        </Card>
      </Sheet>

      <Sheet open={panel === 'method'} onClose={close} title="Cómo se analizan tus series" description="Para ajustar el análisis a tu forma de entrenar. Si no sabes qué tocar, déjalo como está.">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Umbral de RIR">
              <NumberStepper label="umbral de RIR" value={prefs.effectiveRirThreshold} min={0} max={5} onChange={(effectiveRirThreshold) => void update({ effectiveRirThreshold })} />
            </Field>
            <Field label="Peso de secundarios">
              <NumberStepper label="peso de músculos secundarios" value={prefs.secondaryMuscleWeight} step={0.25} min={0} max={1} onChange={(secondaryMuscleWeight) => void update({ secondaryMuscleWeight })} />
            </Field>
          </div>
          <Field label="Multiplicador de recuperación" hint="1 = valores por defecto. Súbelo si sueles necesitar más tiempo entre sesiones.">
            <NumberStepper label="multiplicador de recuperación" value={prefs.recoveryMultiplier} step={0.1} min={0.5} max={2} onChange={(recoveryMultiplier) => void update({ recoveryMultiplier })} />
          </Field>
          <Card className="px-4">
            <Switch checked={prefs.countUnknownEffortAsEffective} onChange={(countUnknownEffortAsEffective) => void update({ countUnknownEffortAsEffective })} label="Contar series sin RIR como efectivas" description="Si no registras el RIR, decide si esas series cuentan en el análisis." />
          </Card>
          <div className="flex items-center gap-2 text-caption text-text-2">
            <InfoTip title="Metodología">
              <p>Series efectivas: series de trabajo completadas con RIR igual o inferior al umbral, o marcadas al fallo. El calentamiento nunca cuenta.</p>
              <p>Músculos secundarios: una serie de press de banca suma 1 serie al pectoral y la fracción indicada a tríceps y deltoides anterior.</p>
              <p>Recuperación: las ventanas estimadas parten de 36 h (músculos pequeños), 48 h (medianos) y 60 h (grandes), ajustadas por volumen, RIR y energía. El multiplicador las alarga o acorta. Son orientativas.</p>
            </InfoTip>
            Cómo se calcula cada cosa
          </div>
        </div>
      </Sheet>

      <InstallGuide open={panel === 'install'} onClose={close} />

      <Sheet open={panel === 'about'} onClose={close} title="Acerca de ATHÉRA">
        <div className="space-y-3 text-body text-text-2">
          <div className="flex items-center gap-3">
            <LogoMark className="size-10" />
            <div>
              <p className="font-bold text-text">ATHÉRA {__APP_VERSION__}</p>
              <p className="text-caption">Entrena con propósito.</p>
            </div>
          </div>
          <p>Planificación, registro y análisis de entrenamiento. Funciona sin conexión y sin cuentas: todos tus datos se guardan en este dispositivo y no se envían a ningún servidor.</p>
          <p className="text-caption text-text-3">Idioma: español (más idiomas en el futuro). Versión del esquema de datos: {DB_SCHEMA_VERSION}. Tipografía Inter (SIL Open Font License).</p>
          <div className="rounded-[18px] border border-border bg-surface/70 p-3.5 text-caption text-text-2">
            <p className="font-semibold text-text">Créditos</p>
            <p className="mt-1">
              Ilustraciones de técnica adaptadas de{' '}
              <a href={ILLUSTRATION_CREDIT.url} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
                Everkinetic
              </a>{' '}
              (Greg Priday), con licencia{' '}
              <a href={ILLUSTRATION_CREDIT.licenseUrl} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
                CC BY-SA 4.0
              </a>
              . Las versiones adaptadas (trazo sin fondo, coloreado según el tema) se comparten con la misma licencia.
            </p>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

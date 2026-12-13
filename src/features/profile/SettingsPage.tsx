import { useState } from 'react';
import { ArrowDown, ArrowUp, Database, Download, Info } from 'lucide-react';
import type { ExperienceLevel, HomeWidget, ThemePreference, TrainingObjective, WeightUnit } from '@/domain/types';
import { t } from '@/i18n/es';
import { requestNotificationPermission } from '@/lib/notify';
import { toast } from '@/stores/uiStore';
import { Card, ChipGroup, Field, IconButton, InfoTip, ListRow, NumberStepper, PageHeader, PageSkeleton, SectionTitle, Segmented, Select, Sheet, Switch, TextInput } from '@/ui';
import { LogoMark } from '@/ui/Logo';
import { DB_SCHEMA_VERSION } from '@/db/database';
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

export default function SettingsPage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [install, setInstall] = useState(false);
  const [about, setAbout] = useState(false);
  if (!prefs) return <PageSkeleton />;

  const name = nameDraft ?? prefs.displayName;
  const nameError = name.trim().length > 40 ? 'Máximo 40 caracteres' : undefined;
  const hidden = ALL_WIDGETS.filter((w) => !prefs.homeWidgets.includes(w));

  const moveWidget = (i: number, d: number) => {
    const next = [...prefs.homeWidgets];
    const [w] = next.splice(i, 1);
    if (!w) return;
    next.splice(i + d, 0, w);
    void update({ homeWidgets: next });
  };

  return (
    <div>
      <PageHeader back="/perfil" title="Ajustes" subtitle="Los cambios se guardan automáticamente." />
      <div className="space-y-7 px-4 lg:max-w-2xl lg:px-0">
        <section className="space-y-3">
          <SectionTitle>Apariencia</SectionTitle>
          <Segmented<ThemePreference>
            options={[
              { value: 'system', label: 'Sistema' },
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Oscuro' },
            ]}
            value={prefs.theme}
            onChange={(theme) => void update({ theme })}
            ariaLabel="Tema"
          />
        </section>

        <section className="space-y-4">
          <SectionTitle>Perfil</SectionTitle>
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
          <Field label="Objetivos principales">
            <ChipGroup options={OBJECTIVES.map((o) => ({ value: o, label: t.objectives[o] }))} value={prefs.objectives} onChange={(objectives) => void update({ objectives })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Altura (cm)" hint={prefs.heightCm === null ? 'Sin definir (opcional)' : 'Opcional'}>
              <NumberStepper label="altura" value={prefs.heightCm ?? 170} min={100} max={250} onChange={(heightCm) => void update({ heightCm })} />
            </Field>
            <Field label="Idioma" htmlFor="s-lang" hint="Más idiomas en el futuro.">
              <Select id="s-lang" value="es" disabled>
                <option value="es">Español</option>
              </Select>
            </Field>
          </div>
          <p className="text-caption text-text-3">El peso corporal se registra en Medidas corporales, con su historial.</p>
        </section>

        <section className="space-y-4">
          <SectionTitle>Unidades y entrenamiento</SectionTitle>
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
        </section>

        <section className="space-y-4">
          <SectionTitle
            action={
              <InfoTip title="Metodología">
                <p>Series efectivas: series de trabajo completadas con RIR igual o inferior al umbral, o marcadas al fallo. El calentamiento nunca cuenta.</p>
                <p>Músculos secundarios: una serie de press de banca suma 1 serie al pectoral y la fracción indicada a tríceps y deltoides anterior.</p>
                <p>Recuperación: las ventanas estimadas parten de 36 h (músculos pequeños), 48 h (medianos) y 60 h (grandes), ajustadas por volumen, RIR y energía. El multiplicador las alarga o acorta. Son orientativas.</p>
              </InfoTip>
            }
          >
            Metodología de análisis
          </SectionTitle>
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
        </section>

        <section className="space-y-3">
          <SectionTitle>Pantalla de inicio</SectionTitle>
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
        </section>

        <section className="space-y-3 pb-6">
          <SectionTitle>Aplicación</SectionTitle>
          <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
            <ListRow to="/perfil/datos" icon={<Database className="size-4" />} title="Datos y copias de seguridad" subtitle="Exportar, importar o restablecer" />
            <ListRow onClick={() => setInstall(true)} icon={<Download className="size-4" />} title="Instalar la aplicación" />
            <ListRow onClick={() => setAbout(true)} icon={<Info className="size-4" />} title="Acerca de ATHÉRA" />
          </div>
        </section>
      </div>
      <InstallGuide open={install} onClose={() => setInstall(false)} />
      <Sheet open={about} onClose={() => setAbout(false)} title="Acerca de ATHÉRA">
        <div className="space-y-3 text-body text-text-2">
          <div className="flex items-center gap-3">
            <LogoMark className="size-10" />
            <div>
              <p className="font-bold text-text">ATHÉRA {__APP_VERSION__}</p>
              <p className="text-caption">Entrena con propósito.</p>
            </div>
          </div>
          <p>Planificación, registro y análisis de entrenamiento. Funciona sin conexión y sin cuentas: todos tus datos se guardan en este dispositivo y no se envían a ningún servidor.</p>
          <p className="text-caption text-text-3">Versión del esquema de datos: {DB_SCHEMA_VERSION}. Tipografía Inter (SIL Open Font License).</p>
        </div>
      </Sheet>
    </div>
  );
}

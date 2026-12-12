import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { estimateSessionMinutes } from '@/domain/planning';
import { weekdayOf } from '@/domain/dates';
import { sessionPreset } from '@/domain/sessionPresets';
import type { DateKey, Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { formatDateKey } from '@/lib/format';
import { planService } from '@/services/planService';
import { scheduleService, type SessionDraft } from '@/services/scheduleService';
import { toast } from '@/stores/uiStore';
import { Chip, EmptyState, Field, PageHeader, PageSkeleton, Segmented, Button } from '@/ui';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { useScheduledSession, useTemplate } from './hooks/usePlanner';
import { SessionEditor } from './components/SessionEditor';

const EMPTY: SessionDraft = { name: '', kind: 'strength', groups: [], exercises: [], estimatedMin: 45 };

type Mode =
  | { kind: 'session'; id: string }
  | { kind: 'template'; id: string }
  | { kind: 'new-template'; weekday: Weekday }
  | { kind: 'new-oneoff'; date: DateKey };

function parseMode(params: URLSearchParams): Mode | null {
  const session = params.get('session');
  if (session) return { kind: 'session', id: session };
  const template = params.get('template');
  if (template) return { kind: 'template', id: template };
  const weekday = params.get('weekday');
  if (weekday !== null && /^[0-6]$/.test(weekday)) return { kind: 'new-template', weekday: Number(weekday) as Weekday };
  const date = params.get('date');
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) return { kind: 'new-oneoff', date };
  return null;
}

export default function SessionEditorPage() {
  const [params] = useSearchParams();
  const mode = parseMode(params);
  const navigate = useNavigate();
  const exerciseMap = useExerciseMap();
  const session = useScheduledSession(mode?.kind === 'session' ? mode.id : undefined);
  const template = useTemplate(mode?.kind === 'template' ? mode.id : undefined);
  const [scope, setScope] = useState<'this' | 'plan'>('this');
  const [weekday, setWeekday] = useState<Weekday | null>(null);
  const [saving, setSaving] = useState(false);

  const initial: SessionDraft | null | undefined = useMemo(() => {
    if (!mode) return null;
    if (mode.kind === 'session') {
      if (session === undefined) return undefined;
      if (!session) return null;
      const { name, kind, groups, customActivity, exercises, estimatedMin, notes } = session;
      return { name, kind, groups, customActivity, exercises, estimatedMin, notes };
    }
    if (mode.kind === 'template') {
      if (template === undefined) return undefined;
      if (!template) return null;
      const { name, kind, groups, customActivity, exercises, estimatedMin, notes } = template;
      return { name, kind, groups, customActivity, exercises, estimatedMin, notes };
    }
    // Sesión nueva: si viene de «¿Qué entrenas este día?», parte de ese punto de partida.
    const preset = sessionPreset(params.get('preset'));
    return preset ? { ...EMPTY, name: preset.name, kind: preset.kind, groups: [...preset.groups], estimatedMin: preset.minutes ?? EMPTY.estimatedMin } : EMPTY;
  }, [mode?.kind, session, template]); // eslint-disable-line react-hooks/exhaustive-deps

  if (initial === undefined || !exerciseMap) return <PageSkeleton />;
  if (!mode || initial === null) {
    return (
      <div>
        <PageHeader back="/plan" title="Sesión" />
        <EmptyState title="No se encontró la sesión" description="Puede que se haya eliminado." actions={<Button onClick={() => navigate('/plan')}>Volver al plan</Button>} />
      </div>
    );
  }

  const initialAuto = initial.exercises.length === 0 || estimateSessionMinutes(initial.exercises, exerciseMap) === initial.estimatedMin;
  const canEditPlan = mode.kind === 'session' && !!session?.templateId && session.status === 'planned';
  const templateWeekday = mode.kind === 'template' ? (weekday ?? template?.weekday ?? 0) : null;

  const title =
    mode.kind === 'session'
      ? 'Editar sesión'
      : mode.kind === 'template'
        ? 'Editar sesión del plan'
        : mode.kind === 'new-template'
          ? 'Nueva sesión'
          : 'Nueva sesión puntual';

  // Cuándo: en la misma línea que el título, para que el nombre de la sesión quede arriba.
  const when =
    mode.kind === 'session' && session
      ? formatDateKey(session.date, "EEEE d 'de' MMMM")
      : mode.kind === 'new-oneoff'
        ? formatDateKey(mode.date, "EEEE d 'de' MMMM")
        : mode.kind === 'new-template'
          ? `cada ${t.weekdays[mode.weekday]?.toLowerCase()}`
          : `cada ${t.weekdays[templateWeekday ?? 0]?.toLowerCase()}`;

  const save = async (draft: SessionDraft) => {
    setSaving(true);
    try {
      switch (mode.kind) {
        case 'session':
          if (scope === 'plan' && session?.templateId) {
            await planService.updateTemplate(session.templateId, draft);
            toast.success(`Plan actualizado: cada ${t.weekdays[weekdayOf(session.date)]?.toLowerCase()}`);
          } else {
            await scheduleService.updateSession(mode.id, draft);
            toast.success('Sesión actualizada');
          }
          navigate(`/plan/sesion/${mode.id}`, { replace: true });
          break;
        case 'template':
          await planService.updateTemplate(mode.id, draft, templateWeekday ?? undefined);
          toast.success('Sesión del plan actualizada');
          navigate(-1);
          break;
        case 'new-template': {
          const plan = await planService.ensureActivePlan();
          await planService.addTemplate(plan.id, mode.weekday, draft);
          toast.success('Sesión añadida al plan');
          navigate(-1);
          break;
        }
        case 'new-oneoff': {
          const created = await scheduleService.createOneOff(mode.date, draft);
          toast.success('Sesión creada');
          navigate(`/plan/sesion/${created.id}`, { replace: true });
          break;
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {/* El nombre de la sesión, editable, hace de título: la cabecera solo dice qué se está editando. */}
      <PageHeader back eyebrow={`${title} · ${when}`} title={<span className="sr-only">{title}</span>} className="pb-2" />
      <div className="px-4 lg:px-0">
        <SessionEditor
          key={`${mode.kind}-${'id' in mode ? mode.id : ''}`}
          initial={initial}
          initialAutoDuration={initialAuto}
          saving={saving}
          onSave={(d) => void save(d)}
          header={
            <>
              {canEditPlan && session ? (
                <Field label="Aplicar cambios a" hint={scope === 'plan' ? 'Se actualizará la plantilla y todas las sesiones futuras no modificadas.' : 'Solo cambia esta fecha; tu plan semanal no se modifica.'}>
                  <Segmented
                    options={[
                      { value: 'this', label: 'Solo esta sesión' },
                      { value: 'plan', label: `Cada ${t.weekdaysShort[weekdayOf(session.date)]?.toLowerCase()}` },
                    ]}
                    value={scope}
                    onChange={setScope}
                    ariaLabel="Alcance de los cambios"
                  />
                </Field>
              ) : null}
              {templateWeekday !== null ? (
                <Field label="Día de la semana">
                  <div className="flex flex-wrap gap-2">
                    {t.weekdaysShort.map((d, i) => (
                      <Chip key={d} selected={templateWeekday === i} onClick={() => setWeekday(i as Weekday)}>
                        {d}
                      </Chip>
                    ))}
                  </div>
                </Field>
              ) : null}
            </>
          }
        />
      </div>
    </div>
  );
}

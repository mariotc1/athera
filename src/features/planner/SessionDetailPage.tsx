import { useState, type ReactNode } from 'react';
import { ArrowRightLeft, Ban, CalendarClock, Copy, History, Pencil, Play, RotateCcw, SkipForward, StickyNote, Trash2, Undo2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { todayKey } from '@/domain/dates';
import { t } from '@/i18n/es';
import { capitalize, formatDateKey } from '@/lib/format';
import { scheduleService } from '@/services/scheduleService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, Card, EmptyState, PageHeader, PageSkeleton, SectionTitle } from '@/ui';
import { useExerciseMap } from '@/features/library/hooks/useExercises';
import { ExerciseVisual } from '@/features/library/components/ExerciseVisual';
import { useScheduledSession } from './hooks/usePlanner';
import { SessionStatusBadge } from './components/SessionStatusBadge';
import { MoveSessionSheet } from './components/MoveSessionSheet';
import { DatePickerSheet } from './components/DatePickerSheet';
import { plannedSummary, sessionMeta } from './planText';
import { LogPastWorkoutSheet } from '@/features/workout/components/LogPastWorkoutSheet';
import { SessionRecoveryHint } from '@/features/anatomy/components/RecoveryHints';

export default function SessionDetailPage() {
  const { id } = useParams();
  const session = useScheduledSession(id);
  const exerciseMap = useExerciseMap();
  const navigate = useNavigate();
  const [moving, setMoving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  if (session === undefined) return <PageSkeleton />;
  if (session === null) {
    return (
      <div>
        <PageHeader back="/plan" title="Sesión" />
        <EmptyState title="Esta sesión ya no existe" actions={<Button onClick={() => navigate('/plan')}>Volver al plan</Button>} />
      </div>
    );
  }

  const today = todayKey();
  const planned = session.status === 'planned';
  const overdue = planned && session.date < today;
  // Una sesión de un día pasado que no se registró puede apuntarse ahora en su fecha.
  const loggable = session.date < today && (session.status === 'planned' || session.status === 'skipped');
  // Una sesión de otro día se mira, se edita o se mueve, pero no se empieza: eso es cosa de su día.
  const future = session.date > today;

  const setStatus = async (status: 'cancelled' | 'skipped') => {
    const ok = await confirmAction({
      title: status === 'skipped' ? '¿Saltar esta sesión?' : '¿Cancelar esta sesión?',
      description:
        status === 'skipped'
          ? 'Quedará registrada como saltada. Tu plan semanal no cambia y podrás deshacerlo.'
          : 'Quedará registrada como cancelada. Tu plan semanal no cambia y podrás deshacerlo.',
      confirmLabel: status === 'skipped' ? 'Saltar' : 'Cancelar sesión',
      cancelLabel: 'Volver',
      destructive: status === 'cancelled',
    });
    if (!ok) return;
    await scheduleService.setStatus(session.id, status);
    toast.success(status === 'skipped' ? 'Sesión saltada' : 'Sesión cancelada', { label: 'Deshacer', onClick: () => void scheduleService.restore(session.id) });
  };

  const remove = async () => {
    const ok = await confirmAction({
      title: '¿Eliminar esta sesión?',
      description: session.templateId
        ? 'Se quitará de esta semana. Si quieres que deje de repetirse, edita tu plan semanal.'
        : 'Esta sesión puntual se eliminará definitivamente.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (!ok) return;
    await scheduleService.deleteSession(session.id);
    toast.success('Sesión eliminada');
    navigate('/plan', { replace: true });
  };

  return (
    <div>
      <PageHeader
        back
        eyebrow={capitalize(formatDateKey(session.date))}
        title={session.name}
        actions={
          planned ? (
            <Link to={`/plan/editor?session=${session.id}`} aria-label="Editar sesión" className="flex min-h-11 items-center gap-1.5 px-2 text-body font-semibold text-accent">
              <Pencil className="size-4" aria-hidden />
              Editar
            </Link>
          ) : null
        }
      />
      <div className="space-y-6 px-4 lg:px-0">
        {/* Solo lo que aporta: el estado si no es «planificada», y si es ejemplo o se cambió a mano. */}
        {!planned || overdue || session.isDemo || session.customized ? (
          <div className="flex flex-wrap items-center gap-2">
            {!planned || overdue ? <SessionStatusBadge status={session.status} overdue={overdue} /> : null}
            {session.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
            {session.customized && session.templateId ? <Badge>Cambiada solo este día</Badge> : null}
            {session.customized && session.templateId && planned ? (
              <button
                type="button"
                onClick={async () => {
                  await scheduleService.revertToPlan(session.id);
                  toast.success('Vuelve a ser la de tu plan');
                }}
                className="flex min-h-9 items-center gap-1 px-1 text-caption font-semibold text-accent active:opacity-70"
              >
                <Undo2 className="size-3.5" aria-hidden />
                Volver a la del plan
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="px-1">
          <p className="font-medium text-text">{session.groups.length ? session.groups.map((g) => t.groups[g]).join(' · ') : t.sessionKinds[session.kind]}</p>
          <p className="mt-0.5 text-caption text-text-2">{sessionMeta(session)}</p>
          {session.movedFrom ? <p className="mt-2 text-caption text-text-3">Movida desde el {formatDateKey(session.movedFrom)}.</p> : null}
          {session.movedTo ? <p className="mt-2 text-caption text-text-3">Se movió al {formatDateKey(session.movedTo)}.</p> : null}
          {session.notes ? (
            <p className="mt-3 flex gap-2 rounded-xl bg-surface-2 px-3 py-2 text-caption text-text-2">
              <StickyNote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {session.notes}
            </p>
          ) : null}
        </div>

        {loggable ? (
          <Button block size="lg" icon={<History className="size-5" />} onClick={() => setLogOpen(true)}>
            Registrar lo que hice
          </Button>
        ) : null}
        {planned && !loggable ? <SessionRecoveryHint session={session} /> : null}
        {planned && future ? (
          <p className="flex items-center gap-2.5 rounded-[18px] border border-dashed border-border px-4 py-3.5 text-caption text-text-2">
            <CalendarClock className="size-4 shrink-0 text-text-3" aria-hidden />
            Podrás empezarla el {formatDateKey(session.date, 'EEEE d')}.
          </p>
        ) : null}
        {planned && !future ? (
          <Button
            block
            size="lg"
            variant={loggable ? 'secondary' : 'primary'}
            icon={<Play className="size-5 fill-current" />}
            onClick={() => navigate(`/entrenamiento?sesion=${session.id}`)}
          >
            {loggable ? 'Hacerla hoy' : 'Comenzar entrenamiento'}
          </Button>
        ) : null}
        {loggable ? (
          <LogPastWorkoutSheet
            open={logOpen}
            onClose={() => setLogOpen(false)}
            sessionId={session.id}
            initialDate={session.date}
            defaultMinutes={session.estimatedMin}
          />
        ) : null}
        {session.status === 'in_progress' ? (
          <Button block size="lg" icon={<Play className="size-5 fill-current" />} onClick={() => navigate('/entrenamiento')}>
            Continuar entrenamiento
          </Button>
        ) : null}
        {session.status === 'completed' && session.workoutId ? (
          <Button block variant="secondary" onClick={() => navigate(`/historial/${session.workoutId}`)}>
            Ver entrenamiento registrado
          </Button>
        ) : null}
        {session.status === 'cancelled' || session.status === 'skipped' ? (
          <Button block variant="secondary" icon={<RotateCcw className="size-4" />} onClick={() => void scheduleService.restore(session.id).then(() => toast.success('Sesión restaurada'))}>
            Restaurar como planificada
          </Button>
        ) : null}

        <section>
          <SectionTitle>Ejercicios</SectionTitle>
          {session.exercises.length ? (
            <Card className="divide-y divide-border overflow-hidden">
              {session.exercises.map((pe, i) => {
                const ex = exerciseMap?.get(pe.exerciseId);
                return (
                  <Link key={pe.key} to={`/ejercicios/${pe.exerciseId}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface-2">
                    <span className="tabular w-5 text-caption font-bold text-text-3">{i + 1}</span>
                    {ex ? <ExerciseVisual exercise={ex} size="sm" /> : null}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-text">{ex?.nameEs ?? 'Ejercicio no disponible'}</span>
                      <span className="tabular block truncate text-caption text-text-2">{plannedSummary(pe, ex)}</span>
                      {pe.notes ? <span className="block truncate text-caption text-text-3">{pe.notes}</span> : null}
                    </span>
                  </Link>
                );
              })}
            </Card>
          ) : (
            <Card className="p-4 text-caption text-text-2">
              Sin ejercicios concretos. {planned ? 'Puedes añadirlos editando la sesión o directamente durante el entrenamiento.' : ''}
            </Card>
          )}
        </section>

        {planned ? (
          <section>
            <SectionTitle>¿No puedes entrenar este día?</SectionTitle>
            <div className="grid grid-cols-3 gap-2">
              <ActionTile icon={<ArrowRightLeft className="size-5" />} label="Mover" onClick={() => setMoving(true)} />
              <ActionTile icon={<SkipForward className="size-5" />} label="Saltar" onClick={() => void setStatus('skipped')} />
              <ActionTile icon={<Ban className="size-5" />} label="Cancelar" onClick={() => void setStatus('cancelled')} tone="danger" />
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-2 pb-4">
          <Button variant="secondary" icon={<Copy className="size-4" />} onClick={() => setDuplicating(true)}>
            Duplicar en otro día
          </Button>
          {planned ? (
            <Button variant="ghost" className="text-danger" icon={<Trash2 className="size-4" />} onClick={() => void remove()}>
              Eliminar sesión
            </Button>
          ) : null}
        </section>
      </div>

      {planned ? <MoveSessionSheet session={session} open={moving} onClose={() => setMoving(false)} onMoved={(m) => navigate(`/plan/sesion/${m.id}`, { replace: true })} /> : null}
      <DatePickerSheet
        open={duplicating}
        onClose={() => setDuplicating(false)}
        title="Duplicar en…"
        exclude={session.date}
        onPick={async (d) => {
          setDuplicating(false);
          const copy = await scheduleService.duplicateSession(session.id, d);
          toast.success(`Sesión duplicada el ${formatDateKey(d, "EEEE d")}`, { label: 'Ver', onClick: () => navigate(`/plan/sesion/${copy.id}`) });
        }}
      />
    </div>
  );
}

function ActionTile({ icon, label, onClick, tone }: { icon: ReactNode; label: string; onClick: () => void; tone?: 'danger' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-[18px] border border-border bg-surface text-caption font-semibold active:bg-surface-2 ${tone === 'danger' ? 'text-danger' : 'text-text'}`}
    >
      {icon}
      {label}
    </button>
  );
}

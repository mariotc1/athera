import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRightLeft, ChevronDown, Copy, MessageCircleQuestion, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import type { SessionTemplate, Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { cn } from '@/lib/cn';
import { planService } from '@/services/planService';
import { confirmAction, toast } from '@/stores/uiStore';
import { AtlasTip, Badge, Button, IconButton, ListRow, PageHeader, PageSkeleton, Sheet, TextInput } from '@/ui';
import { MASCOT_NAME } from '@/ui/Mascot';
import { useActivePlan, usePlans } from './hooks/usePlanner';
import { sessionMeta } from './planText';
import { DemoPlanBanner } from './components/DemoPlanBanner';
import { NewSessionSheet } from './components/NewSessionSheet';

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

type Panel = 'rename' | 'plans' | null;

/**
 * Tu semana (lo que se repite cada semana) y también «Crear mi plan»: el nombre, una línea de
 * Atlas y siete días en columna, cada uno con su sesión o su descanso. Tocar un día libre
 * pregunta qué entrenas; tocar una sesión la abre. Todo se guarda al momento y abajo, siempre a
 * la vista, «Guardar mi semana» y lo justo: rehacer con Atlas, otros planes (si los hay) y eliminar.
 */
export default function WeeklyPlanPage() {
  const active = useActivePlan();
  const plans = usePlans();
  const navigate = useNavigate();
  const [menuFor, setMenuFor] = useState<SessionTemplate | null>(null);
  const [dayAction, setDayAction] = useState<{ tpl: SessionTemplate; action: 'move' | 'duplicate' } | null>(null);
  const [addFor, setAddFor] = useState<Weekday | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [name, setName] = useState('');
  const [why, setWhy] = useState(false);

  if (!active || !plans) return <PageSkeleton />;
  const { plan, templates } = active;

  // Sin plan activo (p. ej. recién eliminado) no hay semana que editar: vuelve a Plan semanal,
  // que ya muestra cómo crear uno.
  if (!plan) return <Navigate to="/plan" replace />;

  const otherPlans = plans.filter((p) => p.id !== plan.id);

  const removeTemplate = async (tpl: SessionTemplate) => {
    const ok = await confirmAction({
      title: `¿Quitar «${tpl.name}» de tu semana?`,
      description: 'Dejará de repetirse. Las sesiones ya hechas o cambiadas a mano no se borran.',
      confirmLabel: 'Quitar',
      destructive: true,
    });
    if (!ok) return;
    await planService.deleteTemplate(tpl.id);
    toast.success('Sesión quitada');
  };

  const deletePlan = async (id: string, planName: string) => {
    const ok = await confirmAction({
      title: `¿Eliminar «${planName}»?`,
      description: 'Se eliminan sus sesiones futuras. Tu historial de entrenamientos se conserva.',
      confirmLabel: 'Eliminar plan',
      destructive: true,
    });
    if (!ok) return;
    await planService.deletePlan(id);
    toast.success('Plan eliminado');
    if (id === plan.id) navigate('/plan', { replace: true });
  };

  const newSession = (preset: string | null) => {
    if (addFor === null) return;
    const day = addFor;
    setAddFor(null);
    navigate(`/plan/editor?weekday=${day}${preset ? `&preset=${preset}` : ''}`);
  };

  return (
    <div className="pb-36 lg:pb-6">
      <PageHeader
        back="/plan"
        title={
          <button
            type="button"
            onClick={() => {
              setName(plan.name);
              setPanel('rename');
            }}
            aria-label={`Cambiar nombre: ${plan.name}`}
            className="group flex max-w-full items-center gap-2 text-left"
          >
            <span className="truncate">{plan.name}</span>
            <Pencil className="size-5 shrink-0 text-text-3 group-active:text-text" aria-hidden />
          </button>
        }
        className="pb-3"
      />
      <div className="space-y-5 px-4 lg:px-0">
        {plan.isDemo ? (
          <DemoPlanBanner plan={plan} />
        ) : (
          <AtlasTip>
            {templates.length
              ? 'Se repite cada semana. Toca una sesión para cambiarla o un descanso para añadir otra.'
              : 'Toca un día para ponerle una sesión. Después eliges los ejercicios; la duración la calculo yo.'}
          </AtlasTip>
        )}

        <ol className="space-y-2" aria-label="Días de la semana">
          {WEEKDAYS.map((wd) => {
            const day = templates.filter((x) => x.weekday === wd);
            return (
              <li key={wd} className={cn('grid grid-cols-[2.75rem_minmax(0,1fr)] gap-2', day.length > 1 ? 'items-start' : 'items-center')}>
                <span className={cn('text-caption font-bold uppercase', day.length > 1 && 'pt-5', day.length ? 'text-text' : 'text-text-3')}>{t.weekdaysShort[wd]}</span>
                {day.length ? (
                  <div className="space-y-2">
                    {day.map((tpl) => (
                      <div key={tpl.id} className="flex items-center gap-1 rounded-[20px] border border-border bg-surface/70 py-1 pr-1 pl-4">
                        <span className={cn('h-9 w-1 shrink-0 rounded-full', tpl.kind === 'cardio' ? 'bg-[var(--ring-sets)]' : 'bg-accent')} aria-hidden />
                        <Link to={`/plan/editor?template=${tpl.id}`} className="min-w-0 flex-1 py-2.5 pl-2.5">
                          <span className="block truncate font-semibold text-text">{tpl.name}</span>
                          <span className="block truncate text-caption text-text-2">{sessionMeta(tpl)}</span>
                        </Link>
                        <IconButton label={`Opciones de ${tpl.name}`} onClick={() => setMenuFor(tpl)}>
                          <MoreHorizontal className="size-5" />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddFor(wd)}
                    aria-label={`Añadir sesión el ${t.weekdays[wd]}`}
                    className="flex min-h-[3.75rem] w-full items-center justify-between rounded-[20px] border border-dashed border-border px-4 text-caption active:bg-surface-2"
                  >
                    <span className="text-text-3">Descanso</span>
                    <span className="flex items-center gap-1 font-semibold text-text-2">
                      <Plus className="size-4" aria-hidden /> Añadir
                    </span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {plan.explanation?.length ? (
          <section>
            <button
              type="button"
              onClick={() => setWhy(!why)}
              aria-expanded={why}
              className="flex w-full items-center gap-3 rounded-[20px] border border-accent/25 bg-surface/70 px-4 py-3 text-left active:bg-surface-2"
            >
              <MessageCircleQuestion className="size-5 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1 font-semibold text-text">¿Por qué así, {MASCOT_NAME}?</span>
              <ChevronDown className={cn('size-4 shrink-0 text-text-3 transition-transform', why && 'rotate-180')} aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {why ? (
                <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden pt-3">
                  {plan.explanation.map((line) => (
                    <li key={line} className="mr-6 rounded-[18px] rounded-tl-[6px] bg-surface-2 px-4 py-2.5 text-caption text-text">
                      {line}
                    </li>
                  ))}
                </motion.ul>
              ) : null}
            </AnimatePresence>
          </section>
        ) : null}

      </div>

      {/* Siempre a la vista: guardar y, debajo, lo justo para gestionar el plan. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-elevated/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto max-w-2xl">
          <Button
            block
            size="lg"
            disabled={!templates.length}
            onClick={() => {
              toast.success('Semana guardada');
              navigate('/plan');
            }}
          >
            {templates.length ? 'Guardar mi semana' : 'Añade al menos una sesión'}
          </Button>
          <div className="mt-1 flex items-center justify-center gap-1 text-caption font-semibold">
            <button type="button" onClick={() => navigate('/plan/asistente')} className="min-h-10 px-2.5 text-text-2 active:text-text">
              Rehacer con {MASCOT_NAME}
            </button>
            {otherPlans.length ? (
              <>
                <span className="text-text-3" aria-hidden>·</span>
                <button type="button" onClick={() => setPanel('plans')} className="min-h-10 px-2.5 text-text-2 active:text-text">
                  Mis planes
                </button>
              </>
            ) : null}
            {!plan.isDemo ? (
              <>
                <span className="text-text-3" aria-hidden>·</span>
                <button type="button" onClick={() => void deletePlan(plan.id, plan.name)} className="min-h-10 px-2.5 text-danger active:opacity-70">
                  Eliminar plan
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <NewSessionSheet open={addFor !== null} onClose={() => setAddFor(null)} title={addFor !== null ? `¿Qué entrenas el ${t.weekdays[addFor]?.toLowerCase()}?` : ''} onPick={newSession} />

      <Sheet open={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor?.name} description={menuFor ? `Cada ${t.weekdays[menuFor.weekday]?.toLowerCase()}` : undefined}>
        {menuFor ? (
          <div className="-mx-5 divide-y divide-border">
            <ListRow icon={<Pencil className="size-4" />} title="Editar ejercicios" onClick={() => navigate(`/plan/editor?template=${menuFor.id}`)} />
            <ListRow
              icon={<Plus className="size-4" />}
              title="Añadir otra sesión este día"
              onClick={() => {
                const wd = menuFor.weekday;
                setMenuFor(null);
                setAddFor(wd);
              }}
            />
            <ListRow icon={<Copy className="size-4" />} title="Duplicar en otro día" onClick={() => { setDayAction({ tpl: menuFor, action: 'duplicate' }); setMenuFor(null); }} />
            <ListRow icon={<ArrowRightLeft className="size-4" />} title="Mover a otro día" onClick={() => { setDayAction({ tpl: menuFor, action: 'move' }); setMenuFor(null); }} />
            <ListRow icon={<Trash2 className="size-4 text-danger" />} title={<span className="text-danger">Quitar de mi semana</span>} onClick={() => { const tpl = menuFor; setMenuFor(null); void removeTemplate(tpl); }} />
          </div>
        ) : null}
      </Sheet>

      <Sheet open={!!dayAction} onClose={() => setDayAction(null)} title={dayAction?.action === 'move' ? 'Mover a…' : 'Duplicar en…'}>
        <div className="grid grid-cols-2 gap-2">
          {WEEKDAYS.filter((wd) => dayAction?.action !== 'move' || wd !== dayAction.tpl.weekday).map((wd) => {
            const busy = templates.filter((x) => x.weekday === wd);
            return (
              <button
                key={wd}
                type="button"
                className="rounded-[18px] border border-border bg-surface px-3.5 py-3 text-left active:bg-surface-2"
                onClick={async () => {
                  if (!dayAction) return;
                  const { tpl, action } = dayAction;
                  setDayAction(null);
                  if (action === 'move') await planService.moveTemplate(tpl.id, wd);
                  else await planService.duplicateTemplate(tpl.id, wd);
                  toast.success(action === 'move' ? `Movida al ${t.weekdays[wd]?.toLowerCase()}` : `Duplicada el ${t.weekdays[wd]?.toLowerCase()}`);
                }}
              >
                <span className="block font-semibold text-text">{t.weekdays[wd]}</span>
                <span className={cn('block truncate text-caption', busy.length ? 'text-text-2' : 'text-text-3')}>{busy.length ? busy.map((b) => b.name).join(', ') : 'Descanso'}</span>
              </button>
            );
          })}
        </div>
      </Sheet>

      <Sheet
        open={panel === 'rename'}
        onClose={() => setPanel(null)}
        title="Nombre del plan"
        footer={
          <Button
            block
            disabled={name.trim().length < 2}
            onClick={async () => {
              await planService.renamePlan(plan.id, name);
              setPanel(null);
              toast.success('Nombre cambiado');
            }}
          >
            Guardar
          </Button>
        }
      >
        <TextInput aria-label="Nombre del plan" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
      </Sheet>

      <Sheet open={panel === 'plans'} onClose={() => setPanel(null)} title="Mis planes" description="Solo uno está activo. Los demás se guardan para volver a ellos.">
        <div className="-mx-5 divide-y divide-border">
          {otherPlans.map((p) => (
            <div key={p.id} className="flex items-center gap-2 pr-4">
              <ListRow
                className="flex-1"
                chevron={false}
                title={
                  <span className="flex items-center gap-2">
                    {p.name}
                    {p.isDemo ? <Badge tone="outline">Ejemplo</Badge> : null}
                  </span>
                }
                subtitle={t.splits[p.splitType]}
              />
              <Button
                size="sm"
                variant="subtle"
                onClick={() => {
                  setPanel(null);
                  void planService.activatePlan(p.id).then(() => toast.success(`«${p.name}» es ahora tu plan`));
                }}
              >
                Activar
              </Button>
              <IconButton label={`Eliminar ${p.name}`} size="sm" variant="danger" onClick={() => void deletePlan(p.id, p.name)}>
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          ))}
          <ListRow
            icon={<Plus className="size-4" />}
            title="Empezar un plan nuevo"
            subtitle="Vacío. El actual se guarda y podrás volver a él."
            onClick={async () => {
              setPanel(null);
              const ok = await confirmAction({ title: '¿Empezar un plan nuevo?', description: 'Tu plan actual se guarda en «Mis planes» y podrás volver a activarlo.', confirmLabel: 'Empezar' });
              if (ok) await planService.createPlan({ name: 'Mi plan', splitType: 'custom' });
            }}
          />
        </div>
      </Sheet>
    </div>
  );
}

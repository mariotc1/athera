import { useState } from 'react';
import { ArrowRightLeft, CalendarPlus, Check, Copy, Lightbulb, Moon, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { SessionTemplate, SplitType, Weekday } from '@/domain/types';
import { t } from '@/i18n/es';
import { planService } from '@/services/planService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Badge, Button, Card, EmptyState, Field, IconButton, ListRow, PageHeader, PageSkeleton, SectionTitle, Select, Sheet, TextInput } from '@/ui';
import { useActivePlan, usePlans } from './hooks/usePlanner';
import { sessionMeta } from './planText';

const WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const SPLITS: SplitType[] = ['push_pull_legs', 'upper_lower', 'full_body', 'bro_split', 'custom'];

export default function WeeklyPlanPage() {
  const active = useActivePlan();
  const plans = usePlans();
  const navigate = useNavigate();
  const [menuFor, setMenuFor] = useState<SessionTemplate | null>(null);
  const [dayAction, setDayAction] = useState<{ tpl: SessionTemplate; action: 'move' | 'duplicate' } | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');

  if (!active || !plans) return <PageSkeleton />;
  const { plan, templates } = active;

  if (!plan) {
    return (
      <div>
        <PageHeader back="/plan" title="Plan semanal" />
        <EmptyState
          icon={<CalendarPlus className="size-6" />}
          title="No hay un plan activo"
          description="Crea un plan vacío y añade sesiones a cada día, o genera uno con el asistente."
          actions={
            <>
              <Button onClick={() => void planService.ensureActivePlan()}>Crear plan vacío</Button>
              <Button variant="secondary" onClick={() => navigate('/plan/asistente')}>
                Usar el asistente
              </Button>
            </>
          }
        />
      </div>
    );
  }

  const otherPlans = plans.filter((p) => p.id !== plan.id);

  const removeTemplate = async (tpl: SessionTemplate) => {
    const ok = await confirmAction({
      title: `¿Quitar «${tpl.name}» del plan?`,
      description: 'Dejará de repetirse. Las sesiones ya realizadas o modificadas no se borran.',
      confirmLabel: 'Quitar',
      destructive: true,
    });
    if (!ok) return;
    await planService.deleteTemplate(tpl.id);
    toast.success('Sesión quitada del plan');
  };

  const deletePlan = async (id: string, planName: string) => {
    const ok = await confirmAction({
      title: `¿Eliminar «${planName}»?`,
      description: 'Se eliminan sus sesiones futuras planificadas. Tu historial de entrenamientos se conserva.',
      confirmLabel: 'Eliminar plan',
      destructive: true,
    });
    if (!ok) return;
    await planService.deletePlan(id);
    toast.success('Plan eliminado');
  };

  return (
    <div>
      <PageHeader back="/plan" title="Plan semanal" subtitle="Se repite cada semana. Los cambios se aplican desde hoy." />
      <div className="space-y-6 px-4 lg:px-0">
        {plan.isDemo ? (
          <Card className="border-accent/30 bg-accent-soft p-4">
            <p className="font-semibold text-text">Estás viendo un plan de ejemplo</p>
            <p className="mt-1 text-caption text-text-2">Sus sesiones aparecen marcadas como «Ejemplo». Puedes adoptarlo como tu plan o eliminarlo.</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" icon={<Check className="size-4" />} onClick={() => void planService.adoptDemoPlan(plan.id).then(() => toast.success('Ahora es tu plan'))}>
                Usarlo como mío
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void deletePlan(plan.id, plan.name)}>
                Eliminar
              </Button>
            </div>
          </Card>
        ) : null}

        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-micro font-semibold tracking-wide text-text-3 uppercase">Plan activo</p>
              <p className="mt-1 truncate text-headline font-semibold text-text">{plan.name}</p>
              <p className="text-caption text-text-2">
                {templates.length} {templates.length === 1 ? 'sesión' : 'sesiones'} · {7 - new Set(templates.map((x) => x.weekday)).size} días de descanso
              </p>
            </div>
            <IconButton
              label="Renombrar plan"
              variant="secondary"
              size="sm"
              onClick={() => {
                setName(plan.name);
                setRenaming(true);
              }}
            >
              <Pencil className="size-4" />
            </IconButton>
          </div>
          <Field label="Estructura" className="mt-4" htmlFor="plan-split">
            <Select id="plan-split" value={plan.splitType} onChange={(e) => void planService.updatePlan(plan.id, { splitType: e.target.value as SplitType })}>
              {SPLITS.map((s) => (
                <option key={s} value={s}>
                  {t.splits[s]}
                </option>
              ))}
            </Select>
          </Field>
        </Card>

        {plan.explanation?.length ? (
          <section>
            <SectionTitle>Por qué esta distribución</SectionTitle>
            <Card className="space-y-2.5 p-4">
              {plan.explanation.map((line) => (
                <p key={line} className="flex gap-2.5 text-caption text-text">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  {line}
                </p>
              ))}
            </Card>
          </section>
        ) : null}

        <section className="space-y-4">
          {WEEKDAYS.map((wd) => {
            const day = templates.filter((x) => x.weekday === wd);
            return (
              <div key={wd}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <h3 className="text-caption font-bold text-text-2">{t.weekdays[wd]}</h3>
                  <IconButton label={`Añadir sesión el ${t.weekdays[wd]}`} size="sm" onClick={() => navigate(`/plan/editor?weekday=${wd}`)}>
                    <Plus className="size-4.5" />
                  </IconButton>
                </div>
                {day.length ? (
                  <div className="space-y-2">
                    {day.map((tpl) => (
                      <div key={tpl.id} className="flex items-center gap-2 rounded-[18px] border border-border bg-surface py-1 pr-1 pl-4">
                        <Link to={`/plan/editor?template=${tpl.id}`} className="min-w-0 flex-1 py-2.5">
                          <p className="truncate font-semibold text-text">{tpl.name}</p>
                          <p className="truncate text-caption text-text-2">
                            {tpl.groups.length ? `${tpl.groups.map((g) => t.groups[g]).join(' · ')} — ` : ''}
                            {sessionMeta(tpl)}
                          </p>
                        </Link>
                        <IconButton label={`Opciones de ${tpl.name}`} onClick={() => setMenuFor(tpl)}>
                          <MoreHorizontal className="size-5" />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-[18px] border border-dashed border-border px-4 py-3 text-caption text-text-3">
                    <Moon className="size-4" aria-hidden /> Descanso
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <section>
          <SectionTitle>Otros planes</SectionTitle>
          <Card className="divide-y divide-border overflow-hidden">
            {otherPlans.map((p) => (
              <div key={p.id} className="flex items-center gap-2 pr-2">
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
                <Button size="sm" variant="subtle" onClick={() => void planService.activatePlan(p.id).then(() => toast.success(`«${p.name}» es ahora tu plan activo`))}>
                  Activar
                </Button>
                <IconButton label={`Eliminar ${p.name}`} size="sm" variant="danger" onClick={() => void deletePlan(p.id, p.name)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            ))}
            <ListRow
              icon={<Plus className="size-4" />}
              title="Nuevo plan vacío"
              subtitle="Se activará y sustituirá a las sesiones futuras del plan actual."
              onClick={async () => {
                const ok = await confirmAction({ title: '¿Crear un plan nuevo?', description: 'El plan actual se conserva y podrás volver a activarlo.', confirmLabel: 'Crear' });
                if (ok) await planService.createPlan({ name: 'Nuevo plan', splitType: 'custom' });
              }}
            />
          </Card>
          {!plan.isDemo ? (
            <Button variant="ghost" className="mt-3 w-full text-danger" icon={<Trash2 className="size-4" />} onClick={() => void deletePlan(plan.id, plan.name)}>
              Eliminar plan activo
            </Button>
          ) : null}
        </section>
      </div>

      <Sheet open={!!menuFor} onClose={() => setMenuFor(null)} title={menuFor?.name}>
        {menuFor ? (
          <div className="-mx-5 divide-y divide-border">
            <ListRow icon={<Pencil className="size-4" />} title="Editar" onClick={() => navigate(`/plan/editor?template=${menuFor.id}`)} />
            <ListRow icon={<Copy className="size-4" />} title="Duplicar en otro día" onClick={() => { setDayAction({ tpl: menuFor, action: 'duplicate' }); setMenuFor(null); }} />
            <ListRow icon={<ArrowRightLeft className="size-4" />} title="Mover a otro día" onClick={() => { setDayAction({ tpl: menuFor, action: 'move' }); setMenuFor(null); }} />
            <ListRow icon={<Trash2 className="size-4 text-danger" />} title={<span className="text-danger">Quitar del plan</span>} onClick={() => { const tpl = menuFor; setMenuFor(null); void removeTemplate(tpl); }} />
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
                className="rounded-2xl border border-border bg-surface px-3.5 py-3 text-left active:bg-surface-2"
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
                <span className="block truncate text-caption text-text-2">{busy.length ? busy.map((b) => b.name).join(', ') : 'Descanso'}</span>
              </button>
            );
          })}
        </div>
      </Sheet>

      <Sheet
        open={renaming}
        onClose={() => setRenaming(false)}
        title="Nombre del plan"
        footer={
          <Button
            block
            disabled={name.trim().length < 2}
            onClick={async () => {
              await planService.renamePlan(plan.id, name);
              setRenaming(false);
              toast.success('Plan renombrado');
            }}
          >
            Guardar
          </Button>
        }
      >
        <TextInput aria-label="Nombre del plan" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
      </Sheet>
    </div>
  );
}

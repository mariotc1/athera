import { useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import { MUSCULAR_GROUPS } from '@/domain/muscles';
import type { GoalType, TrainingGroup } from '@/domain/types';
import { t } from '@/i18n/es';
import { gamificationService } from '@/services/gamificationService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, Card, EmptyState, Field, IconButton, NumberStepper, PageHeader, PageSkeleton, ProgressBar, SectionTitle, Select, Sheet, Switch } from '@/ui';
import { useGoalProgress } from '@/features/coach/hooks/useCoach';
import { goalLabel } from '@/domain/goals';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';

const TYPES: GoalType[] = ['strength_sessions', 'cardio_sessions', 'group_sessions', 'active_days'];

export default function GoalsPage() {
  const data = useGoalProgress();
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState<GoalType>('strength_sessions');
  const [target, setTarget] = useState(3);
  const [group, setGroup] = useState<TrainingGroup>('chest');
  if (!data || !prefs) return <PageSkeleton />;

  const progressById = new Map(data.progress.map((p) => [p.goal.id, p]));

  return (
    <div>
      <PageHeader back="/perfil" title="Objetivos semanales" subtitle="Se reinician cada lunes. Solo cuentan los entrenamientos completados." />
      <div className="space-y-6 px-4 lg:max-w-2xl lg:px-0">
        <Card className="p-4">
          <Field label="Días activos por semana (racha)" hint="Tu racha cuenta semanas seguidas cumpliendo esto. Los días de descanso no la rompen.">
            <NumberStepper label="días activos por semana" value={prefs.weeklyActiveTarget} min={1} max={7} onChange={(weeklyActiveTarget) => void update({ weeklyActiveTarget })} suffix="días" />
          </Field>
        </Card>

        <section>
          <SectionTitle action={<Button size="sm" variant="subtle" icon={<Plus className="size-4" />} onClick={() => setAdding(true)}>Añadir</Button>}>Mis objetivos</SectionTitle>
          {data.goals.length === 0 ? (
            <Card>
              <EmptyState icon={<Target className="size-6" />} title="Sin objetivos" description="Por ejemplo: 3 sesiones de fuerza, 2 de cardio o 2 sesiones de pierna por semana." actions={<Button onClick={() => setAdding(true)}>Crear objetivo</Button>} />
            </Card>
          ) : (
            <div className="space-y-2.5">
              {data.goals.map((g) => {
                const p = progressById.get(g.id);
                return (
                  <Card key={g.id} className="p-4">
                    <div className="flex items-center gap-2">
                      <p className={`flex-1 font-semibold ${g.active ? 'text-text' : 'text-text-3'}`}>{goalLabel(g)}</p>
                      <IconButton
                        label="Eliminar objetivo"
                        size="sm"
                        variant="danger"
                        onClick={async () => {
                          if (await confirmAction({ title: '¿Eliminar este objetivo?', confirmLabel: 'Eliminar', destructive: true })) await gamificationService.deleteGoal(g.id);
                        }}
                      >
                        <Trash2 className="size-4" />
                      </IconButton>
                    </div>
                    {p ? (
                      <>
                        <ProgressBar className="mt-2" value={p.current} max={p.target} tone={p.met ? 'success' : 'accent'} label={goalLabel(g)} />
                        <p className="tabular mt-1.5 text-caption text-text-2">{p.current} de {p.target} esta semana{p.met ? ' · cumplido' : ''}</p>
                      </>
                    ) : null}
                    <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-3">
                      <NumberStepper label="objetivo" value={g.target} min={1} max={14} onChange={(v) => void gamificationService.updateGoalTarget(g.id, v)} />
                      <div className="w-[120px]">
                        <Switch checked={g.active} onChange={(v) => void gamificationService.setGoalActive(g.id, v)} label="Activo" />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Sheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Nuevo objetivo"
        footer={
          <Button
            block
            onClick={async () => {
              try {
                await gamificationService.addGoal(type, target, group);
                toast.success('Objetivo creado');
                setAdding(false);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'No se pudo crear');
              }
            }}
          >
            Crear objetivo
          </Button>
        }
      >
        <div className="space-y-4">
          <Field label="Tipo" htmlFor="g-type">
            <Select id="g-type" value={type} onChange={(e) => setType(e.target.value as GoalType)}>
              {TYPES.map((x) => (
                <option key={x} value={x}>
                  {t.goalTypes[x]}
                </option>
              ))}
            </Select>
          </Field>
          {type === 'group_sessions' ? (
            <Field label="Grupo muscular" htmlFor="g-group">
              <Select id="g-group" value={group} onChange={(e) => setGroup(e.target.value as TrainingGroup)}>
                {MUSCULAR_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {t.groups[g]}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Por semana">
            <NumberStepper label="objetivo por semana" value={target} min={1} max={14} onChange={setTarget} />
          </Field>
        </div>
      </Sheet>
    </div>
  );
}

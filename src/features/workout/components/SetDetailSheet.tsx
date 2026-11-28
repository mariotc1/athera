import { Trash2 } from 'lucide-react';
import { SET_TYPES, type ExerciseSet } from '@/domain/types';
import { t } from '@/i18n/es';
import { Button, Chip, Field, Sheet, TextInput } from '@/ui';

export function SetDetailSheet({
  set,
  onClose,
  onChange,
  onDelete,
}: {
  set: ExerciseSet | null;
  onClose: () => void;
  onChange: (changes: Partial<ExerciseSet>) => void;
  onDelete: () => void;
}) {
  return (
    <Sheet open={!!set} onClose={onClose} title="Detalles de la serie" footer={<Button block onClick={onClose}>Listo</Button>}>
      {set ? (
        <div className="space-y-5">
          <Field label="Tipo de serie" hint="Las series de calentamiento no cuentan como series de trabajo ni suman volumen.">
            <div className="flex flex-wrap gap-2">
              {SET_TYPES.map((type) => (
                <Chip key={type} selected={set.type === type} onClick={() => onChange({ type })}>
                  {t.setTypes[type]}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Esfuerzo percibido (RPE, opcional)">
            <div className="flex flex-wrap gap-2">
              {[6, 7, 8, 9, 10].map((v) => (
                <Chip key={v} selected={set.rpe === v} onClick={() => onChange({ rpe: set.rpe === v ? null : v })}>
                  {v}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Nota" htmlFor="set-note">
            <TextInput id="set-note" value={set.notes ?? ''} placeholder="Ej. buena técnica, dolor de muñeca…" onChange={(e) => onChange({ notes: e.target.value || undefined })} />
          </Field>
          <Button variant="danger" block icon={<Trash2 className="size-4" />} onClick={onDelete}>
            Eliminar serie
          </Button>
        </div>
      ) : null}
    </Sheet>
  );
}

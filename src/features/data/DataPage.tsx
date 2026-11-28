import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Download, HardDrive, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { APP_STATE_KEYS, appStateRepository } from '@/db/repositories';
import { DB_SCHEMA_VERSION } from '@/db/database';
import { BackupValidationError, type ParsedBackup } from '@/domain/backup';
import { formatInstant } from '@/lib/format';
import { backupService } from '@/services/backupService';
import { confirmAction, toast } from '@/stores/uiStore';
import { Button, Card, CardHeader, PageHeader, SectionTitle, Segmented, Sheet } from '@/ui';

const TABLE_LABELS: Partial<Record<keyof ParsedBackup['counts'], string>> = {
  workouts: 'Entrenamientos',
  exerciseSets: 'Series',
  plans: 'Planes',
  scheduledSessions: 'Sesiones planificadas',
  exercises: 'Ejercicios propios',
  bodyMeasurements: 'Medidas',
  goals: 'Objetivos',
  personalRecords: 'Récords',
};

function formatBytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

export default function DataPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const lastBackup = useLiveQuery(() => appStateRepository.get<string>(APP_STATE_KEYS.lastBackupAt), []);
  const hasUndo = useLiveQuery(() => backupService.hasUndo(), []);
  const storage = useLiveQuery(() => backupService.storageEstimate(), []);
  const [pending, setPending] = useState<{ parsed: ParsedBackup; fileName: string } | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File) => {
    try {
      if (file.size > 50 * 1024 * 1024) throw new BackupValidationError('El archivo es demasiado grande.');
      const text = await file.text();
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new BackupValidationError('El archivo no contiene JSON válido.');
      }
      setPending({ parsed: backupService.validate(json), fileName: file.name });
    } catch (e) {
      toast.error(e instanceof BackupValidationError ? e.message : 'No se pudo leer el archivo');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const runImport = async () => {
    if (!pending) return;
    if (mode === 'replace') {
      const ok = await confirmAction({
        title: '¿Sustituir todos tus datos?',
        description: 'Se borrarán los datos actuales y se cargarán los de la copia. Podrás deshacerlo desde esta pantalla.',
        confirmLabel: 'Sustituir',
        destructive: true,
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const r = await backupService.importBackup(pending.parsed, mode);
      toast.success(r.mode === 'merge' ? `Importados ${r.added} registros · ${r.skippedDuplicates} duplicados omitidos` : `Datos restaurados (${r.added} registros)`);
      setPending(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'La importación falló. Tus datos no se han modificado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader back="/perfil" title="Datos y copias" />
      <div className="space-y-6 px-4 lg:max-w-2xl lg:px-0">
        <Card className="flex gap-3 border-warning/30 bg-warning-soft p-4">
          <HardDrive className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
          <div className="text-caption text-text">
            <p className="font-semibold">Tus datos viven solo en este dispositivo</p>
            <p className="mt-1 text-text-2">No se sincronizan entre dispositivos. Si borras los datos del navegador, desinstalas la app o pierdes el dispositivo sin tener una copia, los perderás. Exporta una copia con regularidad.</p>
          </div>
        </Card>

        <section>
          <SectionTitle>Copia de seguridad</SectionTitle>
          <Card className="p-4">
            <CardHeader title="Exportar todos los datos" subtitle={lastBackup ? `Última copia: ${formatInstant(lastBackup, "d 'de' MMMM yyyy, HH:mm")}` : 'Aún no has creado ninguna copia.'} />
            <Button
              className="mt-4"
              block
              icon={<Download className="size-4" />}
              loading={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const name = await backupService.downloadBackup();
                  toast.success(`Copia descargada: ${name}`);
                } catch {
                  toast.error('No se pudo crear la copia');
                } finally {
                  setBusy(false);
                }
              }}
            >
              Descargar copia (.json)
            </Button>
          </Card>
        </section>

        <section>
          <SectionTitle>Restaurar</SectionTitle>
          <Card className="p-4">
            <CardHeader title="Importar una copia" subtitle="El archivo se valida completo antes de modificar nada." />
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Archivo de copia" onChange={(e) => e.target.files?.[0] && void onFile(e.target.files[0])} />
            <Button className="mt-4" variant="secondary" block icon={<Upload className="size-4" />} onClick={() => fileRef.current?.click()}>
              Elegir archivo
            </Button>
            {hasUndo ? (
              <Button
                className="mt-2"
                variant="ghost"
                block
                icon={<RotateCcw className="size-4" />}
                onClick={async () => {
                  if (!(await confirmAction({ title: '¿Deshacer la última importación?', description: 'Volverás exactamente al estado anterior a importar.', confirmLabel: 'Deshacer' }))) return;
                  await backupService.undoLastImport();
                  toast.success('Importación deshecha');
                }}
              >
                Deshacer la última importación
              </Button>
            ) : null}
          </Card>
        </section>

        <section>
          <SectionTitle>Almacenamiento</SectionTitle>
          <Card className="space-y-1.5 p-4 text-caption text-text-2">
            <p className="flex items-center gap-2">
              <ShieldCheck className={`size-4 ${storage?.persisted ? 'text-success' : 'text-text-3'}`} aria-hidden />
              {storage?.persisted ? 'Almacenamiento persistente concedido por el navegador.' : 'El navegador podría liberar el almacenamiento si falta espacio.'}
            </p>
            {storage ? <p>Uso: {formatBytes(storage.usage)}{storage.quota ? ` de ${formatBytes(storage.quota)} disponibles` : ''}.</p> : null}
            <p>Versión del esquema de base de datos: {DB_SCHEMA_VERSION}.</p>
          </Card>
        </section>

        <section className="pb-6">
          <SectionTitle>Zona peligrosa</SectionTitle>
          <Card className="p-4">
            <CardHeader title="Borrar todos los datos" subtitle="Entrenamientos, planes, medidas, ajustes y logros. No se puede deshacer." />
            <Button
              className="mt-4"
              variant="danger"
              block
              icon={<Trash2 className="size-4" />}
              onClick={async () => {
                const first = await confirmAction({ title: '¿Borrar todos tus datos?', description: 'Te recomendamos descargar antes una copia de seguridad.', confirmLabel: 'Continuar', destructive: true });
                if (!first) return;
                const second = await confirmAction({
                  title: 'Confirmación final',
                  description: (
                    <span className="flex gap-2">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" /> Se eliminará todo de forma permanente en este dispositivo.
                    </span>
                  ),
                  confirmLabel: 'Borrar todo',
                  destructive: true,
                });
                if (!second) return;
                await backupService.resetAll();
                toast.info('Datos borrados');
                navigate('/bienvenida', { replace: true });
              }}
            >
              Borrar todos los datos
            </Button>
          </Card>
        </section>
      </div>

      <Sheet
        open={!!pending}
        onClose={() => setPending(null)}
        title="Importar copia"
        description={pending ? `${pending.fileName} · creada el ${formatInstant(pending.parsed.exportedAt, "d 'de' MMMM yyyy")}` : undefined}
        footer={
          <Button block loading={busy} variant={mode === 'replace' ? 'danger' : 'primary'} onClick={() => void runImport()}>
            {mode === 'merge' ? 'Añadir a mis datos' : 'Sustituir mis datos'}
          </Button>
        }
      >
        {pending ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 text-caption font-semibold text-success">
              <ShieldCheck className="size-4" aria-hidden /> Archivo válido
            </p>
            <ul className="grid grid-cols-2 gap-2 text-caption">
              {Object.entries(TABLE_LABELS).map(([k, label]) => (
                <li key={k} className="flex justify-between rounded-xl bg-surface-2 px-3 py-2">
                  <span className="text-text-2">{label}</span>
                  <span className="tabular font-semibold text-text">{pending.parsed.counts[k as keyof ParsedBackup['counts']]}</span>
                </li>
              ))}
            </ul>
            <Segmented
              options={[
                { value: 'merge', label: 'Combinar' },
                { value: 'replace', label: 'Sustituir' },
              ]}
              value={mode}
              onChange={setMode}
              ariaLabel="Modo de importación"
            />
            <p className="text-caption text-text-2">
              {mode === 'merge'
                ? 'Se añaden solo los registros nuevos; los que ya existen (mismo identificador) se omiten como duplicados.'
                : 'Todos tus datos actuales se sustituirán por los de la copia. Se guarda una instantánea para poder deshacerlo.'}
            </p>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

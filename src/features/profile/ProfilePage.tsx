import { useState } from 'react';
import { BookOpen, Database, Download, Info, Ruler, Settings2, Target, Trophy } from 'lucide-react';
import { t } from '@/i18n/es';
import type { ThemePreference } from '@/domain/types';
import { Card, ListRow, PageHeader, PageSkeleton, SectionTitle, Segmented, Sheet } from '@/ui';
import { LogoMark } from '@/ui/Logo';
import { DB_SCHEMA_VERSION } from '@/db/database';
import { useAchievements, useStreak } from '@/features/coach/hooks/useCoach';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';
import { InstallGuide } from './InstallGuide';

export default function ProfilePage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const streak = useStreak();
  const achievements = useAchievements();
  const [install, setInstall] = useState(false);
  const [about, setAbout] = useState(false);
  if (!prefs) return <PageSkeleton />;
  const initial = (prefs.displayName || 'A').charAt(0).toUpperCase();
  const unlocked = achievements?.filter((a) => a.unlocked).length ?? 0;

  return (
    <div>
      <PageHeader title="Perfil" />
      <div className="space-y-6 px-4 lg:max-w-2xl lg:px-0">
        <Card className="flex items-center gap-4 p-4">
          <span className="flex size-16 items-center justify-center rounded-full bg-accent text-title font-bold text-accent-text">{initial}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-headline font-bold text-text">{prefs.displayName || 'Sin nombre'}</p>
            <p className="text-caption text-text-2">
              {t.experience[prefs.experience]}
              {prefs.objectives.length ? ` · ${prefs.objectives.map((o) => t.objectives[o]).join(', ')}` : ''}
            </p>
            <p className="mt-1 text-caption text-text-3">
              Racha: {streak?.current ?? 0} sem. · {unlocked} logros
            </p>
          </div>
        </Card>

        <section>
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

        <section>
          <SectionTitle>Entrenamiento</SectionTitle>
          <Card className="divide-y divide-border overflow-hidden">
            <ListRow to="/perfil/objetivos" icon={<Target className="size-4" />} title="Objetivos semanales" subtitle={`${prefs.weeklyActiveTarget} días activos por semana`} />
            <ListRow to="/perfil/logros" icon={<Trophy className="size-4" />} title="Logros" subtitle={achievements ? `${unlocked} de ${achievements.length} desbloqueados` : undefined} />
            <ListRow to="/perfil/medidas" icon={<Ruler className="size-4" />} title="Medidas corporales" />
            <ListRow to="/ejercicios" icon={<BookOpen className="size-4" />} title="Biblioteca de ejercicios" />
          </Card>
        </section>

        <section>
          <SectionTitle>Aplicación</SectionTitle>
          <Card className="divide-y divide-border overflow-hidden">
            <ListRow to="/perfil/ajustes" icon={<Settings2 className="size-4" />} title="Ajustes" subtitle="Perfil, unidades, descansos, metodología, inicio" />
            <ListRow to="/perfil/datos" icon={<Database className="size-4" />} title="Datos y copias de seguridad" subtitle="Exportar, importar o restablecer" />
            <ListRow onClick={() => setInstall(true)} icon={<Download className="size-4" />} title="Instalar la aplicación" />
            <ListRow onClick={() => setAbout(true)} icon={<Info className="size-4" />} title="Acerca de ATHÉRA" />
          </Card>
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

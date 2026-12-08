import { useState } from 'react';
import { BookOpen, Database, Download, Info, Ruler, Settings2, Target, Trophy } from 'lucide-react';
import { t } from '@/i18n/es';
import type { ThemePreference } from '@/domain/types';
import { HeroGlow, ListRow, PageHeader, PageSkeleton, SectionTitle, Segmented, Sheet } from '@/ui';
import { Link } from 'react-router-dom';
import { formatInt } from '@/lib/format';
import { LogoMark } from '@/ui/Logo';
import { DB_SCHEMA_VERSION } from '@/db/database';
import { useAchievements, useStreak, useTrainingData } from '@/features/coach/hooks/useCoach';
import { usePreferences, useUpdatePreferences } from './hooks/usePreferences';
import { InstallGuide } from './InstallGuide';

export default function ProfilePage() {
  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const streak = useStreak();
  const achievements = useAchievements();
  const data = useTrainingData();
  const [install, setInstall] = useState(false);
  const [about, setAbout] = useState(false);
  if (!prefs) return <PageSkeleton />;
  const initial = (prefs.displayName || 'A').charAt(0).toUpperCase();
  const unlocked = achievements?.filter((a) => a.unlocked).length ?? 0;
  const workouts = data?.workouts.filter((w) => w.status === 'completed').length ?? 0;
  const stats = [
    { label: 'Racha', value: `${streak?.current ?? 0}`, unit: 'sem', to: '/perfil/objetivos' },
    { label: 'Entrenos', value: formatInt(workouts), unit: '', to: '/historial' },
    { label: 'Logros', value: `${unlocked}`, unit: achievements ? `/${achievements.length}` : '', to: '/perfil/logros' },
  ];

  return (
    <div className="relative">
      <HeroGlow height={380} />
      <div className="relative">
      <PageHeader title="Perfil" />
      <div className="space-y-6 px-5 lg:max-w-2xl lg:px-0">
        <section aria-label="Tu perfil" className="flex flex-col items-center text-center">
          <span className="flex size-24 items-center justify-center rounded-full bg-accent text-[2.5rem] font-bold text-accent-text ring-4 ring-accent/20 ring-offset-4 ring-offset-bg">
            {initial}
          </span>
          <p className="mt-4 text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-text">{prefs.displayName || 'Sin nombre'}</p>
          <p className="mt-1 text-caption text-text-2">
            {t.experience[prefs.experience]}
            {prefs.objectives.length ? ` · ${prefs.objectives.map((o) => t.objectives[o]).join(', ')}` : ''}
          </p>
          <dl className="mt-5 grid w-full grid-cols-3 divide-x divide-border rounded-[24px] border border-border bg-surface/70 py-4">
            {stats.map((st) => (
              <Link key={st.label} to={st.to} className="px-2 active:opacity-70">
                <dt className="text-micro font-semibold tracking-[0.1em] text-text-3 uppercase">{st.label}</dt>
                <dd className="mt-1 text-[1.375rem] leading-none font-bold tracking-[-0.03em] text-text tabular">
                  {st.value}
                  {st.unit ? <span className="ml-0.5 text-caption font-semibold text-text-3">{st.unit}</span> : null}
                </dd>
              </Link>
            ))}
          </dl>
        </section>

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
          <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
            <ListRow to="/perfil/objetivos" icon={<Target className="size-4" />} title="Objetivos semanales" subtitle={`${prefs.weeklyActiveTarget} días activos por semana`} />
            <ListRow to="/perfil/logros" icon={<Trophy className="size-4" />} title="Logros" subtitle={achievements ? `${unlocked} de ${achievements.length} desbloqueados` : undefined} />
            <ListRow to="/perfil/medidas" icon={<Ruler className="size-4" />} title="Medidas corporales" />
            <ListRow to="/ejercicios" icon={<BookOpen className="size-4" />} title="Biblioteca de ejercicios" />
          </div>
        </section>

        <section>
          <SectionTitle>Aplicación</SectionTitle>
          <div className="divide-y divide-border overflow-hidden rounded-[24px] border border-border bg-surface/70">
            <ListRow to="/perfil/ajustes" icon={<Settings2 className="size-4" />} title="Ajustes" subtitle="Perfil, unidades, descansos, metodología, inicio" />
            <ListRow to="/perfil/datos" icon={<Database className="size-4" />} title="Datos y copias de seguridad" subtitle="Exportar, importar o restablecer" />
            <ListRow onClick={() => setInstall(true)} icon={<Download className="size-4" />} title="Instalar la aplicación" />
            <ListRow onClick={() => setAbout(true)} icon={<Info className="size-4" />} title="Acerca de ATHÉRA" />
          </div>
        </section>
      </div>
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

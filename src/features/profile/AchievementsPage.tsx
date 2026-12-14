import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { TIER_LABEL, TIERS, TOTAL_MEDALS, type FamilyStatus } from '@/domain/achievements';
import { formatDateKey } from '@/lib/format';
import { HeroGlow, PageHeader, PageSkeleton, Sheet } from '@/ui';
import { Medal } from '@/ui/Medal';
import { Medal3D } from '@/ui/Medal3D';
import { TIER_METAL } from '@/ui/medalStyle';
import { useAchievements } from '@/features/coach/hooks/useCoach';

/** Barra hasta el siguiente nivel («5 / 12 semanas»). */
function NextBar({ status }: { status: FamilyStatus }) {
  if (!status.next) return <p className="mt-2 text-micro font-semibold" style={{ color: TIER_METAL.titanium.ink }}>Nivel máximo</p>;
  const pct = Math.min(1, status.value / status.next.target);
  return (
    <div className="mt-2">
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: TIER_METAL[status.next.tier].mid }} />
      </div>
      <p className="mt-1 truncate text-micro text-text-3 tabular">
        {status.value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} / {status.family.format(status.next.target)}
      </p>
    </div>
  );
}

/**
 * Logros: una medalla por familia que sube de bronce a titanio. Arriba, cuántas llevas de 40; cada
 * tarjeta muestra el nivel actual, los cinco niveles y cuánto falta para el siguiente. Al tocarla
 * se ven los cinco niveles con lo que pide cada uno.
 */
/** Lo grabado en el reverso: el nivel y cuándo lo conseguiste, o lo que falta. */
function backOf(st: FamilyStatus, unlockedAt?: string): { title: string; detail: string } {
  if (st.tier && unlockedAt) return { title: TIER_LABEL[st.tier], detail: formatDateKey(unlockedAt.slice(0, 10), 'd MMM yyyy') };
  if (st.next) return { title: 'Siguiente', detail: `${st.family.format(st.value)} de ${st.family.format(st.next.target)}` };
  return { title: st.family.title, detail: '' };
}

export default function AchievementsPage() {
  const data = useAchievements();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<FamilyStatus | null>(null);
  if (!data) return <PageSkeleton />;
  const unlockedIds = new Map(data.unlocked.map((u) => [u.id, u]));
  const count = data.unlocked.length;

  return (
    <div className="relative">
      <HeroGlow height={320} />
      <div className="relative pb-6">
        <PageHeader back title="Logros" />
        <div className="space-y-5 px-5 lg:px-0">
          <section aria-label="Tu colección" className="flex items-center gap-4 rounded-[22px] border border-border bg-surface/70 px-4 py-3">
            <p className="shrink-0 leading-none tabular">
              <span className="text-[1.75rem] font-bold tracking-[-0.03em] text-text">{count}</span>
              <span className="text-caption font-semibold text-text-3">/{TOTAL_MEDALS}</span>
              <span className="mt-1 block text-[0.625rem] font-semibold tracking-[0.12em] text-text-3 uppercase">medallas</span>
            </p>
            <div className="min-w-0 flex-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                <motion.div className="h-full rounded-full bg-accent" initial={reduce ? false : { width: 0 }} animate={{ width: `${(count / TOTAL_MEDALS) * 100}%` }} transition={{ duration: 0.8 }} />
              </div>
              {/* Los cinco niveles, de bronce a titanio, con cuántas tienes de cada uno. */}
              <ul className="mt-2 flex justify-between" aria-label="Medallas por nivel">
                {TIERS.map((tier) => (
                  <li key={tier} className="flex items-center gap-1 text-micro font-semibold text-text-2 tabular" title={TIER_LABEL[tier]}>
                    <span className="size-2 rounded-full" style={{ background: TIER_METAL[tier].mid }} aria-hidden />
                    <span className="sr-only">{TIER_LABEL[tier]}:</span>
                    {data.unlocked.filter((u) => u.tier === tier).length}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.statuses.map((st, i) => (
              <motion.li key={st.family.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
                <button
                  type="button"
                  onClick={() => setOpen(st)}
                  className="flex h-full w-full flex-col items-center rounded-[24px] border border-border bg-surface/70 p-4 text-center active:bg-surface-2"
                  // Las ganadas, con un halo suave del color de su metal.
                  style={st.tier ? { backgroundImage: `radial-gradient(circle at 50% 28%, ${TIER_METAL[st.tier].glow}26, transparent 62%)` } : undefined}
                >
                  <Medal icon={st.family.icon} tier={st.tier} size={84} label={`${st.family.title}: ${st.tier ? TIER_LABEL[st.tier] : 'sin desbloquear'}`} />
                  <p className="mt-3 font-semibold text-text">{st.family.title}</p>
                  {st.tier ? (
                    <p className="text-micro font-bold tracking-[0.12em] uppercase" style={{ color: TIER_METAL[st.tier].glow }}>
                      {TIER_LABEL[st.tier]}
                    </p>
                  ) : (
                    <p className="text-micro text-text-3">Sin desbloquear</p>
                  )}
                  <div className="mt-2 flex gap-1" aria-hidden>
                    {TIERS.map((tier) => (
                      <span key={tier} className="size-1.5 rounded-full" style={{ background: unlockedIds.has(`${st.family.id}:${tier}`) ? TIER_METAL[tier].mid : 'var(--surface-2)' }} />
                    ))}
                  </div>
                  <div className="w-full">
                    <NextBar status={st} />
                  </div>
                </button>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.family.title} description={open ? `Ahora: ${open.family.format(open.value)}` : undefined}>
        {open ? (
          <>
            <Medal3D
              key={open.family.id}
              icon={open.family.icon}
              tier={open.tier}
              label={`${open.family.title}: ${open.tier ? TIER_LABEL[open.tier] : 'sin desbloquear'}`}
              back={backOf(open, unlockedIds.get(`${open.family.id}:${open.tier}`)?.unlockedAt)}
            />
            <ul className="mt-4 space-y-2.5">
              {TIERS.map((tier, i) => {
                const got = unlockedIds.get(`${open.family.id}:${tier}`);
                return (
                  <li key={tier} className="flex items-center gap-3.5 rounded-[18px] border border-border bg-surface/70 p-3">
                    <Medal icon={open.family.icon} tier={got ? tier : null} size={52} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-micro font-bold tracking-[0.12em] uppercase" style={{ color: got ? TIER_METAL[tier].glow : undefined }}>
                        {TIER_LABEL[tier]}
                      </span>
                      <span className="block text-caption text-text">{open.family.goal(open.family.thresholds[i]!)}</span>
                      <span className="block text-micro text-text-3">{got ? `Conseguida el ${formatDateKey(got.unlockedAt.slice(0, 10), "d 'de' MMMM yyyy")}` : `${open.family.format(Math.min(open.value, open.family.thresholds[i]!))} de ${open.family.format(open.family.thresholds[i]!)}`}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </Sheet>
    </div>
  );
}

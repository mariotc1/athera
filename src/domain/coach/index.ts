import { RULES } from './rules';
import type { CoachContext, CoachProvider, Insight } from './types';

export * from './types';

/** Motor de reglas local (determinista, sin red). */
export const localRuleCoach: CoachProvider = {
  id: 'local-rules',
  analyze(ctx: CoachContext): Insight[] {
    const insights: Insight[] = [];
    for (const rule of RULES) {
      try {
        insights.push(...rule(ctx));
      } catch (e) {
        console.error('[ATHÉRA] Regla del coach fallida', e);
      }
    }
    return insights.filter((i) => i.evidence.length > 0).sort((a, b) => b.priority - a.priority);
  },
};

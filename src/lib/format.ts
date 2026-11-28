import { format, formatDistanceStrict } from 'date-fns';
import { es as esLocale } from 'date-fns/locale';
import { fromDateKey } from '@/domain/dates';
import { kgToUnit, roundForDisplay } from '@/domain/units';
import type { DateKey, WeightUnit } from '@/domain/types';

export const dateLocale = esLocale;

const numberFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const intFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const oneDecimalFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export function formatNumber(n: number): string {
  return numberFmt.format(n);
}

export function formatInt(n: number): string {
  return intFmt.format(Math.round(n));
}

export function formatDecimal(n: number): string {
  return oneDecimalFmt.format(n);
}

export function formatWeight(kg: number, unit: WeightUnit, withUnit = true): string {
  const v = roundForDisplay(kgToUnit(kg, unit), unit);
  return withUnit ? `${numberFmt.format(v)} ${unit}` : numberFmt.format(v);
}

/** Volumen grande abreviado: 12.450 kg → "12,5 t" cuando supera 10 t. */
export function formatVolume(kg: number, unit: WeightUnit): string {
  const v = kgToUnit(kg, unit);
  if (unit === 'kg' && v >= 10_000) return `${oneDecimalFmt.format(v / 1000)} t`;
  return `${intFmt.format(v)} ${unit}`;
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} h ${m.toString().padStart(2, '0')} min`;
  return `${m} min`;
}

/** Cronómetro: 1:05:09 o 05:09. */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = m.toString().padStart(2, '0');
  const ss = sec.toString().padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatDateKey(key: DateKey, pattern = "EEEE d 'de' MMMM"): string {
  return format(fromDateKey(key), pattern, { locale: esLocale });
}

export function formatInstant(iso: string, pattern = 'HH:mm'): string {
  return format(new Date(iso), pattern, { locale: esLocale });
}

export function formatRelativeDays(days: number): string {
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days === -1) return 'mañana';
  if (days > 1) return `hace ${days} días`;
  return `en ${Math.abs(days)} días`;
}

export function formatSince(iso: string, now = new Date()): string {
  return formatDistanceStrict(new Date(iso), now, { locale: esLocale, addSuffix: true });
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function pluralize(n: number, singular: string, plural: string): string {
  return `${formatInt(n)} ${n === 1 ? singular : plural}`;
}

/** Ritmo en min/km a partir de duración y distancia. */
export function formatPace(durationSec: number, distanceKm: number): string {
  if (distanceKm <= 0) return '—';
  const secPerKm = durationSec / distanceKm;
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${s.toString().padStart(2, '0')} /km`;
}

export function formatSpeed(durationSec: number, distanceKm: number): string {
  if (durationSec <= 0) return '—';
  return `${oneDecimalFmt.format(distanceKm / (durationSec / 3600))} km/h`;
}

import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
} from 'date-fns';
import type { DateKey, Weekday } from './types';

/**
 * Las fechas de calendario se manejan como claves locales `yyyy-MM-dd`.
 * Así un entreno del lunes a las 23:30 sigue siendo del lunes aunque cambie
 * la zona horaria o se interprete en UTC.
 */
export function toDateKey(date: Date): DateKey {
  return format(date, 'yyyy-MM-dd');
}

/** Convierte una clave local en un `Date` a medianoche local. */
export function fromDateKey(key: DateKey): Date {
  return parseISO(key);
}

/** Instante (ISO UTC) de un día local a una hora concreta; útil para entrenos registrados a posteriori. */
export function instantOnDate(key: DateKey, hour = 18): string {
  const d = fromDateKey(key);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

/** Lunes de la semana que contiene la fecha. */
export function weekStartOf(date: Date | DateKey): DateKey {
  const d = typeof date === 'string' ? fromDateKey(date) : date;
  return toDateKey(startOfWeek(d, { weekStartsOn: 1 }));
}

/** 0 = lunes … 6 = domingo. */
export function weekdayOf(date: Date | DateKey): Weekday {
  const d = typeof date === 'string' ? fromDateKey(date) : date;
  return ((d.getDay() + 6) % 7) as Weekday;
}

export function addDaysKey(key: DateKey, days: number): DateKey {
  return toDateKey(addDays(fromDateKey(key), days));
}

export function daysBetween(a: DateKey, b: DateKey): number {
  return differenceInCalendarDays(fromDateKey(b), fromDateKey(a));
}

/** Las 7 claves de la semana que empieza en `weekStart`. */
export function weekDays(weekStart: DateKey): DateKey[] {
  return Array.from({ length: 7 }, (_, i) => addDaysKey(weekStart, i));
}

export function dateForWeekday(weekStart: DateKey, weekday: Weekday): DateKey {
  return addDaysKey(weekStart, weekday);
}

/** Clave local de un instante ISO. */
export function dateKeyOfInstant(iso: string): DateKey {
  return toDateKey(new Date(iso));
}

export function isWithin(key: DateKey, from: DateKey, to: DateKey): boolean {
  return key >= from && key <= to;
}

export function hoursBetween(fromIso: string, to: Date): number {
  return (to.getTime() - new Date(fromIso).getTime()) / 3_600_000;
}

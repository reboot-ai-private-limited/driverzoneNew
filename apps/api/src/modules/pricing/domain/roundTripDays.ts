import { istCalendarDaysInclusive } from './istClock.js';

/**
 * DOMAIN — how many days a ROUND-TRIP outstation fare is multiplied by.
 *
 * A trip that touches more than one IST calendar day is charged those calendar days
 * (`istCalendarDaysInclusive`). Its hours are not counted: the span between pickup and return
 * includes the nights the driver sleeps, and dividing it by `hoursPerDay` sold a three-day trip as
 * five days.
 *
 * A SAME-DAY trip is charged by its hours, in `hoursPerDay`-long days rounded up, because a day is
 * only sold on that many hours: 08:00–20:00 is two days, not one.
 *
 * A trip of exactly `hoursPerDay` hours stays one day. Returns at least `1`.
 */
export function roundTripDays(from: Date, to: Date, hoursPerDay: number): number {
  const calendarDays = istCalendarDaysInclusive(from, to);
  if (calendarDays > 1 || hoursPerDay <= 0) return Math.max(calendarDays, 1);

  const hours = (to.getTime() - from.getTime()) / 3_600_000;
  return Math.max(Math.ceil(hours / hoursPerDay), 1);
}

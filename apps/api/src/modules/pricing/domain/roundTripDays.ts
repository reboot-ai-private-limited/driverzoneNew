import { istCalendarDaysInclusive } from './istClock.js';

/**
 * DOMAIN — how many days a ROUND-TRIP outstation fare is multiplied by.
 *
 * The larger of two readings of the same trip:
 *   - the IST calendar days it touches (`istCalendarDaysInclusive`), and
 *   - the hours the driver is out, divided into `hoursPerDay`-long days and rounded up.
 *
 * WHY BOTH. The calendar alone prices a 08:00–20:00 same-day return as one day, though the day is
 * only sold on `hoursPerDay` (10) hours — twelve hours of driving for one day's money. Hours alone
 * would under-charge the other way: 23:00 to 01:00 is two hours but two nights of the driver's
 * life. Taking the max keeps every trip the calendar already priced at or above where it was, and
 * only raises a trip that runs past the day length.
 *
 * A trip of exactly `hoursPerDay` hours stays one day. Returns at least `1`.
 */
export function roundTripDays(from: Date, to: Date, hoursPerDay: number): number {
  const calendarDays = istCalendarDaysInclusive(from, to);
  const hours = (to.getTime() - from.getTime()) / 3_600_000;
  const hourDays = hoursPerDay > 0 ? Math.ceil(hours / hoursPerDay) : 1;
  return Math.max(calendarDays, hourDays, 1);
}

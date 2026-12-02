// The calendar (GDD Decision 18, 45): 12 months × 30 days, three seasons of four months.

import { MONTHS, SEASONS, type Season } from '../content/world.ts';

export const MINUTES_PER_DAY = 24 * 60;
export const DAYS_PER_MONTH = 30;
export const DAYS_PER_YEAR = 360;

export interface CalendarDate {
  year: number;
  monthIndex: number;
  monthName: string;
  day: number;
  season: Season;
  hour: number;
  minute: number;
}

/** Turn "minutes since the campaign began" into a calendar date. */
export function toDate(totalMinutes: number): CalendarDate {
  const minutesInDay = ((totalMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const totalDays = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const year = Math.floor(totalDays / DAYS_PER_YEAR) + 1;
  const dayOfYear = ((totalDays % DAYS_PER_YEAR) + DAYS_PER_YEAR) % DAYS_PER_YEAR;
  const monthIndex = Math.floor(dayOfYear / DAYS_PER_MONTH);
  return {
    year,
    monthIndex,
    monthName: MONTHS[monthIndex]!,
    day: (dayOfYear % DAYS_PER_MONTH) + 1,
    season: SEASONS[Math.floor(monthIndex / 4)]!,
    hour: Math.floor(minutesInDay / 60),
    minute: minutesInDay % 60,
  };
}

export function formatDate(totalMinutes: number): string {
  const d = toDate(totalMinutes);
  const time = `${String(d.hour).padStart(2, '0')}:${String(d.minute).padStart(2, '0')}`;
  return `Day ${d.day}, ${d.monthName}, Year ${d.year} · ${d.season} season · ${time}`;
}

export const REST_MINUTES = { short: 60, long: 8 * 60 };

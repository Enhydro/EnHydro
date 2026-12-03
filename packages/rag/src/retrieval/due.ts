// When a to-do is due, as an absolute instant, from the words it was given with ("by Friday",
// "EOD tomorrow", "next week", "17 Oct", "kal") — resolved against the moment the to-do was said
// or written, never the moment it is read, so a "tomorrow" captured last week stays last week's
// tomorrow. Future preference (a due date is ahead of when it was said). Pure; shares its weekday
// and month names with the time-window rules.

import { MONTHS, WEEKDAYS, parseTimeWindow } from './time';

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10,
};

function dayStart(ms: number): Date {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

/** The last millisecond of the day `d` is in. */
function endOfDay(d: Date): number {
  return addDays(dayStart(d.getTime()), 1).getTime() - 1;
}

/** "5pm", "17:30", "at 3 pm" in the phrase, as [hours, minutes]. */
function timeOfDay(phrase: string): [number, number] | null {
  const match = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/.exec(phrase);
  if (!match) return null;
  if (match[3]) {
    let hours = Number(match[1]) % 12;
    if (match[3] === 'pm') hours += 12;
    return [hours, Number(match[2] ?? 0)];
  }
  const hours = Number(match[4]);
  return hours < 24 ? [hours, Number(match[5])] : null;
}

const LATIN_MONTHS = Object.keys(MONTHS).filter((name) => /^[a-z]+$/.test(name));
const LATIN_WEEKDAYS = Object.keys(WEEKDAYS).filter((name) => /^[a-z]+$/.test(name));

/** The day a due phrase names, counted from the day of `fromMs`, or null. Future preference. */
function dueDay(phrase: string, fromMs: number): Date | null {
  const today = dayStart(fromMs);
  if (/\b(day after tomorrow|parso|parson)\b|परसों/.test(phrase)) return addDays(today, 2);
  if (/\b(tomorrow|tmrw|tmr|next day|kal)\b|कल/.test(phrase)) return addDays(today, 1);
  const inDays = /\b(?:in|within)\s+(\d+|a|an|one|two|three|four|five|six|seven|ten)\s+(day|week|month)s?\b/.exec(phrase);
  if (inDays) {
    const n = /^\d+$/.test(inDays[1]!) ? Number(inDays[1]) : (NUMBER_WORDS[inDays[1]!] ?? 1);
    if (inDays[2] === 'day') return addDays(today, n);
    if (inDays[2] === 'week') return addDays(today, 7 * n);
    const month = new Date(today);
    month.setMonth(month.getMonth() + n);
    return month;
  }
  // Monday = start of the week, as in parseTimeWindow.
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  if (/\b(next week)\b/.test(phrase)) return addDays(monday, 13);
  if (/\b(this week|end of (the )?week|eow|by (the )?weekend|this weekend)\b/.test(phrase)) return addDays(monday, 6);
  if (/\b(next month)\b/.test(phrase)) return new Date(today.getFullYear(), today.getMonth() + 2, 0);
  if (/\b(this month|end of (the )?month|eom|month end)\b/.test(phrase))
    return new Date(today.getFullYear(), today.getMonth() + 1, 0);
  // A full date wins over a weekday next to it ("Fri 17 Oct 2026", "2026-10-17").
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(phrase);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const monthNames = LATIN_MONTHS.join('|');
  const withYear = new RegExp(
    `\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})|(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?),?\\s+(\\d{4})\\b`
  ).exec(phrase);
  if (withYear) {
    const month = MONTHS[(withYear[2] ?? withYear[3])!]!;
    const day = Number(withYear[1] ?? withYear[4]);
    if (day >= 1 && day <= 31) return new Date(Number(withYear[5]), month, day);
  }
  // "17 Oct", "Oct 17", "October 17th" with no year: the next such date on or after today.
  const dayMonth = new RegExp(
    `\\b(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})|(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?)\\b(?!,?\\s*\\d{4})`
  ).exec(phrase);
  if (dayMonth) {
    const month = MONTHS[(dayMonth[2] ?? dayMonth[3])!]!;
    const day = Number(dayMonth[1] ?? dayMonth[4]);
    if (day >= 1 && day <= 31) {
      let date = new Date(today.getFullYear(), month, day);
      if (date.getTime() < today.getTime()) date = new Date(today.getFullYear() + 1, month, day);
      return date;
    }
  }
  // "friday", "by Fri", "next Tuesday": the coming one (today counts); "next" means next week's.
  const weekday = new RegExp(`\\b(next\\s+)?(${LATIN_WEEKDAYS.join('|')})\\b`).exec(phrase);
  if (weekday) {
    const target = WEEKDAYS[weekday[2]!]!;
    if (weekday[1]) return addDays(monday, 7 + ((target + 6) % 7));
    return addDays(today, (target - today.getDay() + 7) % 7);
  }
  // Same-day words last, so "EOD Friday" is Friday's end of day, not today's.
  const sameDay = /\b(today|tonight|eod|end of (the )?day|asap|now|immediately|right away|cob|eob)\b|आज/;
  return sameDay.test(phrase) ? today : null;
}

/**
 * The absolute instant a due phrase means, resolved against `fromMs`. A day without a time is due
 * at its end; a period ("next week", "end of month") at the end of the period. Null when the phrase
 * names no date.
 */
export function resolveDueAt(phrase: string | null | undefined, fromMs: number): number | null {
  const text = (phrase ?? '').normalize('NFC').toLowerCase().trim();
  if (!text || !Number.isFinite(fromMs)) return null;
  let day = dueDay(text, fromMs);
  if (!day) {
    // Anything else the time-phrase rules read, while its window is ahead: due at its end.
    const window = parseTimeWindow(text, fromMs);
    if (window && window.end > fromMs) day = new Date(window.end - 1);
  }
  if (!day) return null;
  const time = timeOfDay(text);
  if (!time) return endOfDay(day);
  const at = dayStart(day.getTime());
  at.setHours(time[0], time[1], 0, 0);
  return at.getTime();
}

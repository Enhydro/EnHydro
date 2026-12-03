// Time in questions and in prompts.
//
// parseTimeWindow turns a time phrase in a question ("last Tuesday afternoon", "पिछले हफ्ते",
// "kal") into a date range that filters retrieval before ranking. It ports Hindsight's rule table
// (hindsight_api/engine/temporal_periods.py, query_analyzer.py): rules, no model, no date library,
// with past preference. No JS library parses Hindi time, so Hindi and romanised-Hindi phrases are
// rules here too. Windows are local time, [start, end) in epoch milliseconds.
//
// timeAnchor is the "today" line every prompt carries (LongMemEval's "Current Date", Mem0's
// "Today's date is"), so a model never mistakes an old "today" for this one.

export interface TimeWindow {
  start: number;
  end: number;
  /** The words that named the time, so the rest of the question can be searched on its own. */
  phrase: string;
}

const DAY = 86_400_000;

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function addDays(ms: number, days: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

function dayWindow(dayStart: number, days = 1): [number, number] {
  return [dayStart, addDays(dayStart, days)];
}

/** Monday 00:00 of the week containing `ms`. */
function startOfWeek(ms: number): number {
  const d = new Date(startOfDay(ms));
  const offset = (d.getDay() + 6) % 7;
  return addDays(d.getTime(), -offset);
}

function monthWindow(year: number, month: number): [number, number] {
  return [new Date(year, month, 1).getTime(), new Date(year, month + 1, 1).getTime()];
}

export const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5,
  jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10,
  dec: 11, december: 11,
  जनवरी: 0, फरवरी: 1, फ़रवरी: 1, मार्च: 2, अप्रैल: 3, मई: 4, जून: 5, जुलाई: 6, अगस्त: 7, सितंबर: 8, सितम्बर: 8,
  अक्टूबर: 9, नवंबर: 10, नवम्बर: 10, दिसंबर: 11, दिसम्बर: 11,
};

export const WEEKDAYS: Record<string, number> = {
  sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4,
  thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6,
  रविवार: 0, सोमवार: 1, मंगलवार: 2, बुधवार: 3, गुरुवार: 4, बृहस्पतिवार: 4, शुक्रवार: 5, शनिवार: 6,
};

/** Parts of a day, in hours [from, to). Night runs into the next morning. */
const DAY_PARTS: Record<string, [number, number]> = {
  morning: [5, 12], afternoon: [12, 17], evening: [17, 21], night: [21, 29], tonight: [21, 29],
  सुबह: [5, 12], दोपहर: [12, 17], शाम: [17, 21], रात: [21, 29],
  subah: [5, 12], dopahar: [12, 17], shaam: [17, 21], raat: [21, 29],
};

const FULL_WEEKDAYS =
  'sunday|monday|tuesday|wednesday|thursday|friday|saturday|रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|बृहस्पतिवार|शुक्रवार|शनिवार';

const NUMBER_WORDS: Record<string, number> = {
  one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
};

type Rule = { pattern: RegExp; window: (match: RegExpMatchArray, now: number) => [number, number] | null };

const W = '(?:^|[\\s,.?!(])';
const E = '(?=$|[\\s,.?!)])';

function narrow(window: [number, number], part: string | undefined): [number, number] {
  if (!part) return window;
  const hours = DAY_PARTS[part.toLowerCase()];
  if (!hours) return window;
  const day = window[0];
  return [day + hours[0] * 3_600_000, day + hours[1] * 3_600_000];
}

function quantity(word: string): number | null {
  if (/^\d+$/.test(word)) return Number(word);
  return NUMBER_WORDS[word.toLowerCase()] ?? null;
}

const PART = '(morning|afternoon|evening|night|सुबह|दोपहर|शाम|रात|subah|dopahar|shaam|raat)';

const RULES: Rule[] = [
  // "day before yesterday" / परसों (past preference) / parson
  {
    pattern: new RegExp(`${W}(day before yesterday|परसों|parson|parso)(?:\\s+${PART})?${E}`, 'iu'),
    window: (m, now) => narrow(dayWindow(addDays(startOfDay(now), -2)), m[2]),
  },
  // "yesterday (afternoon)", "kal (shaam)", "कल (रात)" — past preference: कल is yesterday here.
  {
    pattern: new RegExp(`${W}(yesterday|कल|kal|last night)(?:\\s+${PART})?${E}`, 'iu'),
    window: (m, now) =>
      narrow(dayWindow(addDays(startOfDay(now), -1)), /last night/i.test(m[1]!) ? 'night' : m[2]),
  },
  // "today", "this afternoon", "tonight", "आज (सुबह)", "aaj"
  {
    pattern: new RegExp(`${W}(today|this ${PART}|tonight|आज|aaj)(?:\\s+${PART})?${E}`, 'iu'),
    window: (m, now) => {
      const part = m[2] ?? m[3] ?? (/tonight/i.test(m[1]!) ? 'night' : undefined);
      return narrow(dayWindow(startOfDay(now)), part);
    },
  },
  // Hindsight's fuzzy spans.
  {
    pattern: new RegExp(`${W}(a )?couple (of )?days ago${E}`, 'iu'),
    window: (_, now) => [addDays(startOfDay(now), -3), addDays(startOfDay(now), 0)],
  },
  {
    pattern: new RegExp(`${W}(a )?few days ago${E}`, 'iu'),
    window: (_, now) => [addDays(startOfDay(now), -5), addDays(startOfDay(now), -1)],
  },
  {
    pattern: new RegExp(`${W}(a )?couple (of )?weeks ago${E}`, 'iu'),
    window: (_, now) => [addDays(startOfDay(now), -21), addDays(startOfDay(now), -6)],
  },
  {
    pattern: new RegExp(`${W}(a )?few weeks ago${E}`, 'iu'),
    window: (_, now) => [addDays(startOfDay(now), -35), addDays(startOfDay(now), -13)],
  },
  {
    pattern: new RegExp(`${W}(a )?couple (of )?months ago${E}`, 'iu'),
    window: (_, now) => [addDays(startOfDay(now), -90), addDays(startOfDay(now), -29)],
  },
  {
    pattern: new RegExp(`${W}(a )?few months ago${E}`, 'iu'),
    window: (_, now) => [addDays(startOfDay(now), -150), addDays(startOfDay(now), -59)],
  },
  // "3 days ago", "two weeks ago", "5 दिन पहले", "2 hafte pehle"
  {
    pattern: new RegExp(
      `${W}(\\d+|one|a|an|two|three|four|five|six|seven|eight|nine|ten|एक|दो|तीन|चार|पांच|पाँच|छह|सात|आठ|नौ|दस)\\s+` +
        `(days?|weeks?|months?|years?|दिन|हफ्ते|हफ़्ते|हफ्तों|महीने|महीनों|साल|din|hafte|mahine|saal)\\s+` +
        `(ago|पहले|pehle|pahle)${E}`,
      'iu'
    ),
    window: (m, now) => {
      const n = quantity(m[1]!);
      if (n === null) return null;
      const unit = m[2]!.toLowerCase();
      const today = startOfDay(now);
      if (/^(day|दिन|din)/u.test(unit)) return dayWindow(addDays(today, -n));
      if (/^(week|हफ|hafte)/u.test(unit)) {
        const week = startOfWeek(addDays(today, -7 * n));
        return [week, addDays(week, 7)];
      }
      if (/^(month|मही|mahine)/u.test(unit)) {
        const d = new Date(today);
        return monthWindow(d.getFullYear(), d.getMonth() - n);
      }
      const year = new Date(today).getFullYear() - n;
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    },
  },
  // "last weekend": the most recent Saturday–Sunday that has ended.
  {
    pattern: new RegExp(`${W}(last weekend|पिछले (वीकेंड|सप्ताहांत))${E}`, 'iu'),
    window: (_, now) => {
      const monday = startOfWeek(now);
      const weekend = addDays(monday, -2);
      return [weekend, monday];
    },
  },
  // "last week" / पिछले हफ्ते / pichle hafte: the previous Monday–Sunday.
  {
    pattern: new RegExp(`${W}(last week|previous week|पिछले (हफ्ते|हफ़्ते|सप्ताह)|pichle (hafte|hafta))${E}`, 'iu'),
    window: (_, now) => {
      const monday = startOfWeek(now);
      return [addDays(monday, -7), monday];
    },
  },
  {
    pattern: new RegExp(`${W}(this week|इस (हफ्ते|हफ़्ते|सप्ताह)|is hafte)${E}`, 'iu'),
    window: (_, now) => [startOfWeek(now), addDays(startOfDay(now), 1)],
  },
  {
    pattern: new RegExp(`${W}(last month|previous month|पिछले महीने|pichle mahine)${E}`, 'iu'),
    window: (_, now) => {
      const d = new Date(now);
      return monthWindow(d.getFullYear(), d.getMonth() - 1);
    },
  },
  {
    pattern: new RegExp(`${W}(this month|इस महीने|is mahine)${E}`, 'iu'),
    window: (_, now) => {
      const d = new Date(now);
      return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), addDays(startOfDay(now), 1)];
    },
  },
  {
    pattern: new RegExp(`${W}(last year|previous year|पिछले साल|pichle saal)${E}`, 'iu'),
    window: (_, now) => {
      const year = new Date(now).getFullYear() - 1;
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    },
  },
  // "last Tuesday (afternoon)", "on Monday", "पिछले सोमवार": the most recent such day before today.
  // Short forms ("sat", "wed", "sun") count only after "last"/"on": alone they are ordinary words.
  {
    pattern: new RegExp(
      `${W}(?:(?:last |on |पिछले |pichle )(${Object.keys(WEEKDAYS).join('|')})|(${FULL_WEEKDAYS}))(?:\\s+${PART})?${E}`,
      'iu'
    ),
    window: (m, now) => {
      const target = WEEKDAYS[(m[1] ?? m[2])!.toLowerCase()];
      if (target === undefined) return null;
      const today = startOfDay(now);
      const back = ((new Date(today).getDay() - target + 7) % 7) || 7;
      return narrow(dayWindow(addDays(today, -back)), m[3]);
    },
  },
  // "12 Oct (2026)", "October 12", "12 अक्टूबर"
  {
    pattern: new RegExp(
      `${W}(?:(\\d{1,2})(?:st|nd|rd|th)?\\s+(${Object.keys(MONTHS).join('|')})|(${Object.keys(MONTHS).join('|')})\\s+(\\d{1,2})(?:st|nd|rd|th)?)(?:,?\\s+(\\d{4}))?${E}`,
      'iu'
    ),
    window: (m, now) => {
      const month = MONTHS[(m[2] ?? m[3])!.toLowerCase()];
      const day = Number(m[1] ?? m[4]);
      if (month === undefined || day < 1 || day > 31) return null;
      const nowDate = new Date(now);
      let year = m[5] ? Number(m[5]) : nowDate.getFullYear();
      if (!m[5] && new Date(year, month, day).getTime() > now) year -= 1;
      return dayWindow(new Date(year, month, day).getTime());
    },
  },
  // "October 2026", "in March", "अक्टूबर में": the whole month (the most recent one when no year).
  // A month name alone ("May", "Jan") is often a word or a name, so it needs "in"/"during", a year
  // or "में".
  {
    pattern: new RegExp(
      `${W}(in |during )?(${Object.keys(MONTHS).join('|')})(?:\\s+(\\d{4}))?(\\s+में)?${E}`,
      'iu'
    ),
    window: (m, now) => {
      if (!m[1] && !m[3] && !m[4]) return null;
      const month = MONTHS[m[2]!.toLowerCase()];
      if (month === undefined) return null;
      const nowDate = new Date(now);
      let year = m[3] ? Number(m[3]) : nowDate.getFullYear();
      if (!m[3] && month > nowDate.getMonth()) year -= 1;
      return monthWindow(year, month);
    },
  },
  // ISO date.
  {
    pattern: new RegExp(`${W}(\\d{4})-(\\d{2})-(\\d{2})${E}`, 'u'),
    window: (m) => dayWindow(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime()),
  },
  // "in 2025", "during 2024" (Hindsight: only within a plausible range).
  {
    pattern: new RegExp(`${W}(?:in|during|throughout|year)\\s+(\\d{4})${E}`, 'iu'),
    window: (m, now) => {
      const year = Number(m[1]);
      const current = new Date(now).getFullYear();
      if (year < current - 120 || year > current + 20) return null;
      return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
    },
  },
];

/** The time a question names, or null. The first rule that matches wins (most specific first). */
export function parseTimeWindow(question: string, now: number = Date.now()): TimeWindow | null {
  const text = question.normalize('NFC');
  for (const rule of RULES) {
    const match = text.match(rule.pattern);
    if (!match) continue;
    const window = rule.window(match, now);
    if (!window || !(window[1] > window[0])) continue;
    return { start: window[0], end: window[1], phrase: match[0].trim() };
  }
  return null;
}

/** The question with its time phrase removed, for matching the words that remain. */
export function withoutTimePhrase(question: string, window: TimeWindow | null): string {
  if (!window) return question;
  return question.normalize('NFC').replace(window.phrase, ' ').replace(/\s+/g, ' ').trim();
}

/** "Thursday, 15 October 2026" for a timestamp, in the machine's local time. */
export function formatDay(ms: number, locale = 'en-GB'): string {
  return new Date(ms).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/** "2026-10-12 Mon 14:05" for an item, so dates in context are absolute and sortable. */
export function formatItemTime(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number): string => String(n).padStart(2, '0');
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'short' });
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${weekday} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * The line every system prompt ends with, so "today" in old material is never read as now. Date
 * only, no clock time: it changes once a day, so the model server's cached prompt prefix survives
 * every turn of that day (the time of day is one get_datetime call away).
 */
export function timeAnchor(now: number = Date.now(), timeZone?: string): string {
  const zone = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `Current date: ${formatDay(now)} (${zone}). Dates in earlier messages and retrieved items are when they were written, not today.`;
}

/** The rule write-side prompts carry so relative dates are stored as dates (Hindsight retain). */
export function resolveDatesRule(eventMs: number): string {
  return (
    `This material is from ${formatDay(eventMs)} ${new Date(eventMs).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. ` +
    'Resolve every relative date ("today", "tomorrow", "next Friday", "kal") against that date, not today, ' +
    'and write the resulting date itself (e.g. "Fri 17 Oct 2026").'
  );
}

export { DAY as DAY_MS };

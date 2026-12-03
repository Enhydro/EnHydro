/**
 * How a chat list groups conversations by when they were last active: Today, Yesterday, This week,
 * Older (desktop's chat list and mobile's Chats tab). Days are local calendar days, so a chat from
 * 11pm is "Yesterday" just after midnight. Groups keep the order the items were given; empty groups
 * are left out.
 */
export type RecencyLabel = 'Today' | 'Yesterday' | 'This week' | 'Older';

export interface RecencyGroup<T> {
  label: RecencyLabel;
  items: T[];
}

function startOfLocalDay(time: number): number {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

function shiftLocalDays(dayStart: number, days: number): number {
  const day = new Date(dayStart);
  day.setDate(day.getDate() + days);
  return day.getTime();
}

export function groupByRecency<T>(
  items: readonly T[],
  activeAt: (item: T) => number,
  now: number = Date.now(),
): RecencyGroup<T>[] {
  const today = startOfLocalDay(now);
  const yesterday = shiftLocalDays(today, -1);
  const thisWeek = shiftLocalDays(today, -6);
  const groups: RecencyGroup<T>[] = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'This week', items: [] },
    { label: 'Older', items: [] },
  ];
  for (const item of items) {
    const at = activeAt(item);
    const group = at >= today ? 0 : at >= yesterday ? 1 : at >= thisWeek ? 2 : 3;
    groups[group].items.push(item);
  }
  return groups.filter(group => group.items.length > 0);
}

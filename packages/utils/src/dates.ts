import type { CompletionWithId } from '@efrat/types';

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

export function getWeekRange(date: Date = new Date()): { start: string; end: string } {
  const d = new Date(date);
  const day = d.getDay();
  const diffToSunday = day;
  const start = new Date(d);
  start.setDate(d.getDate() - diffToSunday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: toDateString(start), end: toDateString(end) };
}

export function getMonthRange(date: Date = new Date()): { start: string; end: string } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return { start: toDateString(start), end: toDateString(end) };
}

export function getLast7Days(): string[] {
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(toDateString(d));
  }
  return dates;
}

export function getLast30Days(): string[] {
  const dates: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(toDateString(d));
  }
  return dates;
}

export function calculateStreak(completions: CompletionWithId[]): number {
  if (completions.length === 0) return 0;

  const completedDates = new Set(completions.map((c) => c.date));
  let streak = 0;
  const today = toDateString(new Date());
  const d = new Date();

  // Check if today or yesterday has a completion (streak is still alive)
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toDateString(yesterday);

  if (!completedDates.has(today) && !completedDates.has(yesterdayStr)) {
    return 0;
  }

  // Count consecutive days going backwards from today
  let current = new Date();
  while (true) {
    const dateStr = toDateString(current);
    if (completedDates.has(dateStr)) {
      streak++;
      current.setDate(current.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function formatDisplayDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fromFirestoreTimestamp(ts: Date | { seconds: number; nanoseconds: number }): Date {
  if (ts instanceof Date) return ts;
  return new Date(ts.seconds * 1000);
}

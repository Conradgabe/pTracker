import { format, startOfDay, subDays, parseISO, isValid } from "date-fns";

export function todayISO() {
  return format(startOfDay(new Date()), "yyyy-MM-dd");
}

export function last7DaysISO(): string[] {
  const today = startOfDay(new Date());
  return Array.from({ length: 7 }, (_, i) =>
    format(subDays(today, 6 - i), "yyyy-MM-dd")
  );
}

export function parseDate(s: string): Date | null {
  const d = parseISO(s);
  return isValid(d) ? d : null;
}

export function shortDate(iso: string) {
  return format(parseISO(iso), "EEE d");
}

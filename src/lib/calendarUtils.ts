import { toLocalDateIso } from "./utils";

export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

export function getMondayWeekDays(anchor: Date): Date[] {
  const d = new Date(anchor);
  d.setHours(0, 0, 0, 0);
  const dayOfWeek = (d.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  const monday = new Date(d);
  monday.setDate(d.getDate() - dayOfWeek);

  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });
}

export interface MonthCell {
  date: Date;
  iso: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
}

export function getMonthGrid42(
  anchor: Date,
  todayIso: string,
  selectedIso: string
): MonthCell[] {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstDayOfMonth = new Date(year, month, 1);
  const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7;
  const startDate = new Date(year, month, 1 - dayOfWeek);

  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(startDate);
    cellDate.setDate(startDate.getDate() + i);
    const iso = toLocalDateIso(cellDate);
    cells.push({
      date: cellDate,
      iso,
      isCurrentMonth: cellDate.getMonth() === month,
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
    });
  }
  return cells;
}

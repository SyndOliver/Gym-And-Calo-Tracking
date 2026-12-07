const vietnamDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function nutritionDayKey(date: Date) {
  return vietnamDate.format(date);
}

export function nutritionDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const start = new Date(day + "T00:00:00+07:00");
  if (!Number.isFinite(start.getTime()) || nutritionDayKey(start) !== day) return null;
  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000),
    noon: new Date(start.getTime() + 12 * 60 * 60 * 1000),
  };
}

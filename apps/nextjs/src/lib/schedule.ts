// Helpers for describing a channel's ritual schedule.
// Days use the scheduler's convention: 0 = Monday … 6 = Sunday.

const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function formatTimeOfDay(seconds: number) {
  const h = Math.floor(seconds / 3600) % 24;
  const m = Math.floor((seconds % 3600) / 60);
  const suffix = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${suffix}`;
}

export function formatDays(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 7) return "Every day";
  if (sorted.join() === "0,1,2,3,4") return "Weekdays";
  return sorted.map((d) => DAY_SHORT[d]).join(", ");
}

export function timezoneCity(tz: string) {
  return tz.split("/").pop()?.replace(/_/g, " ") ?? tz;
}

/** "Today, 10:00 AM" / "Tomorrow, …" / "Thu, …" — relative to now in `timezone`. */
export function nextPostLabel(
  schedule: { daysOfWeek: number[]; timeOfDay: number; timezone: string },
  now = new Date()
) {
  if (schedule.daysOfWeek.length === 0) return null;
  let local: Date;
  try {
    local = new Date(now.toLocaleString("en-US", { timeZone: schedule.timezone }));
  } catch {
    local = now;
  }
  const today = (local.getDay() + 6) % 7;
  const secondsNow =
    local.getHours() * 3600 + local.getMinutes() * 60 + local.getSeconds();
  const time = formatTimeOfDay(schedule.timeOfDay);

  for (let offset = 0; offset < 8; offset++) {
    const day = (today + offset) % 7;
    if (!schedule.daysOfWeek.includes(day)) continue;
    if (offset === 0 && secondsNow > schedule.timeOfDay) continue;
    if (offset === 0) return `Today, ${time}`;
    if (offset === 1) return `Tomorrow, ${time}`;
    return `${DAY_SHORT[day]}, ${time}`;
  }
  return null;
}

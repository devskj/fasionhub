import type {
  DayKey,
  StudioLiveStatus,
  StudioLocation,
  WeeklyHoursMap,
} from "./types";

export const DAY_KEYS: DayKey[] = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
];

export const DAY_LABELS: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export const DAY_SHORT_LABELS: Record<DayKey, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const WEEKDAY_MAP: Record<string, DayKey> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

function parseMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number.parseInt(hStr ?? "0", 10);
  const m = Number.parseInt(mStr ?? "0", 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function isValidIanaTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getZonedParts(
  date: Date,
  timezone: string
): {
  dayKey: DayKey;
  hour: number;
  minute: number;
  localTime: string;
  timezoneAbbr: string;
} {
  const safeTz = isValidIanaTimezone(timezone) ? timezone : "UTC";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  }).formatToParts(date);

  const weekdayRaw = parts.find(p => p.type === "weekday")?.value ?? "Mon";
  const hourRaw = parts.find(p => p.type === "hour")?.value ?? "00";
  const minuteRaw = parts.find(p => p.type === "minute")?.value ?? "00";
  const tzName = parts.find(p => p.type === "timeZoneName")?.value ?? safeTz;

  const hour = Number.parseInt(hourRaw, 10) % 24;
  const minute = Number.parseInt(minuteRaw, 10) % 60;
  const dayKey = WEEKDAY_MAP[weekdayRaw] ?? "mon";
  const localTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;

  return {
    dayKey,
    hour,
    minute,
    localTime,
    timezoneAbbr: tzName,
  };
}

function findNextOpenLabel(
  weeklyHours: WeeklyHoursMap,
  currentDayKey: DayKey,
  currentMinutes: number
): string {
  const startIdx = DAY_KEYS.indexOf(currentDayKey);
  const today = weeklyHours[currentDayKey];
  if (today && !today.closed && currentMinutes < parseMinutes(today.open)) {
    return `Opens today at ${today.open}`;
  }
  for (let offset = 1; offset <= 7; offset++) {
    const nextDay = DAY_KEYS[(startIdx + offset) % 7];
    const schedule = weeklyHours[nextDay];
    if (schedule && !schedule.closed) {
      const prefix = offset === 1 ? "tomorrow" : DAY_SHORT_LABELS[nextDay];
      return `Opens ${prefix} at ${schedule.open}`;
    }
  }
  return "Hours by appointment";
}

/**
 * Deterministic IANA timezone studio status computation.
 * Accepts an explicit `now` Date so SSR, client hydration, and Vitest unit tests are reproducible.
 */
export function computeStudioLiveStatus(
  studio: Pick<StudioLocation, "timezone" | "weeklyHours" | "statusOverride" | "overrideNote">,
  now: Date = new Date()
): StudioLiveStatus {
  const { dayKey, hour, minute, localTime, timezoneAbbr } = getZonedParts(
    now,
    studio.timezone
  );
  const currentMinutes = hour * 60 + minute;
  const todaySchedule = studio.weeklyHours[dayKey];
  const todayHoursLabel =
    !todaySchedule || todaySchedule.closed
      ? "Closed today"
      : `${todaySchedule.open} – ${todaySchedule.close}`;

  if (studio.statusOverride === "force_open") {
    return {
      isOpen: true,
      statusLabel: "Open Now",
      localTime,
      timezoneAbbr,
      dayKey,
      todayHoursLabel,
      nextChangeLabel: studio.overrideNote || "Extended studio hours active",
      isOverridden: true,
    };
  }

  if (studio.statusOverride === "force_closed") {
    return {
      isOpen: false,
      statusLabel: "Closed",
      localTime,
      timezoneAbbr,
      dayKey,
      todayHoursLabel,
      nextChangeLabel: studio.overrideNote || "Temporarily closed",
      isOverridden: true,
    };
  }

  const openMin = todaySchedule ? parseMinutes(todaySchedule.open) : 0;
  const closeMin = todaySchedule ? parseMinutes(todaySchedule.close) : 0;
  const isOpen =
    Boolean(todaySchedule) &&
    !todaySchedule.closed &&
    currentMinutes >= openMin &&
    currentMinutes < closeMin;

  return {
    isOpen,
    statusLabel: isOpen ? "Open Now" : "Closed",
    localTime,
    timezoneAbbr,
    dayKey,
    todayHoursLabel,
    nextChangeLabel: isOpen
      ? `Closes at ${todaySchedule.close}`
      : findNextOpenLabel(studio.weeklyHours, dayKey, currentMinutes),
    isOverridden: false,
  };
}

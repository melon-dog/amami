const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const minutesToMilliseconds = (minutes: number) => minutes * MINUTE;
export const hoursToMilliseconds = (hours: number) => hours * HOUR;

export const addSeconds = (date: Date, seconds: number) =>
  new Date(date.getTime() + seconds * SECOND);
export const addMinutes = (date: Date, minutes: number) =>
  new Date(date.getTime() + minutes * MINUTE);
export const addHours = (date: Date, hours: number) => new Date(date.getTime() + hours * HOUR);
export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY);

export const fromUnixTime = (seconds: number) => new Date(seconds * SECOND);

export const differenceInSeconds = (left: Date, right: Date) =>
  Math.trunc((left.getTime() - right.getTime()) / SECOND);

export const differenceInMinutes = (left: Date, right: Date) =>
  Math.trunc((left.getTime() - right.getTime()) / MINUTE);

export const differenceInDays = (left: Date, right: Date) =>
  Math.trunc((left.getTime() - right.getTime()) / DAY);

const plural = (value: number, unit: string) =>
  `${value} ${unit}${Math.abs(value) === 1 ? "" : "s"} ago`;

export const formatDistance = (
  date: Date,
  baseDate: Date,
  _options?: { addSuffix?: boolean }
): string => {
  const seconds = Math.abs(differenceInSeconds(baseDate, date));
  const minutes = Math.abs(differenceInMinutes(baseDate, date));
  const hours = Math.abs(Math.trunc((baseDate.getTime() - date.getTime()) / HOUR));
  const days = Math.abs(differenceInDays(baseDate, date));

  if (seconds < 60) {
    return "1 minute ago";
  }
  if (minutes < 45) {
    return plural(minutes, "minute");
  }
  if (minutes < 90) {
    return "about 1 hour ago";
  }
  if (hours < 24) {
    return `about ${plural(hours, "hour").replace(" ago", "")} ago`;
  }
  if (days < 2) {
    return plural(days, "day");
  }

  return format(date, "dd MMM yyyy");
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const formatDateTime = (date: Date): string =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(date);

export const format = (date: Date, pattern: string): string => {
  if (pattern === "dd MMM yyyy") {
    return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  return new Intl.DateTimeFormat("en-GB").format(date);
};

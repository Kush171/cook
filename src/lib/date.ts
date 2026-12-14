export const todayISO = () => new Date().toISOString().slice(0, 10);

export const isISODate = (value: string | null | undefined): value is string =>
  Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));

const toDate = (iso: string) => new Date(`${iso}T12:00:00`);

export const shiftISODate = (iso: string, days: number) => {
  const date = toDate(iso);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export const formatDateLong = (iso: string) => {
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(toDate(iso));
  } catch {
    return iso;
  }
};

export const formatDateShort = (iso: string) => {
  try {
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(toDate(iso));
  } catch {
    return iso;
  }
};

export const weekdayShort = (iso: string) => {
  try {
    return new Intl.DateTimeFormat("ru-RU", { weekday: "short" }).format(toDate(iso));
  } catch {
    return iso;
  }
};

export const relativeDayLabel = (iso: string) => {
  const today = todayISO();
  if (iso === today) return "Сегодня";
  if (iso === shiftISODate(today, -1)) return "Вчера";
  if (iso === shiftISODate(today, 1)) return "Завтра";
  return formatDateLong(iso);
};

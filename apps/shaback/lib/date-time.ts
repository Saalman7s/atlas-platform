export const pad2 = (value: number) => String(value).padStart(2, '0');

export const formatDateToYmd = (date: Date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

export const formatTimeToHm = (date: Date) =>
  `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;

export const combineDateAndTimeToIso = (datePart: string, timePart: string) => {
  if (!datePart || !timePart) return undefined;

  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute)
  ) {
    return undefined;
  }

  const localDate = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (Number.isNaN(localDate.getTime())) return undefined;
  return localDate.toISOString();
};

export const splitIsoToLocalDateTime = (value?: string | null) => {
  if (!value) return { date: '', time: '' };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: '', time: '' };
  return {
    date: formatDateToYmd(parsed),
    time: formatTimeToHm(parsed),
  };
};

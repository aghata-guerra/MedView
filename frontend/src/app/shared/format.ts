/* Small date helpers. The API sends dates without time zone, so they are read as local time. */

/** "1958-03-14" -> age in full years today. */
export function ageFrom(birthDate: string): number {
  const [year, month, day] = birthDate.split('-').map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const hadBirthday =
    today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  if (!hadBirthday) age--;
  return age;
}

/** "1958-03-14" -> "14/03/1958" */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/** "2026-11-28T14:05:00" -> "28/11/2026 14:05" */
export function formatDateTime(localDateTime: string): string {
  const date = new Date(localDateTime);
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Today as "yyyy-MM-dd" (used as the max of the birth date input). */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

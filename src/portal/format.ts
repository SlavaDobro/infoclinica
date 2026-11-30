export const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const parseIso = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
export const today = () => iso(new Date());

/** «1 декабря 2026» */
export const longDate = (day: string) => parseIso(day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
/** «1 декабря» */
export const dayMonth = (day: string) => parseIso(day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
/** «вт» */
export const weekday = (day: string) => parseIso(day).toLocaleDateString('ru-RU', { weekday: 'short' });
/** «01.12.2026» */
export const dotted = (day: string) => day.split('-').reverse().join('.');

export const rub = (value: number | null | undefined) => (value == null ? '' : `${new Intl.NumberFormat('ru-RU').format(value)} ₽`);

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  return b === 1 ? one : many;
}

/** +7 (900) 123-45-67 по мере ввода */
export function phoneMask(value: string) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('8')) digits = '7' + digits.slice(1);
  if (digits && !digits.startsWith('7')) digits = '7' + digits;
  digits = digits.slice(0, 11);
  if (!digits) return '';
  const p = digits.slice(1);
  let out = '+7';
  if (p) out += ` (${p.slice(0, 3)}`;
  if (p.length >= 3) out += ')';
  if (p.length > 3) out += ` ${p.slice(3, 6)}`;
  if (p.length > 6) out += `-${p.slice(6, 8)}`;
  if (p.length > 8) out += `-${p.slice(8, 10)}`;
  return out;
}
export const phoneOk = (value: string) => value.replace(/\D/g, '').length === 11;
export const emailOk = (value: string) => /^\S+@\S+\.\S{2,}$/.test(value);

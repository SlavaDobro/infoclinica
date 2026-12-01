/** Открытые данные портала: снимок demo.infoclinica.ru (обновляется scripts/snapshot.mjs) */
import departmentsJson from './data/departments.json';
import doctorsJson from './data/doctors.json';
import faqJson from './data/faq.json';
import filialsJson from './data/filials.json';
import offersJson from './data/offers.json';
import pricesJson from './data/prices.json';
import { url } from '../lib/url';
import { addDays, iso, parseIso } from './format';

export interface Filial {
  key: string;
  id: number;
  cashId: number | null;
  name: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  lat: number | null;
  lon: number | null;
  media: string | null;
  about: string;
}
export interface Department {
  id: number;
  name: string;
  group: string;
  media: string | null;
  doctors: number;
  online: boolean;
  note: string;
  badge: string;
  closed: boolean;
}
export interface Place {
  department: number;
  departmentName: string;
  filial: string;
  price: number | null;
  service: string;
  badge: string;
  note: string;
}
export interface Doctor {
  dcode: number;
  name: string;
  media: string | null;
  about: string;
  online: boolean;
  rating: number | null;
  marks: number;
  places: Place[];
}
export interface Service {
  id: number;
  code: string;
  name: string;
  price: number | null;
}
export interface PriceGroup {
  id: number;
  name: string;
  media: string | null;
  services: Service[];
}
export interface Offer {
  id: number;
  title: string;
  text: string;
  about: string;
  price: number | null;
  department: string;
  media: string | null;
}

/** Опечатки демо-базы и знаки, из-за которых строка не переносится */
const tidy = (text: string) =>
  text
    .replace('Телемедец', 'Телемедиц')
    .replace('Биохимеческ', 'Биохимическ')
    .replace('тепапевра', 'терапевта')
    .replace('подрезделения', 'подразделения')
    .replace(/\s*\\\s*/g, ' / ')
    .replace(/(\S)\+(\S)/g, '$1 + $2')
    .replace(/ {2,}/g, ' ');

export const filials = (filialsJson as Filial[]).map((item) => ({ ...item, address: tidy(item.address) }));
export const departments = departmentsJson as Department[];
/** В демо-базе к врачу бывает привязана случайная услуга. Оставляем только приёмы и консультации */
const visit = /при[её]м|консультац|осмотр/i;
export const doctors = (doctorsJson as Doctor[]).map((doctor) => ({
  ...doctor,
  places: doctor.places.map((place) => (visit.test(place.service) ? { ...place, service: tidy(place.service) } : { ...place, service: '', price: null })),
}));
/** Строку для проверки вёрстки («АаБбВв…») не показываем */
export const prices = (pricesJson as PriceGroup[])
  .map((group) => ({
    ...group,
    services: group.services.map((service) => ({ ...service, name: tidy(service.name) })).filter((service) => !/[^\s/-]{32,}/.test(service.name)),
  }))
  .filter((group) => group.services.length);
export const offers = offersJson as Offer[];
export const faq = faqJson as { title: string; items: { q: string; a: string }[] }[];

export const media = (id: string | null) => (id ? url(`/media/${id}.webp`) : '');
export const filialOf = (key: string) => filials.find((item) => item.key === key);
export const departmentOf = (id: number) => departments.find((item) => item.id === id);
export const doctorOf = (dcode: number) => doctors.find((item) => item.dcode === dcode);

/** «Иванов Иван Иванович» -> «Иван Иванович» для обращений, инициалы для аватара */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();

export const isClosed = (place: Place) => Boolean(departmentOf(place.department)?.closed);

/** Кто принимает: фильтры мастера записи */
export function findDoctors(filter: { filial?: string; department?: number; online?: boolean; text?: string }) {
  const text = filter.text?.trim().toLowerCase();
  return doctors
    .map((doctor) => ({
      doctor,
      places: doctor.places.filter(
        (place) => (!filter.filial || place.filial === filter.filial) && (!filter.department || place.department === filter.department),
      ),
    }))
    .filter(
      ({ doctor, places }) =>
        places.length > 0 &&
        (!filter.online || doctor.online) &&
        (!text || doctor.name.toLowerCase().includes(text) || places.some((place) => place.departmentName.toLowerCase().includes(text))),
    );
}

// ---------- свободное время ----------

export interface Slot {
  time: string;
  free: boolean;
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/**
 * Тестовая сетка приёма. Одинакова при каждом открытии, чтобы её можно было проверять.
 * В боевом режиме на её месте ответ /api/reservation/intervals.
 */
export function daySlots(dcode: number, filial: string, day: string, taken: (time: string) => boolean = () => false): Slot[] {
  const date = parseIso(day);
  const weekday = (date.getDay() + 6) % 7;
  const seed = hash(`${dcode}:${filial}`);
  const daysOff = [6, seed % 6];
  if (daysOff.includes(weekday)) return [];
  const evening = (seed >> 3) % 2 === 1 ? weekday % 2 === 0 : weekday % 2 === 1;
  const from = evening ? 13 * 60 : 8 * 60;
  const to = evening ? 20 * 60 : 14 * 60 + 30;
  const now = new Date();
  const today = iso(now) === day;
  const out: Slot[] = [];
  for (let t = from; t < to; t += 30) {
    const time = `${clock(t)}-${clock(t + 30)}`;
    if (today && t <= now.getHours() * 60 + now.getMinutes() + 30) continue;
    const busy = hash(`${dcode}:${filial}:${day}:${t}`) % 100 < 38;
    out.push({ time, free: !busy && !taken(time) });
  }
  return out;
}

export function nearestDay(dcode: number, filial: string, limit = 21): string | null {
  for (let i = 0; i < limit; i++) {
    const day = iso(addDays(new Date(), i));
    if (daySlots(dcode, filial, day).some((slot) => slot.free)) return day;
  }
  return null;
}

export type PartOfDay = 'any' | 'morning' | 'day' | 'evening';
export function inPart(time: string, part: PartOfDay) {
  const hour = Number(time.slice(0, 2));
  if (part === 'morning') return hour < 12;
  if (part === 'day') return hour >= 12 && hour < 17;
  if (part === 'evening') return hour >= 17;
  return true;
}

/** Единый поиск по врачам, клиникам, отделениям и услугам */
export function search(query: string) {
  const text = query.trim().toLowerCase();
  if (text.length < 2) return [];
  const has = (value: string) => value.toLowerCase().includes(text);
  return [
    ...doctors.filter((d) => has(d.name)).map((d) => ({ kind: 'Врач', title: d.name, note: d.places[0]?.departmentName ?? '', href: url(`/specialists/${d.dcode}/`) })),
    ...departments.filter((d) => has(d.name)).map((d) => ({ kind: 'Отделение', title: d.name, note: 'Специалисты отделения', href: url(`/specialists/?department=${d.id}`) })),
    ...filials.filter((f) => has(f.name) || has(f.address)).map((f) => ({ kind: 'Клиника', title: f.name, note: f.address, href: url(`/clinics/${f.key}/`) })),
    ...prices.flatMap((group) =>
      group.services.filter((s) => has(s.name)).map((s) => ({ kind: 'Услуга', title: s.name, note: group.name, href: url(`/prices/?q=${encodeURIComponent(s.name)}`) })),
    ),
  ].slice(0, 12);
}

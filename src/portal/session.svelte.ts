/**
 * Тестовая сессия. Вход ненастоящий: пароль нигде не проверяется, не отправляется и не хранится.
 * Данные кабинета лежат в localStorage этого браузера. При подключении к серверу
 * этот файл заменяется вызовами API, экраны менять не нужно.
 */
import { today } from './format';
import { seed, type Appointment, type Data, type Patient } from './seed';

const KEY = 'infoclinica-test-1';

interface Saved {
  role: 'guest' | 'patient' | 'employee';
  data: Data;
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    // хранилище закрыто или испорчено: начинаем с чистого
  }
  return { role: 'guest', data: seed() };
}

const state = $state<Saved>(load());
const ui = $state({ login: false, returnTo: '' });

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // приватное окно: живём до перезагрузки
  }
}

const id = () => Math.random().toString(36).slice(2, 10);

export const portal = {
  get role() {
    return state.role;
  },
  get data() {
    return state.data;
  },
  get patient(): Patient {
    return state.data.patients.find((item) => item.id === state.data.activeId) ?? state.data.patients[0];
  },
  get unread() {
    return state.data.notices.filter((item) => !item.read).length;
  },
  get unpaid() {
    return state.data.payments.filter((item) => !item.paid).length;
  },
  ui,
  id,

  openLogin(returnTo = '') {
    ui.returnTo = returnTo;
    ui.login = true;
  },
  login(role: 'patient' | 'employee') {
    state.role = role;
    // Запись, сделанная до входа, переезжает в кабинет
    if (role === 'patient') for (const item of state.data.appointments) if (item.patientId === 'guest') item.patientId = state.data.activeId;
    ui.login = false;
    save();
  },
  register(patient: Omit<Patient, 'id' | 'relation'>) {
    const fresh = seed();
    // Новый пациент начинает с пустого кабинета
    state.data = {
      ...fresh,
      patients: [{ ...patient, id: 'p1', relation: 'Вы' }],
      activeId: 'p1',
      appointments: [], homeCalls: [], history: [], payments: [], dispans: [], bonuses: [], referrals: [], prescriptions: [], benefits: [], vaccines: [], measures: [], favorites: [],
      notices: [{ id: id(), day: today(), title: 'Добро пожаловать', text: 'Запишитесь на первый приём и заполните анкету.', read: false }],
    };
    state.role = 'patient';
    save();
  },
  logout() {
    state.role = 'guest';
    save();
  },
  reset() {
    state.data = seed();
    save();
  },
  choose(patientId: string) {
    state.data.activeId = patientId;
    save();
  },
  /** Меняем данные и сразу сохраняем */
  change(fn: (data: Data) => void) {
    fn(state.data);
    save();
  },
  notify(title: string, text: string) {
    state.data.notices.unshift({ id: id(), day: today(), title, text, read: false });
  },
  book(appointment: Omit<Appointment, 'id' | 'status'>) {
    const record: Appointment = { ...appointment, id: id(), status: 'planned' };
    state.data.appointments.push(record);
    if (record.price) state.data.payments.unshift({ id: id(), day: today(), title: `${record.service || record.department}, ${record.doctor}`, amount: record.price, paid: false });
    this.notify('Вы записаны на приём', `${record.doctor}, ${record.day.split('-').reverse().join('.')} в ${record.time.slice(0, 5)}.`);
    save();
    return record;
  },
  taken(dcode: number, day: string, time: string) {
    return state.data.appointments.some((item) => item.dcode === dcode && item.day === day && item.time === time && item.status !== 'cancelled');
  },
  toggleFavorite(dcode: number) {
    const list = state.data.favorites;
    const at = list.indexOf(dcode);
    if (at >= 0) list.splice(at, 1);
    else list.push(dcode);
    save();
  },
};

export const fullName = (patient: Pick<Patient, 'last' | 'first' | 'middle'>) => [patient.last, patient.first, patient.middle].filter(Boolean).join(' ');

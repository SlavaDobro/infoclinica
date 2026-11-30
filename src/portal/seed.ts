/** Тестовый пациент. Все данные вымышлены, даты считаются от сегодняшнего дня. */
import { addDays, iso } from './format';

const shift = (days: number) => iso(addDays(new Date(), days));

export interface Patient {
  id: string;
  last: string;
  first: string;
  middle: string;
  gender: 'm' | 'f';
  birth: string;
  phone: string;
  email: string;
  relation: string;
  noCalls: boolean;
}
export interface Appointment {
  id: string;
  patientId: string;
  dcode: number;
  doctor: string;
  department: string;
  filial: string;
  day: string;
  time: string;
  online: boolean;
  service: string;
  price: number | null;
  status: 'planned' | 'confirmed' | 'done' | 'cancelled';
  rate?: number;
  comment?: string;
}
export interface Data {
  patients: Patient[];
  activeId: string;
  appointments: Appointment[];
  homeCalls: { id: string; day: string; part: string; address: string; reason: string; status: string }[];
  history: { id: string; day: string; title: string; doctor: string; department: string; kind: string; text: { title: string; body: string }[] }[];
  payments: { id: string; day: string; title: string; amount: number; paid: boolean; paidDay?: string }[];
  dispans: { id: string; title: string; doctor: string; since: string; next: string }[];
  bonuses: { id: string; day: string; title: string; amount: number }[];
  referrals: { id: string; day: string; title: string; from: string; department: number; until: string; done: boolean }[];
  prescriptions: { id: string; title: string; dose: string; from: string; until: string; doctor: string; done: boolean }[];
  benefits: { id: string; kind: string; title: string; number: string; from: string; until: string }[];
  surveys: { id: string; title: string; about: string; questions: { id: string; text: string; options: string[] }[]; answers: Record<string, string>; done: boolean }[];
  documents: { id: string; day: string; title: string; body: string; signed: boolean; signedDay?: string }[];
  plans: { id: string; title: string; company: string; number: string; from: string; until: string; clinics: string }[];
  notices: { id: string; day: string; title: string; text: string; read: boolean }[];
  vaccines: { id: string; title: string; day: string; next: string; drug: string }[];
  measures: { id: string; day: string; kind: string; value: string }[];
  favorites: number[];
  messages: { id: string; day: string; topic: string; text: string }[];
}

export function seed(): Data {
  return {
    activeId: 'p1',
    patients: [
      { id: 'p1', last: 'Смирнов', first: 'Константин', middle: 'Викторович', gender: 'm', birth: '1986-04-12', phone: '+7 (900) 000-00-01', email: 'test@example.com', relation: 'Вы', noCalls: false },
      { id: 'p2', last: 'Смирнова', first: 'Анна', middle: 'Константиновна', gender: 'f', birth: '2015-09-03', phone: '+7 (900) 000-00-01', email: 'test@example.com', relation: 'Дочь', noCalls: false },
    ],
    appointments: [
      { id: 'a1', patientId: 'p1', dcode: 10000002, doctor: 'Медицинский Иван Иванович', department: 'Терапия', filial: '1-0', day: shift(3), time: '09:30-10:00', online: false, service: 'Приём терапевта', price: 8000.5, status: 'planned' },
      { id: 'a2', patientId: 'p1', dcode: 10000002, doctor: 'Медицинский Иван Иванович', department: 'Терапия', filial: '1-0', day: shift(0), time: '23:00-23:30', online: true, service: 'Онлайн консультация', price: 1501, status: 'confirmed' },
      { id: 'a3', patientId: 'p2', dcode: 10000023, doctor: 'Ребячий Антон Андреевич', department: 'Педиатрия', filial: '1-0', day: shift(8), time: '11:00-11:30', online: false, service: 'Приём педиатра', price: null, status: 'planned' },
      { id: 'a4', patientId: 'p1', dcode: 10000017, doctor: 'Врач УЗИ', department: 'Узи', filial: '1-0', day: shift(-12), time: '10:00-10:30', online: false, service: 'УЗИ брюшной полости', price: 2400, status: 'done' },
      { id: 'a5', patientId: 'p1', dcode: 20000016, doctor: 'Широкий Семен Владимирович', department: 'Кардиология', filial: '2-0', day: shift(-40), time: '15:30-16:00', online: false, service: 'Приём кардиолога', price: 2000, status: 'done', rate: 9 },
    ],
    homeCalls: [{ id: 'h1', day: shift(-60), part: 'С 12 до 16', address: 'г. Москва, ул. Лечебная, д. 10, кв. 5', reason: 'Температура, кашель', status: 'Выполнен' }],
    history: [
      {
        id: 'm1', day: shift(-12), title: 'УЗИ органов брюшной полости', doctor: 'Врач УЗИ', department: 'Узи', kind: 'Исследование',
        text: [
          { title: 'Описание', body: 'Печень не увеличена, контуры ровные, структура однородная. Желчный пузырь обычной формы, просвет свободен. Поджелудочная железа не изменена. Селезёнка обычных размеров.' },
          { title: 'Заключение', body: 'Эхографических признаков изменений не выявлено. Тестовые данные, не медицинское заключение.' },
        ],
      },
      {
        id: 'm2', day: shift(-40), title: 'Приём кардиолога', doctor: 'Широкий Семен Владимирович', department: 'Кардиология', kind: 'Осмотр',
        text: [
          { title: 'Жалобы', body: 'На момент осмотра активных жалоб нет.' },
          { title: 'Осмотр', body: 'Общее состояние удовлетворительное. Пульс 72, ритмичный. Давление 125/80.' },
          { title: 'Рекомендации', body: 'Контроль давления утром и вечером, повторный приём через полгода. Тестовые данные.' },
        ],
      },
      { id: 'm3', day: shift(-95), title: 'Общий анализ крови', doctor: 'Лаборатория', department: 'Лаборатория', kind: 'Анализы', text: [{ title: 'Результат', body: 'Гемоглобин 148 г/л, лейкоциты 6,1, тромбоциты 240, СОЭ 6. Тестовые данные.' }] },
    ],
    payments: [
      { id: 'y1', day: shift(-1), title: 'Онлайн консультация терапевта', amount: 1501, paid: false },
      { id: 'y2', day: shift(-12), title: 'УЗИ брюшной полости', amount: 2400, paid: true, paidDay: shift(-12) },
      { id: 'y3', day: shift(-40), title: 'Приём кардиолога', amount: 2000, paid: true, paidDay: shift(-40) },
    ],
    dispans: [{ id: 'd1', title: 'Артериальная гипертензия', doctor: 'Широкий Семен Владимирович', since: shift(-400), next: shift(40) }],
    bonuses: [
      { id: 'b1', day: shift(-12), title: 'Начислено за УЗИ брюшной полости', amount: 120 },
      { id: 'b2', day: shift(-30), title: 'Списано при оплате', amount: -50 },
      { id: 'b3', day: shift(-40), title: 'Начислено за приём кардиолога', amount: 100 },
      { id: 'b4', day: shift(-200), title: 'Приветственные бонусы', amount: 300 },
    ],
    referrals: [
      { id: 'r1', day: shift(-40), title: 'УЗИ сердца', from: 'Широкий Семен Владимирович', department: 990000048, until: shift(50), done: false },
      { id: 'r2', day: shift(-60), title: 'Консультация терапевта', from: 'Узкий Семён Семёнович', department: 40001402, until: shift(-5), done: true },
    ],
    prescriptions: [
      { id: 'n1', title: 'Измерение давления', dose: 'Утром и вечером, записывать в самоконтроль', from: shift(-40), until: shift(50), doctor: 'Широкий Семен Владимирович', done: false },
      { id: 'n2', title: 'Прогулки', dose: 'Не менее 40 минут в день', from: shift(-40), until: shift(50), doctor: 'Широкий Семен Владимирович', done: false },
      { id: 'n3', title: 'Питьевой режим перед УЗИ', dose: 'По памятке', from: shift(-16), until: shift(-12), doctor: 'Врач УЗИ', done: true },
    ],
    benefits: [
      { id: 'e1', kind: 'Рецепт', title: 'Тестовый препарат 10 мг, 30 таблеток', number: '00-000001', from: shift(-40), until: shift(20) },
      { id: 'e2', kind: 'Льгота', title: 'Скидка постоянного пациента 5%', number: '00-000002', from: shift(-200), until: shift(165) },
    ],
    surveys: [
      {
        id: 's1', title: 'Анкета перед первым приёмом', about: 'Займёт около минуты. Врач увидит ответы на приёме.', answers: {}, done: false,
        questions: [
          { id: 'q1', text: 'Есть ли аллергия на лекарства?', options: ['Нет', 'Да', 'Не знаю'] },
          { id: 'q2', text: 'Есть ли хронические заболевания?', options: ['Нет', 'Да'] },
          { id: 'q3', text: 'Курите ли вы?', options: ['Нет', 'Иногда', 'Да'] },
        ],
      },
    ],
    documents: [
      { id: 'c1', day: shift(-2), title: 'Согласие на дистанционную консультацию', body: 'Я выражаю согласие на получение медицинских услуг дистанционно. Текст тестовый и не имеет юридической силы.', signed: false },
      { id: 'c2', day: shift(-40), title: 'Согласие на обработку персональных данных', body: 'Я выражаю согласие на обработку персональных данных. Текст тестовый и не имеет юридической силы.', signed: true, signedDay: shift(-40) },
    ],
    plans: [
      { id: 'k1', title: 'Наличный расчёт', company: 'Оплата в клинике', number: '', from: shift(-400), until: '', clinics: 'Все клиники' },
      { id: 'k2', title: 'ДМС, программа «Стандарт»', company: 'Тестовая страховая', number: 'ДМС-000001', from: shift(-200), until: shift(165), clinics: 'Азбука здоровья, Клиника №2' },
    ],
    notices: [
      { id: 'u1', day: shift(0), title: 'Сегодня онлайн консультация', text: 'Проверьте камеру и микрофон заранее.', read: false },
      { id: 'u2', day: shift(-1), title: 'Счёт к оплате', text: 'Онлайн консультация терапевта, 1 501 ₽.', read: false },
      { id: 'u3', day: shift(-12), title: 'Готово заключение', text: 'УЗИ органов брюшной полости. Откройте историю болезни.', read: true },
    ],
    vaccines: [
      { id: 'v1', title: 'Грипп', day: shift(-60), next: shift(305), drug: 'Тестовая вакцина' },
      { id: 'v2', title: 'Дифтерия и столбняк', day: shift(-1500), next: shift(2150), drug: 'Тестовая вакцина' },
    ],
    measures: [
      { id: 'i1', day: shift(-2), kind: 'Давление', value: '124/80' },
      { id: 'i2', day: shift(-1), kind: 'Давление', value: '126/82' },
      { id: 'i3', day: shift(-1), kind: 'Пульс', value: '71' },
    ],
    favorites: [10000002, 20000016],
    messages: [],
  };
}

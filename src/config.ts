/** Всё, что меняется при переносе на сайт клиники, собрано здесь и в .env */
const env = import.meta.env;

/** Что открыть в виджете. Пустые значения в адрес не попадают. */
export interface Target {
  filial?: string;
  cashid?: string;
  departments?: string;
  doctors?: string;
  onlineMode?: string;
  step?: string;
}

export const infoclinica = {
  host: (env.PUBLIC_IC_HOST || 'https://demo.infoclinica.ru').replace(/\/$/, ''),
  /** Обязателен для ссылки на врача: без филиала виджет не запрашивает расписание */
  filial: env.PUBLIC_IC_FILIAL || '1',
  cashid: env.PUBLIC_IC_CASHID || '',
  /** embed = виджет на странице, link = кнопки открывают расписание в ЛК */
  mode: env.PUBLIC_IC_MODE === 'link' ? 'link' : 'embed',
  /** Новый макет виджета (wr2), как в демо Инфоклиники */
  wr2: true,
};

const uziDepartment: string = env.PUBLIC_IC_UZI_DEPARTMENT || '990000048';
const doctorDepartment: string = env.PUBLIC_IC_DOCTOR_DEPARTMENT || uziDepartment;
const doctorId: string = env.PUBLIC_IC_DOCTOR_ID || '10000017';
const onlineDepartment: string = env.PUBLIC_IC_ONLINE_DEPARTMENT || '40001402';
const onlineDoctor: string = env.PUBLIC_IC_ONLINE_DOCTOR || '10000002';

/** Все id по умолчанию из демо-базы demo.infoclinica.ru */
export const targets = {
  /** Общее расписание: филиал и врача пациент выбирает сам */
  clinic: {} as Target,
  /** Отделение «Узи»: шаг 2, выбор врача. Шаг 3 без врача показывает пустую сетку */
  uzi: { departments: uziDepartment, step: '2' } as Target,
  /** «Врач УЗИ» */
  doctor: { departments: doctorDepartment, doctors: doctorId, step: '3' } as Target,
  /** Онлайн-консультация. Врач 20000016 из примера SDK в демо-базе больше не числится */
  online: { departments: onlineDepartment, doctors: onlineDoctor, onlineMode: '1', step: '4' } as Target,
};

export const clinic = {
  name: 'Инфоклиника',
  phone: '8 800 301-03-63',
  phoneHref: 'tel:88003010363',
  hours: 'Ежедневно с 8:00 до 20:00',
};

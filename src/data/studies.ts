import abdomen from '../assets/fans/abdomen.webp';
import breast from '../assets/fans/breast.webp';
import heart from '../assets/fans/heart.webp';
import kidneys from '../assets/fans/kidneys.webp';
import neck from '../assets/fans/neck.webp';
import pelvis from '../assets/fans/pelvis.webp';
import thyroid from '../assets/fans/thyroid.webp';

/** Тексты и цены условные: перед продом заменить на данные клиники */

export interface PrepStep {
  /** за сколько часов до приёма */
  hours: number;
  text: string;
}

export interface Study {
  id: string;
  name: string;
  /** снимок сектором на прозрачном фоне: цены и запасной вид без WebGL */
  thumb: string;
  alt: string;
  caption: string;
  /** геометрия сектора и подписи в координатах луча: u поперёк, v вглубь */
  fan: { angle: number; ratio: number; labels: [string, number, number][] };
  minutes: number;
  price: number;
  looks: string;
  prep: PrepStep[];
  prepNote: string;
  credit: { author: string; license: string; url: string };
}

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const studies: Study[] = [
  {
    id: 'abdomen',
    name: 'Брюшная полость',
    thumb: abdomen.src,
    alt: 'УЗ-снимок печени и желчного пузыря',
    caption: 'Печень и желчный пузырь',
    fan: { angle: 0.5829, ratio: 0.2764, labels: [['Желчный пузырь', 0.804, 0.349], ['Печень', 0.229, 0.492], ['Диафрагма', 0.25, 0.896]] },
    minutes: 25,
    price: 2400,
    looks: 'Печень, желчный пузырь, поджелудочную железу, селезёнку',
    prep: [
      { hours: 72, text: 'Уберите бобовые, свежие овощи, молоко и газировку' },
      { hours: 8, text: 'Поешьте в последний раз, дальше только вода' },
    ],
    prepNote: 'Воду без газа пить можно. Если принимаете лекарства по часам, спросите врача, как быть в день приёма.',
    credit: {
      author: 'Ptrump16',
      license: 'CC BY-SA 4.0',
      url: commons('Gallbladder_and_common_bile_duct_ultrasound.jpg'),
    },
  },
  {
    id: 'thyroid',
    name: 'Щитовидная железа',
    thumb: thyroid.src,
    alt: 'УЗ-снимок доли щитовидной железы',
    caption: 'Доля щитовидной железы, поперечный срез',
    fan: { angle: 0.36, ratio: 0.46, labels: [['Щитовидная железа', 0.571, 0.367], ['Сонная артерия', 0.216, 0.529], ['Трахея', 0.923, 0.615]] },
    minutes: 15,
    price: 1800,
    looks: 'Размеры долей, структуру, узлы, лимфоузлы шеи',
    prep: [],
    prepNote: 'Подготовка не нужна. Снимите украшения с шеи и наденьте одежду без высокого ворота.',
    credit: {
      author: 'Nevit Dilmen',
      license: 'CC BY-SA 3.0',
      url: commons('Thyroid_ultrasound_110317140714_1409400.jpg'),
    },
  },
  {
    id: 'kidneys',
    name: 'Почки и мочевой пузырь',
    thumb: kidneys.src,
    alt: 'УЗ-снимок правой почки',
    caption: 'Правая почка, продольный срез',
    fan: { angle: 0.5131, ratio: 0.2718, labels: [['Печень', 0.534, 0.24], ['Паренхима почки', 0.299, 0.521], ['Почечный синус', 0.623, 0.441]] },
    minutes: 20,
    price: 1900,
    looks: 'Размеры и структуру почек, камни, мочевой пузырь',
    prep: [{ hours: 1, text: 'Выпейте около литра воды без газа и не ходите в туалет' }],
    prepNote: 'Мочевой пузырь должен быть полным, иначе его стенки не видны.',
    credit: {
      author: 'Ptrump16',
      license: 'CC BY-SA 4.0',
      url: commons('Right_kidney_seen_on_abdominal_ultrasound.jpg'),
    },
  },
  {
    id: 'heart',
    name: 'Сердце (ЭхоКГ)',
    thumb: heart.src,
    alt: 'Запись эхокардиографии: сердце сокращается',
    caption: 'Четыре камеры сердца, запись ЭхоКГ',
    fan: { angle: 0.5236, ratio: 0.2277, labels: [] },
    minutes: 30,
    price: 3000,
    looks: 'Камеры сердца, клапаны, сократимость',
    prep: [],
    prepNote: 'Подготовка не нужна. Возьмите прошлые заключения ЭхоКГ и ЭКГ, если они есть.',
    credit: { author: 'Kjetil Lenes', license: 'CC BY-SA 3.0', url: commons('Apikal4D.gif') },
  },
  {
    id: 'neck',
    name: 'Сосуды шеи',
    thumb: neck.src,
    alt: 'Цветная допплерограмма сонной артерии',
    caption: 'Сонная артерия, цветной допплер',
    fan: { angle: 0.36, ratio: 0.46, labels: [['Кровоток', 0.567, 0.477], ['Стенка артерии', 0.404, 0.579]] },
    minutes: 30,
    price: 2600,
    looks: 'Стенки артерий, бляшки, скорость кровотока',
    prep: [{ hours: 2, text: 'Последняя сигарета и чашка кофе, дальше без них и без крепкого чая' }],
    prepNote: 'Лекарства сами не отменяйте: спросите своего врача.',
    credit: { author: 'Daniel W. Rickey', license: 'CC BY-SA 2.5', url: commons('ColourDopplerA.jpg') },
  },
  {
    id: 'pelvis',
    name: 'Малый таз',
    thumb: pelvis.src,
    alt: 'УЗ-снимок матки через брюшную стенку',
    caption: 'Матка и мочевой пузырь, осмотр через живот',
    fan: { angle: 0.5341, ratio: 0.3219, labels: [['Мочевой пузырь', 0.935, 0.482], ['Матка', 0.415, 0.505]] },
    minutes: 20,
    price: 2000,
    looks: 'Матку, яичники, мочевой пузырь',
    prep: [{ hours: 1, text: 'Для осмотра через живот выпейте около литра воды' }],
    prepNote: 'Для внутреннего осмотра пить не нужно: мочевой пузырь должен быть пустым.',
    credit: {
      author: 'Nevit Dilmen',
      license: 'CC BY-SA 3.0',
      url: commons('Ultrasound_Scan_ND_0110102459_1029260.png'),
    },
  },
  {
    id: 'breast',
    name: 'Молочные железы',
    thumb: breast.src,
    alt: 'УЗ-снимок молочной железы',
    caption: 'Протоки молочной железы',
    fan: { angle: 0.36, ratio: 0.46, labels: [['Млечный проток', 0.551, 0.298], ['Ткань железы', 0.419, 0.733]] },
    minutes: 20,
    price: 2000,
    looks: 'Ткань железы, протоки, узлы, лимфоузлы подмышек',
    prep: [],
    prepNote: 'Запишитесь на 5–10 день цикла. Если цикла нет, подойдёт любой день.',
    credit: {
      author: 'Nevit Dilmen',
      license: 'CC BY-SA 3.0',
      url: commons('Breast_ultrasound_10323162347_1627070.jpg'),
    },
  },
];

export const rubles = (value: number) => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;

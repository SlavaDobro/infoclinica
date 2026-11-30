import abdomen from '../assets/scans/abdomen.webp';
import breast from '../assets/scans/breast.webp';
import heart from '../assets/scans/heart.webp';
import heartStill from '../assets/scans/heart-still.webp';
import kidneys from '../assets/scans/kidneys.webp';
import neck from '../assets/scans/neck.webp';
import pelvis from '../assets/scans/pelvis.webp';
import thyroid from '../assets/scans/thyroid.webp';

/** Тексты и цены условные: перед продом заменить на данные клиники */

export interface PrepStep {
  /** за сколько часов до приёма */
  hours: number;
  text: string;
}

export interface Study {
  id: string;
  name: string;
  /** файл снимка и его неподвижный вариант */
  image: string;
  still: string;
  alt: string;
  caption: string;
  /** подписи на снимке: текст, x %, y %, сторона */
  labels: [string, number, number, ('left' | 'right')?][];
  /** шкала аппарата: сантиметры, y % */
  ticks: [number, number][];
  /** точка на схеме тела, 0..300 на 0..520 */
  body: [number, number];
  minutes: number;
  price: number;
  looks: string;
  prep: PrepStep[];
  prepNote: string;
  credit: { author: string; license: string; url: string };
}

const ruler = (from: number, start: number, step: number, count: number): [number, number][] =>
  Array.from({ length: count }, (_, i) => [from + i, +(start + i * step).toFixed(1)]);

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const studies: Study[] = [
  {
    id: 'abdomen',
    name: 'Брюшная полость',
    image: abdomen.src,
    still: abdomen.src,
    alt: 'УЗ-снимок печени и желчного пузыря',
    caption: 'Печень и желчный пузырь',
    labels: [
      ['Печень', 29.7, 50.4],
      ['Желчный пузырь', 62.3, 38.7],
      ['Диафрагма', 22.9, 78.8],
    ],
    ticks: ruler(0, 8.6, 5.8, 16),
    body: [128, 258],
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
    image: thyroid.src,
    still: thyroid.src,
    alt: 'УЗ-снимок доли щитовидной железы',
    caption: 'Доля щитовидной железы, поперечный срез',
    labels: [
      ['Щитовидная железа', 54.4, 37.2],
      ['Сонная артерия', 25.2, 49],
      ['Трахея', 86.5, 56.9, 'left'],
    ],
    ticks: ruler(1, 32.1, 33, 3),
    body: [150, 128],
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
    image: kidneys.src,
    still: kidneys.src,
    alt: 'УЗ-снимок правой почки',
    caption: 'Правая почка, продольный срез',
    labels: [
      ['Печень', 47.6, 29.2],
      ['Паренхима почки', 38, 50.3, 'left'],
      ['Почечный синус', 54.3, 46.8],
    ],
    ticks: ruler(0, 6, 5.87, 17),
    body: [184, 292],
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
    image: heart.src,
    still: heartStill.src,
    alt: 'Запись трёхмерной эхокардиографии: сердце сокращается',
    caption: 'Запись трёхмерной ЭхоКГ. На обычном приёме снимок двухмерный',
    labels: [],
    ticks: [],
    body: [166, 196],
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
    image: neck.src,
    still: neck.src,
    alt: 'Цветная допплерограмма сонной артерии',
    caption: 'Сонная артерия, цветной допплер',
    labels: [['Кровоток в сонной артерии', 56.4, 48.2]],
    ticks: ruler(1, 30.6, 35.5, 2),
    body: [174, 104],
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
    image: pelvis.src,
    still: pelvis.src,
    alt: 'УЗ-снимок матки через брюшную стенку',
    caption: 'Матка и мочевой пузырь, осмотр через живот',
    labels: [
      ['Матка', 43, 53.2],
      ['Мочевой пузырь', 77.7, 44.8],
    ],
    ticks: ruler(0, 0.6, 9.8, 11),
    body: [150, 366],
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
    image: breast.src,
    still: breast.src,
    alt: 'УЗ-снимок молочной железы',
    caption: 'Протоки молочной железы',
    labels: [
      ['Млечный проток', 54.6, 30],
      ['Ткань железы', 42.6, 75.7],
    ],
    ticks: ruler(0, 0, 26, 4),
    body: [112, 200],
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

/** Тексты и цены условные: перед продом заменить на данные клиники */

export type Probe = 'linear' | 'convex' | 'phased';

/** Пятно на схеме: x от -1 до 1 (поперёк), y от 0 до 1 (глубина) */
export interface Blob {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** яркость ткани, 0 = жидкость */
  fill: number;
  /** яркость контура */
  rim?: number;
}

export interface Study {
  id: string;
  name: string;
  probe: Probe;
  depth: number;
  frequency: string;
  minutes: number;
  price: number;
  prep: string;
  blobs: Blob[];
}

export const studies: Study[] = [
  {
    id: 'abdomen',
    name: 'Брюшная полость',
    probe: 'convex',
    depth: 16,
    frequency: '2–5 МГц',
    minutes: 25,
    price: 2400,
    prep: 'Не ешьте 8 часов до исследования. За 2–3 дня уберите бобовые, свежие овощи, молоко и газировку.',
    blobs: [
      { x: -0.18, y: 0.5, rx: 0.5, ry: 0.28, fill: 0.5, rim: 0.65 },
      { x: 0.22, y: 0.44, rx: 0.15, ry: 0.09, fill: 0.03, rim: 0.9 },
      { x: -0.22, y: 0.5, rx: 0.07, ry: 0.035, fill: 0.04, rim: 0.7 },
      { x: 0.02, y: 0.88, rx: 0.6, ry: 0.025, fill: 0.95 },
    ],
  },
  {
    id: 'thyroid',
    name: 'Щитовидная железа',
    probe: 'linear',
    depth: 4,
    frequency: '7–15 МГц',
    minutes: 15,
    price: 1800,
    prep: 'Подготовка не нужна. Снимите украшения с шеи и наденьте одежду без высокого ворота.',
    blobs: [
      { x: -0.36, y: 0.4, rx: 0.3, ry: 0.19, fill: 0.62, rim: 0.75 },
      { x: 0.36, y: 0.4, rx: 0.3, ry: 0.19, fill: 0.62, rim: 0.75 },
      { x: 0, y: 0.52, rx: 0.19, ry: 0.17, fill: 0.02, rim: 0.95 },
      { x: -0.76, y: 0.5, rx: 0.1, ry: 0.1, fill: 0.02, rim: 0.8 },
      { x: 0.76, y: 0.5, rx: 0.1, ry: 0.1, fill: 0.02, rim: 0.8 },
      { x: 0.42, y: 0.39, rx: 0.07, ry: 0.06, fill: 0.2, rim: 0.85 },
    ],
  },
  {
    id: 'kidneys',
    name: 'Почки и мочевой пузырь',
    probe: 'convex',
    depth: 14,
    frequency: '2–5 МГц',
    minutes: 20,
    price: 1900,
    prep: 'За час выпейте около литра воды без газа и не посещайте туалет до исследования.',
    blobs: [
      { x: 0, y: 0.48, rx: 0.5, ry: 0.19, fill: 0.36, rim: 0.85 },
      { x: 0, y: 0.48, rx: 0.28, ry: 0.07, fill: 0.85 },
      { x: -0.3, y: 0.46, rx: 0.06, ry: 0.05, fill: 0.16 },
      { x: 0.3, y: 0.46, rx: 0.06, ry: 0.05, fill: 0.16 },
    ],
  },
  {
    id: 'pelvis',
    name: 'Малый таз',
    probe: 'convex',
    depth: 12,
    frequency: '3–6 МГц',
    minutes: 20,
    price: 2000,
    prep: 'Для осмотра через живот придите с наполненным мочевым пузырём. Для внутреннего осмотра он должен быть пустым.',
    blobs: [
      { x: 0, y: 0.3, rx: 0.4, ry: 0.13, fill: 0.02, rim: 0.85 },
      { x: 0.02, y: 0.62, rx: 0.32, ry: 0.15, fill: 0.55, rim: 0.75 },
      { x: 0.02, y: 0.62, rx: 0.2, ry: 0.028, fill: 0.92 },
      { x: 0.48, y: 0.62, rx: 0.1, ry: 0.06, fill: 0.25, rim: 0.7 },
    ],
  },
  {
    id: 'breast',
    name: 'Молочные железы',
    probe: 'linear',
    depth: 4,
    frequency: '7–15 МГц',
    minutes: 20,
    price: 2000,
    prep: 'Запишитесь на 5–10 день цикла. Если цикла нет, подойдёт любой день.',
    blobs: [
      { x: 0, y: 0.16, rx: 1.1, ry: 0.07, fill: 0.2, rim: 0.4 },
      { x: -0.15, y: 0.46, rx: 0.8, ry: 0.2, fill: 0.68 },
      { x: 0.28, y: 0.44, rx: 0.13, ry: 0.085, fill: 0.03, rim: 0.85 },
      { x: 0, y: 0.76, rx: 1.2, ry: 0.025, fill: 0.9 },
    ],
  },
  {
    id: 'neck',
    name: 'Сосуды шеи',
    probe: 'linear',
    depth: 4,
    frequency: '5–12 МГц',
    minutes: 30,
    price: 2600,
    prep: 'За 2 часа не курите и не пейте кофе и крепкий чай. Об отмене лекарств спросите своего врача.',
    blobs: [
      { x: 0, y: 0.52, rx: 1.4, ry: 0.1, fill: 0.02, rim: 0.95 },
      { x: 0, y: 0.25, rx: 1.4, ry: 0.06, fill: 0.04, rim: 0.6 },
      { x: 0, y: 0.75, rx: 1.4, ry: 0.06, fill: 0.5 },
    ],
  },
  {
    id: 'heart',
    name: 'Сердце (ЭхоКГ)',
    probe: 'phased',
    depth: 16,
    frequency: '2–4 МГц',
    minutes: 30,
    price: 3000,
    prep: 'Подготовка не нужна. Возьмите прошлые заключения ЭхоКГ и ЭКГ, если они есть.',
    blobs: [
      { x: -0.02, y: 0.55, rx: 0.56, ry: 0.34, fill: 0.55, rim: 0.7 },
      { x: 0.2, y: 0.46, rx: 0.17, ry: 0.19, fill: 0.02, rim: 0.85 },
      { x: -0.24, y: 0.46, rx: 0.15, ry: 0.17, fill: 0.03, rim: 0.8 },
      { x: 0.18, y: 0.74, rx: 0.17, ry: 0.09, fill: 0.02, rim: 0.85 },
      { x: -0.22, y: 0.74, rx: 0.15, ry: 0.09, fill: 0.03, rim: 0.8 },
    ],
  },
];

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { studies, type Study } from '../data/studies';

const W = 640;
const H = 560;
const TOP = 34;
const BOTTOM = H - 20;
const CX = W / 2;

/** Геометрия датчика: переводит точку экрана в (поперёк, глубина) */
function toBeam(study: Study, px: number, py: number): [number, number] | null {
  const span = BOTTOM - TOP;
  if (study.probe === 'linear') {
    const half = 190;
    const x = (px - CX) / half;
    const y = (py - TOP) / span;
    return Math.abs(x) <= 1 && y >= 0 && y <= 1 ? [x, y] : null;
  }
  const convex = study.probe === 'convex';
  const inner = convex ? 120 : 8;
  const maxAngle = convex ? 0.47 : 0.56;
  const apex = TOP - inner;
  const dx = px - CX;
  const dy = py - apex;
  const r = Math.hypot(dx, dy);
  const angle = Math.atan2(dx, dy) / maxAngle;
  const y = (r - inner) / span;
  return Math.abs(angle) <= 1 && y >= 0 && y <= 1 ? [angle, y] : null;
}

function makeNoise(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLS = 190;
const ROWS = 330;

/** Картинка в координатах луча: ткань, контуры, тень и спекл-шум */
function buildBeams(study: Study): Float32Array {
  const random = makeNoise(study.id.length * 977 + study.id.charCodeAt(0));
  const out = new Float32Array(COLS * ROWS);
  for (let c = 0; c < COLS; c++) {
    const x = (c / (COLS - 1)) * 2 - 1;
    let gain = 1;
    for (let r = 0; r < ROWS; r++) {
      const y = r / (ROWS - 1);
      let value = 0.3 + 0.07 * Math.sin(y * 26 + x * 3) + 0.04 * Math.sin(x * 14 - y * 9);
      if (y < 0.05) value = 0.75 - y * 6;
      for (const b of study.blobs) {
        const wobble = 1 + 0.02 * Math.sin(Math.atan2((y - b.y) / b.ry, (x - b.x) / b.rx) * 3 + 1);
        const d = Math.hypot((x - b.x) / b.rx, (y - b.y) / b.ry) / wobble;
        if (d < 1) {
          value = b.fill;
          if (b.fill < 0.05) gain = Math.min(1.35, gain + 0.004);
        }
        const edge = Math.abs(d - 1) * Math.min(b.rx, b.ry);
        // Контур ярче там, где стенка перпендикулярна лучу
        const facing = 0.35 + 0.65 * Math.min(1, Math.abs((y - b.y) / b.ry));
        if (b.rim && edge < 0.014) value = Math.max(value, b.rim * facing);
      }
      const speckle = 0.45 + 0.95 * Math.sqrt(-Math.log(1 - random() * 0.995)) * 0.62;
      const falloff = 1 - 0.5 * y;
      out[r * COLS + c] = value * speckle * falloff * gain;
    }
  }
  return out;
}

function render(study: Study): ImageData {
  const beams = buildBeams(study);
  const image = new ImageData(W, H);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const beam = toBeam(study, px, py);
      if (!beam) continue;
      const c = ((beam[0] + 1) / 2) * (COLS - 1);
      const r = beam[1] * (ROWS - 1);
      const c0 = Math.floor(c);
      const r0 = Math.floor(r);
      const c1 = Math.min(COLS - 1, c0 + 1);
      const r1 = Math.min(ROWS - 1, r0 + 1);
      const fc = c - c0;
      const fr = r - r0;
      const v =
        (beams[r0 * COLS + c0] * (1 - fc) + beams[r0 * COLS + c1] * fc) * (1 - fr) +
        (beams[r1 * COLS + c0] * (1 - fc) + beams[r1 * COLS + c1] * fc) * fr;
      const g = Math.max(0, Math.min(255, v * 250));
      const i = (py * W + px) * 4;
      image.data[i] = g * 0.93;
      image.data[i + 1] = g * 0.98;
      image.data[i + 2] = Math.min(255, g * 1.04);
      image.data[i + 3] = 255;
    }
  }
  return image;
}

function Scan({ study }: { study: Study }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const image = render(study);
    const still = first.current || matchMedia('(prefers-reduced-motion: reduce)').matches;
    first.current = false;
    if (still) {
      ctx.putImageData(image, 0, 0);
      return;
    }
    // Новый кадр прорисовывается слева направо, как проход луча
    let frame = 0;
    const begin = performance.now();
    const step = (now: number) => {
      const x = Math.ceil(Math.min(1, (now - begin) / 520) * W);
      ctx.putImageData(image, 0, 0, 0, 0, x, H);
      if (x < W) {
        ctx.clearRect(x, 0, 8, H);
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [study]);

  const ticks = Array.from({ length: study.depth + 1 }, (_, cm) => cm);
  const major = study.depth > 6 ? 4 : 1;

  return (
    <div className="relative">
      <canvas ref={ref} width={W} height={H} className="block w-full" aria-hidden="true" />
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" aria-hidden="true">
        {ticks.map((cm) => {
          const y = TOP + (cm / study.depth) * (BOTTOM - TOP);
          const isMajor = cm % major === 0;
          return (
            <g key={cm}>
              <line x1={W - (isMajor ? 22 : 14)} x2={W - 6} y1={y} y2={y} stroke="#F5C92E" strokeWidth={isMajor ? 2 : 1} />
              {isMajor && cm > 0 && (
                <text x={W - 30} y={y + 6} textAnchor="end" fill="#F5C92E" fontSize="19">
                  {cm}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const price = new Intl.NumberFormat('ru-RU');

export default function StudyPicker({ children }: { children?: ReactNode }) {
  const [id, setId] = useState(studies[0].id);
  const study = studies.find((item) => item.id === id) ?? studies[0];

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[15rem_minmax(0,1fr)_19rem] lg:items-center">
      <fieldset className="order-2 min-w-0 lg:order-1">
        <legend className="mb-3 text-frost">Что нужно посмотреть</legend>
        <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-0">
          {studies.map((item) => (
            <label key={item.id} className="pick">
              <input
                type="radio"
                name="study"
                className="sr-only"
                checked={item.id === id}
                onChange={() => setId(item.id)}
              />
              {item.name}
            </label>
          ))}
        </div>
      </fieldset>

      <figure className="order-1 mx-auto w-full max-w-[36rem] lg:order-2">
        <Scan study={study} />
        <figcaption className="mt-2 text-sm text-frost">Схема снимка. Жёлтая шкала показывает глубину в сантиметрах.</figcaption>
      </figure>

      <div className="order-3" aria-live="polite">
        <p className="font-display text-2xl font-medium">{study.name}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <dt className="text-sm text-frost">Цена</dt>
            <dd className="text-lg tabular-nums">{price.format(study.price)} ₽</dd>
          </div>
          <div>
            <dt className="text-sm text-frost">Время</dt>
            <dd className="text-lg tabular-nums">{study.minutes} минут</dd>
          </div>
          <div>
            <dt className="text-sm text-frost">Глубина</dt>
            <dd className="text-lg tabular-nums">до {study.depth} см</dd>
          </div>
          <div>
            <dt className="text-sm text-frost">Датчик</dt>
            <dd className="text-lg tabular-nums">{study.frequency}</dd>
          </div>
        </dl>
        <p className="mt-5 text-frost">
          <span className="text-white">Как подготовиться. </span>
          {study.prep}
        </p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

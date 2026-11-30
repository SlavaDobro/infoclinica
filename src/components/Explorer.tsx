import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { rubles, studies } from '../data/studies';
import type { Callout, FanBox, UziScene } from '../lib/scene';

interface Props {
  id: string;
  onPick: (id: string) => void;
  /** Заголовок над списком исследований */
  heading?: ReactNode;
  children?: ReactNode;
}

/** Сцена: список исследований, прозрачное тело и вынутый из него снимок с выносками */
export default function Explorer({ id, onPick, heading, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const scene = useRef<UziScene | null>(null);
  const current = useRef(id);
  const pick = useRef(onPick);
  const [status, setStatus] = useState<'loading' | 'ready' | 'flat'>('loading');
  const group = useId();
  const study = studies.find((item) => item.id === id) ?? studies[0];

  current.current = id;
  pick.current = onPick;

  useEffect(() => {
    let dead = false;
    import('../lib/scene')
      .then(({ UziScene }) => {
        if (dead || !canvas.current) return;
        scene.current = new UziScene({
          canvas: canvas.current,
          onPick: (value) => pick.current(value),
          onCallouts: (list, box) => overlay.current && drawCallouts(overlay.current, list, box),
          onReady: () => {
            setStatus('ready');
            scene.current?.select(current.current);
          },
          onError: () => setStatus('flat'),
        });
      })
      .catch(() => setStatus('flat')); // нет WebGL: показываем плоский снимок
    return () => {
      dead = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    scene.current?.select(id);
  }, [id]);

  return (
    <div className="stage">
      <div className="stage-view">
        {status === 'flat' ? (
          <img src={study.thumb} alt={study.alt} width={560} height={470} className="absolute inset-0 m-auto max-h-[80%] w-auto object-contain" />
        ) : (
          <canvas ref={canvas} className={`stage-canvas ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`} role="img" aria-label={study.alt} />
        )}
        <div ref={overlay} className="stage-overlay" aria-hidden="true" />
        {status === 'loading' && <span className="spinner absolute top-1/2 left-1/2 -mt-6 -ml-6" role="status" aria-label="Загружаем модель" />}
      </div>

      <div className="stage-copy">
        {heading}
        <fieldset className="min-w-0">
          <legend className="sr-only">Что посмотреть на УЗИ</legend>
          <div className="picklist">
            {studies.map((item) => (
              <label key={item.id} className="pickrow">
                <input type="radio" name={group} className="sr-only" checked={item.id === id} onChange={() => onPick(item.id)} />
                <span>{item.name}</span>
                <span className="pickrow-price">{rubles(item.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="stage-foot" aria-live="polite">
        <p className="min-w-0">
          <span className="block font-semibold">{study.caption}</span>
          <span className="text-mute">{study.looks}</span>
        </p>
        {children}
      </div>
    </div>
  );
}

const NS = 'http://www.w3.org/2000/svg';

/** Выноски как в анатомическом атласе: точка на снимке, тонкая линия, подпись за краем */
function drawCallouts(host: HTMLDivElement, list: Callout[], box: FanBox | null) {
  if (!list.length || !box) {
    host.replaceChildren();
    return;
  }
  const { clientWidth: w } = host;
  const { middle } = box;
  const narrow = w < 700;

  const key = `${narrow}:${list.map((item) => item.text).join()}`;
  // Первый кадр: создаём узлы, дальше только двигаем
  if (host.childElementCount !== list.length * 2 || host.dataset.key !== key) {
    host.dataset.key = key;
    host.replaceChildren(
      ...list.flatMap((item) => {
        const svg = document.createElementNS(NS, 'svg');
        svg.append(...['polyline', 'circle', 'text'].map((tag) => document.createElementNS(NS, tag)));
        const label = document.createElement('span');
        label.textContent = narrow ? `${list.indexOf(item) + 1}  ${item.text}` : item.text;
        return [svg, label];
      }),
    );
    // Чтение ширины заставляет браузер пересчитать страницу, поэтому один раз
    list.forEach((_, i) => {
      const label = host.children[i * 2 + 1] as HTMLElement;
      label.dataset.width = String(label.offsetWidth);
    });
  }

  // Узкий экран: номера на снимке, расшифровка строкой под ним
  if (narrow) {
    let x = 0;
    let line = 0;
    const gap = 18;
    const widths = list.map((_, i) => Number((host.children[i * 2 + 1] as HTMLElement).dataset.width));
    list.forEach((item, i) => {
      if (x && x + widths[i] > w - 40) {
        x = 0;
        line += 1;
      }
      const svg = host.children[i * 2] as SVGSVGElement;
      (host.children[i * 2 + 1] as HTMLElement).style.transform = `translate(${20 + x}px, ${box.bottom + 24 + line * 26}px)`;
      x += widths[i] + gap;
      svg.children[0].setAttribute('points', '');
      svg.children[1].setAttribute('cx', String(item.x));
      svg.children[1].setAttribute('cy', String(item.y));
      svg.children[1].setAttribute('r', '11');
      svg.children[2].setAttribute('x', String(item.x));
      svg.children[2].setAttribute('y', String(item.y));
      svg.children[2].textContent = String(i + 1);
    });
    return;
  }

  // На каждой стороне подписи идут сверху вниз и не слипаются
  const sides = { left: [] as number[], right: [] as number[] };
  list.forEach((item, i) => (item.x >= middle - box.half * 0.22 ? sides.right : sides.left).push(i));
  const rows = new Map<number, { side: 'left' | 'right'; y: number }>();
  (['left', 'right'] as const).forEach((side) => {
    let last = -Infinity;
    sides[side]
      .sort((a, b) => list[a].y - list[b].y)
      .forEach((i) => {
        const y = Math.max(list[i].y - 14, last + 34);
        last = y;
        rows.set(i, { side, y });
      });
  });

  list.forEach((item, i) => {
    const svg = host.children[i * 2] as SVGSVGElement;
    const label = host.children[i * 2 + 1] as HTMLElement;
    const row = rows.get(i)!;
    // Край сектора на этой высоте, чтобы подпись стояла сразу за ним
    const reach = Math.max(0.2, Math.min(1, (row.y - box.apex) / (box.corner - box.apex)));
    const edge = box.half * reach + 22;
    const width = Number(label.dataset.width);
    const anchor = row.side === 'right' ? Math.min(w - width - 12, middle + edge) : Math.max(12 + width, middle - edge);
    const start = row.side === 'right' ? anchor : anchor - width;
    label.style.transform = `translate(${start}px, ${row.y}px) translateY(-50%)`;
    const near = row.side === 'right' ? start - 6 : start + width + 6;
    const elbow = row.side === 'right' ? near - 14 : near + 14;
    svg.children[0].setAttribute('points', `${item.x},${item.y} ${elbow},${row.y} ${near},${row.y}`);
    svg.children[1].setAttribute('cx', String(item.x));
    svg.children[1].setAttribute('cy', String(item.y));
    svg.children[1].setAttribute('r', '4.5');
  });
}

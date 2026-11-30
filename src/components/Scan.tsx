import { useEffect, useRef } from 'react';
import type { Study } from '../data/studies';

/** Настоящий снимок с метками и шкалой аппарата. Новый снимок открывается слева направо, как проход луча */
export default function Scan({ study }: { study: Study }) {
  // Первый снимок виден сразу, анимируем только смену
  const shown = useRef(study.id);
  const changed = shown.current !== study.id;
  useEffect(() => {
    if (changed) shown.current = '';
  }, [changed]);

  const last = study.ticks.length ? study.ticks[study.ticks.length - 1][0] : 0;
  const major = last > 6 ? 5 : 1;

  return (
    <figure>
      <div className="relative aspect-[1000/760] overflow-hidden bg-black">
        <div key={study.id} className={`absolute inset-0 ${changed ? 'scan-in' : ''}`}>
          <picture>
            <source srcSet={study.still} media="(prefers-reduced-motion: reduce)" />
            <img src={study.image} alt={study.alt} width={1000} height={760} className="size-full object-contain" />
          </picture>
          {study.labels.map(([text, x, y, side]) => (
            <span key={text} className="mark" data-side={side ?? (x > 60 ? 'left' : 'right')} style={{ left: `${x}%`, top: `${y}%` }}>
              <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true">
                <path d="M8.5 0v17M0 8.5h17" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span>{text}</span>
            </span>
          ))}
        </div>
        {study.ticks.length > 0 && (
          <div className="absolute inset-y-0 right-0 w-10 text-caliper" aria-hidden="true">
            {study.ticks.map(([cm, y]) => (
              <span
                key={cm}
                className="absolute right-0 h-px bg-current"
                style={{ top: `${y}%`, width: cm % major === 0 ? 14 : 7 }}
              >
                {cm % major === 0 && cm > 0 && y < 97 && (
                  <span className="absolute top-0 right-[1.15rem] -translate-y-1/2 text-xs tabular-nums">{cm}</span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
      <figcaption className="mt-3 text-sm text-frost">
        {study.caption}
        {study.ticks.length > 0 && '. Шкала справа в сантиметрах'}
      </figcaption>
    </figure>
  );
}

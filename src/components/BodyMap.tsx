import { useState } from 'react';
import { rubles, studies } from '../data/studies';
import Scan from './Scan';

const LEFT = 'M134 92C134 116 124 130 96 139C62 150 48 172 43 212L27 344C26 354 46 357 49 347L72 244C77 290 79 322 74 360C69 402 66 442 65 506';
const RIGHT = 'M166 92C166 116 176 130 204 139C238 150 252 172 257 212L273 344C274 354 254 357 251 347L228 244C223 290 221 322 226 360C231 402 234 442 235 506';

/** Карта тела: точка открывает снимок того, что смотрит врач */
export default function BodyMap() {
  const [id, setId] = useState(studies[0].id);
  const study = studies.find((item) => item.id === id) ?? studies[0];

  return (
    <fieldset className="tile grid min-w-0 gap-x-10 gap-y-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-center">
      <legend className="sr-only">Выберите область на схеме тела</legend>
      <div className="relative mx-auto aspect-[300/520] w-full max-w-[17rem]">
        <svg viewBox="0 0 300 520" className="absolute inset-0 size-full" fill="none" stroke="#4685FF" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <ellipse cx="150" cy="52" rx="33" ry="43" />
          <path d={LEFT} />
          <path d={RIGHT} />
          <path d="M139 506C140 470 146 436 150 420C154 436 160 470 161 506" />
        </svg>
        {studies.map((item) => (
          <label
            key={item.id}
            className="spot"
            title={item.name}
            style={{ left: `${(item.body[0] / 300) * 100}%`, top: `${(item.body[1] / 520) * 100}%` }}
          >
            <input type="radio" name="body" className="sr-only" aria-label={item.name} checked={item.id === id} onChange={() => setId(item.id)} />
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M7 0v14M0 7h14" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </label>
        ))}
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_15rem] xl:items-center">
        <Scan study={study} />
        <div aria-live="polite">
          <h3 className="text-2xl">{study.name}</h3>
          <p className="mt-2 text-mute">{study.looks}</p>
          <p className="mt-4 font-semibold tabular-nums">
            {rubles(study.price)}, {study.minutes} минут
          </p>
        </div>
      </div>
    </fieldset>
  );
}

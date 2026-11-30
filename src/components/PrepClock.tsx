import { useId, useState } from 'react';
import type { Study } from '../data/studies';

const OPEN = 8 * 60;
const CLOSE = 20 * 60;

const clock = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Пересчитывает подготовку под время приёма, которое назовёт пациент */
function when(appointment: number, hours: number) {
  if (hours >= 24) return { time: `За ${Math.round(hours / 24)} дня`, day: 'до приёма' };
  const at = appointment - hours * 60;
  return { time: clock(at), day: at < 0 ? 'накануне вечером' : at < 6 * 60 ? 'ночью перед приёмом' : 'в день приёма' };
}

export default function PrepClock({ study }: { study: Study }) {
  const [time, setTime] = useState(10 * 60);
  const id = useId();

  return (
    <section className="wrap pb-16 sm:pb-20" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Подготовка по часам</h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-[22rem_1fr]">
        <div className="tile">
          <label htmlFor={id} className="text-mute">
            Во сколько приём
          </label>
          <output htmlFor={id} className="mt-1 block text-6xl font-semibold tracking-tight text-accent tabular-nums">
            {clock(time)}
          </output>
          <input
            id={id}
            type="range"
            className="range mt-4"
            min={OPEN}
            max={CLOSE}
            step={15}
            value={time}
            aria-valuetext={clock(time)}
            onChange={(event) => setTime(Number(event.target.value))}
          />
          <div className="flex justify-between text-sm text-mute tabular-nums" aria-hidden="true">
            <span>{clock(OPEN)}</span>
            <span>{clock(CLOSE)}</span>
          </div>
        </div>

        <div className="tile" aria-live="polite">
          <h3>{study.name}</h3>
          <ol className="mt-5 grid gap-5">
            {study.prep.map((step, i) => {
              const at = when(time, step.hours);
              return (
                <li key={step.text} className="flex gap-4">
                  <span className="step-dot" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="grid gap-x-6 sm:grid-cols-[11rem_1fr]">
                    <p className="leading-tight">
                      <span className="block text-2xl font-semibold tabular-nums">{at.time}</span>
                      <span className="text-sm text-mute">{at.day}</span>
                    </p>
                    <p className="pt-1">{step.text}</p>
                  </div>
                </li>
              );
            })}
            <li className="flex gap-4">
              <span className="step-dot step-dot-now" aria-hidden="true">
                {study.prep.length + 1}
              </span>
              <div className="grid gap-x-6 sm:grid-cols-[11rem_1fr]">
                <p className="text-2xl leading-tight font-semibold tabular-nums">{clock(time)}</p>
                <p className="pt-1">{study.prep.length > 0 ? 'Приходите на УЗИ' : 'Приходите на УЗИ, заранее ничего делать не нужно'}</p>
              </div>
            </li>
          </ol>
          <p className="mt-6 max-w-[62ch] text-mute">{study.prepNote}</p>
        </div>
      </div>
    </section>
  );
}

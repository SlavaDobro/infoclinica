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
  if (hours >= 24) {
    const days = Math.round(hours / 24);
    return { time: `За ${days} дня`, day: 'до приёма' };
  }
  const at = appointment - hours * 60;
  return { time: clock(at), day: at < 0 ? 'накануне вечером' : at < 6 * 60 ? 'ночью перед приёмом' : 'в день приёма' };
}

export default function PrepClock({ study }: { study: Study }) {
  const [time, setTime] = useState(10 * 60);
  const id = useId();

  return (
    <section className="wrap py-16 sm:py-24" aria-labelledby={`${id}-title`}>
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[22rem_1fr]">
        <div>
          <h2 id={`${id}-title`}>Подготовка по часам</h2>
          <p className="mt-4 text-mute">
            Подвиньте время приёма, и мы посчитаем подготовку. Сейчас выбрано: {study.name}.
          </p>
          <label htmlFor={id} className="mt-8 block text-mute">
            Приём в
          </label>
          <output htmlFor={id} className="block font-display text-7xl font-semibold tracking-tight tabular-nums">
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

        <div className="self-center" aria-live="polite">
          <ol className="border-l-3 border-ink">
            {study.prep.map((step) => {
              const at = when(time, step.hours);
              return (
                <li key={step.text} className="notch grid gap-x-8 pb-9 pl-8 sm:grid-cols-[11rem_1fr]">
                  <p>
                    <span className="block font-display text-3xl font-medium tabular-nums">{at.time}</span>
                    <span className="text-sm text-mute">{at.day}</span>
                  </p>
                  <p className="pt-1 text-lg">{step.text}</p>
                </li>
              );
            })}
            <li className="notch notch-now grid gap-x-8 pl-8 sm:grid-cols-[11rem_1fr]">
              <p className="font-display text-3xl font-medium tabular-nums">{clock(time)}</p>
              <p className="pt-1 text-lg">
                {study.prep.length > 0 ? 'Приходите на УЗИ' : 'Приходите на УЗИ, заранее ничего делать не нужно'}
              </p>
            </li>
          </ol>
          <p className="mt-8 max-w-[58ch] text-mute">{study.prepNote}</p>
        </div>
      </div>
    </section>
  );
}

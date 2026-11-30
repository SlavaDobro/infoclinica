import { useEffect, useState, type ReactNode } from 'react';
import { rubles, studies } from '../data/studies';
import PrepClock from './PrepClock';
import Scan from './Scan';

export default function StudyPicker({ children }: { children?: ReactNode }) {
  const [id, setId] = useState(studies[0].id);
  const study = studies.find((item) => item.id === id) ?? studies[0];

  // Ссылка вида /uslugi/uzi/#kidneys сразу открывает нужное исследование
  useEffect(() => {
    const fromHash = studies.find((item) => `#${item.id}` === location.hash);
    if (fromHash) setId(fromHash.id);
  }, []);

  return (
    <>
      <section className="wrap pt-2 pb-16 sm:pb-20">
        <div className="on-blue bubbles grid gap-x-10 gap-y-7 rounded-4xl bg-accent p-6 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center">
          <div className="contents lg:block">
            <h1 className="order-1">УЗИ с&nbsp;записью онлайн</h1>
            <div className="order-3 lg:mt-9" aria-live="polite">
              <p className="text-2xl font-semibold">{study.name}</p>
              <p className="mt-2 text-lg">{study.looks}</p>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-5 tabular-nums">
                <span className="text-4xl font-semibold tracking-tight">{rubles(study.price)}</span>
                <span className="text-lg">{study.minutes} минут</span>
              </p>
            </div>
            <div className="order-4 lg:mt-8">{children}</div>
          </div>
          <div className="order-2 min-w-0">
            <Scan study={study} />
          </div>
        </div>

        <fieldset className="mt-8 min-w-0">
          <legend className="text-[clamp(1.55rem,1.25rem+1.2vw,2.15rem)] leading-tight font-semibold tracking-[-0.02em]">
            Что нужно посмотреть
          </legend>
          <div className="choices mt-4">
            {studies.map((item) => (
              <label key={item.id} className="choice">
                <input type="radio" name="study" className="sr-only" checked={item.id === id} onChange={() => setId(item.id)} />
                <img src={item.still} alt="" width={1000} height={760} />
                <span>{item.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <PrepClock study={study} />
    </>
  );
}

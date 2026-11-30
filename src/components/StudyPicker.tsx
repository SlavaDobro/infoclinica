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
      <section className="on-dark bg-black text-white">
        <div className="wrap grid gap-x-12 gap-y-8 pt-8 pb-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-center lg:pt-10">
          <div className="contents lg:block">
            <h1 className="order-1">
              <span className="block text-[clamp(5.5rem,3rem+9vw,10.5rem)] leading-[0.82] font-bold tracking-[-0.045em]">УЗИ</span>
              <span className="mt-4 block text-[clamp(1.35rem,1rem+1vw,1.75rem)] font-normal text-frost">с записью онлайн</span>
            </h1>
            <div className="order-4 lg:mt-12" aria-live="polite">
              <p className="font-display text-2xl font-medium">{study.name}</p>
              <p className="mt-2 text-frost">{study.looks}</p>
              <p className="mt-5 flex items-baseline gap-5 tabular-nums">
                <span className="font-display text-4xl font-medium">{rubles(study.price)}</span>
                <span className="text-frost">{study.minutes} минут</span>
              </p>
            </div>
            <div className="order-5 lg:mt-7">{children}</div>
          </div>
          <div className="order-2 -mx-4 min-w-0 sm:mx-0 max-sm:[&_figcaption]:px-4">
            <Scan study={study} />
          </div>

          {/* Лента термопринтера: на такой врач печатает снимки */}
          <fieldset className="paper-strip order-3 -mx-4 sm:mx-0 lg:order-last lg:col-span-2">
            <legend className="sr-only">Что нужно посмотреть</legend>
            <div className="flex">
              {studies.map((item) => (
                <label key={item.id} className="print">
                  <input type="radio" name="study" className="sr-only" checked={item.id === id} onChange={() => setId(item.id)} />
                  <img src={item.still} alt="" width={1000} height={760} className="block aspect-[1000/760] w-full bg-black object-cover" />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <PrepClock study={study} />
    </>
  );
}

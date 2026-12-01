import { useEffect, useState, type ReactNode } from 'react';
import { rubles, studies } from '../data/studies';
import Explorer from './Explorer';
import PrepClock from './PrepClock';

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
        <Explorer id={id} onPick={setId} heading={<h1 className="lg:text-[2.6rem]">УЗИ с&nbsp;записью онлайн</h1>}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="tabular-nums">
              <span className="text-3xl font-semibold tracking-tight">{rubles(study.price)}</span>
              <span className="ml-3 text-mute">{study.minutes} минут</span>
            </p>
            {children}
          </div>
        </Explorer>
      </section>

      <PrepClock study={study} />
    </>
  );
}

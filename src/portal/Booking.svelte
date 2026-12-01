<script lang="ts">
  import { untrack } from 'svelte';
  import { url } from '../lib/url';
  import { daySlots, departmentOf, departments, doctorOf, filialOf, filials, findDoctors, inPart, isClosed, media, nearestDay, prices, type PartOfDay, type Place } from './catalog';
  import DoctorCard from './DoctorCard.svelte';
  import { addDays, dayMonth, iso, longDate, parseIso, phoneMask, phoneOk, rub, weekday } from './format';
  import type { Appointment } from './seed';
  import { fullName, portal } from './session.svelte';
  import Avatar from './ui/Avatar.svelte';
  import Icon from './ui/Icon.svelte';

  /** page: мастер на своей странице, иначе в окне записи. solo: отдельная страница под ссылку, без входа и переходов в портал */
  let { query = location.search, page = true, solo = false }: { query?: string; page?: boolean; solo?: boolean } = $props();

  let top: HTMLElement;
  const params = new URLSearchParams(untrack(() => query));
  const way = params.get('way') ?? '';

  let online = $state(params.get('online') === '1');
  let filial = $state(params.get('filial') ?? '');
  let department = $state(Number(params.get('department')) || 0);
  let dcode = $state(Number(params.get('doctor')) || 0);
  let service = $state(params.get('service') ?? '');
  let part = $state<PartOfDay>('any');
  let text = $state('');
  let day = $state('');
  let time = $state('');
  let week = $state(0);
  let done = $state<Appointment | null>(null);
  // Переезжаем существующую запись, если пришли из кабинета
  const moveId = params.get('move') ?? '';

  type Step = 1 | 2 | 3 | 4;
  let step = $state<Step>(startStep());

  function startStep(): Step {
    if (params.get('doctor') && params.get('filial')) return 3;
    if (params.get('doctor') || params.get('department') || way === 'doctor' || way === 'service') return 2;
    return 1;
  }

  // У врача одно место приёма: клинику не спрашиваем
  untrack(() => {
    const doctor = doctorOf(dcode);
    if (doctor && !filial && doctor.places.length === 1) {
      filial = doctor.places[0].filial;
      department = doctor.places[0].department;
      step = 3;
    }
  });

  const doctor = $derived(doctorOf(dcode));
  const place = $derived(doctor?.places.find((item) => item.filial === filial && (!department || item.department === department)) ?? doctor?.places.find((item) => item.filial === filial));
  const found = $derived(findDoctors({ filial: filial || undefined, department: department || undefined, online, text: dcode && !filial ? doctor?.name : text }));
  const choices = $derived(departments.filter((item) => findDoctors({ filial: filial || undefined, department: item.id, online }).length));
  const services = $derived(prices.find((item) => item.id === department)?.services ?? []);

  const taken = (value: string) => (time: string) => portal.taken(dcode, value, time);
  const days = $derived(Array.from({ length: 7 }, (_, i) => iso(addDays(new Date(), week * 7 + i))));
  const slots = $derived(day && place ? daySlots(dcode, place.filial, day, taken(day)).filter((slot) => inPart(slot.time, part)) : []);

  $effect(() => {
    // Открыли выбор времени: встаём на ближайший свободный день
    if (step === 3 && place && !day) {
      const near = nearestDay(dcode, place.filial);
      if (near) {
        day = near;
        week = Math.floor((parseIso(near).getTime() - parseIso(iso(new Date())).getTime()) / 86400000 / 7);
      }
    }
  });

  const titles: Record<Step, string> = { 1: 'выберите клинику для записи', 2: 'выберите врача', 3: 'выберите удобное время для записи', 4: 'проверьте и подтвердите' };
  const short: Record<Step, string> = { 1: 'Выбрать клинику', 2: 'Выбрать врача', 3: 'Выбрать время', 4: 'Подтверждение' };

  function go(next: Step) {
    step = next;
    top.scrollIntoView({ block: 'start' });
  }
  function pickFilial(key: string) {
    filial = key;
    day = time = '';
    go(2);
  }
  function pickPlace(code: number, item: Place) {
    dcode = code;
    filial = item.filial;
    department = item.department;
    day = time = '';
    go(3);
  }
  function setOnline(value: boolean) {
    online = value;
    day = time = '';
    if (step > 2) step = filial ? 2 : 1;
  }

  // ---------- подтверждение ----------
  let who = $state({ last: '', first: '', phone: '' });
  let comment = $state('');
  let agree = $state(false);
  let code = $state('');
  let sent = $state(false);
  let errors = $state<Record<string, string>>({});

  function confirm(event: SubmitEvent) {
    event.preventDefault();
    errors = {};
    const guest = solo || portal.role !== 'patient';
    if (guest) {
      if (!who.last.trim()) errors.last = 'Введите фамилию';
      if (!who.first.trim()) errors.first = 'Введите имя';
      if (!phoneOk(who.phone)) errors.phone = 'Введите телефон полностью';
    }
    if (!agree) errors.agree = 'Подтвердите согласие';
    if (Object.keys(errors).length) return;
    if (guest && !sent) {
      sent = true;
      return;
    }
    if (guest && code.trim() !== '1234') {
      errors.code = 'Неверный код. Тестовый код 1234';
      return;
    }
    if (!place || !doctor) return;
    if (moveId) portal.change((data) => {
      const old = data.appointments.find((item) => item.id === moveId);
      if (old) old.status = 'cancelled';
    });
    done = portal.book({
      patientId: guest ? 'guest' : portal.patient.id,
      dcode, doctor: doctor.name, department: place.departmentName, filial: place.filial, day, time, online,
      service: service || place.service || place.departmentName, price: servicePrice, comment,
    });
    top.scrollIntoView({ block: 'start' });
  }

  const servicePrice = $derived(services.find((item) => item.name === service)?.price ?? place?.price ?? null);

  /** Файл для календаря телефона */
  function calendar(item: Appointment) {
    const stamp = (clock: string) => `${item.day.replaceAll('-', '')}T${clock.replace(':', '')}00`;
    const [from, to] = item.time.split('-');
    const where = item.online ? 'Онлайн' : `${filialOf(item.filial)?.name}, ${filialOf(item.filial)?.address}`;
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Booking demo//RU', 'BEGIN:VEVENT', `UID:${item.id}@booking-demo`, `DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`, `SUMMARY:${item.doctor}, ${item.department}`, `LOCATION:${where.replaceAll(',', '\\,')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    link.download = 'priem.ics';
    link.click();
    URL.revokeObjectURL(link.href);
  }
</script>

<div bind:this={top} class="scroll-mt-28"></div>

{#if done}
  {@const info = filialOf(done.filial)}
  <section class="tile mx-auto max-w-3xl" aria-live="polite">
    <p class="grid size-16 place-content-center rounded-full bg-[#e3f6ec] text-[#14683f]"><Icon name="check" size={34} /></p>
    <h1 class="mt-5 text-[clamp(1.8rem,1.5rem+1.4vw,2.5rem)]">{moveId ? 'Запись перенесена' : 'Вы записаны на приём'}</h1>
    <dl class="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
      <div><dt class="text-sm text-mute">Когда</dt><dd class="text-xl font-semibold">{longDate(done.day)}, {done.time.slice(0, 5)}</dd></div>
      <div><dt class="text-sm text-mute">Врач</dt><dd class="text-xl font-semibold">{done.doctor}</dd><dd class="text-mute">{done.department}</dd></div>
      <div><dt class="text-sm text-mute">Где</dt><dd class="font-semibold">{done.online ? 'Онлайн консультация' : info?.name}</dd>{#if !done.online}<dd class="text-mute">{info?.address}</dd>{/if}</div>
      {#if done.price}<div><dt class="text-sm text-mute">Стоимость</dt><dd class="text-xl font-semibold">{rub(done.price)}</dd></div>{/if}
    </dl>
    <div class="mt-6 flex flex-wrap gap-3 print:hidden">
      {#if solo}{:else if portal.role === 'patient'}<a class="btn btn-book" href={url('/cabinet/records/')}>Мои записи</a>{:else}<button class="btn btn-book" onclick={() => portal.openLogin('/cabinet/records/')}>Войти и смотреть записи</button>{/if}
      <button class="btn btn-white" onclick={() => done && calendar(done)}>Добавить в календарь</button>
      <button class="btn btn-white" onclick={() => print()}>Распечатать талон</button>
    </div>
  </section>
{:else}
  <svelte:element this={page ? 'h1' : 'h3'} class={page ? 'text-[clamp(1.7rem,1.4rem+1.4vw,2.4rem)]' : 'text-2xl sm:text-3xl'}>Шаг {step}: {titles[step]}</svelte:element>

  <nav class="wizard mt-5" aria-label="Шаги записи">
    {#each [1, 2, 3, 4] as const as n (n)}
      <button aria-current={step === n ? 'step' : undefined} disabled={n >= step} onclick={() => go(n)}>
        <span class="step-dot size-7 {step === n ? 'step-dot-now' : ''}">{n}</span><span class={step === n ? '' : 'max-sm:sr-only'}>{short[n]}</span>
      </button>
    {/each}
  </nav>

  {#if step < 3}
    <div class="switch mt-6" role="tablist" aria-label="Как пройдёт приём">
      <button role="tab" aria-selected={!online} onclick={() => setOnline(false)}>Очный приём</button>
      <button role="tab" aria-selected={online} onclick={() => setOnline(true)}>Онлайн консультация</button>
    </div>
  {/if}

  {#if step === 1}
    <ul class="mt-6 grid gap-4 lg:grid-cols-2">
      {#each filials.filter((item) => findDoctors({ filial: item.key, online }).length) as item (item.key)}
        <li>
          <button class="tile flex h-full w-full flex-col gap-4 text-left min-[26rem]:flex-row min-[26rem]:gap-5" onclick={() => pickFilial(item.key)}>
            <img src={media(item.media)} alt="" class="size-24 shrink-0 rounded-3xl object-cover" />
            <span class="min-w-0 flex-1">
              <span class="flex items-start justify-between gap-4 text-xl leading-tight font-semibold">{item.name}<span class="tile-arrow"><Icon name="arrow" size={26} /></span></span>
              <span class="mt-2 block text-mute">{item.address}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
    <button class="btn btn-soft mt-5" onclick={() => { filial = ''; go(2); }}>Показать врачей всех клиник</button>
  {:else if step === 2}
    <div class="tile mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <label class="field"><span>Специализация и отделения</span><select bind:value={department} onchange={() => { service = ''; dcode = 0; }}><option value={0}>Любая специализация</option>{#each choices as item (item.id)}<option value={item.id}>{item.name}</option>{/each}</select></label>
      <label class="field"><span>Клиника</span><select bind:value={filial}><option value="">Любая клиника</option>{#each filials as item (item.key)}<option value={item.key}>{item.name}</option>{/each}</select></label>
      {#if way === 'service' || service}
        <label class="field"><span>Услуга</span><select bind:value={service}><option value="">{department ? 'Любая услуга' : 'Сначала выберите специализацию'}</option>{#each services as item (item.name)}<option value={item.name}>{item.name}{item.price ? `, ${rub(item.price)}` : ''}</option>{/each}</select></label>
      {:else}
        <label class="field"><span>Имя врача</span><input bind:value={text} placeholder="Фамилия" oninput={() => (dcode = 0)} /></label>
      {/if}
    </div>
    {#if department && departmentOf(department)?.note}<p class="note mt-4">{departmentOf(department)?.note.split('\n')[0]}</p>{/if}
    <p class="my-5 flex items-center gap-2 text-mute"><span class="text-accent"><Icon name="info" size={20} /></span>{found.length ? 'По вашим критериям найдены врачи' : 'По этим условиям врачей нет. Измените специализацию или клинику.'}</p>
    <div class="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
      {#each found as item (item.doctor.dcode)}<DoctorCard doctor={item.doctor} places={item.places} {online} {solo} onPick={(picked) => pickPlace(item.doctor.dcode, picked)} />{/each}
    </div>
  {:else if step === 3 && doctor && place}
    <div class="mt-6 grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <aside class="tile self-start">
        <Avatar name={doctor.name} image={doctor.media} class="size-24 text-2xl" />
        <h2 class="mt-4 text-xl">{doctor.name}</h2>
        <p class="mt-1 text-mute">{place.departmentName}</p>
        <p class="mt-3 text-sm">{online ? 'Онлайн консультация' : filialOf(place.filial)?.name}</p>
        {#if !online}<p class="text-sm text-mute">{filialOf(place.filial)?.address}</p>{/if}
        {#if servicePrice}<p class="mt-3 text-lg font-semibold">{service || place.service ? `${service || place.service}: ` : ''}{rub(servicePrice)}</p>{/if}
      </aside>
      <div class="min-w-0">
        {#if isClosed(place)}
          <p class="note">{place.note || departmentOf(place.department)?.note}</p>
        {:else}
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="switch" role="group" aria-label="Время суток">
              {#each [['any', 'Любое'], ['morning', 'Утро'], ['day', 'День'], ['evening', 'Вечер']] as const as [id, label] (id)}
                <button aria-selected={part === id} aria-pressed={part === id} onclick={() => (part = id)}>{label}</button>
              {/each}
            </div>
            <div class="flex items-center gap-1">
              <button class="icon-btn" disabled={week === 0} onclick={() => (week -= 1)} aria-label="Предыдущая неделя"><Icon name="back" /></button>
              <span class="min-w-44 text-center font-semibold">{dayMonth(days[0])} — {dayMonth(days[6])}</span>
              <button class="icon-btn text-accent" disabled={week >= 5} onclick={() => (week += 1)} aria-label="Следующая неделя"><Icon name="arrow" /></button>
            </div>
          </div>
          <div class="scroll-x mt-4 gap-2 pb-1">
            {#each days as item (item)}
              {@const free = daySlots(dcode, place.filial, item, taken(item)).filter((slot) => slot.free).length}
              <button class="day flex-1" aria-pressed={day === item} disabled={!free} onclick={() => { day = item; time = ''; }}>
                <span class="text-sm">{weekday(item)}</span><span class="text-xl font-semibold">{parseIso(item).getDate()}</span><span class="text-xs">{free ? `${free} св.` : 'нет'}</span>
              </button>
            {/each}
          </div>
          <div class="mt-5" aria-live="polite">
            {#if day}<p class="mb-3 font-semibold">{longDate(day)}, {weekday(day)}</p>{/if}
            {#if slots.length}
              <div class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
                {#each slots as slot (slot.time)}<button class="slot" disabled={!slot.free} aria-pressed={time === slot.time} onclick={() => (time = slot.time)}>{slot.time.replace('-', ' – ')}</button>{/each}
              </div>
            {:else}<p class="text-mute">{day ? 'В это время суток приёма нет. Выберите другое.' : 'В ближайшие три недели свободного времени нет.'}</p>{/if}
          </div>
          <div class="sticky bottom-0 mt-6 flex flex-wrap gap-3 bg-white py-4">
            <button class="btn btn-line" onclick={() => go(2)}>Назад</button>
            <button class="btn btn-book" disabled={!time} onclick={() => go(4)}>Продолжить</button>
          </div>
        {/if}
      </div>
    </div>
  {:else if step === 4 && doctor && place}
    <form class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]" onsubmit={confirm} novalidate>
      <div class="grid content-start gap-5">
        {#if !solo && portal.role === 'patient'}
          <label class="field">
            <span>Кого записываем</span>
            <select value={portal.patient.id} onchange={(event) => portal.choose(event.currentTarget.value)}>{#each portal.data.patients as item (item.id)}<option value={item.id}>{fullName(item)}, {item.relation.toLowerCase()}</option>{/each}</select>
          </label>
        {:else}
          {#if !solo}<p class="rounded-2xl bg-card px-4 py-3">Есть кабинет? <button type="button" class="link" onclick={() => portal.openLogin('stay')}>Войдите</button>, и данные подставятся сами.</p>{/if}
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="field"><span>Фамилия</span><input bind:value={who.last} aria-invalid={!!errors.last} autocomplete="family-name" />{#if errors.last}<small>{errors.last}</small>{/if}</label>
            <label class="field"><span>Имя</span><input bind:value={who.first} aria-invalid={!!errors.first} autocomplete="given-name" />{#if errors.first}<small>{errors.first}</small>{/if}</label>
            <label class="field"><span>Телефон</span><input value={who.phone} oninput={(event) => (who.phone = event.currentTarget.value = phoneMask(event.currentTarget.value))} inputmode="tel" placeholder="+7" aria-invalid={!!errors.phone} />{#if errors.phone}<small>{errors.phone}</small>{/if}</label>
            {#if sent}<label class="field"><span>Код из СМС (тестовый: 1234)</span><input bind:value={code} inputmode="numeric" aria-invalid={!!errors.code} />{#if errors.code}<small>{errors.code}</small>{/if}</label>{/if}
          </div>
        {/if}
        <label class="field"><span>Комментарий для врача, если нужен</span><textarea bind:value={comment} rows="3"></textarea></label>
        {#if place.note}<p class="note">{place.note}</p>{/if}
        <div>
          <label class="check"><input type="checkbox" bind:checked={agree} /> <span>Согласен на обработку персональных данных и с {#if solo}публичной офертой{:else}<a class="link" href={url('/privacy/')}>публичной офертой</a>{/if}</span></label>
          {#if errors.agree}<p class="mt-2 text-sm text-[#c23a3a]">{errors.agree}</p>{/if}
        </div>
        <div class="flex flex-wrap gap-3">
          <button type="button" class="btn btn-line" onclick={() => go(3)}>Назад</button>
          <button class="btn btn-book">{(solo || portal.role !== 'patient') && !sent ? 'Получить код' : 'Записаться'}</button>
        </div>
      </div>
      <aside class="tile self-start">
        <p class="text-sm text-mute">Вы записываетесь</p>
        <p class="mt-1 text-2xl leading-tight font-semibold">{longDate(day)}<br />{time.replace('-', ' – ')}</p>
        <div class="mt-5 flex items-center gap-4"><Avatar name={doctor.name} image={doctor.media} /><div><p class="leading-tight font-semibold">{doctor.name}</p><p class="text-mute">{place.departmentName}</p></div></div>
        <p class="mt-5">{online ? 'Онлайн консультация' : filialOf(place.filial)?.name}</p>
        {#if !online}<p class="text-mute">{filialOf(place.filial)?.address}</p>{/if}
        {#if servicePrice}<p class="mt-5 flex items-baseline justify-between gap-4 border-t border-line pt-4"><span class="text-mute">{service || place.service || 'Приём'}</span><span class="text-xl font-semibold whitespace-nowrap">{rub(servicePrice)}</span></p>{/if}
      </aside>
    </form>
  {/if}
{/if}

<script lang="ts">
  import { daySlots, doctorOf, filialOf } from './catalog';
  import { addDays, dayMonth, dotted, iso, longDate, parseIso, today, weekday } from './format';
  import { fullName, portal } from './session.svelte';
  import { url } from '../lib/url';
  import Avatar from './ui/Avatar.svelte';
  import Dialog from './ui/Dialog.svelte';
  import Icon from './ui/Icon.svelte';

  // Тестовый сотрудник: врач из демо-базы
  const dcode = 10000002;
  const filial = '1-0';
  const doctor = doctorOf(dcode)!;

  let tab = $state<'timesheet' | 'schedule' | 'patient' | 'reports' | 'messages' | 'profile'>('timesheet');
  let day = $state(today());
  let week = $state(0);
  let query = $state('');
  let stuck = $state('');
  let report = $state('');
  let visitOpen = $state(false);
  let visit = $state({ time: '', name: '', note: '' });

  const tabs = [
    ['timesheet', 'График работы', 'calendar'],
    ['schedule', 'Расписание', 'clock'],
    ['patient', 'Пациент', 'profile'],
    ['reports', 'Отчёты', 'reports'],
    ['messages', 'Уведомления', 'notices'],
    ['profile', 'Профиль', 'info'],
  ] as const;

  const days = $derived(Array.from({ length: 7 }, (_, i) => iso(addDays(new Date(), week * 7 + i))));
  const names = ['Петров П. П.', 'Сидорова А. И.', 'Кузнецов Д. С.', 'Волкова М. Р.', 'Зайцев О. Л.', 'Орлова Е. В.'];

  function visits(date: string) {
    return daySlots(dcode, filial, date).map((slot, i) => {
      const own = portal.data.appointments.find((item) => item.dcode === dcode && item.day === date && item.time === slot.time && item.status !== 'cancelled');
      const patient = own ? portal.data.patients.find((item) => item.id === own.patientId) : null;
      return { time: slot.time, busy: !slot.free || !!own, name: own ? (patient ? fullName(patient) : 'Пациент без кабинета') : slot.free ? '' : names[(i + parseIso(date).getDate()) % names.length], own };
    });
  }
  const list = $derived(visits(day));
  const patients = $derived(portal.data.patients.filter((item) => !query.trim() || fullName(item).toLowerCase().includes(query.trim().toLowerCase())));
  const chosen = $derived(portal.data.patients.find((item) => item.id === stuck));

  function makeReport() {
    const rows = days.map((date) => {
      const all = visits(date);
      return `${dotted(date)}  приёмов: ${all.filter((item) => item.busy).length} из ${all.length}`;
    });
    report = ['Загрузка врача', doctor.name, ...rows, '', 'Тестовый отчёт.'].join('\n');
  }
</script>

{#if portal.role !== 'employee'}
  <div class="tile mx-auto max-w-xl text-center">
    <h1 class="text-3xl">Личный кабинет сотрудника</h1>
    <p class="mt-3 text-mute">Вход тестовый: выберите «Вход для сотрудников» или зайдите сразу.</p>
    <div class="mt-6 flex flex-wrap justify-center gap-3"><button class="btn btn-book" onclick={() => portal.login('employee')}>Войти как тестовый врач</button><button class="btn btn-white" onclick={() => portal.openLogin('/employee/')}>Войти по логину</button></div>
  </div>
{:else}
  <div class="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
    <aside class="min-w-0">
      <div class="mb-4 flex items-center gap-4"><Avatar name={doctor.name} image={doctor.media} /><div><p class="leading-tight font-semibold">{doctor.name}</p><p class="text-sm text-mute">{doctor.places[0].departmentName}</p></div></div>
      <nav class="scroll-x gap-2 lg:block" aria-label="Разделы сотрудника">
        {#each tabs as [id, title, icon] (id)}
          <button class="flex min-h-12 shrink-0 items-center gap-3 rounded-2xl px-4 font-semibold lg:w-full {tab === id ? 'bg-soft text-link' : 'text-mute hover:bg-card'}" aria-current={tab === id ? 'page' : undefined} onclick={() => (tab = id)}><Icon name={icon} size={20} />{title}</button>
        {/each}
      </nav>
    </aside>
    <div class="min-w-0">
      <h1 class="text-[clamp(1.8rem,1.5rem+1.4vw,2.5rem)]">{tabs.find((item) => item[0] === tab)?.[1]}</h1>
      {#if tab === 'timesheet'}
        <div class="mt-5 flex items-center gap-1"><button class="icon-btn" disabled={week === 0} onclick={() => (week -= 1)} aria-label="Предыдущая неделя"><Icon name="back" /></button><span class="min-w-48 text-center font-semibold">{dayMonth(days[0])} — {dayMonth(days[6])}</span><button class="icon-btn text-accent" onclick={() => (week += 1)} aria-label="Следующая неделя"><Icon name="arrow" /></button></div>
        <ul class="mt-4 grid gap-3">
          {#each days as date (date)}
            {@const all = visits(date)}
            <li><button class="row-card flex w-full flex-wrap items-center justify-between gap-4 text-left hover:bg-soft" disabled={!all.length} onclick={() => { day = date; tab = 'schedule'; }}><span><span class="text-xl font-semibold">{dayMonth(date)}, {weekday(date)}</span><span class="block text-mute">{all.length ? `${all[0].time.slice(0, 5)} – ${all[all.length - 1].time.slice(6)}, ${filialOf(filial)?.name}` : 'Выходной'}</span></span>{#if all.length}<span class="tag">Занято {all.filter((item) => item.busy).length} из {all.length}</span>{/if}</button></li>
          {/each}
        </ul>
      {:else if tab === 'schedule'}
        <label class="field mt-5 max-w-xs"><span>День</span><input type="date" bind:value={day} /></label>
        <ul class="mt-4 grid gap-2">
          {#each list as item (item.time)}
            <li class="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl px-5 py-3 {item.busy ? 'bg-card' : 'bg-[#ebf8f1]'}"><span class="w-28 font-semibold tabular-nums">{item.time.replace('-', ' – ')}</span><span class="min-w-0 flex-1 basis-36">{item.busy ? item.name : 'Свободно'}</span>{#if item.own}<span class="tag tag-good">Запись с портала</span>{/if}{#if item.busy}<button class="btn btn-white min-h-10 px-4 py-1.5 text-sm" onclick={() => { visit = { time: item.time, name: item.name, note: '' }; visitOpen = true; }}>Открыть приём</button>{/if}</li>
          {:else}<li class="row-card text-mute">В этот день приёма нет.</li>{/each}
        </ul>
      {:else if tab === 'patient'}
        <label class="field mt-5 max-w-lg"><span>Поиск пациента</span><input bind:value={query} placeholder="Фамилия" /></label>
        <ul class="mt-4 grid gap-3">{#each patients as item (item.id)}<li class="row-card flex flex-wrap items-center justify-between gap-3"><span><span class="text-lg font-semibold">{fullName(item)}</span><span class="block text-mute">{dotted(item.birth)}, {item.phone}</span></span><button class="btn {stuck === item.id ? 'btn-white' : 'btn-book'} min-h-11 px-4 py-2" onclick={() => (stuck = stuck === item.id ? '' : item.id)}>{stuck === item.id ? 'Снять выбор' : 'Выбрать'}</button></li>{/each}</ul>
        {#if chosen}<section class="row-card mt-4"><h2 class="text-2xl">{fullName(chosen)}</h2><p class="mt-3 font-semibold">Последние приёмы</p><ul class="mt-1">{#each portal.data.history as item (item.id)}<li class="text-mute">{dotted(item.day)}, {item.title}</li>{/each}</ul><a class="btn btn-soft mt-4" href={url('/booking/?way=doctor')}>Записать пациента</a></section>{/if}
      {:else if tab === 'reports'}
        <p class="mt-4 text-mute">Загрузка на выбранную неделю: {dayMonth(days[0])} — {dayMonth(days[6])}</p>
        <button class="btn btn-book mt-4" onclick={makeReport}>Сформировать</button>
        {#if report}<pre class="row-card mt-4 font-sans whitespace-pre-wrap" aria-live="polite">{report}</pre>{/if}
      {:else if tab === 'messages'}
        <ul class="mt-5 grid gap-3">{#each portal.data.messages as item (item.id)}<li class="row-card"><p class="flex justify-between gap-4"><span class="font-semibold">{item.topic}</span><span class="text-sm text-mute">{dotted(item.day)}</span></p><p class="mt-1">{item.text}</p></li>{:else}<li class="row-card text-mute">Сообщений из формы обратной связи пока нет.</li>{/each}</ul>
      {:else}
        <div class="row-card mt-5"><p class="text-xl font-semibold">{doctor.name}</p><p class="mt-1 text-mute">{doctor.places.map((item) => `${item.departmentName}, ${filialOf(item.filial)?.name}`).join('; ')}</p>{#if doctor.about}<p class="mt-4 whitespace-pre-line">{doctor.about.slice(0, 600)}</p>{/if}</div>
      {/if}
    </div>
  </div>
  <Dialog bind:open={visitOpen} title="Приём {visit.time.slice(0, 5)}">
    <p class="text-lg font-semibold">{visit.name}</p><p class="text-mute">{longDate(day)}</p>
    <label class="field mt-4"><span>Заметка врача</span><textarea rows="4" bind:value={visit.note}></textarea></label>
    <p class="note mt-4">В тестовом режиме заметка не сохраняется в карту.</p>
    <button class="btn btn-book mt-4" onclick={() => (visitOpen = false)}>Завершить приём</button>
  </Dialog>
{/if}

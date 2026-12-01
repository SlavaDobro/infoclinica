<script lang="ts">
  import { url } from '../lib/url';
  import { departmentOf, doctorOf, filialOf } from './catalog';
  import Avatar from './ui/Avatar.svelte';
  import Dialog from './ui/Dialog.svelte';
  import Icon from './ui/Icon.svelte';
  import { dotted, emailOk, longDate, phoneMask, phoneOk, rub, today, weekday } from './format';
  import DoctorCard from './DoctorCard.svelte';
  import { sections } from './sections';
  import type { Appointment, Data } from './seed';
  import { fullName, portal } from './session.svelte';

  let { section }: { section: string } = $props();
  const current = $derived(sections.find((item) => item.id === section) ?? sections[0]);
  const data = $derived(portal.data);

  // ---------- записи ----------
  let past = $state(false);
  const mine = $derived(data.appointments.filter((item) => item.patientId === portal.patient.id));
  const upcoming = $derived(mine.filter((item) => item.day >= today() && (item.status === 'planned' || item.status === 'confirmed')).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time)));
  const finished = $derived(mine.filter((item) => !upcoming.includes(item)).sort((a, b) => b.day.localeCompare(a.day)));
  const statuses = { planned: 'Запланирован', confirmed: 'Подтверждён', done: 'Состоялся', cancelled: 'Отменён' };

  let cancelling = $state<Appointment | null>(null);
  let cancelOpen = $state(false);
  let reason = $state('Не смогу прийти');
  let rating = $state<Appointment | null>(null);
  let rateOpen = $state(false);
  let rate = $state(0);
  let conf = $state(false);
  let confFor = $state<Appointment | null>(null);

  const setStatus = (id: string, status: Appointment['status']) =>
    portal.change((d) => {
      const item = d.appointments.find((x) => x.id === id);
      if (item) item.status = status;
    });

  function cancel() {
    if (!cancelling) return;
    const { id, doctor } = cancelling;
    setStatus(id, 'cancelled');
    portal.change(() => portal.notify('Запись отменена', doctor));
    cancelOpen = false;
  }

  // ---------- вызов на дом ----------
  let call = $state({ open: false, day: today(), part: 'С 8 до 12', address: '', reason: '', error: '' });
  function addCall(event: SubmitEvent) {
    event.preventDefault();
    if (!call.address.trim() || !call.reason.trim()) return (call.error = 'Заполните адрес и причину');
    portal.change((d) => {
      d.homeCalls.unshift({ id: portal.id(), day: call.day, part: call.part, address: call.address, reason: call.reason, status: 'Принят' });
      portal.notify('Вызов врача принят', `${dotted(call.day)}, ${call.part.toLowerCase()}`);
    });
    call = { open: false, day: today(), part: 'С 8 до 12', address: '', reason: '', error: '' };
  }

  // ---------- история ----------
  let protocol = $state<Data['history'][number] | null>(null);
  let protocolOpen = $state(false);
  function download(name: string, body: string) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/plain;charset=utf-8' }));
    link.download = `${name}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }
  const protocolText = (item: Data['history'][number]) =>
    [item.title, `${dotted(item.day)}, ${item.doctor}`, '', ...item.text.flatMap((part) => [part.title, part.body, ''])].join('\n');

  // ---------- платежи ----------
  let paying = $state<Data['payments'][number] | null>(null);
  let payOpen = $state(false);
  let useBonus = $state(false);
  const balance = $derived(data.bonuses.reduce((sum, item) => sum + item.amount, 0));
  const discount = $derived(paying && useBonus ? Math.min(balance, Math.floor(paying.amount * 0.3)) : 0);
  function pay() {
    if (!paying) return;
    const { id, title, amount } = paying;
    portal.change((d) => {
      const item = d.payments.find((x) => x.id === id);
      if (item) {
        item.paid = true;
        item.paidDay = today();
      }
      if (discount) d.bonuses.unshift({ id: portal.id(), day: today(), title: `Списано при оплате: ${title}`, amount: -discount });
      d.bonuses.unshift({ id: portal.id(), day: today(), title: `Начислено: ${title}`, amount: Math.round((amount - discount) * 0.05) });
    });
    payOpen = false;
    useBonus = false;
  }

  // ---------- отчёты ----------
  let report = $state({ kind: 'Справка об оплате медицинских услуг', from: '', to: today(), ready: '' });
  function makeReport(event: SubmitEvent) {
    event.preventDefault();
    const list = data.payments.filter((item) => item.paid && (!report.from || (item.paidDay ?? '') >= report.from) && (item.paidDay ?? '') <= report.to);
    const visits = finished.filter((item) => item.status === 'done' && (!report.from || item.day >= report.from) && item.day <= report.to);
    report.ready = [report.kind, fullName(portal.patient), `Период: ${report.from ? dotted(report.from) : 'с начала'} – ${dotted(report.to)}`, '',
      ...(report.kind.startsWith('Справка') ? [...list.map((item) => `${dotted(item.paidDay ?? item.day)}  ${item.title}  ${rub(item.amount)}`), '', `Итого: ${rub(list.reduce((sum, item) => sum + item.amount, 0))}`] : visits.map((item) => `${dotted(item.day)}  ${item.department}  ${item.doctor}`)),
      '', 'Тестовый документ.'].join('\n');
  }

  // ---------- анкеты, документы ----------
  let survey = $state<Data['surveys'][number] | null>(null);
  let surveyOpen = $state(false);
  let answers = $state<Record<string, string>>({});
  function saveSurvey(event: SubmitEvent) {
    event.preventDefault();
    const id = survey?.id;
    portal.change((d) => {
      const item = d.surveys.find((x) => x.id === id);
      if (item) {
        item.answers = { ...answers };
        item.done = item.questions.every((q) => answers[q.id]);
      }
    });
    surveyOpen = false;
  }
  let paper = $state<Data['documents'][number] | null>(null);
  let paperOpen = $state(false);
  let signCode = $state('');
  let signError = $state('');
  function sign() {
    if (signCode.trim() !== '1234') return (signError = 'Неверный код. Тестовый код 1234');
    const id = paper?.id;
    portal.change((d) => {
      const item = d.documents.find((x) => x.id === id);
      if (item) {
        item.signed = true;
        item.signedDay = today();
      }
    });
    paperOpen = false;
    signCode = signError = '';
  }

  // ---------- самоконтроль ----------
  let measure = $state({ kind: 'Давление', value: '', error: '' });
  function addMeasure(event: SubmitEvent) {
    event.preventDefault();
    const ok = measure.kind === 'Давление' ? /^\d{2,3}\/\d{2,3}$/.test(measure.value.trim()) : /^\d+([.,]\d+)?$/.test(measure.value.trim());
    if (!ok) return (measure.error = measure.kind === 'Давление' ? 'Например, 120/80' : 'Введите число');
    portal.change((d) => d.measures.unshift({ id: portal.id(), day: today(), kind: measure.kind, value: measure.value.trim() }));
    measure = { kind: measure.kind, value: '', error: '' };
  }

  // ---------- профиль ----------
  let profile = $state({ ...portal.patient });
  let profileNote = $state('');
  let profileError = $state('');
  $effect(() => {
    profile = { ...portal.patient };
  });
  function saveProfile(event: SubmitEvent) {
    event.preventDefault();
    profileNote = profileError = '';
    if (!phoneOk(profile.phone)) return (profileError = 'Введите телефон полностью');
    if (!emailOk(profile.email)) return (profileError = 'Проверьте почту');
    const next = { ...profile };
    portal.change((d) => {
      const i = d.patients.findIndex((item) => item.id === next.id);
      if (i >= 0) d.patients[i] = next;
    });
    profileNote = 'Изменения сохранены';
  }
  let relative = $state({ open: false, last: '', first: '', middle: '', birth: '', relation: 'Ребёнок', error: '' });
  function addRelative(event: SubmitEvent) {
    event.preventDefault();
    if (!relative.last.trim() || !relative.first.trim() || !relative.birth) return (relative.error = 'Заполните фамилию, имя и дату рождения');
    portal.change((d) => d.patients.push({ id: portal.id(), last: relative.last, first: relative.first, middle: relative.middle, gender: 'f', birth: relative.birth, phone: portal.patient.phone, email: portal.patient.email, relation: relative.relation, noCalls: false }));
    relative = { open: false, last: '', first: '', middle: '', birth: '', relation: 'Ребёнок', error: '' };
  }

  const counter = (id: string) => (id === 'notices' ? portal.unread : id === 'payments' ? portal.unpaid : id === 'documents' ? data.documents.filter((item) => !item.signed).length : id === 'surveys' ? data.surveys.filter((item) => !item.done).length : 0);
</script>

{#snippet empty(text: string)}
  <div class="row-card text-center text-mute">{text}</div>
{/snippet}

{#if portal.role !== 'patient'}
  <div class="tile mx-auto max-w-xl text-center">
    <h1 class="text-3xl">{current.title}</h1>
    <p class="mt-3 text-mute">Раздел доступен после входа в личный кабинет.</p>
    <button class="btn btn-book mt-6" onclick={() => portal.openLogin(`/cabinet/${section}/`)}>Войти в кабинет</button>
  </div>
{:else}
  <div class="grid gap-x-8 gap-y-6 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
    <aside class="min-w-0">
      <label class="field mb-4"><span>Пациент</span><select value={portal.patient.id} onchange={(event) => portal.choose(event.currentTarget.value)}>{#each data.patients as item (item.id)}<option value={item.id}>{item.first} {item.last}, {item.relation.toLowerCase()}</option>{/each}</select></label>
      <label class="field lg:hidden"><span>Раздел кабинета</span><select value={section} onchange={(event) => (location.href = url(`/cabinet/${event.currentTarget.value}/`))}>{#each sections as item (item.id)}<option value={item.id}>{item.title}{counter(item.id) ? ` (${counter(item.id)})` : ''}</option>{/each}</select></label>
      <nav class="side hidden lg:block" aria-label="Разделы кабинета">
        {#each sections as item (item.id)}
          <a href={url(`/cabinet/${item.id}/`)} aria-current={item.id === section ? 'page' : undefined}><Icon name={item.icon} size={20} /><span class="flex-1">{item.title}</span>{#if counter(item.id)}<span class="badge">{counter(item.id)}</span>{/if}</a>
        {/each}
      </nav>
    </aside>

    <div class="min-w-0">
      <h1 class="text-[clamp(1.8rem,1.5rem+1.400vw,2.500rem)]">{current.title}</h1>
      <div class="mt-6 grid gap-4">
        {#if section === 'records'}
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="switch" role="tablist" aria-label="Какие записи"><button role="tab" aria-selected={!past} onclick={() => (past = false)}>Текущие записи</button><button role="tab" aria-selected={past} onclick={() => (past = true)}>Прошлые записи</button></div>
            <a class="btn btn-book" href={url('/booking/')}>Записаться на приём</a>
          </div>
          {#each past ? finished : upcoming as item (item.id)}
            <article class="row-card">
              <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div class="flex min-w-0 gap-4"><Avatar name={item.doctor} image={doctorOf(item.dcode)?.media} />
                  <div class="min-w-0"><p class="text-xl font-semibold">{longDate(item.day)}, {weekday(item.day)}, {item.time.slice(0, 5)}</p><p class="mt-1">{item.doctor}, {item.department.toLowerCase()}</p><p class="text-mute">{item.online ? 'Онлайн консультация' : `${filialOf(item.filial)?.name}, ${filialOf(item.filial)?.address}`}</p></div>
                </div>
                <span class="tag {item.status === 'cancelled' ? 'tag-off' : item.status === 'planned' ? '' : 'tag-good'}">{statuses[item.status]}</span>
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                {#if !past}
                  {#if item.online}<button class="btn btn-book min-h-11 px-4 py-2" onclick={() => { confFor = item; conf = true; }}><Icon name="video" size={20} /><span class="ml-2">Войти в приём</span></button>{/if}
                  {#if item.status === 'planned'}<button class="btn btn-soft min-h-11 px-4 py-2" onclick={() => setStatus(item.id, 'confirmed')}>Подтвердить</button>{/if}
                  <a class="btn btn-white min-h-11 px-4 py-2" href={url(`/booking/?doctor=${item.dcode}&filial=${item.filial}&move=${item.id}${item.online ? '&online=1' : ''}`)}>Перенести</a>
                  <button class="btn btn-white min-h-11 px-4 py-2" onclick={() => { cancelling = item; cancelOpen = true; }}>Отменить</button>
                {:else}
                  {#if item.status === 'done'}<button class="btn btn-soft min-h-11 px-4 py-2" onclick={() => { rating = item; rate = item.rate ?? 0; rateOpen = true; }}>{item.rate ? `Ваша оценка: ${item.rate}` : 'Оценить приём'}</button>{/if}
                  <a class="btn btn-white min-h-11 px-4 py-2" href={url(`/booking/?doctor=${item.dcode}&filial=${item.filial}`)}>Записаться снова</a>
                {/if}
              </div>
            </article>
          {:else}{@render empty(past ? 'Прошлых записей нет.' : 'Записей нет. Выберите врача и время.')}{/each}
        {:else if section === 'home-calls'}
          <button class="btn btn-book justify-self-start" onclick={() => (call.open = true)}>Вызвать врача на дом</button>
          {#each data.homeCalls as item (item.id)}
            <article class="row-card flex flex-wrap justify-between gap-4"><div><p class="text-xl font-semibold">{longDate(item.day)}, {item.part.toLowerCase()}</p><p class="mt-1">{item.reason}</p><p class="text-mute">{item.address}</p></div><span class="tag self-start">{item.status}</span></article>
          {:else}{@render empty('Вызовов пока не было.')}{/each}
        {:else if section === 'history'}
          {#each data.history as item (item.id)}
            <article class="row-card flex flex-wrap items-center justify-between gap-4"><div class="min-w-0"><p class="text-sm text-mute">{longDate(item.day)}, {item.kind.toLowerCase()}</p><p class="text-xl font-semibold">{item.title}</p><p class="text-mute">{item.doctor}</p></div>
              <div class="flex flex-wrap gap-2"><button class="btn btn-soft min-h-11 px-4 py-2" onclick={() => { protocol = item; protocolOpen = true; }}>Открыть</button><button class="btn btn-white min-h-11 px-4 py-2" onclick={() => download(item.title, protocolText(item))}>Скачать</button></div></article>
          {:else}{@render empty('После приёмов здесь появятся заключения.')}{/each}
        {:else if section === 'payments'}
          {#each data.payments as item (item.id)}
            <article class="row-card flex flex-wrap items-center justify-between gap-4"><div class="min-w-0"><p class="text-sm text-mute">{longDate(item.day)}</p><p class="text-lg font-semibold">{item.title}</p></div>
              <div class="flex flex-wrap items-center gap-4"><span class="text-xl font-semibold tabular-nums">{rub(item.amount)}</span>{#if item.paid}<span class="tag tag-good">Оплачен {dotted(item.paidDay ?? item.day)}</span>{:else}<button class="btn btn-book min-h-11 px-5 py-2" onclick={() => { paying = item; payOpen = true; }}>Оплатить</button>{/if}</div></article>
          {:else}{@render empty('Счетов нет.')}{/each}
        {:else if section === 'dispans'}
          {#each data.dispans as item (item.id)}
            <article class="row-card flex flex-wrap items-center justify-between gap-4"><div><p class="text-xl font-semibold">{item.title}</p><p class="text-mute">{item.doctor}, на учёте с {dotted(item.since)}</p></div><div class="flex flex-wrap items-center gap-3"><span class="tag">Следующий осмотр {dotted(item.next)}</span><a class="btn btn-book min-h-11 px-4 py-2" href={url('/booking/?way=doctor')}>Записаться</a></div></article>
          {:else}{@render empty('Вы не состоите на диспансерном учёте.')}{/each}
        {:else if section === 'bonuses'}
          <div class="on-blue bubbles rounded-4xl bg-accent p-7 text-white"><p class="text-lg">Доступно бонусов</p><p class="text-6xl font-semibold tracking-tight tabular-nums">{balance}</p><p class="mt-2">Бонусами можно оплатить до 30% счёта.</p></div>
          {#each data.bonuses as item (item.id)}<div class="row-card flex items-center justify-between gap-4 py-4"><div><p class="font-semibold">{item.title}</p><p class="text-sm text-mute">{longDate(item.day)}</p></div><span class="shrink-0 text-xl font-semibold whitespace-nowrap tabular-nums {item.amount > 0 ? 'text-[#14683f]' : ''}">{item.amount > 0 ? '+' : ''}{item.amount}</span></div>{:else}{@render empty('Бонусы появятся после первой оплаты.')}{/each}
        {:else if section === 'referrals'}
          {#each data.referrals as item (item.id)}
            <article class="row-card flex flex-wrap items-center justify-between gap-4"><div><p class="text-sm text-mute">от {longDate(item.day)}, действует до {dotted(item.until)}</p><p class="text-xl font-semibold">{item.title}</p><p class="text-mute">{item.from}</p></div>{#if item.done}<span class="tag tag-off">Использовано</span>{:else}<a class="btn btn-book" href={url(`/booking/?department=${item.department}`)}>Записаться в отделение «{departmentOf(item.department)?.name}»</a>{/if}</article>
          {:else}{@render empty('Направлений нет.')}{/each}
        {:else if section === 'prescriptions'}
          {#each data.prescriptions as item (item.id)}
            <label class="row-card flex cursor-pointer items-start gap-4"><input type="checkbox" class="mt-1 size-6 accent-accent" checked={item.done} onchange={() => portal.change((d) => { const x = d.prescriptions.find((y) => y.id === item.id); if (x) x.done = !x.done; })} /><span class="min-w-0"><span class="block text-xl font-semibold {item.done ? 'text-mute line-through' : ''}">{item.title}</span><span class="block">{item.dose}</span><span class="block text-mute">{dotted(item.from)} – {dotted(item.until)}, {item.doctor}</span></span></label>
          {:else}{@render empty('Назначений нет.')}{/each}
        {:else if section === 'reports'}
          <form class="row-card grid gap-4 sm:grid-cols-2" onsubmit={makeReport}>
            <label class="field sm:col-span-2"><span>Вид отчёта</span><select bind:value={report.kind}><option>Справка об оплате медицинских услуг</option><option>История посещений</option></select></label>
            <label class="field"><span>С даты</span><input type="date" bind:value={report.from} /></label><label class="field"><span>По дату</span><input type="date" bind:value={report.to} /></label>
            <button class="btn btn-book justify-self-start">Сформировать</button>
          </form>
          {#if report.ready}<div class="row-card" aria-live="polite"><pre class="font-sans whitespace-pre-wrap">{report.ready}</pre><button class="btn btn-white mt-4" onclick={() => download(report.kind, report.ready)}>Скачать</button></div>{/if}
        {:else if section === 'benefits'}
          {#each data.benefits as item (item.id)}<article class="row-card flex flex-wrap items-center justify-between gap-4"><div><p class="text-sm text-mute">{item.kind} № {item.number}</p><p class="text-xl font-semibold">{item.title}</p><p class="text-mute">Действует до {dotted(item.until)}</p></div><span class="tag {item.until >= today() ? 'tag-good' : 'tag-off'}">{item.until >= today() ? 'Действует' : 'Истёк'}</span></article>{:else}{@render empty('Рецептов и льгот нет.')}{/each}
        {:else if section === 'surveys'}
          {#each data.surveys as item (item.id)}<article class="row-card flex flex-wrap items-center justify-between gap-4"><div><p class="text-xl font-semibold">{item.title}</p><p class="text-mute">{item.about}</p></div><button class="btn {item.done ? 'btn-white' : 'btn-book'}" onclick={() => { survey = item; answers = { ...item.answers }; surveyOpen = true; }}>{item.done ? 'Изменить ответы' : 'Заполнить'}</button></article>{:else}{@render empty('Анкет нет.')}{/each}
        {:else if section === 'documents'}
          {#each data.documents as item (item.id)}<article class="row-card flex flex-wrap items-center justify-between gap-4"><div><p class="text-sm text-mute">{longDate(item.day)}</p><p class="text-xl font-semibold">{item.title}</p></div><div class="flex flex-wrap items-center gap-3">{#if item.signed}<span class="tag tag-good">Подписан {dotted(item.signedDay ?? item.day)}</span>{/if}<button class="btn {item.signed ? 'btn-white' : 'btn-book'}" onclick={() => { paper = item; paperOpen = true; }}>{item.signed ? 'Открыть' : 'Подписать'}</button></div></article>{:else}{@render empty('Документов нет.')}{/each}
        {:else if section === 'plans'}
          {#each data.plans as item (item.id)}<article class="row-card"><p class="text-xl font-semibold">{item.title}</p><p class="mt-1">{item.company}{item.number ? `, ${item.number}` : ''}</p><p class="text-mute">{item.clinics}{item.until ? `, до ${dotted(item.until)}` : ''}</p></article>{:else}{@render empty('Прикреплений нет.')}{/each}
        {:else if section === 'notices'}
          {#if portal.unread}<button class="btn btn-soft justify-self-start" onclick={() => portal.change((d) => d.notices.forEach((item) => (item.read = true)))}>Прочитать все</button>{/if}
          {#each data.notices as item (item.id)}<button class="row-card text-left {item.read ? '' : 'bg-soft'}" onclick={() => portal.change((d) => { const x = d.notices.find((y) => y.id === item.id); if (x) x.read = true; })}><span class="flex items-baseline justify-between gap-4"><span class="text-lg font-semibold">{item.title}</span><span class="shrink-0 text-sm text-mute">{dotted(item.day)}</span></span><span class="mt-1 block text-mute">{item.text}</span></button>{:else}{@render empty('Уведомлений нет.')}{/each}
        {:else if section === 'vaccines'}
          {#each data.vaccines as item (item.id)}<article class="row-card flex flex-wrap items-center justify-between gap-4"><div><p class="text-xl font-semibold">{item.title}</p><p class="text-mute">{item.drug}, {dotted(item.day)}</p></div><span class="tag">Следующая {dotted(item.next)}</span></article>{:else}{@render empty('Прививок пока нет.')}{/each}
        {:else if section === 'monitoring'}
          <form class="row-card grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]" onsubmit={addMeasure} novalidate>
            <label class="field"><span>Показатель</span><select bind:value={measure.kind} onchange={() => (measure.error = '')}><option>Давление</option><option>Пульс</option><option>Температура</option><option>Вес, кг</option><option>Сахар, ммоль/л</option></select></label>
            <label class="field"><span>Значение</span><input bind:value={measure.value} placeholder={measure.kind === 'Давление' ? '120/80' : ''} aria-invalid={!!measure.error} />{#if measure.error}<small>{measure.error}</small>{/if}</label>
            <button class="btn btn-book sm:mt-6.5">Добавить</button>
          </form>
          {#each data.measures as item (item.id)}<div class="row-card flex items-center justify-between gap-4 py-4"><span><span class="font-semibold">{item.kind}</span> <span class="text-mute">{longDate(item.day)}</span></span><span class="shrink-0 text-xl font-semibold whitespace-nowrap tabular-nums">{item.value}</span></div>{:else}{@render empty('Добавьте первое измерение.')}{/each}
        {:else if section === 'favorites'}
          <div class="grid gap-4 xl:grid-cols-2">{#each data.favorites as dcode (dcode)}{@const doctor = doctorOf(dcode)}{#if doctor}<DoctorCard {doctor} places={doctor.places} />{/if}{/each}</div>
          {#if !data.favorites.length}{@render empty('Отметьте врачей сердечком, и они появятся здесь.')}{/if}
        {:else if section === 'profile'}
          <form class="row-card grid gap-4 sm:grid-cols-2" onsubmit={saveProfile} novalidate>
            <label class="field"><span>Фамилия</span><input bind:value={profile.last} /></label><label class="field"><span>Имя</span><input bind:value={profile.first} /></label><label class="field"><span>Отчество</span><input bind:value={profile.middle} /></label><label class="field"><span>Дата рождения</span><input type="date" bind:value={profile.birth} /></label>
            <label class="field"><span>Телефон</span><input value={profile.phone} inputmode="tel" oninput={(event) => (profile.phone = event.currentTarget.value = phoneMask(event.currentTarget.value))} /></label><label class="field"><span>Почта</span><input type="email" bind:value={profile.email} /></label>
            <label class="check sm:col-span-2"><input type="checkbox" bind:checked={profile.noCalls} /> <span>Отказаться от звонков по телефону</span></label>
            {#if profileError}<p class="error sm:col-span-2" role="alert">{profileError}</p>{/if}
            <div class="flex flex-wrap items-center gap-4 sm:col-span-2"><button class="btn btn-book">Сохранить</button>{#if profileNote}<span class="text-[#14683f]" role="status">{profileNote}</span>{/if}</div>
          </form>
          <section class="row-card"><h2 class="text-2xl">Семейный доступ</h2><ul class="mt-4 grid gap-3">{#each data.patients as item (item.id)}<li class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3"><span><span class="font-semibold">{fullName(item)}</span><span class="block text-sm text-mute">{item.relation}, {dotted(item.birth)}</span></span>{#if item.id === portal.patient.id}<span class="tag tag-good">Активный</span>{:else}<button class="btn btn-line min-h-10 px-4 py-1.5 text-sm" onclick={() => portal.choose(item.id)}>Переключиться</button>{/if}</li>{/each}</ul><button class="btn btn-soft mt-4" onclick={() => (relative.open = true)}>Прикрепить пациента</button></section>
          <section class="row-card"><h2 class="text-2xl">Тестовые данные</h2><p class="mt-2 text-mute">Вернуть кабинет к исходному виду.</p><button class="btn btn-white mt-4" onclick={() => portal.reset()}>Сбросить тестовые данные</button></section>
        {/if}
      </div>
    </div>
  </div>

  <Dialog bind:open={cancelOpen} title="Отменить запись?">
    {#if cancelling}<p>{longDate(cancelling.day)}, {cancelling.time.slice(0, 5)}, {cancelling.doctor}</p>{/if}
    <label class="field mt-4"><span>Причина</span><select bind:value={reason}><option>Не смогу прийти</option><option>Выбрал другое время</option><option>Уже не нужно</option></select></label>
    <div class="mt-6 flex flex-wrap gap-3"><button class="btn btn-dark" onclick={cancel}>Отменить запись</button><button class="btn btn-line" onclick={() => (cancelOpen = false)}>Оставить</button></div>
  </Dialog>

  <Dialog bind:open={rateOpen} title="Оцените приём">
    <p class="text-mute">Нам важно ваше мнение.</p>
    <div class="mt-4 grid grid-cols-5 gap-2">{#each Array.from({ length: 10 }, (_, i) => i + 1) as n (n)}<button class="slot" aria-pressed={rate === n} onclick={() => (rate = n)}>{n}</button>{/each}</div>
    <button class="btn btn-book mt-6" disabled={!rate} onclick={() => { const id = rating?.id; portal.change((d) => { const x = d.appointments.find((y) => y.id === id); if (x) x.rate = rate; }); rateOpen = false; }}>Отправить оценку</button>
  </Dialog>

  <Dialog bind:open={conf} title="Онлайн приём">
    {#if confFor}<p>{confFor.doctor}, {longDate(confFor.day)}, {confFor.time.slice(0, 5)}</p>{/if}
    <p class="note mt-4">В тестовом режиме видеосвязь не подключена. Проверить камеру и микрофон можно на странице онлайн-записи.</p>
    <a class="btn btn-book mt-5" href={url('/online-zapis/#online')}>Проверить камеру</a>
  </Dialog>

  <Dialog bind:open={call.open} title="Вызов врача на дом">
    <form class="grid gap-4" onsubmit={addCall} novalidate>
      <div class="grid gap-4 sm:grid-cols-2"><label class="field"><span>День</span><input type="date" min={today()} bind:value={call.day} /></label><label class="field"><span>Время</span><select bind:value={call.part}><option>С 8 до 12</option><option>С 12 до 16</option><option>С 16 до 20</option></select></label></div>
      <label class="field"><span>Адрес</span><input bind:value={call.address} /></label><label class="field"><span>Что беспокоит</span><textarea rows="3" bind:value={call.reason}></textarea></label>
      {#if call.error}<p class="error" role="alert">{call.error}</p>{/if}
      <button class="btn btn-book justify-self-start">Вызвать врача</button>
    </form>
  </Dialog>

  <Dialog bind:open={protocolOpen} title={protocol?.title ?? ''} size="wide">
    {#if protocol}<p class="text-mute">{longDate(protocol.day)}, {protocol.doctor}</p>{#each protocol.text as part (part.title)}<h3 class="mt-5">{part.title}</h3><p class="mt-1">{part.body}</p>{/each}
      <div class="mt-6 flex flex-wrap gap-3 print:hidden"><button class="btn btn-book" onclick={() => protocol && download(protocol.title, protocolText(protocol))}>Скачать</button><button class="btn btn-line" onclick={() => print()}>Распечатать</button></div>{/if}
  </Dialog>

  <Dialog bind:open={payOpen} title="Оплата">
    {#if paying}<p>{paying.title}</p><p class="mt-2 text-4xl font-semibold tracking-tight tabular-nums">{rub(paying.amount - discount)}</p>
      {#if balance > 0}<label class="check mt-4"><input type="checkbox" bind:checked={useBonus} /> <span>Списать бонусы, {Math.min(balance, Math.floor(paying.amount * 0.3))} ₽</span></label>{/if}
      <p class="note mt-4">Оплата тестовая: деньги не списываются, данные карты не нужны.</p><button class="btn btn-book mt-5" onclick={pay}>Оплатить (тест)</button>{/if}
  </Dialog>

  <Dialog bind:open={surveyOpen} title={survey?.title ?? ''}>
    {#if survey}<form class="grid gap-5" onsubmit={saveSurvey}>{#each survey.questions as q (q.id)}<fieldset><legend class="font-semibold">{q.text}</legend><div class="mt-2 flex flex-wrap gap-2">{#each q.options as option (option)}<label class="chip has-checked:bg-accent has-checked:text-white"><input type="radio" class="sr-only" name={q.id} value={option} checked={answers[q.id] === option} onchange={() => (answers[q.id] = option)} />{option}</label>{/each}</div></fieldset>{/each}<button class="btn btn-book justify-self-start">Сохранить ответы</button></form>{/if}
  </Dialog>

  <Dialog bind:open={paperOpen} title={paper?.title ?? ''}>
    {#if paper}<p>{paper.body}</p>{#if !paper.signed}<label class="field mt-5"><span>Код из СМС (тестовый: 1234)</span><input bind:value={signCode} inputmode="numeric" /></label>{#if signError}<p class="error mt-3" role="alert">{signError}</p>{/if}<button class="btn btn-book mt-4" onclick={sign}>Подписать</button>{/if}{/if}
  </Dialog>

  <Dialog bind:open={relative.open} title="Прикрепить пациента">
    <form class="grid gap-4 sm:grid-cols-2" onsubmit={addRelative} novalidate>
      <label class="field"><span>Фамилия</span><input bind:value={relative.last} /></label><label class="field"><span>Имя</span><input bind:value={relative.first} /></label><label class="field"><span>Отчество</span><input bind:value={relative.middle} /></label><label class="field"><span>Дата рождения</span><input type="date" max={today()} bind:value={relative.birth} /></label>
      <label class="field sm:col-span-2"><span>Кем приходится</span><select bind:value={relative.relation}><option>Ребёнок</option><option>Супруг или супруга</option><option>Родитель</option><option>Другой родственник</option></select></label>
      {#if relative.error}<p class="error sm:col-span-2" role="alert">{relative.error}</p>{/if}
      <button class="btn btn-book justify-self-start">Прикрепить</button>
    </form>
  </Dialog>
{/if}

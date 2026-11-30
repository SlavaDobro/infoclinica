<script lang="ts">
  import { url } from '../lib/url';
  import { fullName, portal } from './session.svelte';
  import Dialog from './ui/Dialog.svelte';
  import Icon from './ui/Icon.svelte';

  let how = $state<'login' | 'phone' | 'employee'>('login');
  let login = $state('');
  let secret = $state('');
  let agree = $state(false);
  let show = $state(false);
  let code = $state('');
  let sent = $state(false);
  let error = $state('');
  let menu = $state(false);

  $effect(() => {
    if (new URLSearchParams(location.search).has('login') && portal.role === 'guest') portal.openLogin();
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    error = '';
    if (!login.trim()) return (error = how === 'phone' ? 'Введите телефон' : 'Введите логин');
    if (how === 'phone') {
      if (!sent) {
        sent = true;
        return;
      }
      if (code.trim() !== '1234') return (error = 'Неверный код. Тестовый код 1234');
    } else if (!secret) return (error = 'Введите пароль');
    if (!agree) return (error = 'Подтвердите согласие с офертой');
    enter(how === 'employee' ? 'employee' : 'patient');
  }

  function enter(role: 'patient' | 'employee') {
    secret = '';
    code = '';
    sent = false;
    const back = portal.ui.returnTo;
    portal.login(role);
    if (back !== 'stay') location.href = url(role === 'employee' ? '/employee/' : back || '/cabinet/records/');
  }
</script>

{#if portal.role === 'guest'}
  <button class="btn btn-book min-h-11 px-4 py-2 text-sm sm:px-6 sm:text-base" onclick={() => portal.openLogin()}>
    <span class="sm:hidden">Войти</span><span class="hidden sm:inline">Вход в кабинет</span>
  </button>
{:else}
  <div class="relative">
    <button class="btn btn-line min-h-11 gap-2 px-3 py-2 text-sm sm:px-4 sm:text-base" aria-expanded={menu} onclick={() => (menu = !menu)}>
      <Icon name="profile" size={20} />
      <span class="hidden sm:inline">{portal.role === 'employee' ? 'Сотрудник' : portal.patient.first}</span>
      {#if portal.role === 'patient' && portal.unread}<span class="badge">{portal.unread}</span>{/if}
    </button>
    {#if menu}
      <div class="menu">
        {#if portal.role === 'patient'}
          <p class="px-4 pt-3 pb-2 text-sm text-mute">{fullName(portal.patient)}</p>
          <a href={url('/cabinet/records/')}><Icon name="records" size={20} /> Мои записи</a>
          <a href={url('/cabinet/notices/')}><Icon name="notices" size={20} /> Уведомления</a>
          <a href={url('/cabinet/profile/')}><Icon name="profile" size={20} /> Профиль</a>
        {:else}
          <a href={url('/employee/')}><Icon name="calendar" size={20} /> График работы</a>
        {/if}
        <button
          onclick={() => {
            portal.logout();
            location.href = url('/');
          }}><Icon name="exit" size={20} /> Выйти</button
        >
      </div>
    {/if}
  </div>
{/if}

<Dialog bind:open={portal.ui.login} title="Вход в кабинет">
  <p class="note mb-5">Это тестовый вход. Пароль не проверяется, не отправляется и не сохраняется: не вводите настоящий.</p>
  <button class="btn btn-book w-full" onclick={() => enter('patient')}>Войти как тестовый пациент</button>
  <div class="my-5 flex items-center gap-4 text-sm text-mute"><span class="h-px flex-1 bg-line"></span>или<span class="h-px flex-1 bg-line"></span></div>

  <form class="grid gap-3" onsubmit={submit} novalidate>
    <label class="field">
      <span>Способ входа</span>
      <select
        bind:value={how}
        onchange={() => {
          sent = false;
          error = '';
        }}
      >
        <option value="login">С помощью логина</option>
        <option value="phone">По СМС</option>
        <option value="employee">Вход для сотрудников</option>
      </select>
    </label>
    <label class="field">
      <span>{how === 'phone' ? 'Телефон' : 'Логин'}</span>
      <input bind:value={login} autocomplete="off" inputmode={how === 'phone' ? 'tel' : 'text'} />
    </label>
    {#if how === 'phone'}
      {#if sent}
        <label class="field"><span>Код из СМС (тестовый: 1234)</span><input bind:value={code} inputmode="numeric" autocomplete="off" /></label>
      {/if}
    {:else}
      <label class="field">
        <span>Пароль (любой)</span>
        <span class="relative block">
          <input type={show ? 'text' : 'password'} bind:value={secret} autocomplete="off" />
          <button type="button" class="icon-btn absolute top-1/2 right-1 -translate-y-1/2 text-accent" onclick={() => (show = !show)} aria-label={show ? 'Скрыть пароль' : 'Показать пароль'}><Icon name="eye" size={20} /></button>
        </span>
      </label>
    {/if}
    <label class="check"><input type="checkbox" bind:checked={agree} /> <span>Я согласен с <a class="link" href={url('/privacy/')}>публичной офертой</a></span></label>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="grid gap-3 sm:grid-cols-2">
      <button class="btn btn-dark">{how === 'phone' && !sent ? 'Получить код' : 'Войти в кабинет'}</button>
      <a class="btn btn-line" href={url('/registration/')}>Регистрация</a>
    </div>
  </form>
  <button class="btn btn-soft mt-3 w-full" onclick={() => enter('patient')}>Войти через Госуслуги (тест)</button>
  <p class="mt-4 text-center text-sm"><a class="link" href={url('/recovery/')}>Не помню пароль</a></p>
</Dialog>

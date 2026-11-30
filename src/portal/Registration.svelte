<script lang="ts">
  import { url } from '../lib/url';
  import { emailOk, phoneMask, phoneOk, today } from './format';
  import { portal } from './session.svelte';

  let form = $state({ last: '', first: '', middle: '', noMiddle: false, gender: 'm' as 'm' | 'f', birth: '', phone: '', email: '', noCalls: false });
  let secret = $state('');
  let again = $state('');
  let agree = $state(false);
  let sent = $state(false);
  let code = $state('');
  let errors = $state<Record<string, string>>({});

  const name = /^[А-Яа-яЁё\s-]+$/;

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const e: Record<string, string> = {};
    if (!name.test(form.last)) e.last = 'Фамилия кириллицей';
    if (!name.test(form.first)) e.first = 'Имя кириллицей';
    if (!form.noMiddle && !name.test(form.middle)) e.middle = 'Отчество кириллицей или отметьте «Без отчества»';
    if (!form.birth || form.birth > today()) e.birth = 'Укажите дату рождения';
    if (!phoneOk(form.phone)) e.phone = 'Введите телефон полностью';
    if (!emailOk(form.email)) e.email = 'Проверьте почту';
    if (secret.length < 6) e.secret = 'Не короче 6 символов';
    if (secret !== again) e.again = 'Пароли не совпадают';
    if (!agree) e.agree = 'Подтвердите согласие';
    errors = e;
    if (Object.keys(e).length) {
      queueMicrotask(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (!sent) {
      sent = true;
      return;
    }
    if (code.trim() !== '1234') {
      errors = { code: 'Неверный код. Тестовый код 1234' };
      return;
    }
    secret = again = '';
    const { noMiddle, ...patient } = form;
    portal.register({ ...patient, middle: noMiddle ? '' : patient.middle });
    location.href = url('/cabinet/records/');
  }
</script>

<form class="grid max-w-3xl gap-5" onsubmit={submit} novalidate>
  <p class="note">Регистрация тестовая: данные останутся только в этом браузере. Пароль не сохраняется, придумайте любой.</p>
  <div class="grid gap-4 sm:grid-cols-3">
    <label class="field"><span>Фамилия</span><input bind:value={form.last} aria-invalid={!!errors.last} autocomplete="off" />{#if errors.last}<small>{errors.last}</small>{/if}</label>
    <label class="field"><span>Имя</span><input bind:value={form.first} aria-invalid={!!errors.first} autocomplete="off" />{#if errors.first}<small>{errors.first}</small>{/if}</label>
    <label class="field"><span>Отчество</span><input bind:value={form.middle} disabled={form.noMiddle} aria-invalid={!!errors.middle} autocomplete="off" />{#if errors.middle}<small>{errors.middle}</small>{/if}</label>
  </div>
  <label class="check"><input type="checkbox" bind:checked={form.noMiddle} /> <span>Без отчества</span></label>
  <div class="grid gap-4 sm:grid-cols-2">
    <label class="field"><span>Пол</span><select bind:value={form.gender}><option value="m">Мужской</option><option value="f">Женский</option></select></label>
    <label class="field"><span>Дата рождения</span><input type="date" bind:value={form.birth} max={today()} aria-invalid={!!errors.birth} />{#if errors.birth}<small>{errors.birth}</small>{/if}</label>
    <label class="field"><span>Телефон</span><input value={form.phone} oninput={(event) => (form.phone = event.currentTarget.value = phoneMask(event.currentTarget.value))} inputmode="tel" placeholder="+7" aria-invalid={!!errors.phone} />{#if errors.phone}<small>{errors.phone}</small>{/if}</label>
    <label class="field"><span>Почта</span><input type="email" bind:value={form.email} aria-invalid={!!errors.email} autocomplete="off" />{#if errors.email}<small>{errors.email}</small>{/if}</label>
  </div>
  <label class="check"><input type="checkbox" bind:checked={form.noCalls} /> <span>Отказаться от звонков по телефону</span></label>
  <div class="grid gap-4 sm:grid-cols-2">
    <label class="field"><span>Придумайте пароль</span><input type="password" bind:value={secret} aria-invalid={!!errors.secret} autocomplete="off" />{#if errors.secret}<small>{errors.secret}</small>{/if}</label>
    <label class="field"><span>Повторите пароль</span><input type="password" bind:value={again} aria-invalid={!!errors.again} autocomplete="off" />{#if errors.again}<small>{errors.again}</small>{/if}</label>
  </div>
  <div>
    <label class="check"><input type="checkbox" bind:checked={agree} aria-invalid={!!errors.agree} /> <span>Я согласен с <a class="link" href={url('/privacy/')}>публичной офертой</a></span></label>
    {#if errors.agree}<p class="mt-2 text-sm text-[#c23a3a]">{errors.agree}</p>{/if}
  </div>
  {#if sent}
    <label class="field max-w-xs"><span>Код из СМС (тестовый: 1234)</span><input bind:value={code} inputmode="numeric" aria-invalid={!!errors.code} />{#if errors.code}<small>{errors.code}</small>{/if}</label>
  {/if}
  <div class="flex flex-wrap gap-3">
    <button class="btn btn-book">{sent ? 'Зарегистрироваться' : 'Получить код'}</button>
    <button type="button" class="btn btn-line" onclick={() => portal.openLogin()}>У меня есть аккаунт</button>
  </div>
</form>

<script lang="ts">
  import { emailOk, phoneOk } from './format';
  import { portal } from './session.svelte';

  let contact = $state('');
  let code = $state('');
  let step = $state<1 | 2 | 3>(1);
  let error = $state('');

  function submit(event: SubmitEvent) {
    event.preventDefault();
    error = '';
    if (step === 1) {
      if (!emailOk(contact) && !phoneOk(contact)) return (error = 'Введите почту или телефон, указанные при регистрации');
      step = 2;
    } else if (code.trim() !== '1234') error = 'Неверный код. Тестовый код 1234';
    else step = 3;
  }
</script>

{#if step === 3}
  <div class="max-w-lg">
    <p class="text-lg">Код принят. В тестовом режиме пароль не нужен: войдите любым.</p>
    <button class="btn btn-book mt-5" onclick={() => portal.openLogin()}>Войти в кабинет</button>
  </div>
{:else}
  <form class="grid max-w-lg gap-4" onsubmit={submit} novalidate>
    <p class="note">Восстановление тестовое: письма и СМС не отправляются.</p>
    <label class="field"><span>Почта или телефон</span><input bind:value={contact} disabled={step === 2} autocomplete="off" /></label>
    {#if step === 2}<label class="field"><span>Код (тестовый: 1234)</span><input bind:value={code} inputmode="numeric" /></label>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="btn btn-book justify-self-start">{step === 1 ? 'Получить код' : 'Подтвердить'}</button>
  </form>
{/if}

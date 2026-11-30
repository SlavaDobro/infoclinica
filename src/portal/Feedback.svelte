<script lang="ts">
  import { filials } from './catalog';
  import { emailOk, today } from './format';
  import { portal } from './session.svelte';

  let form = $state({ name: '', email: '', topic: 'Вопрос', filial: '', text: '' });
  let errors = $state<Record<string, string>>({});
  let sent = $state(false);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    errors = {};
    if (!form.name.trim()) errors.name = 'Представьтесь';
    if (!emailOk(form.email)) errors.email = 'Проверьте почту';
    if (form.text.trim().length < 5) errors.text = 'Напишите, что случилось';
    if (Object.keys(errors).length) return;
    portal.change((data) => data.messages.unshift({ id: portal.id(), day: today(), topic: form.topic, text: form.text }));
    sent = true;
  }
</script>

{#if sent}
  <div class="tile max-w-2xl" aria-live="polite">
    <h2>Сообщение сохранено</h2>
    <p class="mt-3 text-mute">Форма тестовая, поэтому письмо никуда не ушло. Настоящие вопросы пишите на contact@infoclinica.ru.</p>
    <button class="btn btn-white mt-5" onclick={() => { sent = false; form.text = ''; }}>Написать ещё</button>
  </div>
{:else}
  <form class="grid max-w-2xl gap-4" onsubmit={submit} novalidate>
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="field"><span>Ваше имя</span><input bind:value={form.name} aria-invalid={!!errors.name} autocomplete="name" />{#if errors.name}<small>{errors.name}</small>{/if}</label>
      <label class="field"><span>Почта для ответа</span><input type="email" bind:value={form.email} aria-invalid={!!errors.email} autocomplete="email" />{#if errors.email}<small>{errors.email}</small>{/if}</label>
      <label class="field"><span>Тема</span><select bind:value={form.topic}><option>Вопрос</option><option>Отзыв</option><option>Жалоба</option><option>Работа портала</option></select></label>
      <label class="field"><span>Клиника</span><select bind:value={form.filial}><option value="">Любая</option>{#each filials as item (item.key)}<option value={item.key}>{item.name}</option>{/each}</select></label>
    </div>
    <label class="field"><span>Сообщение</span><textarea rows="6" bind:value={form.text} aria-invalid={!!errors.text}></textarea>{#if errors.text}<small>{errors.text}</small>{/if}</label>
    <button class="btn btn-book justify-self-start">Отправить</button>
  </form>
{/if}

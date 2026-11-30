<script lang="ts">
  import { onMount } from 'svelte';
  import { url } from '../lib/url';
  import Icon from './ui/Icon.svelte';

  let show = $state(false);
  let chat = $state(false);

  onMount(() => {
    try {
      show = !localStorage.getItem('infoclinica-cookie');
    } catch {
      show = false;
    }
  });

  function accept() {
    show = false;
    try {
      localStorage.setItem('infoclinica-cookie', '1');
    } catch {
      // приватное окно
    }
  }
</script>

<div class="fixed right-4 bottom-4 z-30 print:hidden sm:right-6 sm:bottom-6">
  {#if chat}
    <div class="menu bottom-full mb-3" style="top: auto">
      <a href="tel:88003010363"><Icon name="phone" size={20} /> 8 800 301-03-63</a>
      <a href="https://t.me/infoclinica" target="_blank" rel="noopener"><Icon name="chat" size={20} /> Телеграм</a>
      <a href={url('/feedback/')}><Icon name="mail" size={20} /> Написать нам</a>
    </div>
  {/if}
  <button class="grid size-14 place-content-center rounded-full bg-accent text-white hover:bg-accent-press" onclick={() => (chat = !chat)} aria-label="Связаться с нами" aria-expanded={chat}>
    <Icon name={chat ? 'close' : 'chat'} size={26} />
  </button>
</div>

{#if show}
  <div class="fixed bottom-4 left-4 z-30 flex max-w-[min(34rem,calc(100vw-6.5rem))] flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-[#3a3a44] px-5 py-4 text-sm text-white print:hidden sm:bottom-6 sm:left-6" role="region" aria-label="Файлы cookie">
    <p class="min-w-0 flex-1 basis-52">Мы храним тестовые данные в вашем браузере. <a class="underline underline-offset-4" href={url('/privacy/')}>Подробнее</a></p>
    <button class="btn btn-book min-h-10 px-4 py-1.5 text-sm" onclick={accept}>Принять</button>
  </div>
{/if}

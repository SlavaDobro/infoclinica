<script lang="ts">
  import { onMount } from 'svelte';
  import { clinic, infoclinica, type Target } from '../config';
  import { directUrl, openWidget } from '../lib/infoclinica';

  let { target, lazy = true }: { target: Target; lazy?: boolean } = $props();

  const linkOnly = infoclinica.mode === 'link';

  let host: HTMLDivElement | undefined = $state();
  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let close: (() => void) | undefined;

  function start() {
    if (!host) return;
    close?.();
    status = 'loading';
    close = openWidget(target, host, {
      onReady: () => (status = 'ready'),
      onError: () => (status = 'error'),
    });
  }

  onMount(() => {
    if (linkOnly || !host) return;
    if (!lazy) {
      start();
      return () => close?.();
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: '400px' },
    );
    observer.observe(host);
    return () => {
      observer.disconnect();
      close?.();
    };
  });
</script>

{#if linkOnly}
<div class="rounded-lg bg-white px-6 py-12 ring-1 ring-line sm:px-10">
  <p class="font-display text-2xl font-medium">Расписание в личном кабинете</p>
  <p class="mt-3 max-w-[60ch] text-mute">Свободное время откроется в новой вкладке. Выберите день и час и подтвердите запись.</p>
  <div class="mt-7 flex flex-wrap gap-3">
    <a class="btn btn-book" href={directUrl(target)} target="_blank" rel="noopener">Открыть расписание</a>
    <a class="btn btn-line" href={clinic.phoneHref}>{clinic.phone}</a>
  </div>
</div>
{:else}
<div class="relative overflow-hidden rounded-lg bg-white ring-1 ring-line">
  <div bind:this={host} class={status === 'error' ? 'hidden' : 'min-h-[700px]'}></div>

  {#if status === 'loading'}
    <div class="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-white px-6 text-center" role="status">
      <span class="sweep" aria-hidden="true"></span>
      <p class="text-mute">Загружаем свободное время</p>
    </div>
  {:else if status === 'error'}
    <div class="px-6 py-12 sm:px-10" role="alert">
      <p class="font-display text-2xl font-medium">Расписание не загрузилось</p>
      <p class="mt-3 max-w-[56ch] text-mute">
        Проверьте интернет и отключите VPN: сервер записи доступен не из всех стран. Записаться можно и
        в личном кабинете или по телефону.
      </p>
      <div class="mt-7 flex flex-wrap gap-3">
        <button class="btn btn-book" onclick={start}>Загрузить ещё раз</button>
        <a class="btn btn-line" href={directUrl(target)} target="_blank" rel="noopener">Открыть личный кабинет</a>
        <a class="btn btn-line" href={clinic.phoneHref}>{clinic.phone}</a>
      </div>
    </div>
  {/if}
</div>

{#if status !== 'error'}
  <p class="mt-4 text-sm text-mute">
    Не видите расписание?
    <a class="link" href={directUrl(target)} target="_blank" rel="noopener">Откройте его в новой вкладке</a>
  </p>
{/if}
{/if}

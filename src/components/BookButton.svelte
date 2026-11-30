<script lang="ts">
  import { infoclinica, type Target } from '../config';
  import { directUrl, openWidget } from '../lib/infoclinica';

  let {
    target,
    label = 'Записаться',
    variant = 'book',
  }: { target: Target; label?: string; variant?: 'book' | 'line' | 'white' } = $props();

  let status = $state<'idle' | 'loading' | 'error'>('idle');

  function open() {
    if (status === 'loading') return;
    status = 'loading';
    openWidget(target, null, {
      onReady: () => (status = 'idle'),
      onClose: () => {
        if (status === 'loading') status = 'idle';
      },
      onError: () => (status = 'error'),
    });
  }
</script>

<span class="inline-flex flex-col items-start gap-2">
  {#if infoclinica.mode === 'link'}
    <a class="btn btn-{variant}" href={directUrl(target)} target="_blank" rel="noopener">{label}</a>
  {:else}
    <button class="btn btn-{variant}" onclick={open} aria-busy={status === 'loading'}>
      {status === 'loading' ? 'Открываем запись' : label}
    </button>
  {/if}
  {#if status === 'error'}
    <span class="max-w-[36ch] text-sm" role="alert">
      Запись не открылась.
      <a class="underline underline-offset-4" href={directUrl(target)} target="_blank" rel="noopener">Открыть личный кабинет</a>
    </span>
  {/if}
</span>

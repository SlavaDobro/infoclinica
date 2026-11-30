<script lang="ts">
  import { url } from '../lib/url';
  import Icon from './ui/Icon.svelte';

  let online = $state(false);
  const q = $derived(online ? '&online=1' : '');
  const ways = $derived([
    { title: 'В клинику', text: 'если планируете запись в определённую клинику', href: url(`/booking/?way=clinic${q}`) },
    { title: 'К врачу', text: 'если планируете визит к конкретному специалисту', href: url(`/booking/?way=doctor${q}`) },
    { title: 'Выбор услуги', text: 'если нужна определённая медицинская услуга', href: url(`/booking/?way=service${q}`) },
  ]);
</script>

<div class="flex flex-wrap items-center gap-x-8 gap-y-3">
  <h1 class="text-[clamp(1.9rem,1.5rem+1.6vw,2.75rem)]">Запись на приём</h1>
  <div class="switch" role="tablist" aria-label="Как пройдёт приём">
    <button role="tab" aria-selected={!online} onclick={() => (online = false)}>Очный приём</button>
    <button role="tab" aria-selected={online} onclick={() => (online = true)}>Онлайн консультация</button>
  </div>
</div>
<ul class="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
  {#each ways as way (way.title)}
    <li>
      <a href={way.href} class="tile h-full max-sm:rounded-3xl max-sm:py-5">
        <span class="flex items-center justify-between gap-4 text-xl font-semibold">{way.title}<span class="tile-arrow"><Icon name="arrow" size={26} /></span></span>
        <span class="mt-2 block text-mute">{way.text}</span>
      </a>
    </li>
  {/each}
</ul>

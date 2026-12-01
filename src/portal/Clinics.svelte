<script lang="ts">
  import { filials, media } from './catalog';
  import { url } from '../lib/url';
  import Icon from './ui/Icon.svelte';

  let text = $state('');
  const found = $derived(filials.filter((item) => `${item.name} ${item.address}`.toLowerCase().includes(text.trim().toLowerCase())));
</script>

<div class="tile"><label class="field"><span>Поиск клиники</span><input bind:value={text} placeholder="Название или адрес" /></label></div>

<ul class="mt-4 grid gap-4 lg:grid-cols-2" aria-live="polite">
  {#each found as item (item.key)}
    <li>
      <a href={url(`/clinics/${item.key}/`)} class="tile flex h-full flex-col gap-4 min-[26rem]:flex-row min-[26rem]:gap-5">
        <img src={media(item.media)} alt="" class="size-24 shrink-0 rounded-3xl object-cover sm:size-28" />
        <span class="min-w-0 flex-1">
          <span class="flex items-start justify-between gap-4 text-xl leading-tight font-semibold">{item.name}<span class="tile-arrow"><Icon name="arrow" size={26} /></span></span>
          <span class="mt-2 block text-mute">{item.address}</span>
          <span class="mt-2 block text-sm">{item.hours}</span>
        </span>
      </a>
    </li>
  {:else}
    <li class="text-mute">Клиника не найдена.</li>
  {/each}
</ul>

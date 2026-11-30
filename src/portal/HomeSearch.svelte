<script lang="ts">
  import { search } from './catalog';
  import Icon from './ui/Icon.svelte';

  let query = $state('');
  let open = $state(false);
  let at = $state(-1);
  const found = $derived(search(query));

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') open = false;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      at = Math.min(found.length - 1, at + 1);
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      at = Math.max(0, at - 1);
    }
    if (event.key === 'Enter' && found.length) location.href = found[Math.max(0, at)].href;
  }
</script>

<svelte:window onclick={() => (open = false)} />

<div class="relative z-20" role="presentation" onclick={(event) => event.stopPropagation()} onkeydown={null}>
  <label class="flex min-h-16 items-center gap-3 rounded-3xl bg-white px-5 ring-1 ring-line focus-within:ring-2 focus-within:ring-accent">
    <span class="text-accent"><Icon name="search" /></span>
    <input
      class="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-mute/70"
      placeholder="Врач, клиника или услуга"
      aria-label="Поиск врача, клиники или услуги"
      role="combobox"
      aria-expanded={open && found.length > 0}
      aria-controls="search-list"
      bind:value={query}
      onfocus={() => (open = true)}
      oninput={() => {
        open = true;
        at = -1;
      }}
      onkeydown={onKey}
    />
  </label>
  {#if open && query.trim().length > 1}
    <ul id="search-list" role="listbox" class="absolute inset-x-0 top-full mt-2 max-h-96 overflow-auto rounded-3xl bg-white p-2 shadow-[0_16px_48px_-16px_rgb(33_33_35/0.28)] ring-1 ring-line">
      {#each found as item, i (item.kind + item.href)}
        <li role="option" aria-selected={i === at}>
          <a href={item.href} class="flex items-baseline justify-between gap-4 rounded-2xl px-4 py-3 hover:bg-card {i === at ? 'bg-card' : ''}">
            <span class="min-w-0"><span class="block font-semibold">{item.title}</span><span class="block truncate text-sm text-mute">{item.note}</span></span>
            <span class="shrink-0 text-sm text-mute">{item.kind}</span>
          </a>
        </li>
      {:else}
        <li class="px-4 py-4 text-mute">Ничего не нашлось. Попробуйте фамилию врача или название услуги.</li>
      {/each}
    </ul>
  {/if}
</div>

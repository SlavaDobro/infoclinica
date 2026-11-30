<script lang="ts">
  import { onMount } from 'svelte';
  import { infoclinica, targets } from '../config';
  import BookingWidget from './BookingWidget.svelte';
  import DeviceCheck from './DeviceCheck.svelte';

  type TabId = 'clinic' | 'online';

  const tabs: { id: TabId; label: string; note: string }[] = [
    { id: 'clinic', label: 'Очный приём', note: 'Приходите за 10 минут до приёма с паспортом.' },
    { id: 'online', label: 'Онлайн консультация', note: 'Врач ответит по видеосвязи. Нужны камера, микрофон и стабильный интернет.' },
  ];

  let active = $state<TabId>('clinic');
  let mounted = $state(false);
  const buttons: HTMLButtonElement[] = $state([]);
  const note = $derived(tabs.find((tab) => tab.id === active)!.note);

  onMount(() => {
    if (location.hash === '#online') active = 'online';
    mounted = true;
  });

  function pick(id: TabId) {
    active = id;
    history.replaceState(null, '', id === 'online' ? '#online' : location.pathname + location.search);
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = (tabs.findIndex((tab) => tab.id === active) + 1) % tabs.length;
    pick(tabs[next].id);
    buttons[next].focus();
  }
</script>

<div class="flex flex-wrap items-center gap-x-6 gap-y-3">
  <div class="switch" role="tablist" aria-label="Как пройдёт приём">
    {#each tabs as tab, i (tab.id)}
      <button
        bind:this={buttons[i]}
        id="tab-{tab.id}"
        role="tab"
        aria-selected={active === tab.id}
        aria-controls="panel"
        tabindex={active === tab.id ? 0 : -1}
        onclick={() => pick(tab.id)}
        onkeydown={onKey}>{tab.label}</button
      >
    {/each}
  </div>
  <p class="text-mute">{note}</p>
</div>

<div id="panel" role="tabpanel" aria-labelledby="tab-{active}" class="grid gap-4 pt-6">
  {#if active === 'online'}
    <DeviceCheck />
  {/if}
  <div class={infoclinica.mode === 'link' ? '' : 'min-h-[700px]'}>
    {#if mounted}
      {#key active}
        <BookingWidget target={targets[active]} lazy={false} />
      {/key}
    {/if}
  </div>
</div>

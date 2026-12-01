<script lang="ts">
  import { departmentOf, prices } from './catalog';
  import { rub } from './format';
  import { url } from '../lib/url';

  const params = new URLSearchParams(location.search);
  let text = $state(params.get('q') ?? '');
  let department = $state(Number(params.get('department')) || 0);

  const groups = $derived(
    prices
      .filter((group) => !department || group.id === department)
      .map((group) => ({ ...group, services: group.services.filter((s) => !text.trim() || `${s.name} ${s.code}`.toLowerCase().includes(text.trim().toLowerCase())) }))
      .filter((group) => group.services.length),
  );
</script>

<div class="tile grid gap-4 sm:grid-cols-2">
  <label class="field"><span>Специализация и отделения</span><select bind:value={department}><option value={0}>Любая специализация</option>{#each prices as item (item.id)}<option value={item.id}>{item.name}</option>{/each}</select></label>
  <label class="field"><span>Поиск услуги</span><input bind:value={text} placeholder="Название услуги" /></label>
</div>

<div class="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10" aria-live="polite">
  {#each groups as group (group.id)}
    <section>
      <h2 class="text-[clamp(1.3rem,1rem+1.5vw,1.5rem)]">{group.name}</h2>
      <ul class="mt-3 divide-y divide-line border-y border-line">
        {#each group.services as service (service.name)}
          <li class="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
            <span class="min-w-0 flex-1 basis-56">{service.name}</span>
            <span class="font-semibold tabular-nums">{service.price ? `от ${rub(service.price)}` : 'Цена по запросу'}</span>
            {#if departmentOf(group.id) && !departmentOf(group.id)?.closed}
              <a class="btn btn-soft min-h-10 px-4 py-1.5 text-sm" href={url(`/booking/?way=service&department=${group.id}&service=${encodeURIComponent(service.name)}`)}>Записаться</a>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {:else}
    <p class="text-mute">Такой услуги нет. Измените запрос или выберите другую специализацию.</p>
  {/each}
</div>

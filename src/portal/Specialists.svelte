<script lang="ts">
  import { departments, filials, findDoctors } from './catalog';
  import DoctorCard from './DoctorCard.svelte';
  import { plural } from './format';

  const params = new URLSearchParams(location.search);
  let text = $state(params.get('q') ?? '');
  let department = $state(Number(params.get('department')) || 0);
  let filial = $state(params.get('filial') ?? '');
  let online = $state(params.get('online') === '1');

  const found = $derived(findDoctors({ text, department: department || undefined, filial: filial || undefined, online }));

  $effect(() => {
    const next = new URLSearchParams();
    if (text) next.set('q', text);
    if (department) next.set('department', String(department));
    if (filial) next.set('filial', filial);
    if (online) next.set('online', '1');
    history.replaceState(null, '', next.size ? `?${next}` : location.pathname);
  });
</script>

<div class="tile grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
  <label class="field"><span>Имя врача</span><input bind:value={text} placeholder="Фамилия или специальность" /></label>
  <label class="field"><span>Специализация и отделения</span><select bind:value={department}><option value={0}>Любая специализация</option>{#each departments as item (item.id)}<option value={item.id}>{item.name}</option>{/each}</select></label>
  <label class="field"><span>Клиника</span><select bind:value={filial}><option value="">Любая клиника</option>{#each filials as item (item.key)}<option value={item.key}>{item.name}</option>{/each}</select></label>
  <label class="check sm:col-span-2"><input type="checkbox" bind:checked={online} /> <span>Только онлайн консультации</span></label>
</div>

<p class="my-5 text-mute" aria-live="polite">{found.length ? `${plural(found.length, 'Найден', 'Найдено', 'Найдено')} ${found.length} ${plural(found.length, 'врач', 'врача', 'врачей')}` : 'По этим условиям врачей нет. Уберите один из фильтров.'}</p>

<div class="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
  {#each found as { doctor, places } (doctor.dcode)}<DoctorCard {doctor} {places} {online} />{/each}
</div>

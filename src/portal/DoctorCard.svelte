<script lang="ts">
  import { filialOf, isClosed, nearestDay, type Doctor, type Place } from './catalog';
  import { dayMonth, plural, rub } from './format';
  import { portal } from './session.svelte';
  import { url } from '../lib/url';
  import Avatar from './ui/Avatar.svelte';
  import Icon from './ui/Icon.svelte';

  let { doctor, places, online = false, solo = false, onPick }: { doctor: Doctor; places: Place[]; online?: boolean; solo?: boolean; onPick?: (place: Place) => void } = $props();

  const liked = $derived(portal.data.favorites.includes(doctor.dcode));
  const open = $derived(places.filter((place) => !isClosed(place)));
  const price = $derived(Math.min(...places.map((place) => place.price ?? Infinity)));
</script>

<article class="tile flex flex-col gap-4">
  <div class="relative grid gap-3">
    <Avatar name={doctor.name} image={doctor.media} class="size-20" />
    <div class="min-w-0">
      <h3 class="leading-tight">{#if solo}{doctor.name}{:else}<a href={url(`/specialists/${doctor.dcode}/`)} class="hover:text-link">{doctor.name}</a>{/if}</h3>
      <p class="mt-1 text-mute">{[...new Set(places.map((place) => place.departmentName))].join(', ')}</p>
      <p class="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
        {#if doctor.rating}<span class="inline-flex items-center gap-1 font-semibold text-[#9a5b00]"><Icon name="star" size={16} />{doctor.rating} из 10</span><span class="text-mute">{doctor.marks} {plural(doctor.marks, 'оценка', 'оценки', 'оценок')}</span>{:else}<span class="text-mute">Оценок пока нет</span>{/if}
      </p>
    </div>
    {#if !solo}<button class="icon-btn absolute top-0 right-0 {liked ? 'text-[#e14d4d]' : 'text-mute'}" aria-pressed={liked} aria-label={liked ? 'Убрать из моих врачей' : 'Добавить в мои врачи'} onclick={() => portal.toggleFavorite(doctor.dcode)}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.800" aria-hidden="true"><path d="M12 20s-7-4.400-7-10a4 4 0 0 1 7-2.600A4 4 0 0 1 19 10c0 5.600-7 10-7 10z" /></svg>
    </button>{/if}
  </div>

  {#if online || doctor.online || Number.isFinite(price)}
    <p class="flex flex-wrap gap-2 text-sm">
      {#if doctor.online}<span class="tag">Онлайн консультация</span>{/if}
      {#if Number.isFinite(price)}<span class="tag">от {rub(price)}</span>{/if}
      {#each [...new Set(places.map((place) => place.badge).filter(Boolean))] as badge (badge)}<span class="tag tag-warn">{badge}</span>{/each}
    </p>
  {/if}

  <ul class="mt-auto grid gap-2">
    {#each places as place (place.filial + place.department)}
      {@const day = isClosed(place) ? null : nearestDay(doctor.dcode, place.filial)}
      <li class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-white px-4 py-3">
        <span class="min-w-0 text-sm leading-snug">
          <span class="block font-semibold">{filialOf(place.filial)?.name}</span>
          <span class="text-mute">{places.length > 1 ? `${place.departmentName}, ` : ''}{day ? `ближайшее ${dayMonth(day)}` : isClosed(place) ? 'запись по телефону' : 'нет свободного времени'}</span>
        </span>
        {#if isClosed(place)}
          <a class="btn btn-line min-h-10 px-4 py-1.5 text-sm" href="tel:88003010363">Позвонить</a>
        {:else if onPick}
          <button class="btn btn-book min-h-10 px-4 py-1.5 text-sm" disabled={!day} onclick={() => onPick(place)}>Выбрать время</button>
        {:else}
          <a class="btn btn-book min-h-10 px-4 py-1.5 text-sm" href={url(`/booking/?doctor=${doctor.dcode}&filial=${place.filial}&department=${place.department}${online ? '&online=1' : ''}`)}>Записаться</a>
        {/if}
      </li>
    {/each}
  </ul>
  {#if !open.length}<p class="text-sm text-mute">{places[0]?.note.split('\n')[0].slice(0, 90)}</p>{/if}
</article>

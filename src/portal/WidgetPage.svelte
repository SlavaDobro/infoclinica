<script lang="ts">
  /** embed: настоящий виджет в странице. link: домен не разрешён сервером МИС, показываем ту же запись на тестовых данных */
  import BookingWidget from '../components/BookingWidget.svelte';
  import { infoclinica, type Target } from '../config';
  import { bookingQuery } from '../lib/infoclinica';
  import Booking from './Booking.svelte';

  let { target }: { target: Target } = $props();
</script>

{#if infoclinica.mode === 'embed'}
  <BookingWidget {target} lazy={false} phone={false} />
{:else}
  <Booking query={bookingQuery(target)} page={false} solo />
{/if}

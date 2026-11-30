<script lang="ts">
  import { url } from '../lib/url';
  import { sections } from './sections';
  import { portal } from './session.svelte';
  import Icon from './ui/Icon.svelte';

  function go(event: MouseEvent, path: string) {
    if (portal.role === 'patient') return;
    event.preventDefault();
    portal.openLogin(path);
  }
</script>

<div class="flex flex-wrap items-baseline gap-x-6 gap-y-1">
  <h2>О вас</h2>
  {#if portal.role !== 'patient'}
    <p class="text-mute">Доступно после <button class="link" onclick={() => portal.openLogin()}>входа в личный кабинет</button></p>
  {/if}
</div>
<ul class="mt-5 flex flex-wrap gap-2 sm:gap-3">
  {#each sections.filter((item) => item.home) as item (item.id)}
    <li>
      <a href={url(`/cabinet/${item.id}/`)} class="chip" onclick={(event) => go(event, `/cabinet/${item.id}/`)}>
        <span class="text-accent"><Icon name={item.icon} size={20} /></span>{item.title}
      </a>
    </li>
  {/each}
</ul>

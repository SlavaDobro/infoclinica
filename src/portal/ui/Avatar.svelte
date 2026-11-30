<script lang="ts">
  import { initials, media } from '../catalog';

  let { name, image = null, class: cls = 'size-16' }: { name: string; image?: string | null; class?: string } = $props();
</script>

{#if image}
  <img src={media(image)} alt="" loading="lazy" class="{cls} shrink-0 rounded-2xl bg-soft object-cover object-top" />
{:else}
  <span class="{cls} grid shrink-0 place-content-center rounded-2xl bg-soft font-semibold text-link" aria-hidden="true">{initials(name)}</span>
{/if}

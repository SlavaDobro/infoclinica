<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let { open = $bindable(false), title, children, wide = false }: { open: boolean; title: string; children: Snippet; wide?: boolean } = $props();

  let node: HTMLDialogElement;

  $effect(() => {
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  });
</script>

<dialog
  bind:this={node}
  class="dialog {wide ? 'max-w-3xl' : 'max-w-lg'}"
  aria-label={title}
  onclose={() => (open = false)}
  onclick={(event) => event.target === node && (open = false)}
>
  {#if open}
    <div class="p-6 sm:p-8">
      <div class="mb-5 flex items-start justify-between gap-4">
        <h2 class="text-2xl">{title}</h2>
        <button class="icon-btn" onclick={() => (open = false)} aria-label="Закрыть"><Icon name="close" /></button>
      </div>
      {@render children()}
    </div>
  {/if}
</dialog>

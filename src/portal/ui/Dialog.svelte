<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let { open = $bindable(false), title, children, size = 'normal' }: { open: boolean; title: string; children: Snippet; size?: 'normal' | 'wide' | 'full' } = $props();

  let node: HTMLDialogElement;

  $effect(() => {
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  });
</script>

<dialog
  bind:this={node}
  class="dialog {size === 'full' ? 'dialog-full' : size === 'wide' ? 'max-w-3xl' : 'max-w-lg'}"
  aria-label={title}
  onclose={() => (open = false)}
  onclick={(event) => event.target === node && (open = false)}
>
  {#if open}
    <div class="p-6 sm:p-8">
      <div class="{size === 'full' ? 'sticky top-0 z-10 -mx-6 -mt-6 bg-white px-6 py-4 sm:-mx-8 sm:-mt-8 sm:px-8 items-center' : 'mb-5 items-start'} flex justify-between gap-4">
        <h2 class="text-2xl">{title}</h2>
        <button class="icon-btn" onclick={() => (open = false)} aria-label="Закрыть"><Icon name="close" /></button>
      </div>
      {@render children()}
    </div>
  {/if}
</dialog>

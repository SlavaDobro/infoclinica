<script lang="ts">
  /**
   * Виджет записи в окне поверх страницы. Открывается с любой кнопки (.btn), которая ведёт на /booking/.
   * Ссылка остаётся ссылкой: без скрипта и в новой вкладке открывается страница записи.
   * embed: настоящий виджет Инфоклиники. link (GitHub Pages): домен не разрешён демо-сервером,
   * поэтому в окне тестовая запись и ссылка на настоящее расписание.
   */
  import { onMount, type Component } from 'svelte';
  import { clinic, infoclinica, type Target } from '../config';
  import { directUrl, openWidget } from '../lib/infoclinica';
  import { url } from '../lib/url';
  import Dialog from './ui/Dialog.svelte';

  let open = $state(false);
  let view = $state<'loading' | 'wizard' | 'error'>('loading');
  let query = $state('');
  let target = $state<Target>({});
  let Wizard = $state.raw<Component<{ query?: string; page?: boolean }> | null>(null);

  function toTarget(search: string): Target {
    const params = new URLSearchParams(search);
    const out: Target = {};
    // Ключ клиники «филиал-касса», например 3-990000004
    const [filial, cash] = (params.get('filial') ?? '').split('-');
    if (filial) out.filial = filial;
    if (cash && cash !== '0') out.cashid = cash;
    if (params.get('department')) out.departments = params.get('department')!;
    if (params.get('doctor')) out.doctors = params.get('doctor')!;
    const online = params.get('online') === '1';
    if (online) out.onlineMode = '1';
    // Для шага с временем виджету нужны и врач, и отделение
    if (out.doctors && out.departments) out.step = online ? '4' : '3';
    else if (out.departments) out.step = '2';
    return out;
  }

  async function show(search: string) {
    query = search;
    target = toTarget(search);
    if (infoclinica.mode === 'embed') {
      open = false;
      openWidget(target, null, {
        onError: () => {
          view = 'error';
          open = true;
        },
      });
      return;
    }
    view = Wizard ? 'wizard' : 'loading';
    open = true;
    try {
      Wizard ??= (await import('./Booking.svelte')).default;
      view = 'wizard';
    } catch {
      view = 'error';
    }
  }

  onMount(() => {
    const page = url('/booking/');
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a.btn');
      // Перенос записи остаётся на странице: он меняет запись в кабинете
      if (!link || link.pathname !== page || link.search.includes('move=')) return;
      event.preventDefault();
      show(link.search);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  });
</script>

<Dialog bind:open title="Запись на приём" size="full">
  {#if view === 'wizard' && Wizard}
    <p class="note mb-6">
      Тестовая запись, в клинику она не отправляется.
      <a class="link" href={directUrl(target)} target="_blank" rel="noopener">Настоящее расписание в Инфоклинике</a>
    </p>
    <Wizard {query} page={false} />
  {:else if view === 'error'}
    <div role="alert">
      <p class="text-xl font-semibold">Запись не открылась</p>
      <p class="mt-2 text-mute">Проверьте интернет и отключите VPN: сервер записи доступен не из всех стран.</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <button class="btn btn-book" onclick={() => show(query)}>Попробовать ещё раз</button>
        <a class="btn btn-line" href={directUrl(target)} target="_blank" rel="noopener">Открыть в Инфоклинике</a>
        <a class="btn btn-line" href={clinic.phoneHref}>{clinic.phone}</a>
      </div>
    </div>
  {:else}
    <div class="grid justify-items-center gap-4 py-20" role="status"><span class="spinner" aria-hidden="true"></span><p class="text-mute">Открываем запись</p></div>
  {/if}
</Dialog>

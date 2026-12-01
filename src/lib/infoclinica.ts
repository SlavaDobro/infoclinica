import { infoclinica, type Target } from '../config';
import { url } from './url';

/**
 * Обёртка над WrEmbedded (виджет Инфоклиники).
 *
 * 1. Настройки уходят на сервер через JSON.stringify вместе с container.
 *    React и Svelte вешают на узлы служебные поля с циклическими ссылками,
 *    поэтому контейнер здесь всегда чистый div, созданный вручную.
 * 2. Путь хранится в сессии на сервере, один на браузер. Два виджета
 *    одновременно затирают path друг другу, поэтому активен всегда один.
 * 3. Ошибки загрузки виджет только пишет в консоль. Следим за ними сами.
 * 4. В модальном режиме нет Esc, блокировки прокрутки и возврата фокуса.
 */

interface WrInstance {
  on(event: string, cb: () => void): void;
  destroy(): void;
}
interface WrOptions {
  url: string;
  path: string;
  wr2: boolean;
  modal?: boolean;
  container?: HTMLElement;
}
declare global {
  interface Window {
    WrEmbedded?: new (options: WrOptions) => WrInstance;
  }
}

export interface Callbacks {
  onReady?: () => void;
  onError?: () => void;
  onClose?: () => void;
}

const SCRIPT = `${infoclinica.host}/assets/javascripts/embedded/embedded.build.min.js`;
const SCRIPT_TIMEOUT = 15_000;
const FRAME_TIMEOUT = 20_000;
/** Через столько показываем iframe, даже если он ещё догружается: у виджета свой индикатор */
const REVEAL_AFTER = 5_000;

export function buildPath(target: Target): string {
  const params = new URLSearchParams();
  if (target.departments && !target.filial) {
    params.set('filial', infoclinica.filial);
    if (infoclinica.cashid) params.set('cashid', infoclinica.cashid);
  }
  for (const [key, value] of Object.entries(target)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `schedule?${query}` : 'schedule';
}

/** Прямая ссылка на расписание: запасной путь, если виджет не открылся */
export const directUrl = (target: Target) => `${infoclinica.host}/${buildPath(target)}`;

/** Наша страница записи с тем же выбором. С кнопки она открывается окном (BookingWindow) */
export function bookingUrl(target: Target) {
  const params = new URLSearchParams();
  if (target.departments) params.set('department', target.departments);
  if (target.doctors) params.set('doctor', target.doctors);
  if (target.onlineMode) params.set('online', '1');
  const query = params.toString();
  return url(`/booking/${query ? `?${query}` : ''}`);
}

let loading: Promise<void> | null = null;

export function loadScript(): Promise<void> {
  if (window.WrEmbedded) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = null; // даём повторить попытку
      reject(new Error('Скрипт Инфоклиники не загрузился'));
    };
    const timer = setTimeout(fail, SCRIPT_TIMEOUT);
    script.onload = () => {
      clearTimeout(timer);
      if (window.WrEmbedded) resolve();
      else fail();
    };
    script.onerror = fail;
    script.src = SCRIPT;
    script.async = true;
    document.head.append(script);
  });
  return loading;
}

let closeActive: (() => void) | null = null;

/** Открывает виджет: в переданном блоке или, если блока нет, в окне поверх страницы */
export function openWidget(target: Target, host: HTMLElement | null, cb: Callbacks = {}): () => void {
  closeActive?.();

  const modal = host === null;
  const returnFocus = document.activeElement as HTMLElement | null;
  let instance: WrInstance | null = null;
  let modalEl: HTMLElement | null = null;
  let frameSeen = false;
  let ready = false;
  let done = false;
  let timer: ReturnType<typeof setTimeout>;

  const container = document.createElement('div');
  if (host) host.replaceChildren(container);

  const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();

  const cleanup = () => {
    if (done) return false;
    done = true;
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener('keydown', onKey);
    if (modalEl) {
      document.documentElement.style.removeProperty('overflow');
      returnFocus?.focus({ preventScroll: true });
    }
    if (closeActive === close) closeActive = null;
    return true;
  };

  function destroy() {
    try {
      instance?.destroy();
    } catch {
      // iframe ещё не создан: destroy() виджета в этот момент падает
    }
    modalEl?.remove();
    container.remove();
  }

  function close() {
    if (!cleanup()) return;
    destroy();
    cb.onClose?.();
  }

  const fail = () => {
    if (!cleanup()) return;
    destroy();
    cb.onError?.();
  };

  const markReady = () => {
    if (done || ready) return;
    ready = true;
    clearTimeout(timer);
    cb.onReady?.();
  };

  const trackFrame = (frame: HTMLIFrameElement) => {
    frameSeen = true;
    // Настройки приняты. Дальше не отменяем: на слабой связи виджет грузится долго
    clearTimeout(timer);
    timer = setTimeout(markReady, REVEAL_AFTER);
    frame.title = 'Онлайн-запись, Инфоклиника';
    frame.addEventListener('load', markReady);
  };

  // Своего события «виджет закрыт» у WrEmbedded нет, поэтому смотрим за DOM
  const observer = new MutationObserver(() => {
    if (!frameSeen) {
      const frame = modal
        ? document.querySelector<HTMLIFrameElement>('body > .wr-embedded-widget-modal iframe')
        : container.querySelector('iframe');
      if (!frame) return;
      trackFrame(frame);
      if (modal) {
        modalEl = frame.closest<HTMLElement>('.wr-embedded-widget-modal');
        setupModal();
      }
    } else if (modalEl && !modalEl.isConnected) {
      close();
    }
  });

  function setupModal() {
    if (!modalEl) return;
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Онлайн-запись');
    const button = modalEl.querySelector<HTMLElement>('.wr-embedded-widget-modal__close-tool');
    if (button) {
      button.setAttribute('role', 'button');
      button.setAttribute('aria-label', 'Закрыть запись');
      button.tabIndex = 0;
      button.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        close();
      });
      button.focus();
    }
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
  }

  timer = setTimeout(fail, SCRIPT_TIMEOUT + FRAME_TIMEOUT);
  closeActive = close;
  observer.observe(modal ? document.body : container, { childList: true, subtree: true });

  loadScript().then(() => {
    if (done || !window.WrEmbedded) return;
    const options: WrOptions = { url: SCRIPT, path: buildPath(target), wr2: infoclinica.wr2 };
    if (modal) options.modal = true;
    else options.container = container;
    try {
      const created = new window.WrEmbedded(options);
      instance = created;
      created.on('init', () => {
        if (!done) {
          // Виджет на связи: убираем его прелоадер, не дожидаясь всех картинок
          if (window.innerWidth >= 730) {
            modalEl?.querySelector('.wr-embedded-widget-modal__preloader')?.remove();
            markReady();
          }
          return;
        }
        // Запись закрыли раньше, чем виджет успел подняться
        try {
          created.destroy();
        } catch {
          // уже убран
        }
      });
    } catch {
      fail();
    }
  }, fail);

  return close;
}

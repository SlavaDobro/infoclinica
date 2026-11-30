<script lang="ts">
  import { onDestroy } from 'svelte';

  let video: HTMLVideoElement | undefined = $state();
  let status = $state<'idle' | 'asking' | 'on' | 'denied' | 'missing'>('idle');
  let level = $state(0);
  let heard = $state(false);

  let stream: MediaStream | undefined;
  let audio: AudioContext | undefined;
  let frame = 0;

  // Изображение и звук остаются в браузере, никуда не отправляются
  async function start() {
    status = 'asking';
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch (error) {
      status = error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'missing';
      return;
    }
    status = 'on';
    audio = new AudioContext();
    const analyser = audio.createAnalyser();
    audio.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    const listen = () => {
      analyser.getByteTimeDomainData(data);
      level = Math.min(1, Math.max(...data.map((v) => Math.abs(v - 128))) / 50);
      if (level > 0.25) heard = true;
      frame = requestAnimationFrame(listen);
    };
    listen();
  }

  function stop() {
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop());
    void audio?.close();
    stream = audio = undefined;
    status = 'idle';
    heard = false;
  }

  $effect(() => {
    if (status === 'on' && video && stream) video.srcObject = stream;
  });

  onDestroy(() => {
    if (stream) stop();
  });
</script>

<div class="on-dark grid gap-6 bg-black p-5 text-white sm:grid-cols-[16rem_1fr] sm:items-center sm:p-7">
  <div class="relative aspect-[4/3] overflow-hidden bg-[#14191c]">
    {#if status === 'on'}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video bind:this={video} autoplay muted playsinline class="size-full -scale-x-100 object-cover"></video>
      <div class="absolute inset-x-0 bottom-0 h-1.5 bg-white/20">
        <div class="h-full bg-caliper" style="width: {level * 100}%"></div>
      </div>
    {:else}
      <svg viewBox="0 0 80 60" class="absolute inset-0 size-full text-frost/50" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="40" cy="24" r="9" /><path d="M20 54c2-12 10-17 20-17s18 5 20 17" />
      </svg>
    {/if}
  </div>
  <div aria-live="polite">
    {#if status === 'on'}
      <p class="font-display text-xl font-medium">{heard ? 'Камера и микрофон работают' : 'Видим вас. Скажите что-нибудь'}</p>
      <p class="mt-2 text-frost">{heard ? 'Можно выбирать время консультации.' : 'Полоска под изображением должна двигаться.'}</p>
      <button class="btn btn-line mt-5" onclick={stop}>Выключить камеру</button>
    {:else if status === 'denied'}
      <p class="font-display text-xl font-medium">Браузер не пустил к камере</p>
      <p class="mt-2 text-frost">Нажмите на значок слева от адреса сайта, разрешите камеру и микрофон и проверьте снова.</p>
      <button class="btn btn-line mt-5" onclick={start}>Проверить снова</button>
    {:else if status === 'missing'}
      <p class="font-display text-xl font-medium">Камера или микрофон не найдены</p>
      <p class="mt-2 text-frost">Подключите их или откройте страницу с телефона.</p>
      <button class="btn btn-line mt-5" onclick={start}>Проверить снова</button>
    {:else}
      <p class="font-display text-xl font-medium">Проверьте связь до приёма</p>
      <p class="mt-2 text-frost">Покажем, что увидит и услышит врач. Изображение никуда не отправляется.</p>
      <button class="btn btn-line mt-5" onclick={start} disabled={status === 'asking'}>
        {status === 'asking' ? 'Ждём разрешения' : 'Проверить камеру и микрофон'}
      </button>
    {/if}
  </div>
</div>

import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Если сайт лежит в подпапке тестового домена: SITE_BASE=/test npm run build
  base: process.env.SITE_BASE || '/',
  // 9005 есть в белом списке демо-сервера Инфоклиники, на другом порту iframe не откроется
  server: { port: 9005 },
  trailingSlash: 'always',
  redirects: { '/': `${(process.env.SITE_BASE ?? '').replace(/\/$/, '')}/uslugi/uzi/` },
  integrations: [svelte(), react()],
  vite: { plugins: [tailwindcss()] },
});

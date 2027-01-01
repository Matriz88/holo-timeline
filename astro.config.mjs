import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://Matriz88.github.io',
  base: '/holo-timeline',
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
});

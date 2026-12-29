import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
/* One HTML file, fonts and workers included: it opens from a disk, a memory stick or any web host. */
/* a card is rebuilt when its subject changes, so reading a property once is intended */
const QUIET = ['state_referenced_locally', 'const_tag_deprecated', 'a11y_no_interactive_element_to_noninteractive_role'];
/* WikiTree answers only its own pages: the workshop reaches it through the local server */
const WIKITREE = { '/wikitree': { target: 'https://api.wikitree.com', changeOrigin: true, rewrite: p => p.replace(/^\/wikitree/, '') } };
export default defineConfig({
  base: './',
  plugins: [svelte({ onwarn: (w, log) => { if (!QUIET.includes(w.code)) log(w); } }), viteSingleFile({ removeViteModuleLoader: true })],
  server: { proxy: WIKITREE }, preview: { proxy: WIKITREE },
  worker: { format: 'iife' }, // a module worker does not start from a file on a disk
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 6000 },
});

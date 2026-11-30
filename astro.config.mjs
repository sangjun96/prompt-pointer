// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import { satteriMermaidPlugin } from './src/lib/satteri-mermaid.ts';

// https://astro.build/config
export default defineConfig({
  site: 'https://promptpointer.dev',
  adapter: cloudflare({
    prerenderEnvironment: 'node',
  }),
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriMermaidPlugin()],
    }),
  },
});

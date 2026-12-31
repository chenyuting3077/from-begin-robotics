import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import rehypeMathPunct from './src/lib/rehypeMathPunct.mjs';

export default defineConfig({
  devToolbar: { enabled: false },
  integrations: [mdx(), sitemap({ filter: page => !page.endsWith('/mujoco/8-rl/') })],
  // Vite's dependency bundling moves the script away from its .wasm file.
  vite: { optimizeDeps: { exclude: ['@mujoco/mujoco'] } },
  markdown: {
    syntaxHighlight: false,
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [[rehypeKatex, { trust: (c) => c.command === '\\htmlId' }], rehypeMathPunct] }),
    // \htmlId lets a figure's script update numbers inside an equation in the text.
  },
});

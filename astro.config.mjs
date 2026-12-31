import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import rehypeMathPunct from './src/lib/rehypeMathPunct.mjs';
import { sectionLinks } from './src/lib/sectionLinks.mjs';

export default defineConfig({
  devToolbar: { enabled: false },
  // the redirect pages from the old numbered URLs stay out of the sitemap
  integrations: [mdx(), sitemap({ filter: (page) => !/\/\d+-[^/]+\/$/.test(page) })],
  // Vite's dependency bundling moves the script away from its .wasm file.
  vite: { optimizeDeps: { exclude: ['@mujoco/mujoco'] } },
  markdown: {
    syntaxHighlight: false,
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [[rehypeKatex, { trust: (c) => c.command === '\\htmlId' }], rehypeMathPunct, rehypeHeadingIds, sectionLinks] }),
    // \htmlId lets a figure's script update numbers inside an equation in the text.
  },
});

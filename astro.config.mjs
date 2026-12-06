import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://ramigb.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  // routes of the previous site, so old links still land somewhere
  redirects: {
    '/blog': '/#notes',
    ...Object.fromEntries(['projects', 'about', 'hobbies', 'skills', 'experiments', 'contact'].map((p) => [`/${p}`, '/'])),
  },
  markdown: { syntaxHighlight: false }, // code blocks keep the site's own look
  vite: {
    // Windows drives mounted in WSL don't deliver file events; poll instead.
    server: { watch: process.env.WSL_DISTRO_NAME ? { usePolling: true, interval: 300 } : undefined },
  },
})

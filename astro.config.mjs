// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";

// https://astro.build/config
export default defineConfig({
  site: "https://crisog.github.io",
  vite: {
    plugins: [
      {
        name: "markdown-home",
        configureServer(server) {
          // Vite treats /.md as a module request before Astro sees the route.
          server.middlewares.use((req, _res, next) => {
            if (req.url) {
              req.url = req.url.replace(/^\/\.md(?=\?|$)/, "/index.md");
            }
            next();
          });
        },
      },
    ],
  },
  integrations: [
    react(),
    mdx({
      syntaxHighlight: "shiki",
      shikiConfig: {
        theme: "github-dark",
        wrap: true,
      },
    }),
    sitemap(),
  ],
  markdown: {
    syntaxHighlight: "shiki",
    shikiConfig: {
      theme: "github-dark",
      wrap: true,
    },
  },
});

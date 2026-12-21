import { defineConfig } from "astro/config";

// Until a custom domain exists the site lives at abishek-v.github.io/ennung-v2-site.
// With a domain: set SITE_URL=https://ennung.in and BASE=/ (the deploy workflow reads both),
// and add public/CNAME holding the bare domain.
const site = process.env.SITE_URL ?? "https://abishek-v.github.io";
const base = process.env.BASE ?? "/ennung-v2-site";

export default defineConfig({
  site,
  base,
  trailingSlash: "ignore",
  build: { inlineStylesheets: "always" },
  devToolbar: { enabled: false },
});

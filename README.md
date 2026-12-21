# EnNunG v2 landing page

Astro 5, static, vanilla TypeScript. Uses the "Ember" design from `ennung-v2-ui` (`BRIEF.md`, `src/styles/tokens.css`).

```bash
npm install
npm run dev      # http://localhost:4321/ennung-v2-site/
npm run build    # astro check + build into dist/
```

Sections: Hero (the notch reads along as you speak), Watch it work (video with chapters), Moments, Load an app (floppy-disk adapters), Safety modes, Install, Compared, Questions, Footer.

The demo video goes in `public/demo/ennung-demo.mp4` (and `ennung-demo.jpg` as the poster). Until it exists, the section plays an animated mock.

Deploy: GitHub Pages through `.github/workflows/deploy.yml`, the same as `ennung-site`.

# leveescan.com

Marketing site + live dashboard demo for **[Levee](https://github.com/ericmhayes/levee)** —
the open-source static scanner that holds back the flood of compromised Terraform
provider releases.

Built with **Vite + React + Tailwind**. The landing page embeds the real
`LeveeDashboard` component (the same one Levee serves via `levee serve`), rendered
here against a demo report.

## Run it locally

```sh
npm install
npm run dev        # http://localhost:5173
```

Then open http://localhost:5173 in a browser.

### Production build

```sh
npm run build      # outputs static site to dist/
npm run preview    # serve the production build locally
```

The `dist/` folder is a fully static site — deploy it to Vercel, Netlify, GitHub
Pages, Cloudflare Pages, or any static host, and point **leveescan.com** at it.

## Structure

```
index.html              # app shell
src/main.jsx            # React entry
src/App.jsx             # landing page: hero, "why", checks, dashboard demo, footer
src/LeveeDashboard.jsx  # the dashboard component (kept in sync with the Levee repo)
public/                 # animated logo + favicon
```

## Keeping the dashboard in sync

`src/LeveeDashboard.jsx` is copied from the Levee repo
(`web/src/LeveeDashboard.jsx`). When that component changes, copy it over again so
the site demo matches the shipped dashboard.

## License

MIT (same as Levee).

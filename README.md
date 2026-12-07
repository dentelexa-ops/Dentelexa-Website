# Dentelexa website

Marketing site for Dentelexa v4, the dental practice platform (D:\WORKS\XYLONET INNOVATIONS\DentelExa). Built with Vite and Three.js: a dark aurora hero, bento feature grid with 3D tilt, a scroll-driven patient journey, role tabs, a CSS 3D patient-app phone, monthly/yearly pricing and a demo form. Two real-time 3D scenes:

- **Hero**: a glossy enamel tooth in the logo's shape, with orbit rings, the logo sparkle and a particle field. It follows the mouse and turns as you scroll.
- **Clinical**: an interactive FDI dental chart (both arches, 32 teeth). Hover to identify a tooth, click to cycle its condition, drag to rotate.

Both scenes load after the page is interactive, pause when off screen, respect "reduce motion", and fall back to a static image without WebGL.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run preview    # serve the built site
```

`dist/` is plain static files: host it on Netlify, Vercel, Cloudflare Pages, S3, or behind the app's Caddy server.

## Live site

https://dentelexa-ops.github.io/Dentelexa-Website/

Every push to `main` rebuilds and republishes it through GitHub Pages (`.github/workflows/deploy.yml`, about a minute). Progress is under the repo's **Actions** tab.

To use your own domain: add `public/CNAME` containing the domain, set `PAGES_BASE` in the workflow to `/`, point a `CNAME` DNS record for `www` at `dentelexa-ops.github.io`, then enter the domain under Settings → Pages and tick Enforce HTTPS.

## Before going live

Edit `src/config.js`:

| Setting | What it is |
|---|---|
| `APP_URL` | Where the Dentelexa app is hosted (same as `APP_URL` in the app's `.env`). Sign-in and sign-up buttons point here. |
| `CONTACT_EMAIL` | Where "Book a demo" requests go (the form opens the visitor's email app). |
| `WHATSAPP_NUMBER` | Optional sales WhatsApp number; shows a "WhatsApp us" button when set. |

Prices on the page match the plans seeded in the app (`backend/dx/management/commands/seed_demo.py`: Starter ₹1,499, Growth ₹3,499, Enterprise ₹7,999 a month, GST extra). Update `index.html` if you change them.

The previous version of the site is kept in `_legacy-site/` for reference; it is not part of the build.

## Files

```
index.html        page content
src/main.js       nav, reveal/counters, tilt + parallax, journey, tabs, pricing toggle, form, 3D loader
src/hero.js       hero 3D scene
src/arch.js       interactive 3D dental chart
src/tooth.js      tooth geometry + shared renderer helpers
src/style.css     design system and layout
src/config.js     links and contact details
public/brand/     logo files (copied from the app)
```

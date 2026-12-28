# AKR VEG MANDI

Wholesale vegetable market site: React, Vite, Tailwind CSS, Three.js (React Three Fiber), GSAP, Motion and Lenis.

    npm install
    npm run dev       # local preview
    npm run build     # output in dist/

## Set up the database (once)

1. In Supabase, open **SQL Editor**, paste all of `supabase/setup.sql` and press **Run**.
2. In **Project Settings > API Keys**, copy the **secret** key. It can read everything, so keep it out of Git, chats and `VITE_` variables.

## Deploy to Netlify

1. In Netlify, open **Project configuration > Environment variables** and add:

   | Name | Value |
   | --- | --- |
   | `ADMIN_PASSWORD` | The admin login, at least 10 characters |
   | `SUPABASE_URL` | The project address, `https://<project>.supabase.co` |
   | `SUPABASE_SECRET_KEY` | The secret key |

2. Connect the Git repository, or run `npx netlify-cli deploy --build --prod`.
   Dragging `dist` into Netlify does **not** work any more: it leaves out the server, so nothing would be saved and nobody could log in.
3. Redeploy after changing any of these values. A new password signs everyone out.

For `npm run dev`, put the same names in `.env` (see `.env.example`). Without a Supabase key, local data goes to `.netlify/dev-data.json`.
With the key, local changes go to the same database as the live site.

## Admin (`/admin`)

- **Sales & profit**: only orders marked *Delivered* count. Profit is (selling price − buying price) × quantity. A vegetable with no buying price counts the commission from Settings. Each order keeps the prices it was placed at.
- **WhatsApp orders**, **Farmer enquiries**, **Buyer enquiries**: saved when the customer opens WhatsApp from the site. Ordinary WhatsApp chats are not saved.
- **Vegetables**: changes show on the website straight away. Buying prices are never sent to shoppers.

`src/data/prices.json` is the starting list, used until the first change in the admin and if the server cannot be reached.
An item whose price is 0 shows "Price needs updating" and cannot be ordered.

## Pages

`/`, `/about`, `/products` (`?c=root` opens a category), `/farmers`, `/contact`, `/admin`.
The build writes a separate HTML file for each, plus `404.html` and `sitemap.xml`.
To add a page: add it to `src/routes.js`, create it in `src/pages/`, and list it in `src/router.jsx` and `vite.config.mjs`.

## Where things are

| Path | What |
| --- | --- |
| `src/data/prices.json` | Starting list of products, prices, stock, contact details |
| `server/` | Login, enquiries, vegetables; `supabase.mjs` is the database part |
| `netlify/functions/` | Connects `server/` to Netlify, with request limits |
| `supabase/setup.sql` | Creates the database tables |
| `src/data/products.js` | Categories, units, order rules |
| `src/i18n/translations.js` | English and Tamil text (`en.json`, `ta.json` hold the original site's wording) |
| `src/routes.js` | The list of pages: address, menu label, title and description |
| `src/pages/` | One file per page: Home, About, Products, Farmers, Contact, Not found |
| `src/router.jsx` | Moves between pages without reloading; forwards old `/#purchase`-style links |
| `src/components/` | Page sections |
| `src/three/` | 3D scenes; lady's finger and beans are modelled in `geometry.js` |
| `public/models/` | Real 3D vegetable scans (carrots and leafy greens are built in `src/three`) (CC BY 4.0; keep `CREDITS.txt`) |
| `src/three/heroDrop.json` | How the hero vegetables fall, pre-calculated by `scripts/bake-hero-drop.mjs` |
| `src/animations/scrollAnimations.js` | Lenis and GSAP ScrollTrigger |
| `src/admin/` | Admin panel, loaded only when opened |
| `public/img/` | Optimised images |
| `source-images/` | Full-size originals, not deployed |

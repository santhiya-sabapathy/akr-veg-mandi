# AKR VEG MANDI

Wholesale vegetable market site: React, Vite, Tailwind CSS, Three.js (React Three Fiber), GSAP, Motion and Lenis.

    npm install
    npm run dev       # local preview
    npm run build     # output in dist/

## Set up the database (once)

1. In Supabase, open **SQL Editor**, paste all of `supabase/setup.sql` and press **Run**.
2. In **Project Settings > API Keys**, copy the **secret** key. It can read everything, so keep it out of Git, chats and `VITE_` variables.

3. Create the admin login: open `supabase/create-admin.sql`, paste it into a new query, type your username and password between the quotes and press **Run**. Do the same to change the password, which also signs out everyone using the old one.

## Deploy to Netlify

1. In Netlify, open **Project configuration > Environment variables** and add:

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | The project address, `https://<project>.supabase.co` |
   | `SUPABASE_SECRET_KEY` | The secret key |

2. Connect the Git repository, or run `npx netlify-cli deploy --build --prod`.
   Dragging `dist` into Netlify does **not** work any more: it leaves out the server, so nothing would be saved and nobody could log in.
3. Redeploy after changing any of these values. A new secret key signs everyone out.

## The admin on its own link (Vercel)

One Vercel project can hold only the admin, sharing the website's database.

1. In Vercel, **Add New > Project** and import this repository. If the website is on Vercel too, this is a second project from the same repository.
2. Under **Environment Variables** add the two names above, plus:

   | Name | Value |
   | --- | --- |
   | `VITE_ADMIN_ONLY` | `true` |
   | `VITE_SITE_URL` | The website's address, for the "Back to website" button (optional) |

3. Deploy. The admin is the first page of that address.
4. On the **website's** project, add `VITE_ADMIN_URL` with the admin's full address (starting `https://`), so "Admin login" and `/admin` go there. This also closes the admin on the website itself. The website still needs both `SUPABASE_` values to save orders.

Redeploy a project after changing its values. Set the same two `SUPABASE_` values for a website hosted on Vercel; `vercel.json` does the rest.

For `npm run dev`, put the same names in `.env` (see `.env.example`). Without a Supabase key, local data goes to `.netlify/dev-data.json` and the login is `admin` with `ADMIN_PASSWORD` from `.env`.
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
| `api/`, `vercel.json` | Connects `server/` to Vercel |
| `supabase/setup.sql` | Creates the database tables |
| `supabase/create-admin.sql` | Creates an admin login or changes its password |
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

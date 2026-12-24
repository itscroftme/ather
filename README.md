# Ather

Minecraft community website and Tebex storefront with an optional Supabase CMS.

## Start

Use Node.js 22 or 24 LTS. Copy `.env.example` to `.env.local` and enter your own Tebex credentials. For CMS, follow the Supabase setup instructions.

```sh
npm install
npm run dev
```

Home: http://localhost:3000
Store: http://localhost:3000/store
CMS: http://localhost:3000/admin

## Core and optional add-ons

Core includes Home, Rules, Vote, Store and CMS. Staff, FAQ, News and Ranks Table are **separate optional add-ons**. The core archive intentionally includes no paid add-on folders.

Install purchased packages directly in:
- `addons/staff/`
- `addons/faq/`
- `addons/news/`
- `addons/rank-table/`

Use the updated Staff package (v1.1.0 or later) with this core. After installing or removing an add-on, run `npm install` and restart/rebuild. The route generator creates and removes routes automatically. In CMS, enable the installed add-on through Addons and save. Ranks Table is disabled by default.

Do not edit generated routes or generated registry files.

## Upgrade from a core with native Staff

Extract into a **fresh project directory** to avoid leaving behind the old native `src/app/(website)/staff/page.tsx` route. Copy private environment settings, custom images and other configuration from your previous deployment. Install the updated Staff add-on only if purchased.

Existing Supabase Staff content is retained in the same `staff` settings row. The old Staff navigation flag is used as the initial enable state when the database has no Staff add-on toggle. The new Addons switch controls access thereafter. No database reset or SQL migration is needed for this fix. New installations use the included `supabase/setup.sql`.

Without CMS, Staff uses the installed add-on's `config.json`. For old custom local Staff content, copy the fields from the old `src/data/staff.json` into `addons/staff/config.json`.

## Production

```sh
npm run build
npm start
```

Configure the final HTTPS site URL before building. Keep `.env.local` private.


### Optional hero background
The default hero uses the configured website background color. Set your own licensed image URL in the CMS to enable hero artwork. No default hero image is distributed. Existing installations can clear the old hero background URL in the CMS; no database migration is required.

# Linker Profile

A link-in-bio profile card you can actually design. Pick a layout and a theme, then customise the colours, type, background, buttons, avatar, motion and the cursor itself. Share one link and watch the views and clicks come in live.

Built with Remix in **SPA mode** (a static React app), Vite, Tailwind, framer-motion, **Firebase** (Auth, Firestore, Analytics) and **UploadThing** for images. All data is read and written from the browser, secured by Firestore rules. A few small serverless pieces run on Netlify (see below).

## What's inside

- **8 layouts**: Classic, Stack, Split, Bento, Editorial, Minimal, Terminal, Badge
- **Bento page** (`/dashboard/bento`), in the style of bento.me: a sticky profile column beside a tile grid you edit in place. Click text to edit it, drag tiles to rearrange, paste a link or image to add a tile, and pick each tile's size (small, wide, tall, large, bar) separately for desktop and phones. Tiles include links with preview images, pastel notes, section titles, images, maps with place search, GitHub contribution graphs, latest YouTube videos and brand-coloured socials
- **17 theme presets**, plus a "Surprise me" shuffle and a public gallery at `/themes`
- **Backgrounds**: solid, gradient, mesh, animated aurora, 7 patterns, or an uploaded image with blur and dim
- **Card controls**: colour, opacity, backdrop blur, radius, border, 5 shadow styles, width, padding, cover banner, 3D tilt
- **Typography**: 23 Google fonts for headings and body, italic headings, name size, alignment, text/muted/accent colours
- **Buttons**: fill, outline, soft, glass, brutal and underline styles; pill, rounded or square shape; 7 hover effects
- **Avatar**: circle, rounded, square, arch, blob or hexagon; 4 sizes; optional ring
- **Cursor studio**:
  - 12 trails: emoji rain, rainbow, fire, bubbles, fairy dust, snow, ghost, follow ring, spotlight, text, digital rain, pixel pet
  - Custom pointers: dot, ring, crosshair, emoji, ink arrow, hidden
  - 4 click effects: ripple, confetti, burst, emoji
  - Scope it to the whole page or just the card
- **Blocks**: links (emoji or favicon, subtitle, featured, hide/show), headers, text, YouTube, Spotify, images, dividers. Drag to reorder.
- **70+ social providers** with search and categories
- **Analytics**: 7/30/90-day views chart with hover readout, period-over-period changes, ranked top links, click-through rate and a setup checklist, all updating in real time
- **Sharing**: QR code, native share and copy link; per-profile share images and link-preview tags (title, description, image) for X, WhatsApp, LinkedIn, Discord and iMessage
- **Link previews**: each link can show its site's preview image, fetched automatically, as a thumbnail or a large image card
- **Account**: email/password or Google sign-in, username changes, JSON export, account deletion

## Firebase setup

The web config lives in `app/lib/firebase.ts`. Every value can be overridden with a `VITE_FIREBASE_*` environment variable. In the [Firebase console](https://console.firebase.google.com/project/linker-profile-e8109):

1. **Authentication** → Sign-in method: enable **Email/Password** and **Google**.
2. **Authentication** → Settings → Authorized domains: add your Netlify domain, e.g. `linker-profile.netlify.app` (and any custom domain).
3. **Firestore Database**: create the database (production mode).
4. Deploy the security rules from this repo:

   ```sh
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```

### Data model

| Path | Contents | Access |
| --- | --- | --- |
| `profiles/{uid}` | The whole public card (content and design) | Anyone can read; only the owner can write |
| `usernames/{name}` | `{ uid }`, which keeps usernames unique | Anyone can read; only the owner can create or delete |
| `stats/{uid}` | `{ views }` | Visitors can only add 1 |
| `stats/{uid}/clicks/{id}` | `{ n }`, one per link or social | Visitors can only add 1 |
| `stats/{uid}/days/{yyyy-mm-dd}` | `{ n }`, views per day | Visitors can only add 1 |
| `users/{uid}` | Private account metadata | Owner only |

Public profiles (`/:username`) are fetched in the browser by a Remix `clientLoader`.

## Serverless pieces (Netlify)

| Path | File | What it does |
| --- | --- | --- |
| every HTML page | `netlify/edge-functions/meta.ts` | Rewrites `<head>` with the right title, description and `og:image`. For `/:username` it reads the profile from Firestore's REST API, so link previews show that person's card. |
| `/og/:username.png` | `netlify/functions/og.ts` | Renders a 1200×630 share image in the profile's own theme (satori + resvg), cached on Netlify's CDN. `/og.png` is the static homepage image (`npm run og:home`). |
| `/api/link-preview?url=` | `netlify/functions/link-preview.ts` | Reads a link's `og:image`/title for the editor. Signed-in users only; refuses private or internal addresses. |
| `/api/uploadthing` | `netlify/functions/uploadthing.ts` | Signs image uploads (see below). |
| `/api/social-widget` | `netlify/functions/social-widget.ts` | Feeds the Bento widgets: a GitHub user's contribution graph and a YouTube channel's latest videos. Cached, no API keys. |

Public reads only need the Firestore rules in this repo; there's no service account or admin key.

`npm run icons` regenerates the favicon set in `public/` from the logo mark.

## Image uploads (UploadThing)

Photos, cover and background images are compressed to WebP in the browser, then uploaded to [UploadThing](https://uploadthing.com) through `netlify/functions/uploadthing.ts`. The function only signs uploads for requests carrying a valid Firebase ID token, which it verifies against Google's public keys, so no service account is needed.

1. Create an app at uploadthing.com and copy its **`UPLOADTHING_TOKEN`** (Dashboard → API Keys).
2. In Netlify: Site configuration → Environment variables, add `UPLOADTHING_TOKEN`. This one *is* secret: never prefix it with `VITE_`.
3. Redeploy.

If the function isn't reachable (for example under plain `npm run dev`), uploads fall back to a small inline image stored in the profile. Use `npx netlify-cli dev` to run the app and the function together locally.

## Development

```sh
npm install
npm run dev
```

### Against local emulators

```sh
firebase emulators:start --only auth,firestore
VITE_USE_EMULATORS=true npm run dev
```

## Deploying to Netlify

The build is a fully static site in `build/client` (an `index.html` plus hashed assets). `netlify.toml` already configures everything, including the SPA fallback that serves `index.html` for `/:username` and `/dashboard/*`.

1. In Netlify: **Add new site → Import an existing project**, then pick this GitHub repo and branch.
2. Netlify reads `netlify.toml` (build `npm run build`, publish `build/client`, Node 20), so click **Deploy**.
3. Add the Netlify URL to Firebase **Authentication → Authorized domains**.
4. Optional: set `VITE_SITE_URL` in Netlify's environment variables if you use a custom domain for share links. Otherwise the current origin is used.

Or use the CLI:

```sh
npm run build
npx netlify-cli deploy --prod --dir build/client
```

`npm start` previews the production build locally. The same `build/client` folder works on any static host (Vercel, Cloudflare Pages, GitHub Pages with a 404 fallback).

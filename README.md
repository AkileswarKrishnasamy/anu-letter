# Christmas & New Year Letter for Anu

A warm, minimal, mobile-first static web page (with background instrumental music, Twemoji SVG emojis, and a Christmas tree favicon). Zero build tools, **$0** hosting.

## Preview locally
Double-click `index.html` to open it in your browser.
Use `F12` → `Ctrl + Shift + M` to preview the mobile layout on a laptop.

## Deploy free on Cloudflare Pages (recommended — keeps the repo private)
1. Go to the Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your private `anu-letter` GitHub repo.
3. Build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/` *(or leave blank)*
4. Click **Save and Deploy**. Every future `git push` to `main` auto-deploys automatically.

## Alternative: GitHub Pages (public repo only on free plan)
**Settings → Pages** → **Deploy from a branch** → `main` / `(root)` → **Save**.

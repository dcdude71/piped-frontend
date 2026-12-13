# piped-frontend (dcdude71 fork)

A personal restyle of the [Piped](https://github.com/TeamPiped/Piped) web frontend, used with a
self-hosted Piped instance. Licensed AGPL-3.0, like upstream.

- Branch `custom` holds the changes; `master` mirrors upstream.
- `.github/workflows/custom-image.yml` builds `ghcr.io/dcdude71/piped-frontend:latest` on every push
  to `custom` and merges upstream `master` into `custom` weekly.
- Use the image exactly like `1337kavin/piped-frontend` (same `BACKEND_HOSTNAME` / `HTTP_MODE`
  environment variables).

## Changes so far

- The video player always fits the window: 16:9, never taller than the screen minus the
  header (normal and theater mode). Full screen is unchanged.
- Quieter look: Inter (bundled in `public/fonts`, no font CDN), near-black dark palette, smaller
  headings.
- Side menu (Home, Subscriptions, Trending, Playlists, History, your channels, Preferences, Login)
  replaces the top links. The menu button hides it (remembered); on phones and on the watch page
  it opens as a drawer over the page.

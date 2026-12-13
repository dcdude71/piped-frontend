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

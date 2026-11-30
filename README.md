# Gridiron Matchbook

Spoiler-safe NFL catch-up PWA for Australian fans.

## Features

- Installable on iPhone with Add to Home Screen
- Regular score and game refreshes from a free ESPN web feed
- Real team logos supplied by the game feed
- Kickoff, halftime, and final reveal stages
- Condensed story mode and full play-by-play
- Regulation field view with solid run paths and dashed pass paths
- Offline app shell with cached sample games as a fallback

## Development

```sh
cd app
npm install
npm run dev
```

Quality checks:

```sh
npm test
npm run lint
npm run build
```

The ESPN endpoint is undocumented and has no service guarantee. The data layer
is isolated in `app/src/data/espn.ts` so it can be replaced with nflverse or
another source without changing the interface.

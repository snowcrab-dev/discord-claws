# discord-claws

A starter Discord Activity project built with Vite + `@discord/embedded-app-sdk`.

## What’s in here

- Embedded App SDK handshake (`sdk.ready()`)
- Basic participant listing (`getInstanceConnectedParticipants`)
- Native invite flow (`openInviteDialog`)
- OAuth authorize + backend token exchange + `authenticate`
- Authenticated identity fetch via `/users/@me`
- Minimal shared Activity state demo (instance-scoped counter)
- Clean starter structure for building richer Activities

## Prereqs

- Node.js 20+
- Discord app with Activities enabled
- OAuth2 credentials from Discord Developer Portal

## Setup

```bash
npm install
cp .env.example .env
# fill all env values in .env
```

Required env vars:

- `VITE_DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_REDIRECT_URI` (default: `https://discord.com/activities`)
- `PORT` (default: `3001`)

## Run

```bash
npm run dev
```

This starts:
- API server on `http://localhost:3001`
- Vite web app on `http://localhost:5173`

Vite proxies `/api/*` to the API server during local dev.

## Full setup guide

- See `DISCORD_ACTIVITY_SETUP.md` for complete multi-machine wiring + testing steps.

## Build

```bash
npm run build
npm run preview
```

## License

MIT

# discord-claws

A starter Discord Activity project built with Vite + `@discord/embedded-app-sdk`.

## What’s in here

- Embedded App SDK handshake (`sdk.ready()`)
- Basic participant listing (`getInstanceConnectedParticipants`)
- Native invite flow (`openInviteDialog`)
- Clean starter structure for building richer Activities

## Quick start

```bash
npm install
cp .env.example .env
# set VITE_DISCORD_CLIENT_ID in .env
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## License

MIT

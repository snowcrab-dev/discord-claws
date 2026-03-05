# Discord Claws — Full Setup + Test Guide

Use this checklist to wire the project into Discord and test on the correct machines.

Repo: https://github.com/snowcrab-dev/discord-claws

---

## 0) Machine roles (important)

You can split across machines, but the easiest route is:

- **Dev Host machine**: runs `discord-claws` (API + Vite)
- **Discord Client machine**: where you launch/test the Activity in Discord

If these are different machines, the Dev Host must be publicly reachable via HTTPS tunnel.

---

## 1) Discord Developer Portal setup (one time)

In your Discord app:

1. Open https://discord.com/developers/applications
2. Select your app for this project
3. Confirm Activities is enabled for the app
4. Copy values:
   - **Application (Client) ID**
   - **Client Secret**
5. In OAuth2 settings, ensure redirect includes:
   - `https://discord.com/activities`

---

## 2) Clone + configure env (Dev Host machine)

```bash
git clone https://github.com/snowcrab-dev/discord-claws.git
cd discord-claws
npm install
cp .env.example .env
```

Set `.env`:

```env
VITE_DISCORD_CLIENT_ID=YOUR_CLIENT_ID
DISCORD_CLIENT_SECRET=YOUR_CLIENT_SECRET
DISCORD_REDIRECT_URI=https://discord.com/activities
PORT=3001
LOG_HTTP=1
```

Notes:
- `LOG_HTTP=1` enables lightweight API request logging.
- `DISCORD_CLIENT_SECRET` must stay on the server only (never in frontend code).

---

## 3) Run locally (Dev Host machine)

```bash
npm run dev
```

Expected:
- Web UI on `http://localhost:5173`
- API on `http://localhost:3001`
- Health endpoint on `http://localhost:3001/health`

Quick checks:

```bash
curl http://localhost:3001/health
curl http://localhost:3001/api/config
```

---

## 4) Expose Dev Host over HTTPS (Dev Host machine)

Discord Activity URLs must be HTTPS and reachable by Discord client.

Example with Cloudflare tunnel:

```bash
cloudflared tunnel --url http://localhost:5173
```

You’ll get a URL like:
- `https://something.trycloudflare.com`

Keep this running while testing.

---

## 5) Point Discord Activity URL to your tunnel

In the Discord Developer Portal for the app:

- Set your Activity URL (or dev URL mapping/override, depending on the UI) to the tunnel URL.
- Save changes.

If URL changes (new tunnel), update it again.

---

## 6) Launch and test in Discord (Discord Client machine)

1. Enable Discord **Developer Mode**
2. Open Developer Activity Shelf
3. Launch your Activity in a voice channel

Inside Activity UI, test in order:

1. **Authenticate**
   - Should show successful auth status
2. **Identity panel**
   - `/users/@me` JSON should populate
3. **Participants**
   - Click refresh, verify current participants
4. **Shared counter**
   - Click `+1 Counter`
   - Open same Activity from another account/user
   - Verify counter value syncs between both clients
5. **Invite dialog**
   - Click Open Invite Dialog and verify it opens

---

## 7) Troubleshooting map

### A) "Not connected to Discord Activity runtime"
- You’re opening the app in a normal browser tab, not via Discord Activity launch
- Launch from Activity Shelf in Discord

### B) Auth fails at token exchange
- Check `DISCORD_CLIENT_SECRET`
- Check `DISCORD_REDIRECT_URI` matches expected (`https://discord.com/activities`)
- Check app OAuth2 setup in Developer Portal

### C) Activity not loading in Discord
- Tunnel is down
- Activity URL in portal not updated to latest tunnel
- Dev server not running

### D) Shared counter not syncing
- Both users must be in same Activity instance
- Click `Sync now` to force refresh
- Check Dev Host logs (`LOG_HTTP=1`)

### E) 401 on `/api/me`
- Authenticate step didn’t complete successfully
- Re-click Authenticate and verify status changes

---

## 8) Security reminders

- Never commit `.env`
- Never expose `DISCORD_CLIENT_SECRET` to frontend
- This demo uses in-memory state only (resets when API restarts)

---

## 9) Useful commands

```bash
npm run dev
npm run build
npm run preview
curl http://localhost:3001/health
```

---

## 10) Next recommended upgrade

Replace polling-based shared state with real-time push (SSE/WebSocket), then move shared state from memory to Redis/Postgres for durability.

import 'dotenv/config';
import express from 'express';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;
const CLIENT_ID = process.env.VITE_DISCORD_CLIENT_ID;
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const REDIRECT_URI = process.env.DISCORD_REDIRECT_URI || 'https://discord.com/activities';
const LOG_HTTP = process.env.LOG_HTTP === '1';

const sharedState = new Map();

if (LOG_HTTP) {
  app.use((req, _res, next) => {
    console.log(`[http] ${req.method} ${req.url}`);
    next();
  });
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'discord-claws-api',
    time: new Date().toISOString(),
    config: {
      hasClientId: Boolean(CLIENT_ID),
      hasClientSecret: Boolean(CLIENT_SECRET),
      redirectUri: REDIRECT_URI,
      logHttp: LOG_HTTP,
    },
  });
});

app.get('/api/config', (_req, res) => {
  res.json({
    clientId: CLIENT_ID || null,
  });
});

app.post('/api/token', async (req, res) => {
  try {
    if (!CLIENT_ID || !CLIENT_SECRET) {
      return res.status(500).json({ error: 'Missing DISCORD client env vars on server.' });
    }

    const code = req.body?.code;
    if (!code) {
      return res.status(400).json({ error: 'Missing authorization code.' });
    }

    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
    });

    const tokenResp = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    const tokenJson = await tokenResp.json();
    if (!tokenResp.ok) {
      return res.status(tokenResp.status).json(tokenJson);
    }

    return res.json(tokenJson);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Token exchange failed.' });
  }
});

app.get('/api/me', async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Bearer token.' });
    }

    const discordResp = await fetch('https://discord.com/api/users/@me', {
      headers: {
        Authorization: auth,
      },
    });

    const data = await discordResp.json();
    if (!discordResp.ok) {
      return res.status(discordResp.status).json(data);
    }

    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to fetch /users/@me' });
  }
});

app.get('/api/state/:instanceId', (req, res) => {
  const { instanceId } = req.params;
  const current = sharedState.get(instanceId) ?? { count: 0, updatedAt: Date.now() };
  sharedState.set(instanceId, current);
  res.json(current);
});

app.post('/api/state/:instanceId/increment', (req, res) => {
  const { instanceId } = req.params;
  const current = sharedState.get(instanceId) ?? { count: 0, updatedAt: Date.now() };
  current.count += 1;
  current.updatedAt = Date.now();
  sharedState.set(instanceId, current);
  res.json(current);
});

app.listen(PORT, () => {
  console.log(`[discord-claws] API listening on :${PORT}`);
  console.log(`[discord-claws] health check: http://localhost:${PORT}/health`);
});

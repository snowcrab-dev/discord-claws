import 'dotenv/config';
import express from 'express';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;
const CLIENT_ID = process.env.VITE_DISCORD_CLIENT_ID;
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
const REDIRECT_URI = process.env.DISCORD_REDIRECT_URI || 'https://discord.com/activities';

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

app.listen(PORT, () => {
  console.log(`[discord-claws] API listening on :${PORT}`);
});

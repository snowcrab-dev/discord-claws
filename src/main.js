import { DiscordSDK } from '@discord/embedded-app-sdk';

const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID;

const statusEl = document.getElementById('status');
const participantsEl = document.getElementById('participants');
const authBtn = document.getElementById('auth');
const refreshBtn = document.getElementById('refresh');
const inviteBtn = document.getElementById('invite');

function setStatus(msg, err = false) {
  statusEl.style.color = err ? '#ff9aa2' : '#a6f3a6';
  statusEl.textContent = msg;
}

function renderParticipants(participants = []) {
  participantsEl.innerHTML = '';
  if (!participants.length) {
    const li = document.createElement('li');
    li.textContent = 'No active participants found.';
    participantsEl.appendChild(li);
    return;
  }

  for (const p of participants) {
    const li = document.createElement('li');
    li.textContent = `${p.username ?? 'Unknown'} (${p.id})`;
    participantsEl.appendChild(li);
  }
}

if (!CLIENT_ID) {
  setStatus('Missing VITE_DISCORD_CLIENT_ID in .env (see README).', true);
} else {
  const sdk = new DiscordSDK(CLIENT_ID);

  const loadParticipants = async () => {
    try {
      const data = await sdk.commands.getInstanceConnectedParticipants();
      renderParticipants(data?.participants ?? []);
    } catch (err) {
      setStatus(`Could not fetch participants: ${String(err.message || err)}`, true);
    }
  };

  (async () => {
    try {
      await sdk.ready();
      setStatus('✅ SDK connected to Discord client.');
      await loadParticipants();
    } catch (err) {
      setStatus(
        'Not connected to Discord Activity runtime yet. Run this inside Discord Activity Shelf.\n' +
          `Details: ${String(err.message || err)}`,
        true,
      );
    }
  })();

  const authenticate = async () => {
    try {
      const authRes = await sdk.commands.authorize({
        client_id: CLIENT_ID,
        response_type: 'code',
        state: '',
        prompt: 'none',
        scope: ['identify'],
      });

      const tokenResp = await fetch('/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: authRes.code }),
      });

      const tokenJson = await tokenResp.json();
      if (!tokenResp.ok) throw new Error(tokenJson.error || 'Token exchange failed');

      await sdk.commands.authenticate({ access_token: tokenJson.access_token });
      setStatus('✅ Authenticated (identify scope).');
    } catch (err) {
      setStatus(`Authentication failed: ${String(err.message || err)}`, true);
    }
  };

  authBtn.addEventListener('click', authenticate);
  refreshBtn.addEventListener('click', loadParticipants);

  inviteBtn.addEventListener('click', async () => {
    try {
      await sdk.commands.openInviteDialog();
      setStatus('Invite dialog opened.');
    } catch (err) {
      setStatus(`Could not open invite dialog: ${String(err.message || err)}`, true);
    }
  });
}

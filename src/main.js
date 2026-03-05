import { DiscordSDK } from '@discord/embedded-app-sdk';

const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID;

const statusEl = document.getElementById('status');
const identityEl = document.getElementById('identity');
const participantsEl = document.getElementById('participants');
const instanceIdEl = document.getElementById('instance-id');
const sharedCountEl = document.getElementById('shared-count');
const authBtn = document.getElementById('auth');
const refreshBtn = document.getElementById('refresh');
const inviteBtn = document.getElementById('invite');
const incrementBtn = document.getElementById('increment');
const syncBtn = document.getElementById('sync');

const instanceId = new URLSearchParams(window.location.search).get('instance_id') || 'local-dev';
instanceIdEl.textContent = instanceId;

let accessToken = null;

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

async function loadSharedState() {
  try {
    const resp = await fetch(`/api/state/${encodeURIComponent(instanceId)}`);
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Failed to load shared state');
    sharedCountEl.textContent = String(data.count ?? 0);
  } catch (err) {
    setStatus(`Shared state sync failed: ${String(err.message || err)}`, true);
  }
}

async function incrementSharedState() {
  try {
    const resp = await fetch(`/api/state/${encodeURIComponent(instanceId)}/increment`, {
      method: 'POST',
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Failed to update shared state');
    sharedCountEl.textContent = String(data.count ?? 0);
  } catch (err) {
    setStatus(`Shared state update failed: ${String(err.message || err)}`, true);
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

  const loadIdentity = async () => {
    try {
      if (!accessToken) {
        identityEl.textContent = 'Not authenticated yet.';
        return;
      }

      const resp = await fetch('/api/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to load identity');

      identityEl.textContent = JSON.stringify(data, null, 2);
    } catch (err) {
      identityEl.textContent = `Identity load failed: ${String(err.message || err)}`;
    }
  };

  (async () => {
    try {
      await sdk.ready();
      setStatus('✅ SDK connected to Discord client.');
      await loadParticipants();
      await loadSharedState();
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

      accessToken = tokenJson.access_token;

      await sdk.commands.authenticate({ access_token: accessToken });
      await loadIdentity();

      setStatus('✅ Authenticated (identify scope).');
    } catch (err) {
      setStatus(`Authentication failed: ${String(err.message || err)}`, true);
    }
  };

  authBtn.addEventListener('click', authenticate);
  refreshBtn.addEventListener('click', loadParticipants);
  incrementBtn.addEventListener('click', incrementSharedState);
  syncBtn.addEventListener('click', loadSharedState);

  // lightweight sync loop for demo purposes
  setInterval(loadSharedState, 2000);

  inviteBtn.addEventListener('click', async () => {
    try {
      await sdk.commands.openInviteDialog();
      setStatus('Invite dialog opened.');
    } catch (err) {
      setStatus(`Could not open invite dialog: ${String(err.message || err)}`, true);
    }
  });
}

export async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const getSector = (env = 'all') => apiJson(`/api/sector?env=${encodeURIComponent(env)}`);
export const getInspect = (envId, id) => apiJson(`/api/containers/${encodeURIComponent(envId)}/${encodeURIComponent(id)}`);
export const getLogs = (envId, id, tail = 200) =>
  apiJson(`/api/containers/${encodeURIComponent(envId)}/${encodeURIComponent(id)}/logs?tail=${tail}`);
export const runProbes = (payload = {}) =>
  apiJson('/api/probes/run', { method: 'POST', body: JSON.stringify(payload) });
export const savePosition = (envName, containerName, x, y) =>
  apiJson('/api/layout/position', { method: 'PUT', body: JSON.stringify({ envName, containerName, x, y }) });
export const resetLayout = (envName) =>
  apiJson('/api/layout/reset', { method: 'POST', body: JSON.stringify({ envName }) });
export const getGamification = () => apiJson('/api/gamification');
export const savePreferences = (patch) =>
  apiJson('/api/profile/preferences', { method: 'PATCH', body: JSON.stringify(patch) });
export const saveBookmark = (payload) =>
  apiJson('/api/logs/bookmark', { method: 'POST', body: JSON.stringify(payload) });

export function openLogStream(envId, id, onLine, onError) {
  const url = `/api/containers/${encodeURIComponent(envId)}/${encodeURIComponent(id)}/logs/stream?tail=100`;
  const es = new EventSource(url);
  es.addEventListener('log', (ev) => {
    try {
      onLine(JSON.parse(ev.data));
    } catch {
      /* ignore malformed frame */
    }
  });
  es.addEventListener('error', () => {
    if (onError) onError();
  });
  return () => es.close();
}

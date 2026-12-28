const DEFAULT_ACCOUNT_ID = '7e53c98ac7da24ed942b32a57367afda';
const DEFAULT_NAMESPACE_ID = '6e6e90a5b96242c7a72841a8edb06534';

export function kvConfigured() {
  return Boolean(process.env.CLOUDFLARE_API_TOKEN);
}

function kvUrl(key) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || DEFAULT_ACCOUNT_ID;
  const namespaceId = process.env.CLOUDFLARE_KV_NAMESPACE_ID || DEFAULT_NAMESPACE_ID;
  return `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/storage/kv/namespaces/${encodeURIComponent(namespaceId)}/values/${encodeURIComponent(key)}`;
}

export async function kvGet(key, { type = 'text', fetcher = fetch } = {}) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) return null;
  const response = await fetcher(kvUrl(key), {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000)
  });
  if (response.status === 404) return null;
  if (!response.ok) throw Error(`KV read HTTP ${response.status}`);
  const text = await response.text();
  if (!text) return null;
  return type === 'json' ? JSON.parse(text) : text;
}

export async function kvPut(key, value, { fetcher = fetch } = {}) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) throw Error('Cloudflare KV token is not configured.');
  const body = typeof value === 'string' ? value : JSON.stringify(value);
  const response = await fetcher(kvUrl(key), {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain; charset=utf-8'
    },
    body,
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Error(`KV write HTTP ${response.status}`);
}

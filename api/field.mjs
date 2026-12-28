import { createHmac, randomBytes } from 'node:crypto';
import { fieldSession, fieldRequest, fieldStatus, sameFieldOrigin } from '../server/field-backend.mjs';
import { hasOwnerSession } from './notion-session.mjs';
import { kvConfigured, kvGet, kvPut } from '../server/gambit-kv.mjs';

const APIS = new Set(['cloud', 'finance', 'finance-v2', 'google']);
const DEFAULT_FINANCE_SCRIPT = 'https://script.google.com/macros/s/AKfycbxQskf_9mYkRS0tR-wwFY2S69bxW2lJX4DXZp_Iqaxd_7UC7YS6cJ1mWBuIgf30fT-INQ/exec';
const FINANCE_TYPES = new Set(['income', 'expense', 'debt', 'saves']);
const FINANCE_V2_ACTIONS = new Set(['snapshot', 'transaction.save', 'transaction.delete', 'budget.save', 'entity.save', 'entity.delete', 'transfer.save', 'transfer.delete', 'split.save', 'split.delete']);
const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
const GOOGLE_TOKEN_KEY = 'google-calendar-token';

function isAuthorized(req) {
  if (hasOwnerSession(req)) return true;
  const host = String(req.headers.host || '');
  return /^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host);
}

function googleStateSign(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function googleRedirectUri(req) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${req.headers.host}/api/google/callback`;
}

async function googleTokenRequest(values) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...values }),
    signal: AbortSignal.timeout(15000)
  });
}

async function googleAccessToken() {
  const stored = await kvGet(GOOGLE_TOKEN_KEY, { type: 'json' });
  if (!stored?.refresh_token) return null;
  if (stored.access_token && stored.expires_at > Date.now() + 60000) return stored.access_token;
  const response = await googleTokenRequest({ refresh_token: stored.refresh_token, grant_type: 'refresh_token' });
  if (!response.ok) return null;
  const fresh = await response.json();
  const next = { ...stored, ...fresh, refresh_token: stored.refresh_token, expires_at: Date.now() + fresh.expires_in * 1000 };
  await kvPut(GOOGLE_TOKEN_KEY, next);
  return next.access_token;
}

async function googleFetch(path) {
  const token = await googleAccessToken();
  if (!token) return null;
  return fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000)
  });
}

async function handleCloud(req, res) {
  const key = String(req.query.key || '');
  if (!/^[a-zA-Z0-9_-]+$/.test(key)) return res.status(400).json({ error: 'Invalid cloud storage key.' });
  if (req.method === 'GET') {
    const raw = await kvGet(`cloud:${key}`);
    if (!raw) return res.status(200).json({ ok: true, key, data: null, found: false });
    return res.status(200).json({ ok: true, key, data: JSON.parse(raw), found: true });
  }
  if (req.method === 'POST' || req.method === 'PUT') {
    const serialized = JSON.stringify(req.body ?? null);
    if (serialized.length > 1000000) return res.status(413).json({ error: 'Cloud payload is too large.' });
    await kvPut(`cloud:${key}`, serialized);
    return res.status(200).json({ ok: true, key, saved: true, timestamp: new Date().toISOString() });
  }
  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}

async function handleFinance(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, message: 'Method not allowed.' });
  const input = req.body;
  if (!input || typeof input !== 'object') return res.status(400).json({ ok: false, message: 'Dữ liệu gửi lên không hợp lệ.' });
  const clean = (v, n) => String(v ?? '').trim().slice(0, n);
  const type = clean(input.type, 16).toLowerCase();
  const amount = Math.round(Number(input.amount));
  const date = clean(input.date, 10);
  const content = clean(input.content, 120);
  const category = clean(input.category, 80);
  const account = clean(input.account, 80);
  const note = clean(input.note, 240);
  if (!FINANCE_TYPES.has(type)) return res.status(400).json({ ok: false, message: 'Loại giao dịch không được hỗ trợ.' });
  if (!Number.isFinite(amount) || amount < 1 || amount > 10000000000) return res.status(400).json({ ok: false, message: 'Số tiền không hợp lệ.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !content || !category || !account) return res.status(400).json({ ok: false, message: 'Vui lòng nhập đủ ngày, nội dung, danh mục và tài khoản.' });
  const scriptUrl = process.env.FINANCE_APPS_SCRIPT_URL || DEFAULT_FINANCE_SCRIPT;
  const upstream = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: new URLSearchParams({ source: 'spider_web', api_key: process.env.FINANCE_WRITE_KEY || '', type, content, amount: String(amount), category, account, note, date }),
    redirect: 'follow',
    signal: AbortSignal.timeout(25000)
  });
  const result = await upstream.json().catch(() => ({ ok: false, message: 'Google Sheets chưa xác nhận giao dịch.' }));
  if (!upstream.ok || result.ok !== true) return res.status(502).json({ ok: false, message: result.message || 'Không thể ghi vào Google Sheets.' });
  return res.status(200).json({ ok: true, row: result.row, sheet: result.sheet, message: 'Đã lưu vào Google Sheets.' });
}

async function handleFinanceV2(req, res) {
  const script = process.env.FINANCE_V2_SCRIPT_URL || process.env.FINANCE_APPS_SCRIPT_URL || DEFAULT_FINANCE_SCRIPT;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(script)) return res.status(503).json({ ok: false, message: 'Địa chỉ kết nối chưa hợp lệ.' });
  if (req.method === 'GET') {
    const response = await fetch(`${script}?gambit=capabilities`, { redirect: 'follow', signal: AbortSignal.timeout(25000) });
    const status = await response.json().catch(() => null);
    return res.status(200).json({ ok: true, available: response.ok && status?.protocol === 2, writeConfigured: Boolean(process.env.FINANCE_WRITE_KEY), protocol: status?.protocol === 2 ? 2 : 1 });
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false, message: 'Phương thức không được hỗ trợ.' });
  if (!process.env.FINANCE_WRITE_KEY) return res.status(503).json({ ok: false, message: 'Chưa cấu hình FINANCE_WRITE_KEY trên Vercel.' });
  const input = req.body;
  if (!input || !FINANCE_V2_ACTIONS.has(input.action) || JSON.stringify(input).length > 60000) return res.status(400).json({ ok: false, message: 'Yêu cầu không hợp lệ.' });
  const response = await fetch(script, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, source: 'spider_v2', api_key: process.env.FINANCE_WRITE_KEY }),
    signal: AbortSignal.timeout(25000)
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.protocol !== 2) return res.status(502).json({ ok: false, message: 'Kết nối chưa hỗ trợ thao tác này.' });
  return res.status(result.ok ? 200 : result.code === 'conflict' ? 409 : 400).json(result);
}

async function handleGoogleNative(req, res, route) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const secret = process.env.NOTION_PROXY_ACCESS_TOKEN || 'spider-google-oauth';
  if (!clientId || !clientSecret || !kvConfigured()) return res.status(503).json({ error: 'Google Calendar is not configured on Vercel.' });
  if (route === 'start') {
    const payload = randomBytes(24).toString('base64url');
    const state = `${payload}.${googleStateSign(payload, secret)}`;
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({ client_id: clientId, redirect_uri: googleRedirectUri(req), response_type: 'code', scope: GOOGLE_SCOPE, access_type: 'offline', prompt: 'consent', state });
    res.setHeader('Set-Cookie', `google_oauth_state=${state}; Path=/api/google; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
    res.setHeader('Location', url.toString());
    return res.status(302).end();
  }
  if (route === 'callback') {
    const state = String(req.query.state || '');
    const cookie = String(req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('google_oauth_state='))?.slice(19) || '';
    const sep = state.lastIndexOf('.');
    const valid = state && state === cookie && sep > 0 && state.slice(sep + 1) === googleStateSign(state.slice(0, sep), secret);
    if (!valid) return res.status(400).json({ error: 'Invalid OAuth state.' });
    if (req.query.error) return res.status(400).json({ error: req.query.error });
    const response = await googleTokenRequest({ code: String(req.query.code || ''), redirect_uri: googleRedirectUri(req), grant_type: 'authorization_code' });
    if (!response.ok) return res.status(502).json({ error: 'Google token exchange failed.' });
    const token = await response.json();
    token.expires_at = Date.now() + token.expires_in * 1000;
    await kvPut(GOOGLE_TOKEN_KEY, token);
    res.setHeader('Set-Cookie', 'google_oauth_state=; Path=/api/google; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    res.setHeader('Location', '/life-reset/time/index.html?google=connected');
    return res.status(302).end();
  }
  if (route === 'status') return res.status(200).json({ connected: Boolean(await googleAccessToken()) });
  if (route === 'calendars') {
    const response = await googleFetch('/users/me/calendarList?minAccessRole=reader&showHidden=false');
    if (!response) return res.status(401).json({ error: 'Google Calendar is not connected.' });
    if (!response.ok) return res.status(response.status).json({ error: 'Google Calendar request failed.' });
    return res.status(200).json(await response.json());
  }
  if (route === 'events') {
    const date = String(req.query.date || '');
    const calendarIds = String(req.query.calendarIds || '').split(',').filter(Boolean).slice(0, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !calendarIds.length) return res.status(400).json({ error: 'Invalid date or calendar list.' });
    const start = new Date(`${date}T00:00:00+07:00`);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const params = new URLSearchParams({ timeMin: start.toISOString(), timeMax: end.toISOString(), singleEvents: 'true', orderBy: 'startTime', showDeleted: 'false', maxResults: '100' });
    const listResponse = await googleFetch('/users/me/calendarList?minAccessRole=reader&showHidden=false');
    if (!listResponse) return res.status(401).json({ error: 'Google Calendar is not connected.' });
    const list = listResponse.ok ? (await listResponse.json()).items || [] : [];
    const calendars = await Promise.all(calendarIds.map(async id => {
      const response = await googleFetch(`/calendars/${encodeURIComponent(id)}/events?${params}`);
      if (!response?.ok) return { calendar: list.find(i => i.id === id), items: [] };
      return { calendar: list.find(i => i.id === id), items: (await response.json()).items || [] };
    }));
    return res.status(200).json({ calendars });
  }
  return res.status(404).json({ error: 'Not found.' });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const kind = req.query.kind;
  if (!APIS.has(kind)) return res.status(404).json({ ok: false, error: 'Unknown Field API' });
  if (!['GET', 'POST', 'PUT'].includes(req.method)) return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (req.method !== 'GET' && !sameFieldOrigin(req)) return res.status(403).json({ ok: false, error: 'Cross-origin writes are not allowed' });

  const route = kind === 'google' ? String(req.query.route || '') : '';
  if (kind === 'google' && !['status', 'calendars', 'events', 'start', 'callback'].includes(route)) {
    return res.status(404).json({ ok: false, error: 'Unknown Google API' });
  }

  try {
    if (kind === 'finance') return await handleFinance(req, res);
    if (kind === 'finance-v2') return await handleFinanceV2(req, res);
    if (kind === 'cloud' && kvConfigured() && (isAuthorized(req) || !fieldSession(req))) return await handleCloud(req, res);
    if (kind === 'google' && kvConfigured() && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      return await handleGoogleNative(req, res, route);
    }

    const session = fieldSession(req);
    if (!session) return res.status(401).json({ ok: false, error: 'Mở kết nối riêng trong Spider để dùng tính năng này.' });
    if (!(await fieldStatus(req)).connected) return res.status(401).json({ ok: false, error: 'Kết nối riêng đã hết hạn.' });
    const query = new URLSearchParams(Object.entries(req.query).filter(([key]) => !['kind', 'route'].includes(key)));
    const response = await fieldRequest('/api/' + kind + (route ? '/' + route : '') + (query.size ? '?' + query : ''), { method: req.method, body: req.method === 'GET' ? undefined : req.body, session });
    if (kind === 'google' && route === 'start' && response.status === 302) {
      const target = new URL(response.headers.get('Location'));
      if (target.protocol !== 'https:' || target.hostname !== 'accounts.google.com') throw Error('Unexpected authorization destination');
      res.setHeader('Location', target.href);
      return res.status(302).end();
    }
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch {
    return res.status(502).json({ ok: false, error: 'Chưa kết nối được dữ liệu Field.' });
  }
}

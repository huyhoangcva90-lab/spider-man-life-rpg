// Vercel Serverless Function Proxy for Notion API.
// Public deployments must not expose the owner's full Notion integration.
import { hasOwnerSession } from './notion-session.mjs';
import {fieldSession,fieldRequest,fieldStatus} from '../server/field-backend.mjs';

export default async function handler(req, res) {
  const token = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN || '';
  const accessToken = process.env.NOTION_PROXY_ACCESS_TOKEN || '';
  const path = req.query?.path;

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Vary', 'Cookie');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const local=Boolean(token&&accessToken&&hasOwnerSession(req,accessToken)),remote=fieldSession(req);
  if (!local && !remote) {
    return res.status(403).json({ ok: false, error: 'Private Notion proxy is disabled or access is denied' });
  }

  if (!['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD, POST, PATCH, DELETE');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!['GET', 'HEAD'].includes(req.method)) {
    let origin;
    try { origin = new URL(req.headers.origin).host; } catch { /* missing or invalid origin */ }
    if (!origin || origin !== req.headers.host || req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).json({ ok: false, error: 'Cross-origin writes are not allowed' });
  }

  let notionUrl;
  try {
    if (typeof path !== 'string' || !path.startsWith('/v1/') || /[\\\u0000-\u0020#]/.test(path)) throw Error('Invalid path');
    notionUrl = new URL(path, 'https://api.notion.com');
    if (notionUrl.origin !== 'https://api.notion.com' || !notionUrl.pathname.startsWith('/v1/')) throw Error('Invalid path');
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid Notion path' });
  }

  if(!local){
    try{
      if(!(await fieldStatus(req)).connected)return res.status(401).json({ok:false,error:'Kết nối riêng đã hết hạn.'});
      const response=await fieldRequest('/api/notion?path='+encodeURIComponent(path),{method:req.method,body:['GET','HEAD'].includes(req.method)?undefined:req.body,session:remote});
      const data=await response.json();return res.status(response.status).json({ok:response.ok,data,...(!response.ok?{error:data.error||data.message||'Notion request failed'}:{})});
    }catch{return res.status(502).json({ok:false,error:'Notion connection unavailable'});}
  }

  try {
    const fetchOptions = {
      method: req.method,
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
      headers: {
        'Authorization': `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json; charset=utf-8'
      }
    };

    if (req.method !== 'GET' && req.method !== 'HEAD' && req.body) {
      fetchOptions.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }

    const response = await fetch(notionUrl.href, fetchOptions);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return res.status(response.status).json({ ok: false, error: data.message || `Notion HTTP ${response.status}`, data });
    }

    return res.status(200).json({ ok: true, data });
  } catch {
    return res.status(502).json({ ok: false, error: 'Notion connection unavailable' });
  }
}

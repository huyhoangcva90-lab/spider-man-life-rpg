import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const localEnv = path.join(ROOT_DIR, '.env.local');
if (!process.env.NOTION_API_KEY && !process.env.NOTION_TOKEN && fs.existsSync(localEnv) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(localEnv);
}
const PORT = process.env.PORT || 4173;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const rawUrl = req.url.split('?')[0];
  const staticPath = /^\/pk\/?$/.test(rawUrl) ? '/index.html' : rawUrl;

  // API Proxy for Notion
  if (rawUrl === '/api/habit-editor') {
    res.removeHeader('Access-Control-Allow-Origin');
    res.removeHeader('Access-Control-Allow-Methods');
    const token = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
    if (!token) { res.writeHead(401); res.end(JSON.stringify({ ok: false, error: 'Mở kết nối Notion trước khi sửa Habit.' })); return; }
    if (!['GET', 'POST'].includes(req.method)) { res.writeHead(405); res.end('{}'); return; }
    if (req.method === 'POST' && (req.headers.origin !== `http://${req.headers.host}` || !req.headers['content-type']?.startsWith('application/json'))) { res.writeHead(403); res.end('{}'); return; }
    let body = '';
    req.on('data', chunk => { if (body.length <= 18000) body += chunk; });
    req.on('end', async () => {
      try {
        if (body.length > 18000) throw Object.assign(new Error('Request too large'), { status: 413 });
        const { readHabitEditor, writeHabitDetails } = await import('../server/habit-editor.mjs');
        const transport = (notionPath, options) => fetch('https://api.notion.com' + notionPath, {
          ...options, headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }
        });
        const data = req.method === 'GET' ? await readHabitEditor(new URL(req.url, 'http://localhost').searchParams.get('habitId'), transport)
          : await writeHabitDetails(JSON.parse(body), transport);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' }); res.end(JSON.stringify({ ok: true, data }));
      } catch (error) { res.writeHead(error.status || 502, { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' }); res.end(JSON.stringify({ ok: false, partial: !!error.partial, error: error.message })); }
    }); return;
  }
  if(rawUrl==='/api/quest'){
    res.removeHeader('Access-Control-Allow-Origin');res.removeHeader('Access-Control-Allow-Methods');
    if(!['GET','POST'].includes(req.method)||req.method==='POST'&&req.headers.origin!==`http://${req.headers.host}`){res.writeHead(403);res.end('{}');return;}
    let body='';req.on('data',chunk=>{if(body.length<=8192)body+=chunk;});req.on('end',async()=>{try{
      if(body.length>8192)throw Error('Request too large');
      const {remoteBattle}=await import('../server/v4/remote.mjs');const query=new URL(req.url,'http://localhost').searchParams;
      let result;if(req.method==='GET'&&!query.has('operation')){
        const {notionClient}=await import('../server/v4/notion.mjs');const {inspectQuest}=await import('../server/v4/quest.mjs');
        const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;if(!token)throw Error('Notion chưa kết nối');
        const call=notionClient((path,options)=>fetch('https://api.notion.com'+path,{...options,headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
        result={ok:true,...await inspectQuest(call,query.get('id'))};
      }else result=await remoteBattle(req,body?JSON.parse(body):null,{operation:query.get('operation')});
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(result));
    }catch(error){res.writeHead(error.status||502,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:false,error:error.message,accepted:error.accepted}));}});return;
  }
  if (rawUrl === '/api/battle') {
    res.removeHeader('Access-Control-Allow-Origin');
    if (!['GET','POST'].includes(req.method) || req.method==='POST' && req.headers.origin!==`http://${req.headers.host}`) {res.writeHead(403);res.end('{}');return;}
    let body='';req.on('data',chunk=>{body+=chunk;});req.on('end',async()=>{try{
      if(body.length>8192)throw Object.assign(Error('Request too large'),{status:413});
      const {readBattle,prepareBattleSkills,readBattleReceipt}=await import('../server/battle-commands.mjs');
      const {remoteBattle}=await import('../server/v4/remote.mjs');
      const token=process.env.NOTION_API_KEY||process.env.NOTION_TOKEN;
      if(!token)throw Object.assign(Error('Notion chưa kết nối.'),{status:401});
      const request=(path,options={})=>fetch('https://api.notion.com'+path,{...options,headers:{Authorization:'Bearer '+token,'Notion-Version':'2022-06-28','Content-Type':'application/json'}});
      const input=body?JSON.parse(body):{};
      const query=Object.fromEntries(new URL(req.url,'http://localhost').searchParams);
      let result;
      if(req.method==='GET'&&query.operation)result=await remoteBattle(req,null,{operation:query.operation});
      else if(req.method==='GET'&&query.receipt)result={log:await readBattleReceipt(query.receipt,request)};
      else result=req.method==='GET'?await readBattle(request):input.action==='prepare'?await prepareBattleSkills(request):await remoteBattle(req,input);
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({ok:true,...result}));
    }catch(error){res.writeHead(error.status||502,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:false,error:error.message}));}});return;
  }
  if (rawUrl === '/api/habit-check') {
    res.removeHeader('Access-Control-Allow-Origin');
    const token = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
    if (req.method !== 'POST' || req.headers.origin !== `http://${req.headers.host}` || !token) { res.writeHead(403); res.end('{}'); return; }
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        if (body.length > 8192) throw Object.assign(new Error('Request too large'), { status: 413 });
        const { writeHabitCheck } = await import('../server/habit-check.mjs');
        const data = await writeHabitCheck(JSON.parse(body), (notionPath, options) => fetch('https://api.notion.com' + notionPath, {
          ...options, headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }
        }));
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ ok: true, data }));
      } catch (error) { res.writeHead(error.status || 502, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, partial: !!error.partial, error: error.message })); }
    }); return;
  }
  if (rawUrl === '/api/personal-state') {
    if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
    const token = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
    if (!token) { res.writeHead(401); res.end('{}'); return; }
    import('../server/personal-state.mjs').then(async ({ readPersonalState }) => {
      const data = await readPersonalState((notionPath, options) => fetch('https://api.notion.com' + notionPath, {
        ...options, headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' }
      }));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data));
    }).catch(() => { res.writeHead(502); res.end('{}'); });
    return;
  }
  if (rawUrl === '/api/notion-session' && req.method === 'GET' && (process.env.NOTION_API_KEY || process.env.NOTION_TOKEN)) {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, configured: true, connected: true, backend: 'local' })); return;
  }
  if (rawUrl === '/api/notion') {
    res.removeHeader('Access-Control-Allow-Origin');
    res.removeHeader('Access-Control-Allow-Methods');
    const requestOrigin = `http://${req.headers.host}`;
    if (req.headers.origin && req.headers.origin !== requestOrigin) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Cross-origin Notion access is not allowed' }));
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method) && req.headers.origin !== requestOrigin) {
      res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Same-origin write required' }));
      return;
    }
    const urlObj = new URL(req.url, `http://${req.headers.host}`);
    const notionPath = urlObj.searchParams.get('path');
    const token = process.env.NOTION_API_KEY || process.env.NOTION_TOKEN || '';

    if (!token) {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: 'Notion is not configured on this server' }));
      return;
    }

    if (!notionPath) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Missing path query parameter' }));
      return;
    }

    let bodyData = '';
    req.on('data', chunk => { bodyData += chunk; });
    req.on('end', async () => {
      try {
        const notionUrl = `https://api.notion.com${notionPath.startsWith('/') ? notionPath : `/${notionPath}`}`;
        const fetchOpts = {
          method: req.method,
          headers: {
            'Authorization': `Bearer ${token}`,
            'Notion-Version': '2022-06-28',
            'Content-Type': 'application/json; charset=utf-8'
          }
        };
        if (req.method !== 'GET' && req.method !== 'HEAD' && bodyData) {
          fetchOpts.body = bodyData;
        }

        const nRes = await fetch(notionUrl, fetchOpts);
        const json = await nRes.json().catch(() => ({}));
        res.writeHead(nRes.status, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: nRes.ok, data: json }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  if (rawUrl === '/api/game-state' || rawUrl === '/api/game-state.mjs') {
    import('../api/game-state.mjs').then(({ default: handler }) => {
      const adapter = { setHeader: (key, value) => res.setHeader(key, value), status(code) { res.statusCode = code; return this; }, json(value) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); } };
      return handler(req, adapter);
    }).catch(() => { res.writeHead(500); res.end('Game display unavailable'); });
    return;
  }

  const fieldKind={'/api/cloud':'cloud','/api/finance':'finance','/api/finance-v2':'finance-v2'}[rawUrl]||(rawUrl.startsWith('/api/google/')?'google':null);
  const privateApi = fieldKind?'field':{'/api/routine':'routine','/api/notion-session':'notion-session','/api/notion':'notion'}[rawUrl];
  if (privateApi) {
    let body='';req.on('data', chunk=>{body+=chunk;});
    req.on('end',async()=>{
      try {
        req.query=Object.fromEntries(new URL(req.url,'http://'+req.headers.host).searchParams);
        if(fieldKind){req.query.kind=fieldKind;if(fieldKind==='google')req.query.route=rawUrl.split('/').pop();}
        req.body=body ? JSON.parse(body) : undefined;
        const {default:handler}=await import('../api/'+privateApi+'.mjs');
        const adapter={setHeader:(k,v)=>res.setHeader(k,v),status(code){res.statusCode=code;return this;},end(){res.end();},json(value){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));}};
        await handler(req,adapter);
      } catch {res.statusCode=500;res.end(JSON.stringify({error:'API unavailable'}));}
    });return;
  }

  let decodedPath;
  try { decodedPath = decodeURIComponent(staticPath); } catch {
    res.writeHead(400); res.end('Bad path'); return;
  }
  const segments = decodedPath.split(/[\/]+/).filter(Boolean);
  const filePathRoot = path.resolve(ROOT_DIR, `.${decodedPath.replace(/\\/g, '/')}`);
  const relativePath = path.relative(ROOT_DIR, filePathRoot);
  if (segments.some((segment) => segment.startsWith('.')) || relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  let filePath = filePathRoot;

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`404 Not Found: ${rawUrl}`);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Server Error: ${err.message}`);
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🕷️ Spidey Life Dev Server running at:`);
  console.log(`   - Main App:          http://127.0.0.1:${PORT}/`);
  console.log(`   - Life Reset Native: http://127.0.0.1:${PORT}/life-reset/`);
  console.log(`   - Life OS Embedded:  http://127.0.0.1:${PORT}/life-os/#reset66`);
});

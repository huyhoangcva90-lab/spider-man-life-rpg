const SEEN_KEY = 'spider_opening_v1';
export const OPENING_DURATION = 2700;

export function shouldPlayOpening({ search = '', embedded = false, reducedMotion = false, seen = false } = {}) {
  const query = new URLSearchParams(search);
  return !embedded && !reducedMotion && query.get('intro') !== '0' &&
    !query.has('game') && !query.has('spiderApp') && (query.get('intro') === '1' || !seen);
}

function frameAt(clips, names, time) {
  const frames = names.flatMap(name => clips[name]?.frames || []);
  for (const frame of frames) {
    time -= Math.max(.02, frame.duration || .1);
    if (time <= 0) return frame;
  }
  return frames.at(-1);
}

export async function playOpening({ document: doc = document, window: win = window, fetcher = fetch } = {}) {
  let seen = false;
  try { seen = win.sessionStorage.getItem(SEEN_KEY) === '1'; } catch { /* Private browsing can deny storage. */ }
  if (!shouldPlayOpening({ search: win.location.search, embedded: !!doc.documentElement.dataset.pkEmbed || win.parent !== win,
    reducedMotion: win.matchMedia('(prefers-reduced-motion: reduce)').matches, seen })) return;
  if (doc.querySelector('.spider-opening')) return;

  const dialog = doc.createElement('dialog');
  dialog.className = 'spider-opening';
  dialog.setAttribute('aria-label', 'Người Nhện mở màn');
  dialog.innerHTML = '<canvas aria-hidden="true"></canvas><button type="button" class="spider-opening__skip" autofocus>Bỏ qua <span aria-hidden="true">→</span></button>';
  doc.body.append(dialog);
  let stopped = false, raf = 0;
  const controller = new AbortController();
  const finish = () => {
    if (stopped) return;
    stopped = true;
    controller.abort();
    win.cancelAnimationFrame(raf);
    win.clearTimeout(watchdog);
    win.removeEventListener('pagehide', finish);
    motion.removeEventListener('change', motionChanged);
    if (dialog.open) dialog.close();
    dialog.remove();
  };
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const motionChanged = event => { if (event.matches) finish(); };
  const watchdog = win.setTimeout(finish, 5000);
  dialog.querySelector('button').onclick = finish;
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  win.addEventListener('pagehide', finish, { once: true });
  motion.addEventListener('change', motionChanged);
  try {
    dialog.showModal();
    try { win.sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* Playback remains optional. */ }
    const actor = new win.Image();
    actor.src = new URL('../../assets/spideytracker/cosmic-original-spiderman.png', import.meta.url).href;
    const [response] = await Promise.all([
      fetcher(new URL('../../data/cosmic-original-spiderman.json', import.meta.url), { signal: controller.signal }), actor.decode()
    ]);
    if (!response.ok) throw Error('Opening sprite data unavailable');
    const { hero } = await response.json();
    if (stopped) return;
    const canvas = dialog.querySelector('canvas'), ctx = canvas.getContext('2d');
    if (!ctx || !hero?.clips?.Webswing || !hero.clips.Power1) throw Error('Opening sprite unavailable');
    const start = win.performance.now();
    function paint(now) {
      if (stopped) return;
      const t = (now - start) / 1000;
      if (t >= OPENING_DURATION / 1000) return finish();
      const w = win.innerWidth, h = win.innerHeight, dpr = Math.min(win.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
        canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h); ctx.imageSmoothingEnabled = false;
      const landing = Math.min(t / .95, 1), ease = 1 - (1-landing)**3;
      const x = w * (.2 + .3 * ease), y = -180 + (h*.48 + 180) * ease;
      const scale = Math.min(3.4, Math.max(2.2, w/300));
      const frame = t < 1 ? frameAt(hero.clips,['Webswing'],0) : frameAt(hero.clips,['Power1start','Power1','Power1end'],t-1);
      if (t < 1.45) {
        ctx.strokeStyle = '#dceef4'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(w*.18,-20); ctx.lineTo(x-18*scale,y-20*scale); ctx.stroke();
        const [sx,sy,sw,sh] = frame.rect;
        ctx.save(); ctx.translate(x,y);
        if (t < .95) ctx.rotate((1-landing)*-.55);
        ctx.drawImage(actor,sx,sy,sw,sh,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale); ctx.restore();
      }
      if (t > 1.22) {
        const shot = Math.min((t-1.22)/.32,1), cx=w*.5, cy=h*.47;
        ctx.strokeStyle='#edf8fa';ctx.lineWidth=2+shot*2;
        ctx.beginPath();ctx.moveTo(x+25,y);ctx.lineTo(cx,cy);ctx.stroke();
        const radius = 5+shot**3*Math.hypot(w,h)*.7;
        ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=t>2?Math.max(0,1-(t-2)/.65):1;
        for(let spoke=0;spoke<10;spoke++){
          const angle=spoke*Math.PI/5;
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);ctx.stroke();
        }
        for(let ring=1;ring<=5;ring++){
          const r=radius*ring/5;
          ctx.beginPath();
          for(let spoke=0;spoke<=10;spoke++){
            const a=spoke*Math.PI/5, px=Math.cos(a)*r,py=Math.sin(a)*r;
            if(!spoke)ctx.moveTo(px,py);
            else {const mid=a-Math.PI/10;ctx.quadraticCurveTo(Math.cos(mid)*r*.7,Math.sin(mid)*r*.7,px,py);}
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      dialog.style.setProperty('--opening-cover', String(t>1.65?Math.max(0,1-(t-1.65)/.65):1));
      dialog.dataset.phase = t<1?'swing':t<1.54?'shoot':'reveal';
      raf=win.requestAnimationFrame(paint);
    }
    raf=win.requestAnimationFrame(paint);
  } catch { finish(); } // A decorative intro can never prevent entry to the app.
}

const SEEN_KEY = 'spider_opening_v1';
export const OPENING_DURATION = 2250;

export function shouldPlayOpening({ search = '', embedded = false, reducedMotion = false, seen = false } = {}) {
  const query = new URLSearchParams(search);
  return !embedded && !reducedMotion && query.get('intro') !== '0' &&
    !query.has('game') && !query.has('spiderApp') && (query.get('intro') === '1' || !seen);
}

async function needsPasswordLogin(win){
  try{
    const r=await win.fetch('/api/notion-session',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(1500)});
    if(!r.ok)return false;
    const data=await r.json().catch(()=>null);
    return Boolean(data?.ok&&data.configured&&!data.connected);
  }catch{return false;}
}

export async function playOpening({ document: doc = document, window: win = window } = {}) {
  const authGatePromise = needsPasswordLogin(win);
  let seen = false;
  try { seen = win.sessionStorage.getItem(SEEN_KEY) === '1'; } catch { /* Private browsing can deny storage. */ }
  const authRequired = await authGatePromise;
  if (!authRequired && !shouldPlayOpening({ search: win.location.search, embedded: !!doc.documentElement.dataset.pkEmbed || win.parent !== win,
    reducedMotion: win.matchMedia('(prefers-reduced-motion: reduce)').matches, seen })) return;
  if (doc.querySelector('.spider-opening')) return;

  const dialog = doc.createElement('dialog');
  dialog.className = 'spider-opening';
  dialog.setAttribute('aria-label', 'Người Nhện mở màn');
  dialog.innerHTML = `<canvas aria-hidden="true"></canvas>
    <form class="spider-opening__login" hidden>
      <div class="spider-opening__badge">
        <img src="./assets/spideytracker/favicon.png" alt="" width="34" height="34" />
        <div>
          <small>PARKER OS // THIẾT BỊ MỚI</small>
          <strong>Xác thực vào trận Notion</strong>
        </div>
      </div>
      <label class="spider-opening__field">
        <span>MÃ TRUY CẬP</span>
        <input type="password" name="accessCode" autocomplete="current-password" placeholder="Nhập mật khẩu…" required />
      </label>
      <p class="spider-opening__login-msg" role="status"></p>
      <div class="spider-opening__login-actions">
        <button type="submit">MỞ KHÓA &amp; VÀO TRẬN</button>
      </div>
    </form>
    <button type="button" class="spider-opening__skip" autofocus>${authRequired ? 'Vào xem trước' : 'Bỏ qua'} <span aria-hidden="true">→</span></button>`;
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
  const watchdog = authRequired ? 0 : win.setTimeout(finish, 5000);
  const skipBtn = dialog.querySelector('.spider-opening__skip');
  const loginForm = dialog.querySelector('.spider-opening__login');
  const loginMsg = dialog.querySelector('.spider-opening__login-msg');
  skipBtn.onclick = finish;
  if (authRequired && loginForm) {
    loginForm.onsubmit = async event => {
      event.preventDefault();
      const submit = loginForm.querySelector('button[type="submit"]');
      const input = loginForm.elements.namedItem('accessCode');
      submit.disabled = true;
      loginMsg.textContent = '';
      try {
        const r = await win.fetch('/api/notion-session', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessCode: input.value })
        });
        const payload = await r.json().catch(() => ({}));
        if (!r.ok || !payload.ok) throw Error(payload.error || 'Mật khẩu chưa đúng.');
        win.dispatchEvent(new Event('spider:session-linked'));
        finish();
      } catch (error) {
        loginMsg.textContent = error.message;
        loginForm.classList.remove('is-error');
        void loginForm.offsetWidth;
        loginForm.classList.add('is-error');
        submit.disabled = false;
      }
    };
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  win.addEventListener('pagehide', finish, { once: true });
  motion.addEventListener('change', motionChanged);
  try {
    dialog.showModal();
    try { win.sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* Playback remains optional. */ }
    const actor = new win.Image();
    actor.src = new URL('../../assets/spideytracker/SpiderMan_web.png', import.meta.url).href;
    await actor.decode();
    if (stopped) return;
    const canvas = dialog.querySelector('canvas'), ctx = canvas.getContext('2d');
    if (!ctx || actor.width % 77 !== 0) throw Error('Tracker sprite unavailable');
    const start = win.performance.now();
    function paint(now) {
      if (stopped) return;
      const t = (now - start) / 1000;
      if (!authRequired && t >= OPENING_DURATION / 1000) return finish();
      const w = win.innerWidth, h = win.innerHeight, dpr = Math.min(win.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
        canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h); ctx.imageSmoothingEnabled = false;
      const landing = Math.min(t / .88, 1);
      const easeOutBack = 1 + 1.15 * (landing - 1)**3 + 0.15 * (landing - 1)**2;
      const targetY = authRequired ? h * .24 : h * .40;
      const scale = w < 600 ? 2 : 3, sw = actor.width / 77, sh = actor.height;
      const zipUp = !authRequired && t > 1.25 ? Math.min((t - 1.25) / .42, 1) : 0;
      const zipEase = zipUp * zipUp * zipUp;
      const sway = Math.sin(t * 5.2) * (1 - landing) * 5;
      const x = Math.round(w * .5 + sway);
      const baseY = -sh * scale + (targetY + sh * scale) * easeOutBack;
      const y = baseY - zipEase * (targetY + sh * scale * 1.2);
      const spiderAlpha = zipUp > 0 ? Math.max(0, 1 - zipUp * 1.15) : 1;

      if (spiderAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = spiderAlpha;
        // Subtle spotlight behind Spider-Man on the dark backdrop
        const glow = ctx.createRadialGradient(x, y, 8, x, y, sh * scale * 1.45);
        glow.addColorStop(0, 'rgba(84, 182, 208, 0.18)');
        glow.addColorStop(0.55, 'rgba(240, 100, 92, 0.07)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, sh * scale * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Crisp silk web strand with soft rim
        const lineTopY = 0;
        const lineEndY = Math.max(0, y - sh * scale * .42);
        ctx.strokeStyle = 'rgba(130, 210, 232, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, lineTopY); ctx.lineTo(x, lineEndY); ctx.stroke();
        ctx.strokeStyle = '#eef8fb';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, lineTopY); ctx.lineTo(x, lineEndY); ctx.stroke();

        const frame = Math.min(76, Math.floor(t * 14));
        ctx.drawImage(actor, frame * sw, 0, sw, sh, Math.round(x - sw * scale / 2), Math.round(y - sh * scale / 2), sw * scale, sh * scale);
        ctx.restore();
      }

      if (t > 1.05) {
        const shot = Math.min((t - 1.05) / .38, 1);
        const shotEase = 1 - (1 - shot)**3;
        const cx = w * .5, cy = authRequired ? h * .45 : h * .46;
        const webAlpha = authRequired ? 0.32 * shotEase : (t > 1.48 ? Math.max(0, 1 - (t - 1.48) / .55) : 0.75 * shotEase);
        if (webAlpha > 0.01) {
          const radius = 12 + shotEase * Math.hypot(w, h) * .62;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.globalAlpha = webAlpha;
          ctx.strokeStyle = 'rgba(220, 242, 248, 0.78)';
          ctx.lineWidth = 1.4;
          for (let spoke = 0; spoke < 12; spoke++) {
            const angle = spoke * Math.PI / 6;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius); ctx.stroke();
          }
          for (let ring = 1; ring <= 4; ring++) {
            const r = radius * ring / 4;
            ctx.beginPath();
            for (let spoke = 0; spoke <= 12; spoke++) {
              const a = spoke * Math.PI / 6, px = Math.cos(a) * r, py = Math.sin(a) * r;
              if (!spoke) ctx.moveTo(px, py);
              else { const mid = a - Math.PI / 12; ctx.quadraticCurveTo(Math.cos(mid) * r * .82, Math.sin(mid) * r * .82, px, py); }
            }
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      if (authRequired && t >= 1.35 && loginForm.hidden) {
        loginForm.hidden = false;
        loginForm.querySelector('input')?.focus();
      }
      const revealP = !authRequired && t > 1.48 ? Math.min((t - 1.48) / .72, 1) : 0;
      const revealEase = 1 - (1 - revealP)**3;
      dialog.style.setProperty('--opening-cover', String(authRequired ? 0.96 : (1 - revealEase)));
      dialog.style.setProperty('--opening-zoom', String(1 + revealEase * 0.04));
      dialog.dataset.phase = t < 0.95 ? 'swing' : t < 1.48 ? 'shoot' : 'reveal';
      if (!authRequired || t < 1.55) raf = win.requestAnimationFrame(paint);
    }
    raf=win.requestAnimationFrame(paint);
  } catch { finish(); } // A decorative intro can never prevent entry to the app.
}

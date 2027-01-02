const $ = id => document.getElementById(id);
const stage = $('art-stage');
const context = stage.getContext('2d');
const slots = { actor: null, background: null };
const controls = ['art-x', 'art-y', 'art-scale', 'art-anchor-x', 'art-anchor-y', 'art-guides', 'art-light'];
const defaults = [320, 184, 1, 32, 58];
const pending = { actor: 0, background: 0 };
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
$('art-reduced').checked = motionPreference.matches;
let frame = 0, playing = false, raf = 0, previousTime = null, elapsed = 0;

function drawActor(ctx, x, y, width, height) {
  if (!slots.actor) return;
  const { bitmap, frames } = slots.actor;
  const cellWidth = bitmap.width / frames;
  ctx.drawImage(bitmap, frame * cellWidth, 0, cellWidth, bitmap.height, x, y, width, height);
}

function number(id, min, max) {
  const value = Number($(id).value);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

function checker(ctx, width, height, size = 8) {
  const light = $('art-light').checked;
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2) ? (light ? '#dbe1e4' : '#203240') : (light ? '#f6f8f9' : '#17242e');
      ctx.fillRect(x, y, size, size);
    }
  }
}

function drawInspector(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  checker(ctx, canvas.width, canvas.height);
  drawActor(ctx, 0, 0, canvas.width, canvas.height);
}

function render() {
  const x = number('art-x', 0, 480), y = number('art-y', 0, 270);
  const scale = number('art-scale', .75, 2);
  const anchorX = number('art-anchor-x', 0, 64), anchorY = number('art-anchor-y', 0, 96);
  $('art-x-label').value = x;
  $('art-y-label').value = y;
  context.setTransform(2, 0, 0, 2, 0, 0);
  context.imageSmoothingEnabled = false;
  checker(context, 480, 270, 12);
  if (slots.background) context.drawImage(slots.background.bitmap, 0, 0, 480, 270);
  const left = x - anchorX * scale, top = y - anchorY * scale;
  drawActor(context, left, top, 64 * scale, 96 * scale);
  if ($('art-guides').checked) {
    context.lineWidth = .5;
    context.strokeStyle = '#91ddd0';
    context.setLineDash([3, 3]);
    context.strokeRect(left, top, 64 * scale, 96 * scale);
    context.beginPath(); context.moveTo(0, y); context.lineTo(480, y); context.stroke();
    context.setLineDash([]);
    context.strokeStyle = '#ffdc9a';
    context.beginPath(); context.moveTo(x - 5, y); context.lineTo(x + 5, y);
    context.moveTo(x, y - 5); context.lineTo(x, y + 5); context.stroke();
  }
  drawInspector($('art-native')); drawInspector($('art-zoom'));
  const frames = slots.actor?.frames || 1;
  $('art-frame').max = frames - 1; $('art-frame').value = frame;
  $('art-frame-label').value = `${frame + 1} / ${frames}`;
  $('art-play').disabled = frames < 2 || $('art-reduced').checked;
  $('art-play').setAttribute('aria-pressed', String(playing));
  $('art-play').textContent = playing ? 'Dừng strip' : 'Phát strip';
  $('art-placement').value = `seat: (${x}, ${y}) · anchor: (${anchorX}, ${anchorY}) · scale: ${scale}\norigin: (${left}, ${top}) · cell: 64×96`;
  $('art-files').textContent = Object.entries(slots).filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${value.name} · ${value.bitmap.width}×${value.bitmap.height}${key === 'actor' ? ` · ${value.frames} frame` : ''}`).join(' / ') || 'Chưa nạp ảnh.';
}

function schedule() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0; previousTime = null;
  if (playing && !document.hidden && !$('art-reduced').checked && slots.actor?.frames > 1) raf = requestAnimationFrame(tick);
}

function tick(now) {
  raf = 0;
  if (!playing || document.hidden || $('art-reduced').checked || !slots.actor) return;
  if (previousTime !== null) elapsed += now - previousTime;
  previousTime = now;
  const duration = number('art-duration', 60, 1000);
  const steps = Math.floor(elapsed / duration);
  if (steps) {
    frame = (frame + steps) % slots.actor.frames;
    elapsed %= duration;
    render();
  }
  raf = requestAnimationFrame(tick);
}

async function loadFile(key, file) {
  if (!file) return;
  const revision = ++pending[key];
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type) || file.size > 20 * 1024 * 1024) {
    $('art-status').textContent = 'Chọn PNG, WebP hoặc JPEG tối đa 20 MB.';
    return;
  }
  try {
    const bitmap = await createImageBitmap(file);
    if (revision !== pending[key]) { bitmap.close(); return; }
    const frames = key === 'actor' ? bitmap.width * 96 / (bitmap.height * 64) : 1;
    if (!Number.isInteger(frames) || frames < 1 || frames > 24) {
      bitmap.close();
      $('art-status').textContent = 'Sprite cần 1–24 cell ngang, mỗi cell cùng tỷ lệ 64×96. Giữ ảnh đã nạp trước đó.';
      return;
    }
    slots[key]?.bitmap.close();
    slots[key] = { name: file.name, bitmap, frames };
    if (key === 'actor') { frame = 0; elapsed = 0; playing = false; schedule(); }
    render();
    $('art-status').textContent = 'Đã nạp ảnh cục bộ. Đường vàng là vị trí ghế; không xác nhận anchor của art là đúng.';
  } catch {
    if (revision === pending[key]) $('art-status').textContent = 'Không đọc được ảnh. Giữ bản xem trước hiện tại.';
  }
}

for (const key of Object.keys(slots)) $('art-' + key).addEventListener('change', event => loadFile(key, event.target.files[0]));
for (const id of controls) $(id).addEventListener('input', render);
$('art-frame').addEventListener('input', () => { playing = false; elapsed = 0; frame = number('art-frame', 0, (slots.actor?.frames || 1) - 1); schedule(); render(); });
$('art-play').addEventListener('click', () => { playing = !playing; elapsed = 0; schedule(); render(); });
$('art-reduced').addEventListener('change', () => { if ($('art-reduced').checked) playing = false; schedule(); render(); });
$('art-duration').addEventListener('input', () => { elapsed = 0; });
motionPreference.addEventListener('change', event => { $('art-reduced').checked = event.matches; if (event.matches) playing = false; schedule(); render(); });
document.addEventListener('visibilitychange', schedule);
$('art-reset').addEventListener('click', () => {
  ['art-x', 'art-y', 'art-scale', 'art-anchor-x', 'art-anchor-y'].forEach((id, i) => { $(id).value = defaults[i]; });
  $('art-guides').checked = true; $('art-light').checked = false; render();
});
window.addEventListener('pagehide', event => {
  if (raf) cancelAnimationFrame(raf); raf = 0; previousTime = null;
  if (event.persisted) return;
  for (const key of Object.keys(slots)) { ++pending[key]; slots[key]?.bitmap.close(); }
});
window.addEventListener('pageshow', schedule);
render();

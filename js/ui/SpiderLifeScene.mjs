import { ANIMATION_PROFILES, cleanId } from '../game/life/ActivityProfiles.mjs';
import { ActivityStateMachine, objectiveProgress } from '../game/life/ActivityState.mjs';
import { WebSwingScene, loadLifeAssets } from '../game/life/WebSwingScene.mjs';
import { LIFE_SOURCE_KINDS, lifeObjectives, lifeSourceLive, lifeGuidance } from '../game/life/LifeActivitySource.mjs';
import { chooseActiveQuest, findLifeScene, getLifeCatalog, readLiveCityCatalog } from '../game/life/LifeCatalogV6.mjs';
import { dateInVietnam, inspectAnkiSummary, pizzaOrder, verifiedFocusMinutes } from '../game/life/LifeEvidenceV6.mjs';
import { LifeSceneStateV6 } from '../game/life/LifeSceneStateV6.mjs';
import { lifeReceiptScope, readLifeReceipts, readPizzaCombo } from '../game/life/LifeReceiptReaderV6.mjs';
import { LifeVignette, vignetteFor } from '../game/life/LifeVignettes.mjs';
import { loadPixelPlate } from '../game/life/LifePixelArt.mjs';
import { ROOFTOP_RESTS, SUIT_PRESETS, resolveSuitFilter } from '../game/life/LifeRooftopRest.mjs';
import { LifeAudio } from '../game/life/LifeAudio.mjs';
import { loadLifeSpriteBank } from '../game/life/LifeSpriteAssets.mjs';

const SETTINGS_KEY = 'spidey-life-animation-v5';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const idleScene = { sceneId: 'idle_rooftop', profile: 'web-swing', mode: 'Ambient' };
const fallback = { title: 'Hoạt cảnh', location: 'New York', ready: true };

export function spiderLifeMarkup() {
  return `<section class="spider-life" data-spider-life aria-label="Spider Life · Hoạt cảnh đời thực">
    <div class="spider-life__layout"><div class="spider-life__world">
      <div class="spider-life__scene-top"><div><span data-life-location>MANHATTAN · NEW YORK</span><h3 data-life-scene-title>Web Swing</h3></div><label class="spider-life__field">Hoạt cảnh<select data-life-activity aria-label="Chọn City Activity hoặc Habit"><option value="">Web Swing</option></select></label></div>
      <div class="spider-life__viewport"><canvas data-life-canvas role="img" aria-label="Spider-Man đu tơ giữa các mái nhà New York"></canvas><p data-life-loading role="status">Đang tải hoạt cảnh…</p><div class="spider-life__unavailable" data-life-unavailable hidden></div></div>
      <div class="spider-life__scene-bottom"><strong data-life-action>Web Swing</strong><span data-life-state>Idle</span><button type="button" data-life-pause aria-pressed="false">Tạm dừng cảnh</button></div>
      <div class="spider-life__environment"><label>Ánh sáng<select data-life-time aria-label="Thời điểm trong hoạt cảnh"><option value="auto">Theo cảnh</option><option value="dawn">Bình minh</option><option value="day">Ban ngày</option><option value="dusk">Hoàng hôn</option><option value="night">Ban đêm</option></select></label><label>Mưa<select data-life-weather aria-label="Hiệu ứng mưa"><option value="clear">Mặc định</option><option value="rain">Thêm mưa</option></select></label><label>Outfit<select data-life-suit aria-label="Chọn bộ Suit Spider-Man">${Object.entries(SUIT_PRESETS).map(([key, item]) => `<option value="${key}">${item.label}</option>`).join('')}</select></label><label class="spider-life__check"><input type="checkbox" data-life-reduced>Giảm chuyển động</label><label class="spider-life__check"><input type="checkbox" data-life-effects>Hiệu ứng</label><button type="button" data-life-mute aria-pressed="false">Âm thanh: Tắt</button><input type="range" min="0" max="100" value="25" data-life-volume aria-label="Âm lượng hoạt cảnh"></div>
    </div><aside class="spider-life__brief" aria-label="Nhiệm vụ thực tế">
      <span class="spider-life__connection" data-life-sync role="status">Đang đọc dữ liệu…</span>
      <div class="spider-life__source-fields"><label class="spider-life__field">NGUỒN TIẾN TRÌNH<select data-life-source-kind aria-label="Nguồn tiến trình thực tế">${Object.entries(LIFE_SOURCE_KINDS).map(([key,label]) => `<option value="${key}">${label}</option>`).join('')}</select></label><label class="spider-life__field"><span data-life-source-label>QUEST OBJECTIVE</span><select data-life-quest aria-label="Chọn mục tiêu thực tế"><option value="">Chưa gắn mục tiêu · chỉ xem hoạt cảnh</option></select></label></div>
      <div class="spider-life__objective"><small>MỤC TIÊU THỰC TẾ</small><h4 data-life-objective>Chọn việc đang làm của bạn</h4><p data-life-progress>Hoạt cảnh không tự hoàn thành nhiệm vụ.</p><progress data-life-progress-bar max="1" value="0" hidden aria-label="Tiến trình thực tế"></progress><p data-life-detail></p><div class="spider-life__checks" data-life-checks></div><p class="spider-life__reward" data-life-reward></p><a data-life-source hidden target="_blank" rel="noopener noreferrer">Mở nguồn trong Notion ↗</a></div>
      <div class="spider-life__focus"><div><small>FOCUS TIMER</small><output data-life-clock aria-live="off">25:00</output><span data-life-focus-note>Đồng hồ Focus hiện có</span></div><button type="button" data-focus-toggle>Bắt đầu Focus</button></div>
      <section aria-label="Bằng chứng V6"><p data-life-evidence></p><label data-life-photo-panel hidden>Ảnh thực hành (xem trên máy)<input type="file" accept="image/jpeg,image/png,image/webp" data-life-photo></label><p data-life-photo-note role="status"></p><label data-life-anki-panel hidden>Bản tóm tắt Anki trên thiết bị<input type="file" accept="application/json,.json" data-life-anki></label><p data-life-anki-note role="status"></p></section>
      <div class="spider-life__karen"><span>KAREN</span><p data-life-karen>Hoạt cảnh sẵn sàng. Tiến trình đến từ việc bạn làm ngoài đời.</p></div>
      <div class="spider-life__links"><button type="button" data-life-refresh>Đồng bộ Notion</button><button type="button" data-home-open="QUESTS">Mở Quest</button><button type="button" data-home-open="ARENA">Vào Combat →</button></div>
    </aside></div>
  </section>`;
}

export class SpiderLifeScene {
  constructor(root, { store, focus = () => ({}), refresh = () => store.refresh() }) {
    this.root = root; this.store = store; this.focus = focus; this.refreshSource = refresh;
    this.machine = new ActivityStateMachine(); this.time = 0; this.lastTimestamp = null; this.raf = 0;
    this.sceneState = new LifeSceneStateV6();
    this.audio = new LifeAudio();
    this.media = matchMedia('(prefers-reduced-motion: reduce)'); this.destroyed = false;
    let saved; try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { saved = {}; }
    this.settings = { activity: '', quest: '', sourceKind: 'quests', timeOfDay: 'auto', weather: 'clear', suit: 'auto', suitByGroup: {}, effects: true, paused: false, sound: false, volume: 0.25, ...saved };
    if (!Object.hasOwn(LIFE_SOURCE_KINDS, this.settings.sourceKind)) this.settings.sourceKind = 'quests';
    if (!['auto','dawn','day','dusk','night'].includes(this.settings.timeOfDay)) this.settings.timeOfDay = 'auto';
    if (!['clear','rain'].includes(this.settings.weather)) this.settings.weather = 'clear';
    if (!Object.hasOwn(SUIT_PRESETS, this.settings.suit)) this.settings.suit = 'auto';
    if (!this.settings.suitByGroup || typeof this.settings.suitByGroup !== 'object') this.settings.suitByGroup = {};
    this.time = Math.max(0, Math.min(Number(saved?.animationTime) || 0, 86400));
    this.settings.reduced = saved?.reduced ?? this.media.matches;
    this.onVisibility = () => { if (document.hidden) this.persist(); this.audio.applyGain(); this.schedule(); };
    this.onPageHide = () => { this.persist(); this.audio.applyGain(); cancelAnimationFrame(this.raf); this.raf = 0; this.lastTimestamp = null; };
    this.onPageShow = () => this.schedule();
    this.onMotion = () => { this.settings.reduced = this.media.matches; this.controls(); this.schedule(); };
    document.addEventListener('visibilitychange', this.onVisibility);
    globalThis.addEventListener?.('pagehide', this.onPageHide);
    globalThis.addEventListener?.('pageshow', this.onPageShow);
    this.media.addEventListener('change', this.onMotion);
  }
  el(key) { return this.root.querySelector(`[data-life-${key}]`); }
  text(key, value) {
    const element = this.el(key), next = String(value ?? '');
    if (element.textContent !== next) element.textContent = next;
  }
  async init() {
    try {
      this.catalog = await getLifeCatalog();
      if (this.destroyed) return;
      this.renderActivityOptions();
      this.controls(); this.bind(); this.refresh();
      this.clock = window.setInterval(() => { this.refresh(); }, 1000);
    } catch (error) { if (!this.destroyed) this.text('loading', error.message); }
  }
  renderActivityOptions() {
    this.activities = this.catalog.city;
    this.habitScenes = [...this.catalog.pages.values()].filter(record => record.kind === 'habit' && record.active);
    const options = scenes => scenes.map(scene => `<option value="${esc(scene.id)}">${esc(scene.name)}${scene.active ? '' : ' · xem thử'}</option>`).join('');
    this.el('activity').innerHTML = `<option value="">Tự chọn · Web Swing</option><optgroup label="Chill trên cao">${options(ROOFTOP_RESTS)}</optgroup><optgroup label="Habit">${options(this.habitScenes)}</optgroup><optgroup label="City Activities">${options(this.activities)}</optgroup>`;
    this.el('activity').value = this.settings.activity;
  }
  async syncCatalog() {
    if (this.catalogSync || !this.store.connected) return;
    this.catalogSync = readLiveCityCatalog(this.catalog, this.store.fetcher || fetch);
    try {
      const live = await this.catalogSync;
      if (!this.destroyed) { this.catalog = live; this.catalogUnavailable = false; this.renderActivityOptions(); this.refresh(); }
    } catch {
      this.catalogUnavailable = true;
    } finally { this.catalogSync = null; }
  }
  syncCombo() {
    if (!this.catalog.syncedAt || !this.store.connected || this.scene.sceneId !== 'pizza_delivery' || !this.scene.active || this.comboReading) return;
    if (Date.now() - (this.comboReadAt || 0) < 30000) return;
    this.comboReadAt = Date.now();
    this.comboReading = true;
    this.combo = null;
    void readPizzaCombo(this.scene, this.store.fetcher || fetch).then(value => { this.combo = value; }).catch(() => {}).finally(() => {
      this.comboReading = false;
      if (!this.destroyed) this.refresh();
    });
  }
  syncReceipts(scope) {
    const key = scope ? JSON.stringify(scope) : '';
    if (key !== this.receiptKey) {
      this.receiptKey = key;
      this.receiptRequest = null;
      this.receiptAt = 0;
      this.receiptResult = null;
    }
    if (!scope || this.receiptRequest || Date.now() - this.receiptAt < 30000) return;
    this.receiptAt = Date.now();
    const request = this.receiptRequest = readLifeReceipts(scope, this.store.fetcher || fetch);
    this.receiptResult = null;
    void request.then(result => {
      if (!this.destroyed && this.receiptRequest === request) this.receiptResult = result;
    }).catch(() => {}).finally(() => {
      if (!this.destroyed && this.receiptRequest === request) {
        this.receiptRequest = null;
        this.refresh();
        this.schedule();
      }
    });
  }

  observeScene(elapsed = 0) {
    return this.sceneState.observe({ scene: this.scene, objective: this.objective, focusRunning: this.focus().running,
      reducedMotion: this.settings.reduced,
      receipts: this.receiptResult?.rows || [], scope: this.receiptResult?.scope, elapsed });
  }
  async switchRenderer(profile) {
    this.renderer = null;
    delete this.el('canvas').dataset.frame;
    delete this.el('canvas').dataset.action;
    delete this.el('canvas').dataset.art;
    delete this.el('canvas').dataset.plate;
    delete this.el('canvas').dataset.flightAction;
    this.schedule();
    const request = this.renderRequest = Symbol(profile);
    const loading = this.el('loading');
    loading.hidden = false;
    this.text('loading', 'Đang tải hoạt cảnh…');
    try {
      const view = vignetteFor(this.scene);
      const [art,sprites,lifeAssets] = await Promise.all([
        loadPixelPlate(view?.plate || view?.kind || (this.scene.mode === 'Combat' ? '' : 'city')),
        this.scene.mode === 'Combat' ? null : loadLifeSpriteBank(),
        this.scene.mode === 'Combat' ? null : loadLifeAssets().catch(() => null)
      ]);
      if (this.destroyed || this.renderRequest !== request) return;
      const canvas = this.el('canvas');
      this.renderer = view ? new LifeVignette(canvas, view, art, sprites, lifeAssets) : new WebSwingScene(canvas, lifeAssets, art, sprites);
      loading.hidden = true;
      this.schedule();
    } catch (error) {
      if (!this.destroyed && this.renderRequest === request) this.text('loading', error.message);
    }
  }
  controls() {
    this.el('activity').value = this.settings.activity;
    this.el('source-kind').value = this.settings.sourceKind;
    this.el('time').value = this.settings.timeOfDay;
    this.el('weather').value = this.settings.weather;
    const group = this.scene?.suitGroup || 'Patrol';
    const activeSuit = this.settings.suitByGroup?.[group] || this.settings.suit || 'auto';
    if (this.el('suit')) this.el('suit').value = Object.hasOwn(SUIT_PRESETS, activeSuit) ? activeSuit : 'auto';
    this.el('reduced').checked = Boolean(this.settings.reduced);
    this.el('effects').checked = Boolean(this.settings.effects);
    this.el('pause').setAttribute('aria-pressed', String(Boolean(this.settings.paused)));
    this.text('pause', this.settings.paused ? 'Tiếp tục cảnh' : 'Tạm dừng cảnh');
    if (this.el('mute')) {
      this.el('mute').setAttribute('aria-pressed', String(Boolean(this.settings.sound)));
      this.text('mute', this.settings.sound ? 'Âm thanh: Bật' : 'Âm thanh: Tắt');
    }
    if (this.el('volume')) this.el('volume').value = String(Math.round((Number(this.settings.volume) || 0.25) * 100));
    this.audio.setVolume(this.settings.volume);
    this.audio.setEnabled(this.settings.sound);
  }
  bind() {
    this.el('source-kind').addEventListener('change', event => {
      this.settings.sourceKind = event.target.value; this.settings.quest = '';
      this.persist(); this.refresh(); this.schedule();
    });
    this.el('activity').addEventListener('change', event => {
      this.settings.activity = event.target.value; this.settings.quest = ''; this.time = 0;
      this.persist(); this.refresh(); this.schedule();
    });
    this.el('quest').addEventListener('change', event => {
      this.settings.quest = event.target.value;
      const quest = this.settings.sourceKind === 'quests' ? this.objectives.find(q => q.id === this.settings.quest)?.record : null;
      const linked = this.activities.find(a => quest?.cityActivityIds?.some(id => cleanId(id) === cleanId(a.id)));
      // A linked Quest decides its activity; a manual preview never changes that Quest.
      if (linked) this.settings.activity = linked.id;
      this.persist(); this.controls(); this.refresh();
    });
    for (const [control, setting] of [['time','timeOfDay'],['weather','weather'],['reduced','reduced'],['effects','effects']]) {
      this.el(control).addEventListener('change', event => {
        this.settings[setting] = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
        this.persist(); this.schedule();
      });
    }
    this.el('suit')?.addEventListener('change', event => {
      const value = Object.hasOwn(SUIT_PRESETS, event.target.value) ? event.target.value : 'auto';
      const group = this.scene?.suitGroup || 'Patrol';
      this.settings.suit = value;
      this.settings.suitByGroup = { ...(this.settings.suitByGroup || {}), [group]: value };
      this.persist(); this.schedule();
    });
    this.el('pause').addEventListener('click', () => {
      this.settings.paused = !this.settings.paused; this.persist(); this.controls(); this.refresh(); this.schedule();
    });
    this.el('mute')?.addEventListener('click', () => {
      this.settings.sound = !this.settings.sound; this.persist(); this.controls(); this.schedule();
    });
    this.el('volume')?.addEventListener('input', event => {
      this.settings.volume = Math.max(0, Math.min(1, Number(event.target.value) / 100));
      this.audio.setVolume(this.settings.volume);
      this.persist();
    });
    this.el('refresh').addEventListener('click', async () => {
      this.el('refresh').disabled = true;
      try { await this.refreshSource(); await this.syncCatalog(); } finally { if (!this.destroyed) { this.refresh(); this.el('refresh').disabled = false; } }
    });
    this.el('photo').addEventListener('change', async event => {
      const file = event.target.files?.[0];
      const objective = this.objective?.id;
      if (!file) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
        this.text('photo-note', 'Chọn JPEG, PNG hoặc WebP tối đa 12 MB.'); return;
      }
      try {
        const image = await createImageBitmap(file);
        const dimensions = `${image.width} × ${image.height}`;
        const sample = document.createElement('canvas');
        sample.width = sample.height = 64;
        const context = sample.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0, 64, 64);
        const pixels = context.getImageData(0, 0, 64, 64).data;
        image.close();
        let dark = 0, bright = 0, visible = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (!pixels[i + 3]) continue;
          visible++;
          const light = .2126 * pixels[i] + .7152 * pixels[i + 1] + .0722 * pixels[i + 2];
          if (light < 32) dark++;
          if (light > 242) bright++;
        }
        const tip = dark > .42 * visible ? 'Nhiều vùng tối. Thử thêm ánh sáng lên chủ thể.'
          : bright > .42 * visible ? 'Nhiều vùng rất sáng. Thử giảm phơi sáng và kiểm vùng sáng.'
            : 'Thử so vị trí chủ thể, hướng sáng và khoảng trống với ảnh trước.';
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        if (this.destroyed || this.objective?.id !== objective || event.target.files?.[0] !== file) return;
        const ref = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
        this.text('photo-note', `Ảnh đọc được (${dimensions}). KAREN: ${tip} Mã đối chiếu photo:${ref}. Chờ xác nhận.`);
        void this.stageEvidence('Photo', `photo_${ref.slice(0, 24)}`, 1);
      } catch { if (!this.destroyed) this.text('photo-note', 'Không đọc được ảnh trên thiết bị.'); }
    });
    this.el('anki').addEventListener('change', async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      const current = this.photoKey;
      try {
        if (file.size > 4096) throw Error('File quá lớn');
        const summary = inspectAnkiSummary(JSON.parse(await file.text()));
        if (!this.destroyed && this.photoKey === current && event.target.files?.[0] === file) {
          this.text('anki-note', `${summary.day}: ${summary.reviewedCards} thẻ riêng biệt. Bản nháp chờ đối chiếu.`);
          void this.stageEvidence('Anki', `anki_${summary.day}_${summary.reviewedCards}`, summary.reviewedCards);
        }
      } catch {
        if (!this.destroyed && this.photoKey === current) this.text('anki-note', 'Không đọc được bản tóm tắt Anki hợp lệ.');
      }
    });
  }
  refresh() {
    if (this.destroyed || !this.activities) return;
    const previousObservation = `${this.objective?.presentation.id || ''}:${this.machine.base}`;
    this.objectives = lifeObjectives(this.store, this.settings.sourceKind);
    const select = this.el('quest');
    const signature = JSON.stringify([this.settings.sourceKind, this.objectives.map(q => [q.id,q.title,q.statusText])]);
    if (signature !== this.questSignature) {
      this.questSignature = signature;
      select.innerHTML = '<option value="">Chưa gắn mục tiêu · chỉ xem hoạt cảnh</option>' + this.objectives.map(q => `<option value="${esc(q.id)}">${esc(q.title)} · ${esc(q.statusText)}</option>`).join('');
    }
    // Never keep stale completion evidence after a successful source read removed a Quest.
    this.objective = this.objectives.find(q => q.id === this.settings.quest)
      || (!this.settings.activity && !this.settings.quest && this.settings.sourceKind === 'quests' ? chooseActiveQuest(this.objectives) : null);
    this.quest = this.settings.sourceKind === 'quests' ? this.objective?.record || null : null;
    select.value = this.objective?.id || '';
    this.text('source-label', LIFE_SOURCE_KINDS[this.settings.sourceKind].toLocaleUpperCase('vi'));
    const activity = this.activities.find(a => a.id === this.settings.activity) || this.habitScenes.find(a => a.id === this.settings.activity)
      || ROOFTOP_RESTS.find(scene => scene.id === this.settings.activity);
    const previousProfile = this.profileKey;
    const previousScene = this.scene?.sceneId;
    this.scene = findLifeScene(this.catalog, this.objective, activity) || idleScene;
    this.syncCombo();
    this.syncReceipts(lifeSourceLive(this.store, 'quests') ? lifeReceiptScope(this.quest, this.scene.mode === 'Combat') : null);
    this.profileKey = this.scene.profile;
    this.activityName = this.scene.name || '';
    const profile = ANIMATION_PROFILES[this.profileKey] || fallback;
    if (this.store.connected && !this.catalog.syncedAt && !this.catalogUnavailable) void this.syncCatalog();
    const view = vignetteFor(this.scene);
    this.text('location', view?.location || (view?.kind === 'jet' ? 'NEW YORK · TRÊN KHÔNG' : profile.location));
    this.text('scene-title', view?.title || profile.title);
    this.el('canvas').setAttribute('aria-label', `Hoạt cảnh ${view?.title || profile.title}`);
    const phase = this.observeScene();
    const unavailable = this.el('unavailable'); unavailable.hidden = this.scene.mode !== 'Combat';
    if (!unavailable.hidden) {
      const title = phase === 'post-combat-victory' ? 'Chiến thắng đã được ghi nhận' : phase === 'post-combat-defeat' ? 'Kết quả trận: thất bại' : 'Chuẩn bị tuần tra';
      const detail = phase.startsWith('post-combat') ? 'Đã đối chiếu biên nhận với đúng trận và nhiệm vụ.' : 'Dùng nút Vào Combat để tự mở trận.';
      unavailable.innerHTML = `<strong>${title}</strong><p>${detail}</p>`;
    }
    this.el('canvas').hidden = false;
    this.el('pause').disabled = false;
    const live = lifeSourceLive(this.store, this.settings.sourceKind);
    this.sourceLive = live;
    this.text('sync', this.store.loading ? 'Đang đồng bộ…' : live ? '● Notion đã kết nối' : this.objectives.length ? 'Bản lưu · chờ đồng bộ' : 'Chưa đọc được nguồn Notion');
    this.el('sync').dataset.live = String(live);
    this.el('sync').title = this.catalog.syncedAt
      ? `Danh mục City đồng bộ lúc ${new Date(this.catalog.syncedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (giờ Việt Nam)`
      : 'Danh mục City đang dùng bản chụp V6.';
    this.text('objective', this.objective?.title || this.activityName || profile.title);
    const ratio = objectiveProgress(this.objective), bar = this.el('progress-bar');
    bar.hidden = ratio === null; if (ratio !== null) bar.value = ratio;
    this.text('progress', !this.objective ? 'Đang xem hoạt cảnh. Chọn mục tiêu để theo dõi việc thực tế.'
      : ratio !== null ? `${this.objective.currentAmount} / ${this.objective.targetAmount} ${this.objective.progressUnit} · ${this.objective.statusText}`
        : `${this.objective.statusText} · cập nhật từ Notion`);
    this.text('detail', this.objective?.detail || '');
    this.el('checks').innerHTML = (this.objective?.checks || [])
      .map(([key, value]) => `<span>${value === true ? '✓' : value === false ? '○' : '?'} ${esc(({ task:'Task', habit:'Habit', planner:'Habit Planner', focus:'Focus', mission:'Combat' })[key] || key)}</span>`).join('');
    this.text('reward', phase === 'receipt-applied' ? 'Notion đã áp dụng biên nhận.' : 'Claim V6 đang khóa. Chờ biên nhận Notion đã áp dụng.');
    const evidence = this.quest?.v6?.evidenceType || this.objective?.record?.evidenceType || this.scene.evidence;
    const photoPanel = this.el('photo-panel');
    const photoKey = `${this.objective?.id}:${this.scene.sceneId}`;
    if (photoKey !== this.photoKey) {
      this.photoKey = photoKey;
      this.el('photo').value = '';
      this.text('photo-note', '');
      this.el('anki').value = '';
      this.text('anki-note', '');
    }
    photoPanel.hidden = evidence !== 'Photo';
    this.el('anki-panel').hidden = evidence !== 'Anki';
    let evidenceText = 'Bằng chứng được đối chiếu từ nguồn Notion.';
    if (evidence === 'Anki') evidenceText = 'Anki cần bản tóm tắt số thẻ review từ máy chạy Anki hoặc xác nhận thủ công.';
    if (evidence === 'Photo') evidenceText = 'Ảnh ở trên thiết bị. Mã đối chiếu chỉ là bản nháp chờ xác nhận.';
    if (evidence === 'Focus' && this.quest && lifeSourceLive(this.store, 'tasks')) {
      const linked = new Set((this.quest.taskIds || []).map(cleanId));
      const minutes = verifiedFocusMinutes((this.store.data.tasks || []).filter(task => linked.has(cleanId(task.id))),
        dateInVietnam(this.quest.scheduledDate), dateInVietnam(this.quest.dueDate));
      evidenceText = minutes === null ? 'Cần ngày bắt đầu và hạn Quest trong Notion.' : `${minutes} phút Focus đã đối chiếu từ Task Notion.`;
    }
    if (this.scene.sceneId === 'pizza_delivery') {
      const order = pizzaOrder(this.objective?.kind === 'tasks' ? this.objective.record : null, this.scene);
      evidenceText = order.state === 'disabled' ? 'Pizza đang tắt trong Notion. Đây là hoạt cảnh thử.'
        : order.state === 'ineligible' ? 'Cần Task Game Enabled có thời lượng từ 1 đến 15 phút.'
          : 'Đơn gắn với một Task. Combo cần biên nhận Applied của ngày Việt Nam.';
      if (this.scene.active && this.catalog.syncedAt && this.store.connected && this.combo !== null && this.combo !== undefined) evidenceText += ` Combo hôm nay: ${this.combo}.`;
    }
    this.text('evidence', evidenceText);
    const source = this.el('source'); source.hidden = !this.objective?.pageId;
    if (!source.hidden) source.href = `https://www.notion.so/${this.objective.pageId}`;
    const focus = this.focus(), elapsed = (Number(focus.elapsedMs) || 0) + (focus.running && focus.startedAt ? Math.max(0, Date.now() - focus.startedAt) : 0);
    const remaining = Math.max(0, 25 * 60000 - elapsed);
    this.text('clock', `${String(Math.floor(remaining / 60000)).padStart(2, '0')}:${String(Math.floor(remaining / 1000) % 60).padStart(2, '0')}`);
    this.text('focus-note', focus.running ? 'Đang tập trung trên thiết bị' : 'Đồng hồ cá nhân · Focus xác nhận từ Task Notion');
    const focusButton = this.root.querySelector('[data-focus-toggle]');
    focusButton.textContent = focus.running ? 'Tạm dừng Focus' : elapsed ? 'Tiếp tục Focus' : 'Bắt đầu Focus';
    this.machine.update({ quest: this.objective?.presentation, paused: this.settings.paused, reducedMotion: this.settings.reduced || !profile.ready });
    this.updateStatus();
    if (previousProfile !== this.profileKey || previousScene !== this.scene.sceneId) {
      if (previousProfile) this.time = 0;
      void this.switchRenderer(this.scene.mode === 'Combat' ? 'web-swing' : this.profileKey);
    } else if (previousObservation !== `${this.objective?.presentation.id || ''}:${this.machine.base}`) {
      this.schedule();
    }
  }
  updateStatus() {
    const phase = this.observeScene();
    const label = { 'evidence-pending':'Chờ đối chiếu', 'receipt-applied':'Đã có biên nhận', 'pre-combat':'Chờ mở Combat',
      'post-combat-victory':'Chiến thắng', 'post-combat-defeat':'Thất bại', focus:'Đang Focus',
      idle:'Đang ngắm cảnh', travel:'Đang di chuyển', enter:'Đến nơi', activity:'Đang hoạt động' }[phase];
    this.text('state', this.settings.paused ? 'Tạm dừng' : label || this.machine.state);
    const message = phase === 'receipt-applied' ? 'Đã đọc biên nhận Applied từ Notion.'
      : phase === 'evidence-pending' ? 'Đã nhận trạng thái từ nguồn. Bằng chứng và biên nhận vẫn cần đối chiếu trong Notion.'
        : this.scene?.mode === 'Combat' ? 'Trận đấu chỉ bắt đầu khi bạn mở Combat.'
          : lifeGuidance(this.objective, { sourceLive: this.sourceLive, focusRunning: this.focus().running });
    // Only changes of real source state update KAREN; no toast or per-frame announcements.
    if (message !== this.karenMessage) { this.karenMessage = message; this.text('karen', message); }
  }
  draw() {
    if (!this.renderer || document.hidden) return;
    const phase = this.observeScene();
    const stationary = this.settings.reduced || this.scene?.mode === 'Combat';
    const canvas = this.el('canvas');
    const group = this.scene?.suitGroup || 'Patrol';
    const suitKey = this.settings.suitByGroup?.[group] || this.settings.suit || 'auto';
    const suitFilter = resolveSuitFilter(suitKey, group);
    const previousAction = this.el('canvas').dataset.action;
    const pose = this.renderer.draw(this.time, { ...this.settings, stationary, suitFilter, focusRunning: Boolean(this.focus().running),
      activityName: this.scene?.cueName || this.activityName, sceneId: this.scene?.sceneId });
    if (pose.action && pose.action !== previousAction && !stationary && !this.settings.paused) {
      if (/Web Shoot|Swing/i.test(pose.action)) this.audio.playCue('web');
      else if (/Focus/i.test(pose.action)) this.audio.playCue('focus');
    }
    const audioProfile = this.settings.weather === 'rain' || ['study', 'mirror'].includes(canvas.dataset.art) ? 'rain'
      : ['lab', 'jet', 'finance'].includes(canvas.dataset.art) ? 'lab' : 'wind';
    this.audio.sync({ profile: audioProfile, active: !this.settings.paused && !stationary });
    if (this.settings.effects && !stationary && (phase === 'travel' || phase === 'enter')) {
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.fillStyle = '#111c29';
      ctx.globalAlpha = .65 * Math.max(0, 1 - this.sceneState.age / 1.2);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    canvas.dataset.sceneId = this.scene?.sceneId || '';
    canvas.dataset.phase = phase;
    this.text('action', this.settings.paused ? 'Đã tạm dừng cảnh' : pose.action);
    this.el('canvas').dataset.state = phase;
    this.el('canvas').dataset.animationTime = this.time.toFixed(3);
  }
  schedule() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.lastTimestamp = null;
    if (this.destroyed || document.hidden || !this.root.isConnected || !this.renderer) return;
    this.draw();
    if (!this.settings.paused && !this.settings.reduced) this.raf = requestAnimationFrame(t => this.tick(t));
  }
  tick(timestamp) {
    if (this.destroyed || document.hidden || !this.root.isConnected || this.settings.paused || this.settings.reduced || !this.renderer) { this.raf = 0; return; }
    const dt = this.lastTimestamp === null ? 0 : Math.min(0.08, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    this.time += dt;
    const previousPhase = this.observeScene();
    const phase = this.observeScene(dt);
    const before = this.machine.state;
    this.machine.update({ quest: this.objective?.presentation }, dt);
    if (before !== this.machine.state || previousPhase !== phase) this.updateStatus();
    // 30 fps visual budget; no API call, storage write or business update in this loop.
    if (!this.lastDraw || timestamp - this.lastDraw >= 32) { this.draw(); this.lastDraw = timestamp; }
    this.raf = requestAnimationFrame(t => this.tick(t));
  }
  persist() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...this.settings, animationTime: this.time })); }
    catch { this.text('focus-note', 'Không lưu được cài đặt cảnh trên thiết bị này.'); }
  }
  async stageEvidence(type, ref, amount) {
    const sourceId = this.objective?.record?.id;
    if (!sourceId || typeof fetch !== 'function') return;
    try {
      await fetch('/api/life-evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId,
          occurrenceId: `${sourceId}_${new Date().toISOString().slice(0, 10)}`,
          idempotencyKey: `${type}_${ref}`,
          type,
          ref,
          observedAt: new Date().toISOString(),
          amount
        })
      });
    } catch {}
  }
  destroy() {
    this.persist(); this.destroyed = true; this.audio.destroy(); cancelAnimationFrame(this.raf); clearInterval(this.clock);
    document.removeEventListener('visibilitychange', this.onVisibility); this.media.removeEventListener('change', this.onMotion);
    globalThis.removeEventListener?.('pagehide', this.onPageHide); globalThis.removeEventListener?.('pageshow', this.onPageShow);
  }
}

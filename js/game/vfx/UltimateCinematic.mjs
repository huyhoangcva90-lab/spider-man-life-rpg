/**
 * UltimateCinematic — 2D Ultimate cut-in overlay with background dim,
 * hero cut-in art, skill banner, and speed/skip support.
 */

export class UltimateCinematic {
  constructor(stage) {
    this.stage = stage;
    this.overlay = null;
    this.activeResolve = null;
    this.timer = 0;
  }

  play({ skillName = 'MAXIMUM SPIDER', portraitUrl = '/assets/spideytracker/favicon.png', speed = 1 } = {}) {
    if (!this.stage) return Promise.resolve();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();

    this.skip();
    const el = document.createElement('div');
    el.className = 'ultimate-cinematic';
    el.setAttribute('role', 'status');
    el.innerHTML = `
      <div class="ultimate-cinematic__dim"></div>
      <div class="ultimate-cinematic__cutin">
        <img src="${portraitUrl}" alt="" />
        <div class="ultimate-cinematic__title">
          <small>ULTIMATE</small>
          <strong>${String(skillName).replace(/[<>&"]/g, '')}</strong>
        </div>
        <button type="button" class="ultimate-cinematic__skip" aria-label="Bỏ qua hoạt ảnh Ultimate">BỎ QUA ››</button>
      </div>
    `;
    el.querySelector('.ultimate-cinematic__skip').onclick = () => this.skip();
    this.stage.appendChild(el);
    this.overlay = el;

    const ms = Math.max(260, Math.round(920 / Math.max(0.5, speed)));
    return new Promise((resolve) => {
      this.activeResolve = resolve;
      this.timer = setTimeout(() => this.skip(), ms);
    });
  }

  skip() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
    if (this.activeResolve) {
      const res = this.activeResolve;
      this.activeResolve = null;
      res();
    }
  }
}

// 아이패드 애플펜슬(ProMotion·필압·팜리젝션·Split View 리사이즈) 최적화 계산 연습장
class Scratchpad {
  constructor(canvasId, wrapId) {
    this.canvas = document.getElementById(canvasId);
    this.wrap = document.getElementById(wrapId);
    this.ctx = this.canvas.getContext('2d');

    this.strokes = [];
    this.activeStroke = null;
    this.activePointerId = null;

    this.currentColor = 'ink'; // 'ink' adapts to light/dark theme automatically
    this.isEraser = false;
    this.autoClear = true;
    // 'auto': switches to pen-only once Apple Pencil is detected; 'pen': pen only; 'all': pen+touch+mouse
    this.penMode = 'auto';
    this.penDetected = false;

    this.initCanvasSize();
    this.bindEvents();
  }

  getThemeInkColor() {
    return document.documentElement.getAttribute('data-theme') === 'dark'
      ? '#f1f5f9'
      : '#1e293b';
  }

  resolveColor(c) {
    return c === 'ink' ? this.getThemeInkColor() : c;
  }

  initCanvasSize() {
    const resize = () => {
      const rect = this.wrap.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.redraw();
    };

    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(() => resize());
      this.ro.observe(this.wrap);
    } else {
      window.addEventListener('resize', resize);
    }
    requestAnimationFrame(resize);
  }

  shouldAcceptPointer(e) {
    if (e.pointerType === 'pen') {
      if (!this.penDetected) {
        this.penDetected = true;
        this.updatePenModeButton();
      }
      return true;
    }
    if (this.penMode === 'pen') return false;
    if (this.penMode === 'auto' && this.penDetected) return false;
    return true;
  }

  getPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      p: pressure
    };
  }

  bindEvents() {
    // Prevent iOS Safari magnifier / callout / bounce on canvas
    this.canvas.addEventListener('touchstart', (e) => {
      if (this.penMode === 'all' || !this.penDetected) {
        e.preventDefault();
      }
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.shouldAcceptPointer(e)) return;
      if (this.activePointerId !== null) return;
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      this.activePointerId = e.pointerId;

      const pt = this.getPoint(e);
      this.activeStroke = {
        color: this.currentColor,
        isEraser: this.isEraser,
        baseWidth: this.isEraser ? 22 : 2.3,
        points: [pt]
      };
      this.strokes.push(this.activeStroke);
      this.drawDot(this.activeStroke, pt);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId || !this.activeStroke) return;
      e.preventDefault();

      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        const pt = this.getPoint(ev);
        const pts = this.activeStroke.points;
        const prev = pts[pts.length - 1];
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        if (dx * dx + dy * dy < 0.6) continue;
        pts.push(pt);
        this.drawSegment(this.activeStroke, pts.length - 1);
      }
    });

    const finishStroke = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      this.activeStroke = null;
      this.activePointerId = null;
    };

    this.canvas.addEventListener('pointerup', finishStroke);
    this.canvas.addEventListener('pointercancel', finishStroke);

    // Toolbar controls
    document.querySelectorAll('.color-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.isEraser = false;
        this.currentColor = btn.dataset.color;
        document.querySelectorAll('.color-dot').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('eraser-btn').classList.remove('active');
      });
    });

    const eraserBtn = document.getElementById('eraser-btn');
    eraserBtn.addEventListener('click', () => {
      this.isEraser = !this.isEraser;
      eraserBtn.classList.toggle('active', this.isEraser);
      if (this.isEraser) {
        document.querySelectorAll('.color-dot').forEach((b) => b.classList.remove('active'));
      } else {
        document.querySelector(`.color-dot[data-color="${this.currentColor}"]`)?.classList.add('active');
      }
    });

    document.getElementById('undo-btn').addEventListener('click', () => {
      if (this.strokes.length > 0) {
        this.strokes.pop();
        this.redraw();
      }
    });

    document.getElementById('clear-pad-btn').addEventListener('click', () => {
      this.clear();
    });

    const gridBtn = document.getElementById('grid-toggle-btn');
    gridBtn.addEventListener('click', () => {
      const hasGrid = this.wrap.classList.toggle('grid-bg');
      gridBtn.classList.toggle('active', hasGrid);
    });

    const autoClearBtn = document.getElementById('auto-clear-btn');
    autoClearBtn.addEventListener('click', () => {
      this.autoClear = !this.autoClear;
      autoClearBtn.classList.toggle('active', this.autoClear);
    });

    const penOnlyBtn = document.getElementById('pencil-only-btn');
    penOnlyBtn.addEventListener('click', () => {
      const order = ['auto', 'pen', 'all'];
      const next = order[(order.indexOf(this.penMode) + 1) % order.length];
      this.penMode = next;
      this.updatePenModeButton();
    });
  }

  updatePenModeButton() {
    const btn = document.getElementById('pencil-only-btn');
    if (!btn) return;
    if (this.penMode === 'auto') {
      btn.textContent = this.penDetected ? '✏️ 펜슬전용: 자동(켬)' : '✏️ 펜슬전용: 자동';
      btn.classList.toggle('active', this.penDetected);
    } else if (this.penMode === 'pen') {
      btn.textContent = '✏️ 펜슬만 허용';
      btn.classList.add('active');
    } else {
      btn.textContent = '👆 손가락+펜슬';
      btn.classList.remove('active');
    }
  }

  applyStrokeStyle(stroke, pressure = 0.5) {
    const ctx = this.ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stroke.isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = stroke.baseWidth;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      const col = this.resolveColor(stroke.color);
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = stroke.baseWidth * (0.65 + pressure * 0.8);
    }
  }

  drawDot(stroke, pt) {
    this.applyStrokeStyle(stroke, pt.p);
    this.ctx.beginPath();
    this.ctx.arc(pt.x, pt.y, this.ctx.lineWidth / 2, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.globalCompositeOperation = 'source-over';
  }

  drawSegment(stroke, idx) {
    const pts = stroke.points;
    if (idx < 1) return;
    const pPrev = pts[idx - 1];
    const pCurr = pts[idx];
    this.applyStrokeStyle(stroke, (pPrev.p + pCurr.p) / 2);

    this.ctx.beginPath();
    if (idx === 1) {
      this.ctx.moveTo(pPrev.x, pPrev.y);
      this.ctx.lineTo(pCurr.x, pCurr.y);
    } else {
      const pPrev2 = pts[idx - 2];
      const mid1x = (pPrev2.x + pPrev.x) / 2;
      const mid1y = (pPrev2.y + pPrev.y) / 2;
      const mid2x = (pPrev.x + pCurr.x) / 2;
      const mid2y = (pPrev.y + pCurr.y) / 2;
      this.ctx.moveTo(mid1x, mid1y);
      this.ctx.quadraticCurveTo(pPrev.x, pPrev.y, mid2x, mid2y);
    }
    this.ctx.stroke();
    this.ctx.globalCompositeOperation = 'source-over';
  }

  redraw() {
    const rect = this.wrap.getBoundingClientRect();
    this.ctx.clearRect(0, 0, rect.width || this.canvas.width, rect.height || this.canvas.height);
    for (const s of this.strokes) {
      if (!s.points.length) continue;
      if (s.points.length === 1) {
        this.drawDot(s, s.points[0]);
        continue;
      }
      for (let i = 1; i < s.points.length; i++) {
        this.drawSegment(s, i);
      }
    }
  }

  clear() {
    this.strokes = [];
    this.redraw();
  }

  onNewQuestion() {
    if (this.autoClear) {
      this.clear();
    }
  }
}

import { Modal } from "obsidian";

export type ReplaySpeed = 0.5 | 1 | 2;

export interface ReplayState {
  speed: ReplaySpeed;
  activeStage: number; // 0 = RESULT, 1 = S1, 2 = S2, 3 = S3, 4 = S4
  isPlaying: boolean;
  currentBar: number;
}

interface CandleBar {
  o: number;
  h: number;
  l: number;
  c: number;
  ema: number;
  note: string;
}

interface ReplayStage {
  id: string;
  pill: string;
  badge: string;
  subtitle: string;
  endBar: number;
  showBos: boolean;
  showOb: boolean;
  showEntrySl: boolean;
  showHalfRisk: boolean;
  showBe: boolean;
  showTp: boolean;
}

const STORAGE_KEY = "tos-replay-canvas-state-v1";

// 24 根 K 線：完整演出 Allen「動能回流・新第一招」1:3R 標準流程
const BARS: CandleBar[] = [
  { o: 101.2, h: 102.0, l: 100.6, c: 101.5, ema: 100.4, note: "起漲前盤整蓄力" },
  { o: 101.5, h: 101.8, l: 100.8, c: 101.0, ema: 100.5, note: "維持在 EMA50 上方" },
  { o: 101.0, h: 101.4, l: 100.4, c: 100.7, ema: 100.6, note: "建立 OB 最後一根陰線" },
  { o: 100.7, h: 103.6, l: 100.5, c: 103.4, ema: 101.0, note: "強動能釋放脫離成本區" },
  { o: 103.4, h: 107.2, l: 103.2, c: 106.9, ema: 101.6, note: "連續大陽推進，留下未測 OB" },
  { o: 106.9, h: 110.5, l: 106.6, c: 110.1, ema: 102.4, note: "強勢突破前高結構 (BOS)" },
  { o: 110.1, h: 113.2, l: 109.8, c: 112.8, ema: 103.2, note: "確認 1H 強動能釋放完成" },
  { o: 112.8, h: 113.6, l: 111.6, c: 112.0, ema: 103.8, note: "高檔停頓，未碰昨日高位" },
  { o: 112.0, h: 112.4, l: 110.4, c: 110.8, ema: 104.2, note: "低動能慢速回調開始" },
  { o: 110.8, h: 111.1, l: 109.2, c: 109.5, ema: 104.4, note: "小陰階梯回調，無急殺" },
  { o: 109.5, h: 109.8, l: 107.9, c: 108.2, ema: 104.6, note: "持續慢回調靠近 EMA50" },
  { o: 108.2, h: 108.5, l: 106.8, c: 107.1, ema: 104.7, note: "接近 1H/4H 雙線共振區" },
  { o: 107.1, h: 107.4, l: 105.6, c: 106.0, ema: 104.8, note: "進入未測 OB 需求區" },
  { o: 106.0, h: 106.3, l: 104.3, c: 105.4, ema: 104.85, note: "收出長下影線，煞車力竭！" },
  { o: 105.4, h: 105.9, l: 104.1, c: 105.0, ema: 104.9, note: "測試 OB + 紅 EMA50 共振" },
  { o: 105.0, h: 107.4, l: 104.8, c: 107.1, ema: 105.1, note: "5M BOS 後回調掛單成交！" },
  { o: 107.1, h: 109.2, l: 106.8, c: 108.8, ema: 105.5, note: "脫離入場區，結構保護生效" },
  { o: 108.8, h: 110.6, l: 108.4, c: 110.2, ema: 106.0, note: "浮盈達 +1R → 止損縮半 -0.5R" },
  { o: 110.2, h: 112.5, l: 109.9, c: 112.1, ema: 106.6, note: "觸首個 Pivot → 止損推至 BE" },
  { o: 112.1, h: 114.6, l: 111.7, c: 114.3, ema: 107.4, note: "零風險持倉，沿 1H EMA50 奔跑" },
  { o: 114.3, h: 115.2, l: 113.5, c: 114.8, ema: 108.2, note: "健康換手，未破前低結構" },
  { o: 114.8, h: 117.4, l: 114.5, c: 117.0, ema: 109.1, note: "突破前高延伸段 (+2.4R)" },
  { o: 117.0, h: 119.3, l: 116.7, c: 118.9, ema: 110.0, note: "逼近 1:3R 目標止盈位" },
  { o: 118.9, h: 120.6, l: 118.6, c: 120.2, ema: 111.0, note: "精準觸達 1:3R TP，全平收割！" },
];

const STAGES: ReplayStage[] = [
  {
    id: "result",
    pill: "RESULT",
    badge: "成果總覽",
    subtitle: "先看完整 1:3R 結構：紅 EMA50 ＋ 未測 OB 共振 → -0.5R 縮損 → Pivot 推 BE → 目標止盈",
    endBar: 24,
    showBos: true,
    showOb: true,
    showEntrySl: true,
    showHalfRisk: true,
    showBe: true,
    showTp: true,
  },
  {
    id: "s1",
    pill: "S1 結構",
    badge: "階段 1 / 4",
    subtitle: "階段 1：1H 強動能釋放破結構 (BOS)，留下未測 OB 與唯一紅 EMA50 支撐",
    endBar: 7,
    showBos: true,
    showOb: true,
    showEntrySl: false,
    showHalfRisk: false,
    showBe: false,
    showTp: false,
  },
  {
    id: "s2",
    pill: "S2 回調",
    badge: "階段 2 / 4",
    subtitle: "階段 2：低動能慢回調至紅 EMA50 ＋ 未測 OB，出現長下影線煞車力竭（未碰昨高低）",
    endBar: 15,
    showBos: true,
    showOb: true,
    showEntrySl: false,
    showHalfRisk: false,
    showBe: false,
    showTp: false,
  },
  {
    id: "s3",
    pill: "S3 進場",
    badge: "階段 3 / 4",
    subtitle: "階段 3：5M 破結構回調掛單 Entry 105.00，初始止損 SL 100.00（1R = 5.00 點）",
    endBar: 17,
    showBos: true,
    showOb: true,
    showEntrySl: true,
    showHalfRisk: false,
    showBe: false,
    showTp: false,
  },
  {
    id: "s4",
    pill: "S4 風控",
    badge: "階段 4 / 4",
    subtitle: "階段 4：+1R 止損砍半至 -0.5R → 觸首個 Pivot 推 BE 保本 → 順勢直達 1:3R 止盈",
    endBar: 24,
    showBos: true,
    showOb: true,
    showEntrySl: true,
    showHalfRisk: true,
    showBe: true,
    showTp: true,
  },
];

const LEVELS = {
  sl: 100.0,
  halfRisk: 102.5,
  entry: 105.0,
  bos: 112.4,
  pivot: 112.0,
  tp: 120.0,
};

function loadSavedState(): ReplayState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const speed: ReplaySpeed = parsed.speed === 0.5 || parsed.speed === 2 ? parsed.speed : 1;
      const activeStage = Number.isInteger(parsed.activeStage) && parsed.activeStage >= 0 && parsed.activeStage < STAGES.length
        ? parsed.activeStage
        : 0;
      return {
        speed,
        activeStage,
        isPlaying: false,
        currentBar: STAGES[activeStage].endBar,
      };
    }
  } catch {
    /* 忽略損壞快取 */
  }
  return { speed: 1, activeStage: 0, isPlaying: false, currentBar: STAGES[0].endBar };
}

function saveReplayState(st: ReplayState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    /* 忽略隱私模式儲存限制 */
  }
}

export class StrategyReplayModal extends Modal {
  private state: ReplayState;
  private timer: number | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private stageTitleEl: HTMLElement | null = null;
  private stagePillEl: HTMLElement | null = null;
  private playBtnEl: HTMLButtonElement | null = null;
  private speedBtns: Array<{ val: ReplaySpeed; el: HTMLButtonElement }> = [];
  private stageBtns: Array<{ idx: number; el: HTMLButtonElement }> = [];
  private statCards: HTMLElement[] = [];
  private resizeObs: ResizeObserver | null = null;

  constructor(app: any, initialStage = 0) {
    super(app);
    const saved = loadSavedState();
    this.state = {
      ...saved,
      activeStage: initialStage >= 0 && initialStage < STAGES.length ? initialStage : saved.activeStage,
      isPlaying: false,
      currentBar: STAGES[initialStage >= 0 && initialStage < STAGES.length ? initialStage : saved.activeStage].endBar,
    };
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass("tos-replay-modal");
    contentEl.empty();

    const wrap = contentEl.createDiv({ cls: "tos-replay-shell" });

    // 1. 頂部標題與階段徽章（兩行清楚對齊，零重疊）
    const hdr = wrap.createDiv({ cls: "tos-replay-hdr" });
    const hdrTop = hdr.createDiv({ cls: "tos-replay-hdr-top" });
    hdrTop.createDiv({ cls: "tos-replay-title", text: "🎬 動能回流・新第一招（1:3R 互動實戰演練）" });
    this.stagePillEl = hdrTop.createSpan({ cls: "tos-replay-stage-pill" });
    this.stageTitleEl = hdr.createDiv({ cls: "tos-replay-sub" });

    // 2. HTML5 Canvas 主舞台
    const stageWrap = wrap.createDiv({ cls: "tos-replay-canvas-wrap" });
    this.canvasEl = stageWrap.createEl("canvas", { cls: "tos-replay-canvas" });

    // 3. 4 格關鍵風控數據卡（完全對齊 Allen 規則）
    const statsGrid = wrap.createDiv({ cls: "tos-replay-stats" });
    const cardDefs = [
      { k: "初始止損 (SL)", v: "100.00 (-1R)", cls: "is-sl" },
      { k: "進場觸發 (Entry)", v: "105.00 (OB+EMA50)", cls: "is-entry" },
      { k: "縮損／推保本", v: "-0.5R (102.5) → BE", cls: "is-be" },
      { k: "目標止盈 (1:3R TP)", v: "120.00 (+15.0 點)", cls: "is-tp" },
    ];
    this.statCards = cardDefs.map((cd) => {
      const card = statsGrid.createDiv({ cls: `tos-replay-stat ${cd.cls}` });
      card.createDiv({ cls: "tos-replay-stat-k", text: cd.k });
      card.createDiv({ cls: "tos-replay-stat-v", text: cd.v });
      return card;
    });

    // 4. 底部控制列（播放／重播 ＋ 倍速 ＋ 階段切換）
    const ctrl = wrap.createDiv({ cls: "tos-replay-ctrl" });
    const topCtrl = ctrl.createDiv({ cls: "tos-replay-ctrl-row" });

    const leftActs = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.playBtnEl = leftActs.createEl("button", { cls: "tos-replay-btn is-primary" });
    this.playBtnEl.onclick = () => this.togglePlay();

    const replayBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "↺ 重播" });
    replayBtn.onclick = () => this.restartStage();

    const speedGrp = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.speedBtns = ([0.5, 1, 2] as ReplaySpeed[]).map((sp) => {
      const b = speedGrp.createEl("button", { cls: "tos-replay-chip", text: `${sp}x` });
      b.onclick = () => this.setSpeed(sp);
      return { val: sp, el: b };
    });

    const stageRow = ctrl.createDiv({ cls: "tos-replay-stage-row" });
    this.stageBtns = STAGES.map((st, idx) => {
      const b = stageRow.createEl("button", { cls: "tos-replay-chip", text: st.pill });
      b.onclick = () => this.selectStage(idx, true);
      return { idx, el: b };
    });

    this.resizeObs = new ResizeObserver(() => this.drawCanvas());
    this.resizeObs.observe(stageWrap);

    this.syncUiAndDraw();
  }

  onClose() {
    this.stopTimer();
    if (this.resizeObs) {
      this.resizeObs.disconnect();
      this.resizeObs = null;
    }
    this.contentEl.empty();
  }

  private stopTimer() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private restartTimer() {
    this.stopTimer();
    if (!this.state.isPlaying) return;
    const intervalMs = Math.round(460 / this.state.speed);
    this.timer = window.setInterval(() => {
      const stage = STAGES[this.state.activeStage];
      if (this.state.currentBar < stage.endBar) {
        this.state.currentBar += 1;
        saveReplayState(this.state);
        this.syncUiAndDraw();
      } else {
        this.state.isPlaying = false;
        this.stopTimer();
        saveReplayState(this.state);
        this.syncUiAndDraw();
      }
    }, intervalMs);
  }

  private togglePlay() {
    const stage = STAGES[this.state.activeStage];
    if (this.state.isPlaying) {
      this.state.isPlaying = false;
      this.stopTimer();
    } else {
      if (this.state.currentBar >= stage.endBar) {
        const prevEnd = this.state.activeStage > 1 ? STAGES[this.state.activeStage - 1].endBar : 1;
        this.state.currentBar = this.state.activeStage === 0 ? 1 : Math.max(1, prevEnd);
      }
      this.state.isPlaying = true;
      this.restartTimer();
    }
    saveReplayState(this.state);
    this.syncUiAndDraw();
  }

  private restartStage() {
    const idx = this.state.activeStage;
    const startBar = idx > 1 ? STAGES[idx - 1].endBar : 1;
    this.state.currentBar = Math.max(1, startBar);
    this.state.isPlaying = true;
    saveReplayState(this.state);
    this.restartTimer();
    this.syncUiAndDraw();
  }

  private setSpeed(sp: ReplaySpeed) {
    this.state.speed = sp;
    saveReplayState(this.state);
    if (this.state.isPlaying) this.restartTimer();
    this.syncUiAndDraw();
  }

  private selectStage(idx: number, autoPlay: boolean) {
    this.state.activeStage = idx;
    const startBar = idx > 1 ? STAGES[idx - 1].endBar : 1;
    this.state.currentBar = autoPlay ? Math.max(1, startBar) : STAGES[idx].endBar;
    this.state.isPlaying = autoPlay;
    saveReplayState(this.state);
    if (autoPlay) this.restartTimer();
    else this.stopTimer();
    this.syncUiAndDraw();
  }

  private syncUiAndDraw() {
    const stage = STAGES[this.state.activeStage];
    if (this.stagePillEl) {
      this.stagePillEl.textContent = `${stage.badge} (${stage.pill})`;
    }
    if (this.stageTitleEl) {
      this.stageTitleEl.textContent = stage.subtitle;
    }
    if (this.playBtnEl) {
      this.playBtnEl.textContent = this.state.isPlaying ? "⏸ 暫停" : "▶ 播放";
    }
    for (const b of this.speedBtns) {
      b.el.classList.toggle("is-active", b.val === this.state.speed);
    }
    for (const b of this.stageBtns) {
      b.el.classList.toggle("is-active", b.idx === this.state.activeStage);
    }

    const barIdx = this.state.currentBar;
    const activeFlags = [
      stage.showEntrySl && barIdx >= 16,
      stage.showEntrySl && barIdx >= 16,
      (stage.showHalfRisk && barIdx >= 18) || (stage.showBe && barIdx >= 19),
      stage.showTp && barIdx >= 24,
    ];
    this.statCards.forEach((el, i) => el.classList.toggle("is-lit", Boolean(activeFlags[i])));

    this.drawCanvas();
  }

  private drawCanvas() {
    const canvas = this.canvasEl;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const w = Math.max(300, parent ? parent.clientWidth : 720);
    const h = Math.max(250, Math.min(390, Math.round(w * 0.52)));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stage = STAGES[this.state.activeStage];
    const barCount = Math.max(1, Math.min(BARS.length, this.state.currentBar));

    // 背景
    ctx.fillStyle = "#0e131b";
    ctx.fillRect(0, 0, w, h);

    // 繪圖區域（右側留足夠空間給 Y 軸價格刻度，絕不與標籤重疊）
    const padL = 16;
    const padR = 64;
    const padT = 18;
    const padB = 22;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const minP = 99.0;
    const maxP = 122.0;
    const yOf = (p: number) => padT + ((maxP - p) / (maxP - minP)) * plotH;
    const stepX = plotW / BARS.length;
    const xOf = (idx: number) => padL + (idx + 0.5) * stepX;

    // 水平背景格線 ＋ 右側乾淨 Y 軸價格刻度
    ctx.font = "11px var(--font-monospace, monospace)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const p of [100, 105, 110, 115, 120]) {
      const y = yOf(p);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#64748b";
      ctx.fillText(p.toFixed(2), w - padR + 8, y);
    }

    // 1. 未測 OB 需求區（K #3 起向右延伸）
    if (stage.showOb && barCount >= 3) {
      const obX = xOf(2) - stepX * 0.4;
      const obTop = yOf(106.2);
      const obBot = yOf(103.6);
      const obRight = xOf(Math.max(barCount - 1, 16)) + stepX * 0.5;
      ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
      ctx.fillRect(obX, obTop, obRight - obX, obBot - obTop);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(obX, obTop, obRight - obX, obBot - obTop);
      ctx.setLineDash([]);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("未測 OB 需求區", obX + 6, obTop + 12);
    }

    // 2. BOS 結構突破線
    if (stage.showBos && barCount >= 6) {
      const bosY = yOf(LEVELS.bos);
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(xOf(4), bosY);
      ctx.lineTo(w - padR, bosY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#34d399";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("BOS 結構突破 112.40", xOf(4) + 6, bosY - 10);
    }

    // 輔助函數：繪製左側標籤價位線（絕不撞右側刻度）
    const drawPriceLine = (price: number, color: string, label: string, dashed = false, startIdx = 14) => {
      const y = yOf(price);
      const sx = xOf(startIdx);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.setLineDash([]);

      // 標籤放在線條末端靠左內側（padR 邊界左邊），不與右側刻度衝突
      ctx.font = "bold 11px sans-serif";
      const tw = ctx.measureText(label).width;
      const bx = w - padR - tw - 12;
      ctx.fillStyle = "rgba(14, 19, 27, 0.88)";
      ctx.fillRect(bx, y - 9, tw + 8, 18);
      ctx.fillStyle = color;
      ctx.textAlign = "right";
      ctx.fillText(label, w - padR - 6, y);
    };

    if (stage.showEntrySl && barCount >= 16) {
      drawPriceLine(LEVELS.sl, "#f23645", "初始 SL 100.00 (-1R)", false, 14);
      drawPriceLine(LEVELS.entry, "#e2e8f0", "Entry 105.00", false, 14);
    }
    if (stage.showHalfRisk && barCount >= 18) {
      drawPriceLine(LEVELS.halfRisk, "#fbbf24", "砍半 -0.5R (102.50)", true, 17);
    }
    if (stage.showBe && barCount >= 19) {
      drawPriceLine(LEVELS.pivot, "#38bdf8", "Pivot 觸及 → 推 BE 保本", true, 18);
    }
    if (stage.showTp && barCount >= 20) {
      drawPriceLine(LEVELS.tp, "#089981", "目標 1:3R TP 120.00", false, 15);
    }

    // 3. Allen 唯一紅 EMA50
    ctx.strokeStyle = "#f23645";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < barCount; i++) {
      const x = xOf(i);
      const y = yOf(BARS[i].ema);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // EMA50 標籤跟著最後一根紅線末端
    const lastBar = BARS[barCount - 1];
    ctx.fillStyle = "#f23645";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("紅 EMA50", Math.min(w - padR - 58, xOf(barCount - 1) + 6), yOf(lastBar.ema) + 10);

    // 4. 繪製 K 線（紅跌 #f23645 / 綠漲 #089981）
    const candleW = Math.max(4, Math.min(14, stepX * 0.58));
    for (let i = 0; i < barCount; i++) {
      const b = BARS[i];
      const cx = xOf(i);
      const isUp = b.c >= b.o;
      const col = isUp ? "#089981" : "#f23645";

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, yOf(b.h));
      ctx.lineTo(cx, yOf(b.l));
      ctx.stroke();

      const topY = yOf(Math.max(b.o, b.c));
      const botY = yOf(Math.min(b.o, b.c));
      const bodyH = Math.max(2, botY - topY);
      ctx.fillStyle = col;
      ctx.fillRect(cx - candleW / 2, topY, candleW, bodyH);

      // 高亮關鍵 K 線（#14 力竭長下影、#16 入場）
      if (i === 13 || i === 15) {
        ctx.strokeStyle = i === 13 ? "#fbbf24" : "#38bdf8";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, yOf((b.h + b.l) / 2), Math.max(10, candleW * 0.9), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. 左上角 K 線資訊 HUD（半透明不遮擋主要走勢）
    const hudW = Math.min(265, w - padL - padR - 12);
    const hudH = 62;
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(padL + 4, padT + 2, hudW, hudH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(`K 線 #${barCount} / ${BARS.length}`, padL + 14, padT + 10);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "11px var(--font-monospace, monospace)";
    ctx.fillText(
      `開:${lastBar.o.toFixed(1)} 高:${lastBar.h.toFixed(1)} 低:${lastBar.l.toFixed(1)} 收:${lastBar.c.toFixed(1)}`,
      padL + 14,
      padT + 27
    );

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "bold 11.5px sans-serif";
    ctx.fillText(lastBar.note, padL + 14, padT + 44);
  }
}

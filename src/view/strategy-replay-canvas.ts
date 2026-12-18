import { Modal } from "obsidian";

export type ReplaySpeed = 0.5 | 1 | 2;

export interface ReplayState {
  speed: ReplaySpeed;
  activeStage: number; // 0=RESULT, 1=OVERVIEW, 2=1D, 3=1H, 4=4H, 5=5M
  isPlaying: boolean;
  currentBar: number;
}

interface CandleBar {
  o: number;
  h: number;
  l: number;
  c: number;
  ema?: number;
  highlight?: string;
}

interface StageLine {
  price: number;
  color: string;
  label: string;
  dashed?: boolean;
  startBar?: number;
}

interface ReplayStage {
  id: string;
  pill: string;
  badge: string;
  tfTag: string;
  headline: string;
  subtitle: string;
  mode: "overview" | "chart";
  minP: number;
  maxP: number;
  bars: CandleBar[];
  lines: StageLine[];
  obBox?: { startIdx: number; top: number; bot: number; label: string };
  rrBox?: { startIdx: number; entry: number; sl: number; tp: number };
  callout?: { idx: number; text: string; color: string; dy?: number };
}

const STORAGE_KEY = "tos-replay-canvas-v2";

// 階段 0：成果總覽 (5M 完整 1:3R 交易結果，先看大賺小賠成果)
const BARS_RESULT: CandleBar[] = [
  { o: 2641.5, h: 2642.2, l: 2640.8, c: 2641.2, ema: 2640.4 },
  { o: 2641.2, h: 2641.6, l: 2640.2, c: 2640.6, ema: 2640.5 }, // OB 陰線
  { o: 2640.6, h: 2643.8, l: 2640.4, c: 2643.5, ema: 2641.0 },
  { o: 2643.5, h: 2646.8, l: 2643.2, c: 2646.4, ema: 2641.7 },
  { o: 2646.4, h: 2648.8, l: 2646.0, c: 2648.3, ema: 2642.5 }, // BOS
  { o: 2648.3, h: 2648.5, l: 2646.6, c: 2646.9, ema: 2642.9 },
  { o: 2646.9, h: 2647.1, l: 2645.2, c: 2645.5, ema: 2643.2 },
  { o: 2645.5, h: 2645.8, l: 2643.9, c: 2644.2, ema: 2643.4 },
  { o: 2644.2, h: 2644.5, l: 2642.1, c: 2643.0, ema: 2643.5, highlight: "回調進未測 OB" },
  { o: 2643.0, h: 2645.6, l: 2642.8, c: 2645.2, ema: 2643.8 },
  { o: 2645.2, h: 2647.8, l: 2645.0, c: 2647.4, ema: 2644.3 },
  { o: 2647.4, h: 2649.2, l: 2647.0, c: 2648.6, ema: 2644.8 }, // +1R -> -0.5R
  { o: 2648.6, h: 2651.2, l: 2648.2, c: 2650.8, ema: 2645.5 }, // Pivot -> BE
  { o: 2650.8, h: 2653.4, l: 2650.4, c: 2653.0, ema: 2646.3 },
  { o: 2653.0, h: 2655.6, l: 2652.6, c: 2655.2, ema: 2647.2 },
  { o: 2655.2, h: 2657.8, l: 2654.8, c: 2657.4, ema: 2648.1 },
  { o: 2657.4, h: 2659.2, l: 2657.0, c: 2658.6, ema: 2649.0, highlight: "達標 1:3R 全平" },
];

// 階段 2：1D 日線定方向（前根純強動能收極端前 1/3 ＋ 上方無障礙）
const BARS_1D: CandleBar[] = [
  { o: 2596, h: 2604, l: 2592, c: 2598, ema: 2588 },
  { o: 2598, h: 2608, l: 2595, c: 2605, ema: 2591 },
  { o: 2605, h: 2612, l: 2601, c: 2603, ema: 2594 },
  { o: 2603, h: 2615, l: 2600, c: 2613, ema: 2597 },
  { o: 2613, h: 2618, l: 2608, c: 2610, ema: 2600 },
  { o: 2610, h: 2622, l: 2609, c: 2620, ema: 2603 },
  { o: 2620, h: 2639, l: 2618, c: 2637, ema: 2608, highlight: "純強動能 K（收極端前 1/3）" },
  { o: 2637, h: 2645, l: 2634, c: 2643, ema: 2613, highlight: "今日順勢延續・上方空間開闊" },
];

// 階段 3：1H 慢回調 EMA50（全程未碰昨日高低位 PDH/PDL）
const BARS_1H: CandleBar[] = [
  { o: 2628, h: 2631, l: 2626, c: 2630, ema: 2629 },
  { o: 2630, h: 2637, l: 2629, c: 2636, ema: 2630.5 },
  { o: 2636, h: 2645, l: 2635, c: 2644, ema: 2632.5 },
  { o: 2644, h: 2652, l: 2643, c: 2651, ema: 2635.0, highlight: "1H 強動能釋放（未碰 PDH）" },
  { o: 2651, h: 2652, l: 2648, c: 2649, ema: 2636.8 },
  { o: 2649, h: 2650, l: 2646, c: 2647, ema: 2638.2 },
  { o: 2647, h: 2648, l: 2644, c: 2645, ema: 2639.4 },
  { o: 2645, h: 2646, l: 2642.5, c: 2643.5, ema: 2640.3 },
  { o: 2643.5, h: 2644.5, l: 2640.2, c: 2642.5, ema: 2640.9, highlight: "慢回調碰紅 EMA50＋收長下影" },
  { o: 2642.5, h: 2646.5, l: 2641.8, c: 2646.0, ema: 2641.5, highlight: "1H 煞車轉強確認" },
];

// 階段 4：4H 定新第一招（4H 也同步碰紅 EMA50 ＋ 1~2 根長下影力竭）
const BARS_4H: CandleBar[] = [
  { o: 2618, h: 2626, l: 2616, c: 2624, ema: 2621 },
  { o: 2624, h: 2636, l: 2622, c: 2634, ema: 2625 },
  { o: 2634, h: 2649, l: 2632, c: 2647, ema: 2630 },
  { o: 2647, h: 2652, l: 2644, c: 2645, ema: 2634 },
  { o: 2645, h: 2647, l: 2640.5, c: 2643.2, ema: 2638.5, highlight: "4H 長下影煞車（第 1 根）" },
  { o: 2643.2, h: 2645.5, l: 2639.8, c: 2643.8, ema: 2640.2, highlight: "4H 同步回調紅 EMA50 ＝ 新第一招" },
  { o: 2643.8, h: 2651.5, l: 2642.5, c: 2650.4, ema: 2642.0, highlight: "雙時框共振確認看多" },
];

const STAGES: ReplayStage[] = [
  {
    id: "result",
    pill: "成果 RESULT",
    badge: "先看成果",
    tfTag: "XAUUSD · 5M · 1:3R",
    headline: "看懂這 4 步，就能穩拿 1:3R（小風險換大報酬）",
    subtitle: "紅 EMA50 ＋ 未測 OB 進場 → +1R 縮損 -0.5R → Pivot 推 BE → 直達 1:3R 止盈",
    mode: "chart",
    minP: 2636,
    maxP: 2661,
    bars: BARS_RESULT,
    obBox: { startIdx: 1, top: 2643.8, bot: 2640.6, label: "未測 OB 進場區" },
    rrBox: { startIdx: 8, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
    lines: [
      { price: 2658.0, color: "#089981", label: "目標 1:3R TP 2658.0", startBar: 12 },
      { price: 2650.5, color: "#38bdf8", label: "Pivot → 推 BE 保本", dashed: true, startBar: 11 },
      { price: 2648.5, color: "#34d399", label: "BOS 結構突破", dashed: true, startBar: 4 },
      { price: 2643.0, color: "#e2e8f0", label: "進場 Entry 2643.0", startBar: 7 },
      { price: 2640.5, color: "#fbbf24", label: "+1R 縮半 -0.5R", dashed: true, startBar: 10 },
      { price: 2638.0, color: "#f23645", label: "初始止損 SL 2638.0 (-1R)", startBar: 7 },
    ],
    callout: { idx: 8, text: "回調進 OB＋紅 EMA50 接單", color: "#7dd3fc", dy: 34 },
  },
  {
    id: "overview",
    pill: "總覽 OVERVIEW",
    badge: "看盤順序",
    tfTag: "TOP-DOWN 4 步",
    headline: "只要按順序看 4 張圖：1D → 1H → 4H → 5M",
    subtitle: "不要一開盤就看 5 分鐘！先把大方向、回調位置、招式定型，最後才切 5M 下單",
    mode: "overview",
    minP: 0,
    maxP: 100,
    bars: [],
    lines: [],
  },
  {
    id: "1d",
    pill: "STEP 1 · 1D",
    badge: "步驟 1 / 4",
    tfTag: "XAUUSD · 1D 日線",
    headline: "日線先看「純強動能 K」＋ 前方空間乾淨不卡位",
    subtitle: "前根日 K 收在極端前 1/3（不要釘形/吞噬/包覆），上方離月 Pivot 與阻力很遠 → 只做多",
    mode: "chart",
    minP: 2584,
    maxP: 2668,
    bars: BARS_1D,
    lines: [
      { price: 2662, color: "#fbbf24", label: "上方月 Pivot（空間還很遠 ✅）", dashed: true, startBar: 0 },
    ],
    callout: { idx: 6, text: "收極端前 1/3 ＝ 純強動能定勢", color: "#34d399", dy: -28 },
  },
  {
    id: "1h",
    pill: "STEP 2 · 1H",
    badge: "步驟 2 / 4",
    tfTag: "XAUUSD · 1H 小時",
    headline: "1H 強動能衝出後「慢回調紅 EMA50」，且沒碰昨高低！",
    subtitle: "0721 鐵律：回調前絕不能先碰過昨日高低 (PDH/PDL)；低動能階梯回調碰紅 EMA50 才有效",
    mode: "chart",
    minP: 2622,
    maxP: 2658,
    bars: BARS_1H,
    lines: [
      { price: 2655.5, color: "#f23645", label: "昨日高點 PDH（全程未碰 ✅）", dashed: true, startBar: 0 },
      { price: 2625.0, color: "#64748b", label: "昨日低點 PDL", dashed: true, startBar: 0 },
    ],
    callout: { idx: 8, text: "低動能慢回調紅 EMA50＋長下影", color: "#7dd3fc", dy: 30 },
  },
  {
    id: "4h",
    pill: "STEP 3 · 4H",
    badge: "步驟 3 / 4",
    tfTag: "XAUUSD · 4H 定招",
    headline: "4H 也剛好回調碰紅 EMA50 ＋ 長下影 ＝「新第一招」",
    subtitle: "1H 回調時看 4H：4H 同步碰 EMA50（雙時框共振，勝率最高）＋ 1~2 根長下影確認煞車",
    mode: "chart",
    minP: 2614,
    maxP: 2656,
    bars: BARS_4H,
    lines: [],
    callout: { idx: 5, text: "4H 碰紅 EMA50 ＋ 長下影煞車（新第 1 招）", color: "#34d399", dy: 30 },
  },
  {
    id: "5m",
    pill: "STEP 4 · 5M",
    badge: "步驟 4 / 4",
    tfTag: "XAUUSD · 5M 進場",
    headline: "切 5M 等破結構 (BOS) 回調 OB 掛單，+1R 縮半 → BE → 1:3R",
    subtitle: "先算好 SL 2638.0 與 TP 2658.0（1:3R）；+1R 止損砍半至 -0.5R，觸 Pivot 推 BE 零風險",
    mode: "chart",
    minP: 2636,
    maxP: 2661,
    bars: BARS_RESULT,
    obBox: { startIdx: 1, top: 2643.8, bot: 2640.6, label: "未測 OB（可切 3M 精準）" },
    rrBox: { startIdx: 8, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
    lines: [
      { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 10 },
      { price: 2650.5, color: "#38bdf8", label: "Pivot → 推 BE", dashed: true, startBar: 12 },
      { price: 2648.5, color: "#34d399", label: "5M BOS 破結構", dashed: true, startBar: 4 },
      { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 8 },
      { price: 2640.5, color: "#fbbf24", label: "+1R 縮半 -0.5R", dashed: true, startBar: 11 },
      { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 8 },
    ],
    callout: { idx: 8, text: "回調 OB 成交・進場！", color: "#38bdf8", dy: 34 },
  },
];

function loadSavedState(): ReplayState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const speed: ReplaySpeed = p.speed === 0.5 || p.speed === 2 ? p.speed : 1;
      const activeStage = Number.isInteger(p.activeStage) && p.activeStage >= 0 && p.activeStage < STAGES.length
        ? p.activeStage
        : 0;
      const st = STAGES[activeStage];
      return { speed, activeStage, isPlaying: false, currentBar: st.bars.length };
    }
  } catch {
    /* ignore */
  }
  return { speed: 1, activeStage: 0, isPlaying: false, currentBar: STAGES[0].bars.length };
}

function saveReplayState(st: ReplayState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    /* ignore */
  }
}

export class StrategyReplayModal extends Modal {
  private state: ReplayState;
  private timer: number | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private tfTagEl: HTMLElement | null = null;
  private headlineEl: HTMLElement | null = null;
  private subtitleEl: HTMLElement | null = null;
  private playBtnEl: HTMLButtonElement | null = null;
  private speedBtns: Array<{ val: ReplaySpeed; el: HTMLButtonElement }> = [];
  private stageBtns: Array<{ idx: number; el: HTMLButtonElement }> = [];
  private resizeObs: ResizeObserver | null = null;

  constructor(app: any, initialStage = 0) {
    super(app);
    const saved = loadSavedState();
    const idx = initialStage >= 0 && initialStage < STAGES.length ? initialStage : saved.activeStage;
    this.state = {
      ...saved,
      activeStage: idx,
      isPlaying: false,
      currentBar: STAGES[idx].bars.length,
    };
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass("tos-replay-modal");
    contentEl.empty();

    const wrap = contentEl.createDiv({ cls: "tos-replay-shell" });

    // 1. 頂部 Reel 風格卡片標頭（系列名 ＋ 進度膠囊 ＋ 右側商品時框標籤）
    const hdr = wrap.createDiv({ cls: "tos-replay-hdr" });
    const hdrTop = hdr.createDiv({ cls: "tos-replay-hdr-top" });
    const leftMeta = hdrTop.createDiv({ cls: "tos-replay-meta-left" });
    leftMeta.createSpan({ cls: "tos-replay-series", text: "🌊 動能回流・新第一招" });
    this.badgeEl = leftMeta.createSpan({ cls: "tos-replay-stage-pill" });
    this.tfTagEl = hdrTop.createSpan({ cls: "tos-replay-tf-pill" });

    // 一句大白話主標題 ＋ 副標說明
    this.headlineEl = hdr.createDiv({ cls: "tos-replay-headline" });
    this.subtitleEl = hdr.createDiv({ cls: "tos-replay-sub" });

    // 2. HTML5 Canvas 主舞台
    const stageWrap = wrap.createDiv({ cls: "tos-replay-canvas-wrap" });
    this.canvasEl = stageWrap.createEl("canvas", { cls: "tos-replay-canvas" });

    // 3. 底部控制列（播放／重播／上一步／下一步 ＋ 倍速 ＋ 分鏡步驟切換）
    const ctrl = wrap.createDiv({ cls: "tos-replay-ctrl" });
    const topCtrl = ctrl.createDiv({ cls: "tos-replay-ctrl-row" });

    const leftActs = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.playBtnEl = leftActs.createEl("button", { cls: "tos-replay-btn is-primary" });
    this.playBtnEl.onclick = () => this.togglePlay();

    const replayBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "↺ 重播本段" });
    replayBtn.onclick = () => this.restartStage();

    const prevBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "← 上一步" });
    prevBtn.onclick = () => this.selectStage(Math.max(0, this.state.activeStage - 1), true);

    const nextBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "下一步 →" });
    nextBtn.onclick = () => this.selectStage(Math.min(STAGES.length - 1, this.state.activeStage + 1), true);

    const speedGrp = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.speedBtns = ([0.5, 1, 2] as ReplaySpeed[]).map((sp) => {
      const b = speedGrp.createEl("button", { cls: "tos-replay-chip", text: `${sp}x` });
      b.onclick = () => this.setSpeed(sp);
      return { val: sp, el: b };
    });

    const stageRow = ctrl.createDiv({ cls: "tos-replay-stage-row" });
    this.stageBtns = STAGES.map((st, idx) => {
      const b = stageRow.createEl("button", { cls: "tos-replay-chip", text: st.pill });
      b.onclick = () => this.selectStage(idx, st.mode === "chart");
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
    const stage = STAGES[this.state.activeStage];
    if (!this.state.isPlaying || stage.mode !== "chart") {
      this.state.isPlaying = false;
      return;
    }
    const intervalMs = Math.round(520 / this.state.speed);
    this.timer = window.setInterval(() => {
      const st = STAGES[this.state.activeStage];
      if (this.state.currentBar < st.bars.length) {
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
    if (stage.mode === "overview") {
      this.selectStage(2, true); // 總覽點播放直接進入 STEP 1 · 1D
      return;
    }
    if (this.state.isPlaying) {
      this.state.isPlaying = false;
      this.stopTimer();
    } else {
      if (this.state.currentBar >= stage.bars.length) {
        this.state.currentBar = 1;
      }
      this.state.isPlaying = true;
      this.restartTimer();
    }
    saveReplayState(this.state);
    this.syncUiAndDraw();
  }

  private restartStage() {
    const stage = STAGES[this.state.activeStage];
    if (stage.mode === "overview") {
      this.syncUiAndDraw();
      return;
    }
    this.state.currentBar = 1;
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
    const stage = STAGES[idx];
    if (stage.mode === "overview") {
      this.state.currentBar = 0;
      this.state.isPlaying = false;
      this.stopTimer();
    } else {
      this.state.currentBar = autoPlay ? 1 : stage.bars.length;
      this.state.isPlaying = autoPlay;
      if (autoPlay) this.restartTimer();
      else this.stopTimer();
    }
    saveReplayState(this.state);
    this.syncUiAndDraw();
  }

  private syncUiAndDraw() {
    const stage = STAGES[this.state.activeStage];
    if (this.badgeEl) this.badgeEl.textContent = stage.badge;
    if (this.tfTagEl) this.tfTagEl.textContent = stage.tfTag;
    if (this.headlineEl) this.headlineEl.textContent = stage.headline;
    if (this.subtitleEl) this.subtitleEl.textContent = stage.subtitle;
    if (this.playBtnEl) {
      this.playBtnEl.textContent = stage.mode === "overview"
        ? "▶ 開始逐步演練"
        : this.state.isPlaying ? "⏸ 暫停" : "▶ 播放";
    }
    for (const b of this.speedBtns) b.el.classList.toggle("is-active", b.val === this.state.speed);
    for (const b of this.stageBtns) b.el.classList.toggle("is-active", b.idx === this.state.activeStage);
    this.drawCanvas();
  }

  private drawCanvas() {
    const canvas = this.canvasEl;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const w = Math.max(300, parent ? parent.clientWidth : 740);
    const h = Math.max(260, Math.min(410, Math.round(w * 0.54)));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stage = STAGES[this.state.activeStage];
    ctx.fillStyle = "#0e131b";
    ctx.fillRect(0, 0, w, h);

    if (stage.mode === "overview") {
      this.drawOverview(ctx, w, h);
    } else {
      this.drawChartStage(ctx, w, h, stage);
    }
  }

  private drawOverview(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const steps = [
      { tf: "1D 日線", role: "定方向 Bias", color: "#34d399", desc: "前根純強動能 K\n前方空間無卡位" },
      { tf: "1H 小時", role: "等機會 Setup", color: "#38bdf8", desc: "強動能後慢回調 50\n未碰昨日高低位" },
      { tf: "4H 定招", role: "判新第一招", color: "#fbbf24", desc: "4H 同步碰紅 EMA50\n1~2 根長影線煞車" },
      { tf: "5M 進場", role: "破結構 Entry", color: "#f87171", desc: "BOS 回調 OB/OTE\n1:3R 進場・推 BE" },
    ];
    const cols = w < 560 ? 2 : 4;
    const rows = w < 560 ? 2 : 1;
    const padX = 20;
    const padY = 24;
    const gap = 14;
    const cardW = (w - padX * 2 - gap * (cols - 1)) / cols;
    const cardH = (h - padY * 2 - gap * (rows - 1)) / rows;

    steps.forEach((st, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = padX + col * (cardW + gap);
      const y = padY + row * (cardH + gap);

      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 12);
      ctx.fill();
      ctx.stroke();

      // 大字時框標題
      ctx.fillStyle = st.color;
      ctx.font = "800 18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(st.tf, x + cardW / 2, y + 18);

      // 任務標籤
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 14px sans-serif";
      ctx.fillText(st.role, x + cardW / 2, y + 46);

      // 示意 K 線縮圖
      const midX = x + cardW / 2;
      const baseY = y + cardH * 0.56;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX, baseY - 22);
      ctx.lineTo(midX, baseY + 24);
      ctx.stroke();
      ctx.fillStyle = st.color;
      ctx.fillRect(midX - 7, baseY - 12, 14, 20);

      // 兩行關鍵條件
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px sans-serif";
      const lines = st.desc.split("\n");
      lines.forEach((ln, li) => {
        ctx.fillText(ln, x + cardW / 2, y + cardH - 44 + li * 17);
      });
    });
  }

  private drawChartStage(ctx: CanvasRenderingContext2D, w: number, h: number, stage: ReplayStage) {
    const bars = stage.bars;
    const barCount = Math.max(1, Math.min(bars.length, this.state.currentBar));

    const padL = 16;
    const padR = 66;
    const padT = 18;
    const padB = 22;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const yOf = (p: number) => padT + ((stage.maxP - p) / (stage.maxP - stage.minP)) * plotH;
    const stepX = plotW / bars.length;
    const xOf = (idx: number) => padL + (idx + 0.5) * stepX;

    // 背景水平網格 ＋ 右側乾淨 Y 軸價格刻度
    ctx.font = "11px var(--font-monospace, monospace)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const p = stage.minP + ((stage.maxP - stage.minP) * i) / ticks;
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
      ctx.fillText(p.toFixed(1), w - padR + 8, y);
    }

    // 1. 半透明 RR 盈虧比色塊（如 Reel 裡的「大 / 小」視覺對比）
    if (stage.rrBox && barCount >= stage.rrBox.startIdx + 1) {
      const rb = stage.rrBox;
      const rx = xOf(rb.startIdx);
      const rw = w - padR - rx;
      const yEntry = yOf(rb.entry);
      const yTp = yOf(rb.tp);
      const ySl = yOf(rb.sl);

      // 獲利區（綠）
      ctx.fillStyle = "rgba(8, 153, 129, 0.14)";
      ctx.fillRect(rx, yTp, rw, yEntry - yTp);
      // 風險區（紅）
      ctx.fillStyle = "rgba(242, 54, 69, 0.14)";
      ctx.fillRect(rx, yEntry, rw, ySl - yEntry);

      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(52, 211, 153, 0.9)";
      ctx.fillText("報酬 +3R（大）", rx + 10, (yTp + yEntry) / 2);
      ctx.fillStyle = "rgba(248, 113, 113, 0.9)";
      ctx.fillText("風險 -1R（小）", rx + 10, (yEntry + ySl) / 2);
    }

    // 2. 未測 OB 需求區
    if (stage.obBox && barCount >= stage.obBox.startIdx + 1) {
      const ob = stage.obBox;
      const obX = xOf(ob.startIdx) - stepX * 0.4;
      const obTop = yOf(ob.top);
      const obBot = yOf(ob.bot);
      const obRight = xOf(Math.max(barCount - 1, 8)) + stepX * 0.45;
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fillRect(obX, obTop, obRight - obX, obBot - obTop);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(obX, obTop, obRight - obX, obBot - obTop);
      ctx.setLineDash([]);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(ob.label, obX + 6, obTop - 9);
    }

    // 3. 各階段關鍵水平線（標籤內縮在 Y 軸左側，不撞右側刻度）
    for (const ln of stage.lines) {
      const sb = ln.startBar ?? 0;
      if (barCount <= sb) continue;
      const y = yOf(ln.price);
      const sx = xOf(sb);
      ctx.strokeStyle = ln.color;
      ctx.lineWidth = 1.6;
      if (ln.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "bold 11px sans-serif";
      const tw = ctx.measureText(ln.label).width;
      ctx.fillStyle = "rgba(14, 19, 27, 0.88)";
      ctx.fillRect(w - padR - tw - 12, y - 9, tw + 8, 18);
      ctx.fillStyle = ln.color;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(ln.label, w - padR - 6, y);
    }

    // 4. Allen 唯一紅 EMA50
    if (bars.some((b) => typeof b.ema === "number")) {
      ctx.strokeStyle = "#f23645";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < barCount; i++) {
        const em = bars[i].ema;
        if (typeof em !== "number") continue;
        const x = xOf(i);
        const y = yOf(em);
        if (!started) { ctx.moveTo(x, y); started = true; }
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const lastEma = bars[barCount - 1].ema;
      if (typeof lastEma === "number") {
        ctx.fillStyle = "#f23645";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("紅 EMA50", Math.min(w - padR - 60, xOf(barCount - 1) + 6), yOf(lastEma) + 12);
      }
    }

    // 5. 繪製 K 線（紅跌 #f23645 / 綠漲 #089981）
    const candleW = Math.max(5, Math.min(18, stepX * 0.54));
    for (let i = 0; i < barCount; i++) {
      const b = bars[i];
      const cx = xOf(i);
      const isUp = b.c >= b.o;
      const col = isUp ? "#089981" : "#f23645";

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, yOf(b.h));
      ctx.lineTo(cx, yOf(b.l));
      ctx.stroke();

      const topY = yOf(Math.max(b.o, b.c));
      const botY = yOf(Math.min(b.o, b.c));
      const bodyH = Math.max(2, botY - topY);
      ctx.fillStyle = col;
      ctx.fillRect(cx - candleW / 2, topY, candleW, bodyH);
    }

    // 6. 關鍵動作圓圈與白話標註（到指定 K 線時亮起）
    if (stage.callout && barCount >= stage.callout.idx + 1) {
      const c = stage.callout;
      const b = bars[c.idx];
      const cx = xOf(c.idx);
      const cy = yOf((b.h + b.l) / 2);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(13, candleW * 0.95), 0, Math.PI * 2);
      ctx.stroke();

      const labelY = Math.max(padT + 26, Math.min(h - padB - 14, cy + (c.dy ?? 28)));
      ctx.font = "bold 12px sans-serif";
      const tw = ctx.measureText(c.text).width;
      const lx = Math.max(padL + tw / 2 + 6, Math.min(w - padR - tw / 2 - 6, cx));
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(lx - tw / 2 - 8, labelY - 12, tw + 16, 24, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.text, lx, labelY);
    }

    // 7. 左上角極簡進度提示
    const lastBar = bars[barCount - 1];
    const hintText = lastBar.highlight || `播放進度：第 ${barCount} / ${bars.length} 根 K`;
    ctx.font = "bold 12px sans-serif";
    const hw = Math.min(w - padL - padR - 12, ctx.measureText(hintText).width + 22);
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(padL + 4, padT + 2, hw, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(hintText, padL + 14, padT + 16);
  }
}

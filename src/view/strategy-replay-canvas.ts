import { Modal } from "obsidian";

export type ReplaySpeed = 0.5 | 1 | 2;

export interface ReplayState {
  playbookId: string;
  speed: ReplaySpeed;
  activeStage: number;
  isPlaying: boolean;
  currentBar: number;
}

export interface CandleBar {
  o: number;
  h: number;
  l: number;
  c: number;
  ema?: number;
  highlight?: string;
}

export interface StageLine {
  price: number;
  color: string;
  label: string;
  dashed?: boolean;
  startBar?: number;
}

export interface OverviewStep {
  tf: string;
  role: string;
  color: string;
  desc: string;
}

export interface ReplayStage {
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
  focusIdx?: number;
  focusColor?: string;
  overviewSteps?: OverviewStep[];
}

export interface ReplayPlaybook {
  id: string;
  tabLabel: string;
  seriesLabel: string;
  stages: ReplayStage[];
}

const STORAGE_KEY = "tos-replay-canvas-v3";

// ============================================================================
// 通用時框基底 K 線（對齊 Allen 原課 1D / 1H 結構，僅 4H 與 5M 依各招分化）
// ============================================================================
const BARS_1D_COMMON: CandleBar[] = [
  { o: 2596, h: 2604, l: 2592, c: 2598, ema: 2588, highlight: "築底整理" },
  { o: 2598, h: 2608, l: 2595, c: 2605, ema: 2591, highlight: "站上 EMA50" },
  { o: 2605, h: 2612, l: 2601, c: 2603, ema: 2594, highlight: "小幅回測" },
  { o: 2603, h: 2615, l: 2600, c: 2613, ema: 2597, highlight: "多頭推進" },
  { o: 2613, h: 2618, l: 2608, c: 2610, ema: 2600, highlight: "蓄力換手" },
  { o: 2610, h: 2622, l: 2609, c: 2620, ema: 2603, highlight: "動能增強" },
  { o: 2620, h: 2639, l: 2618, c: 2637, ema: 2608, highlight: "純強動能 K 收極端前 1/3" },
  { o: 2637, h: 2645, l: 2634, c: 2643, ema: 2613, highlight: "上方空間乾淨，只做多" },
];

const BARS_1H_COMMON: CandleBar[] = [
  { o: 2628, h: 2631, l: 2626, c: 2630, ema: 2629, highlight: "站穩 1H EMA50" },
  { o: 2630, h: 2637, l: 2629, c: 2636, ema: 2630.5, highlight: "多頭發動" },
  { o: 2636, h: 2645, l: 2635, c: 2644, ema: 2632.5, highlight: "強動能上衝" },
  { o: 2644, h: 2652, l: 2643, c: 2651, ema: 2635.0, highlight: "強動能釋放（未碰 PDH）" },
  { o: 2651, h: 2652, l: 2648, c: 2649, ema: 2636.8, highlight: "開始低動能慢回調" },
  { o: 2649, h: 2650, l: 2646, c: 2647, ema: 2638.2, highlight: "小陰緩降" },
  { o: 2647, h: 2648, l: 2644, c: 2645, ema: 2639.4, highlight: "靠近紅 EMA50" },
  { o: 2645, h: 2646, l: 2642.5, c: 2643.5, ema: 2640.3, highlight: "未破昨日低位 PDL" },
  { o: 2643.5, h: 2644.5, l: 2640.2, c: 2642.5, ema: 2640.9, highlight: "慢回調碰紅 EMA50＋長下影" },
  { o: 2642.5, h: 2646.5, l: 2641.8, c: 2646.0, ema: 2641.5, highlight: "1H 煞車轉強確認" },
];

const BARS_5M_TREND: CandleBar[] = [
  { o: 2641.5, h: 2642.2, l: 2640.8, c: 2641.2, ema: 2640.4, highlight: "盤整蓄力" },
  { o: 2641.2, h: 2641.6, l: 2640.2, c: 2640.6, ema: 2640.5, highlight: "留下未測 OB 陰線" },
  { o: 2640.6, h: 2643.8, l: 2640.4, c: 2643.5, ema: 2641.0, highlight: "強動能脫離 OB" },
  { o: 2643.5, h: 2646.8, l: 2643.2, c: 2646.4, ema: 2641.7, highlight: "動能推進" },
  { o: 2646.4, h: 2648.8, l: 2646.0, c: 2648.3, ema: 2642.5, highlight: "BOS 破前高結構" },
  { o: 2648.3, h: 2648.5, l: 2646.6, c: 2646.9, ema: 2642.9, highlight: "慢速回調開始" },
  { o: 2646.9, h: 2647.1, l: 2645.2, c: 2645.5, ema: 2643.2, highlight: "低動能階梯回調" },
  { o: 2645.5, h: 2645.8, l: 2643.9, c: 2644.2, ema: 2643.4, highlight: "逼近未測 OB" },
  { o: 2644.2, h: 2644.5, l: 2642.1, c: 2643.0, ema: 2643.5, highlight: "回調 OB＋紅 EMA50 成交" },
  { o: 2643.0, h: 2645.6, l: 2642.8, c: 2645.2, ema: 2643.8, highlight: "反轉確認拉升" },
  { o: 2645.2, h: 2647.8, l: 2645.0, c: 2647.4, ema: 2644.3, highlight: "脫離成本區" },
  { o: 2647.4, h: 2649.2, l: 2647.0, c: 2648.6, ema: 2644.8, highlight: "達 +1R → 止損縮半 -0.5R" },
  { o: 2648.6, h: 2651.2, l: 2648.2, c: 2650.8, ema: 2645.5, highlight: "觸 Pivot → 推 BE 保本" },
  { o: 2650.8, h: 2653.4, l: 2650.4, c: 2653.0, ema: 2646.3, highlight: "零風險沿 EMA50 奔跑" },
  { o: 2653.0, h: 2655.6, l: 2652.6, c: 2655.2, ema: 2647.2, highlight: "突破延續 (+2.4R)" },
  { o: 2655.2, h: 2657.8, l: 2654.8, c: 2657.4, ema: 2648.1, highlight: "逼近目標止盈" },
  { o: 2657.4, h: 2659.2, l: 2657.0, c: 2658.6, ema: 2649.0, highlight: "觸達 1:3R TP 全平" },
];

// 新一招 4H：同步回調碰紅 EMA50
const BARS_4H_REV1: CandleBar[] = [
  { o: 2618, h: 2626, l: 2616, c: 2624, ema: 2621, highlight: "4H 多頭結構" },
  { o: 2624, h: 2636, l: 2622, c: 2634, ema: 2625, highlight: "4H 推進段" },
  { o: 2634, h: 2649, l: 2632, c: 2647, ema: 2630, highlight: "4H 強動能" },
  { o: 2647, h: 2652, l: 2644, c: 2645, ema: 2634, highlight: "進入回調" },
  { o: 2645, h: 2647, l: 2640.5, c: 2643.2, ema: 2638.5, highlight: "4H 第 1 根長下影煞車" },
  { o: 2643.2, h: 2645.5, l: 2639.8, c: 2643.8, ema: 2640.2, highlight: "4H 同步碰紅 EMA50 ＝ 新第一招" },
  { o: 2643.8, h: 2651.5, l: 2642.5, c: 2650.4, ema: 2642.0, highlight: "雙時框共振確認" },
];

// 新二招 4H：價格維持在 4H 紅 EMA50 上方順勢側（未碰線、高檔放緩）
const BARS_4H_REV2: CandleBar[] = [
  { o: 2618, h: 2626, l: 2616, c: 2624, ema: 2619, highlight: "4H 強勢上行" },
  { o: 2624, h: 2636, l: 2622, c: 2634, ema: 2622, highlight: "4H 遠離均線" },
  { o: 2634, h: 2648, l: 2632, c: 2646, ema: 2626, highlight: "4H 強動能拉升" },
  { o: 2646, h: 2652, l: 2644, c: 2649, ema: 2630, highlight: "4H 高檔放緩停頓" },
  { o: 2649, h: 2651, l: 2645.5, c: 2647.5, ema: 2633, highlight: "未回碰 4H EMA50（高懸順勢側）" },
  { o: 2647.5, h: 2650.2, l: 2644.8, c: 2648.8, ema: 2636, highlight: "守穩順勢側＋煞車 ＝ 新第二招" },
  { o: 2648.8, h: 2656.5, l: 2648.0, c: 2655.4, ema: 2639, highlight: "順大趨勢接力續漲" },
];

// 新三招 4H：價格在 4H 紅 EMA50 下方（反側偏逆勢），1H 守 EMA50 反抽看回 4H EMA50
const BARS_4H_REV3: CandleBar[] = [
  { o: 2648, h: 2651, l: 2641, c: 2642, ema: 2652, highlight: "4H 原處均線下方空頭波段" },
  { o: 2642, h: 2644, l: 2634, c: 2636, ema: 2650, highlight: "4H 價格在 EMA50 反側" },
  { o: 2636, h: 2639, l: 2629, c: 2631, ema: 2648, highlight: "急跌後出現買盤承接" },
  { o: 2631, h: 2636, l: 2627.5, c: 2634.5, ema: 2647.5, highlight: "4H 仍在紅 EMA50 下方（反側）" },
  { o: 2634.5, h: 2639.0, l: 2632.0, c: 2638.0, ema: 2647.2, highlight: "1H 強動能翻多帶動 4H 反抽 ＝ 新第三招" },
  { o: 2638.0, h: 2644.0, l: 2636.5, c: 2643.2, ema: 2647.0, highlight: "反抽朝 4H 紅 EMA50 邁進" },
  { o: 2643.2, h: 2647.5, l: 2642.0, c: 2646.8, ema: 2647.0, highlight: "觸達 4H EMA50 保守止盈目標" },
];

// 新三招 5M：止盈鎖在 4H EMA50（保守目標 2653.0，約 1:2.5~3R）
const BARS_5M_REV3: CandleBar[] = [
  { o: 2635.5, h: 2636.2, l: 2634.8, c: 2635.2, ema: 2634.8, highlight: "5M 底部盤整" },
  { o: 2635.2, h: 2635.6, l: 2634.2, c: 2634.6, ema: 2634.9, highlight: "留下未測 OB 陰線" },
  { o: 2634.6, h: 2637.8, l: 2634.4, c: 2637.5, ema: 2635.3, highlight: "強動能脫離 OB" },
  { o: 2637.5, h: 2641.2, l: 2637.2, c: 2640.8, ema: 2636.0, highlight: "BOS 破前高結構" },
  { o: 2640.8, h: 2641.0, l: 2639.0, c: 2639.3, ema: 2636.4, highlight: "慢速回調開始" },
  { o: 2639.3, h: 2639.6, l: 2637.6, c: 2637.9, ema: 2636.7, highlight: "低動能逼近 OB" },
  { o: 2637.9, h: 2638.3, l: 2635.8, c: 2637.0, ema: 2636.9, highlight: "回調 OB＋紅 EMA50 成交" },
  { o: 2637.0, h: 2639.8, l: 2636.8, c: 2639.5, ema: 2637.3, highlight: "反轉向上確認" },
  { o: 2639.5, h: 2641.8, l: 2639.2, c: 2641.4, ema: 2637.8, highlight: "達 +1R → 止損縮半 -0.5R" },
  { o: 2641.4, h: 2644.2, l: 2641.0, c: 2643.8, ema: 2638.5, highlight: "觸 Pivot → 推 BE 保本" },
  { o: 2643.8, h: 2646.5, l: 2643.4, c: 2646.0, ema: 2639.3, highlight: "逼近 4H EMA50 目標區" },
  { o: 2646.0, h: 2648.2, l: 2645.6, c: 2647.5, ema: 2640.1, highlight: "抵 4H EMA50 保守止盈全平！" },
];

export const REPLAY_PLAYBOOKS: ReplayPlaybook[] = [
  {
    id: "rev1",
    tabLabel: "🌊 新第一招",
    seriesLabel: "🌊 動能回流・新第一招",
    stages: [
      {
        id: "result",
        pill: "成果 RESULT",
        badge: "成果",
        tfTag: "XAUUSD · 5M · 1:3R",
        headline: "新第一招 1:3R 成果：雙時框共振，勝率最高",
        subtitle: "1H＋4H 同時回調紅 EMA50 → 5M OB 進場 → -0.5R → BE → 1:3R",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 1, top: 2643.8, bot: 2640.6, label: "未測 OB" },
        rrBox: { startIdx: 8, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 12 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 11 },
          { price: 2648.5, color: "#34d399", label: "BOS 2648.5", dashed: true, startBar: 4 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 7 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R 2640.5", dashed: true, startBar: 10 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 7 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
      {
        id: "overview",
        pill: "總覽 OVERVIEW",
        badge: "順序",
        tfTag: "TOP-DOWN 4 步",
        headline: "新第一招看盤順序：1D → 1H → 4H → 5M",
        subtitle: "先確認 1H 慢回調 EMA50，再看 4H 同步碰線＝新第一招",
        mode: "overview",
        minP: 0,
        maxP: 100,
        bars: [],
        lines: [],
        overviewSteps: [
          { tf: "1D 日線", role: "定方向", color: "#34d399", desc: "純強動能 K\n前方無卡位" },
          { tf: "1H 小時", role: "等位置", color: "#38bdf8", desc: "慢回調 50\n未碰昨高低" },
          { tf: "4H 定招", role: "新第一招", color: "#fbbf24", desc: "4H 同步碰 50\n長影線煞車" },
          { tf: "5M 進場", role: "執行風控", color: "#f87171", desc: "BOS 回調 OB\n推 BE / 1:3R" },
        ],
      },
      {
        id: "1d",
        pill: "STEP 1 · 1D",
        badge: "1 / 4",
        tfTag: "1D 日線",
        headline: "1D：純強動能 K ＋ 前方空間開闊",
        subtitle: "收極端前 1/3（無釘形／吞噬），上方離月 Pivot 遠 → 只做多",
        mode: "chart",
        minP: 2584,
        maxP: 2668,
        bars: BARS_1D_COMMON,
        lines: [{ price: 2662, color: "#fbbf24", label: "月 Pivot（遠）", dashed: true, startBar: 0 }],
        focusIdx: 6,
        focusColor: "#34d399",
      },
      {
        id: "1h",
        pill: "STEP 2 · 1H",
        badge: "2 / 4",
        tfTag: "1H 小時",
        headline: "1H：慢回調紅 EMA50（未碰昨高低）",
        subtitle: "強動能後低動能回調碰紅 EMA50，全程留在 PDH/PDL 內",
        mode: "chart",
        minP: 2622,
        maxP: 2658,
        bars: BARS_1H_COMMON,
        lines: [
          { price: 2655.5, color: "#f23645", label: "PDH 未碰", dashed: true, startBar: 0 },
          { price: 2625.0, color: "#64748b", label: "PDL 未碰", dashed: true, startBar: 0 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
      {
        id: "4h",
        pill: "STEP 3 · 4H",
        badge: "3 / 4",
        tfTag: "4H 定招",
        headline: "4H：同步碰紅 EMA50 ＋ 煞車 ＝ 新第一招",
        subtitle: "對照原課圖 1：4H 與 1H 雙時框同時碰線共振（勝率最高）",
        mode: "chart",
        minP: 2614,
        maxP: 2656,
        bars: BARS_4H_REV1,
        lines: [],
        focusIdx: 5,
        focusColor: "#34d399",
      },
      {
        id: "5m",
        pill: "STEP 4 · 5M",
        badge: "4 / 4",
        tfTag: "5M 進場",
        headline: "5M：BOS 回調 OB 掛單 → BE → 1:3R",
        subtitle: "先算 SL/TP ≥ 1:3R；+1R 縮損 -0.5R，觸 Pivot 推 BE",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 1, top: 2643.8, bot: 2640.6, label: "未測 OB" },
        rrBox: { startIdx: 8, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 10 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 12 },
          { price: 2648.5, color: "#34d399", label: "5M BOS", dashed: true, startBar: 4 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 8 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R", dashed: true, startBar: 11 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 8 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
    ],
  },
  {
    id: "rev2",
    tabLabel: "🌊 新第二招",
    seriesLabel: "🌊 動能回流・新第二招",
    stages: [
      {
        id: "result",
        pill: "成果 RESULT",
        badge: "成果",
        tfTag: "XAUUSD · 5M · 1:3R",
        headline: "新第二招 1:3R 成果：4H 強勢不回碰，1H 接力起飛",
        subtitle: "4H 懸在 EMA50 順勢側 → 1H 回調 50 接力 → 順大勢拿 1:3R",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 1, top: 2643.8, bot: 2640.6, label: "未測 OB" },
        rrBox: { startIdx: 8, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 12 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 11 },
          { price: 2648.5, color: "#34d399", label: "BOS 2648.5", dashed: true, startBar: 4 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 7 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R 2640.5", dashed: true, startBar: 10 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 7 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
      {
        id: "overview",
        pill: "總覽 OVERVIEW",
        badge: "順序",
        tfTag: "TOP-DOWN 4 步",
        headline: "新第二招看盤順序：1D → 1H → 4H → 5M",
        subtitle: "1H 回調 EMA50，但 4H 太強沒回碰線（停在線上放緩）",
        mode: "overview",
        minP: 0,
        maxP: 100,
        bars: [],
        lines: [],
        overviewSteps: [
          { tf: "1D 日線", role: "定方向", color: "#34d399", desc: "純強動能 K\n前方無卡位" },
          { tf: "1H 小時", role: "等位置", color: "#38bdf8", desc: "慢回調 50\n未碰昨高低" },
          { tf: "4H 定招", role: "新第二招", color: "#fbbf24", desc: "4H 沒碰線\n維持順勢側" },
          { tf: "5M 進場", role: "順勢奔跑", color: "#f87171", desc: "BOS 回調 OB\n順勢拿 ≥1:3R" },
        ],
      },
      {
        id: "1d",
        pill: "STEP 1 · 1D",
        badge: "1 / 4",
        tfTag: "1D 日線",
        headline: "1D：純強動能 K ＋ 前方空間開闊",
        subtitle: "收極端前 1/3，日線多頭動能強 → 順勢做多",
        mode: "chart",
        minP: 2584,
        maxP: 2668,
        bars: BARS_1D_COMMON,
        lines: [{ price: 2662, color: "#fbbf24", label: "月 Pivot（遠）", dashed: true, startBar: 0 }],
        focusIdx: 6,
        focusColor: "#34d399",
      },
      {
        id: "1h",
        pill: "STEP 2 · 1H",
        badge: "2 / 4",
        tfTag: "1H 小時",
        headline: "1H：慢回調紅 EMA50（未碰昨高低）",
        subtitle: "4H 不回碰時，靠 1H 慢回調 EMA50 提供精準接力點",
        mode: "chart",
        minP: 2622,
        maxP: 2658,
        bars: BARS_1H_COMMON,
        lines: [
          { price: 2655.5, color: "#f23645", label: "PDH 未碰", dashed: true, startBar: 0 },
          { price: 2625.0, color: "#64748b", label: "PDL 未碰", dashed: true, startBar: 0 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
      {
        id: "4h",
        pill: "STEP 3 · 4H",
        badge: "3 / 4",
        tfTag: "4H 定招",
        headline: "4H：維持在 EMA50 上方順勢側 ＝ 新第二招",
        subtitle: "對照原課圖 2：4H 僅節奏放慢、未回碰紅 EMA50，順大勢做多",
        mode: "chart",
        minP: 2614,
        maxP: 2660,
        bars: BARS_4H_REV2,
        lines: [],
        focusIdx: 5,
        focusColor: "#fbbf24",
      },
      {
        id: "5m",
        pill: "STEP 4 · 5M",
        badge: "4 / 4",
        tfTag: "5M 進場",
        headline: "5M：BOS 回調 OB 掛單 → BE → 1:3R",
        subtitle: "4H 順勢加持，+1R 縮損 -0.5R → Pivot 推 BE → 1:3R",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 1, top: 2643.8, bot: 2640.6, label: "未測 OB" },
        rrBox: { startIdx: 8, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 10 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 12 },
          { price: 2648.5, color: "#34d399", label: "5M BOS", dashed: true, startBar: 4 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 8 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R", dashed: true, startBar: 11 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 8 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
    ],
  },
  {
    id: "rev3",
    tabLabel: "🌊 新第三招",
    seriesLabel: "🌊 動能回流・新第三招（原第四招）",
    stages: [
      {
        id: "result",
        pill: "成果 RESULT",
        badge: "成果",
        tfTag: "XAUUSD · 5M · 保守鎖 4H 50",
        headline: "新第三招成果：逆 4H 反抽，止盈鎖定 4H EMA50",
        subtitle: "1H 守 EMA50 但 4H 在線下 → 屬反抽單，遇 4H EMA50 保守止盈",
        mode: "chart",
        minP: 2632,
        maxP: 2650,
        bars: BARS_5M_REV3,
        obBox: { startIdx: 1, top: 2637.6, bot: 2634.6, label: "未測 OB" },
        rrBox: { startIdx: 6, entry: 2637.0, sl: 2633.5, tp: 2647.5 },
        lines: [
          { price: 2647.5, color: "#089981", label: "TP 4H EMA50 (2647.5)", startBar: 8 },
          { price: 2643.8, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 9 },
          { price: 2640.8, color: "#34d399", label: "BOS 2640.8", dashed: true, startBar: 3 },
          { price: 2637.0, color: "#e2e8f0", label: "Entry 2637.0", startBar: 5 },
          { price: 2635.2, color: "#fbbf24", label: "-0.5R 2635.2", dashed: true, startBar: 8 },
          { price: 2633.5, color: "#f23645", label: "SL 2633.5 (-1R)", startBar: 5 },
        ],
        focusIdx: 6,
        focusColor: "#38bdf8",
      },
      {
        id: "overview",
        pill: "總覽 OVERVIEW",
        badge: "順序",
        tfTag: "TOP-DOWN 4 步",
        headline: "新第三招看盤順序：1D → 1H → 4H（反側）→ 5M",
        subtitle: "1H 回調 EMA50，但 4H 還在反側 → 保守止盈設在 4H EMA50",
        mode: "overview",
        minP: 0,
        maxP: 100,
        bars: [],
        lines: [],
        overviewSteps: [
          { tf: "1D 日線", role: "定方向", color: "#34d399", desc: "純強動能 K\n前方無卡位" },
          { tf: "1H 小時", role: "等位置", color: "#38bdf8", desc: "慢回調 50\n未碰昨高低" },
          { tf: "4H 定招", role: "新第三招", color: "#fbbf24", desc: "4H 在反側\n上方有 4H 50" },
          { tf: "5M 進場", role: "保守止盈", color: "#f87171", desc: "BOS 回調 OB\n鎖 4H EMA50" },
        ],
      },
      {
        id: "1d",
        pill: "STEP 1 · 1D",
        badge: "1 / 4",
        tfTag: "1D 日線",
        headline: "1D：純強動能 K ＋ 確認有空間回到 4H 50",
        subtitle: "日線先收強動能反轉 K，才允許做 1H 順、4H 偏逆的第三招",
        mode: "chart",
        minP: 2584,
        maxP: 2668,
        bars: BARS_1D_COMMON,
        lines: [{ price: 2662, color: "#fbbf24", label: "月 Pivot（遠）", dashed: true, startBar: 0 }],
        focusIdx: 6,
        focusColor: "#34d399",
      },
      {
        id: "1h",
        pill: "STEP 2 · 1H",
        badge: "2 / 4",
        tfTag: "1H 小時",
        headline: "1H：慢回調守住紅 EMA50（未碰昨高低）",
        subtitle: "對照原課圖 3：1H 必須穩守 EMA50 上方（若 1H 破線即為淘汰舊三招！）",
        mode: "chart",
        minP: 2622,
        maxP: 2658,
        bars: BARS_1H_COMMON,
        lines: [
          { price: 2655.5, color: "#f23645", label: "PDH 未碰", dashed: true, startBar: 0 },
          { price: 2625.0, color: "#64748b", label: "PDL 未碰", dashed: true, startBar: 0 },
        ],
        focusIdx: 8,
        focusColor: "#38bdf8",
      },
      {
        id: "4h",
        pill: "STEP 3 · 4H",
        badge: "3 / 4",
        tfTag: "4H 定招",
        headline: "4H：價格在 EMA50 下方（反側）＝ 新第三招",
        subtitle: "對照原課圖 3：4H 偏逆勢結構，上方 4H EMA50 即為關鍵反壓止盈位",
        mode: "chart",
        minP: 2624,
        maxP: 2656,
        bars: BARS_4H_REV3,
        lines: [{ price: 2647.0, color: "#fbbf24", label: "4H EMA50 止盈目標", dashed: true, startBar: 3 }],
        focusIdx: 4,
        focusColor: "#fbbf24",
      },
      {
        id: "5m",
        pill: "STEP 4 · 5M",
        badge: "4 / 4",
        tfTag: "5M 進場",
        headline: "5M：BOS 回調 OB → BE → 抵 4H EMA50 止盈",
        subtitle: "到 4H EMA50 前須拉得出 ≥ 1:3R（或 1:1.2 保本空間）才做",
        mode: "chart",
        minP: 2632,
        maxP: 2650,
        bars: BARS_5M_REV3,
        obBox: { startIdx: 1, top: 2637.6, bot: 2634.6, label: "未測 OB" },
        rrBox: { startIdx: 6, entry: 2637.0, sl: 2633.5, tp: 2647.5 },
        lines: [
          { price: 2647.5, color: "#089981", label: "TP 4H EMA50", startBar: 8 },
          { price: 2643.8, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 9 },
          { price: 2640.8, color: "#34d399", label: "5M BOS", dashed: true, startBar: 3 },
          { price: 2637.0, color: "#e2e8f0", label: "Entry 2637.0", startBar: 6 },
          { price: 2635.2, color: "#fbbf24", label: "-0.5R", dashed: true, startBar: 8 },
          { price: 2633.5, color: "#f23645", label: "SL 2633.5 (-1R)", startBar: 6 },
        ],
        focusIdx: 6,
        focusColor: "#38bdf8",
      },
    ],
  },
];

function getPlaybook(id: string): ReplayPlaybook {
  return REPLAY_PLAYBOOKS.find((p) => p.id === id) || REPLAY_PLAYBOOKS[0];
}

function loadSavedState(): ReplayState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const pb = getPlaybook(String(p.playbookId || "rev1"));
      const speed: ReplaySpeed = p.speed === 0.5 || p.speed === 2 ? p.speed : 1;
      const activeStage = Number.isInteger(p.activeStage) && p.activeStage >= 0 && p.activeStage < pb.stages.length
        ? p.activeStage
        : 0;
      return {
        playbookId: pb.id,
        speed,
        activeStage,
        isPlaying: false,
        currentBar: pb.stages[activeStage].bars.length,
      };
    }
  } catch {
    /* ignore */
  }
  const pb = REPLAY_PLAYBOOKS[0];
  return { playbookId: pb.id, speed: 1, activeStage: 0, isPlaying: false, currentBar: pb.stages[0].bars.length };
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
  private seriesEl: HTMLElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private tfTagEl: HTMLElement | null = null;
  private headlineEl: HTMLElement | null = null;
  private subtitleEl: HTMLElement | null = null;
  private barCaptionEl: HTMLElement | null = null;
  private playBtnEl: HTMLButtonElement | null = null;
  private pbBtns: Array<{ id: string; el: HTMLButtonElement }> = [];
  private speedBtns: Array<{ val: ReplaySpeed; el: HTMLButtonElement }> = [];
  private stageBtns: Array<{ idx: number; el: HTMLButtonElement }> = [];
  private resizeObs: ResizeObserver | null = null;

  constructor(app: any, initialPlaybookId?: string, initialStage?: number) {
    super(app);
    const saved = loadSavedState();
    const pb = getPlaybook(initialPlaybookId || saved.playbookId);
    const idx = typeof initialStage === "number" && initialStage >= 0 && initialStage < pb.stages.length
      ? initialStage
      : saved.activeStage;
    this.state = {
      ...saved,
      playbookId: pb.id,
      activeStage: idx,
      isPlaying: false,
      currentBar: pb.stages[idx].bars.length,
    };
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass("tos-replay-modal");
    contentEl.empty();

    const wrap = contentEl.createDiv({ cls: "tos-replay-shell" });

    // 1. 頂部緊湊整合列（劇本切換膠囊 ＋ 進度／時框膠囊）
    const topBar = wrap.createDiv({ cls: "tos-replay-hdr-top" });
    const pbBar = topBar.createDiv({ cls: "tos-replay-pb-bar" });
    this.pbBtns = REPLAY_PLAYBOOKS.map((pb) => {
      const b = pbBar.createEl("button", { cls: "tos-replay-chip", text: pb.tabLabel });
      b.onclick = () => this.selectPlaybook(pb.id);
      return { id: pb.id, el: b };
    });
    const rightMeta = topBar.createDiv({ cls: "tos-replay-meta-left" });
    this.badgeEl = rightMeta.createSpan({ cls: "tos-replay-stage-pill" });
    this.tfTagEl = rightMeta.createSpan({ cls: "tos-replay-tf-pill" });

    // 2. 精煉單行標題＋重點副標
    const hdr = wrap.createDiv({ cls: "tos-replay-hdr" });
    this.headlineEl = hdr.createDiv({ cls: "tos-replay-headline" });
    this.subtitleEl = hdr.createDiv({ cls: "tos-replay-sub" });

    // 3. HTML5 Canvas 主舞台（高度自適應視窗，保證一屏免上下捲動）
    const stageWrap = wrap.createDiv({ cls: "tos-replay-canvas-wrap" });
    this.canvasEl = stageWrap.createEl("canvas", { cls: "tos-replay-canvas" });

    // 4. 緊湊底部控制列（整合即時解說條 ＋ 播放／倍速 ＋ 分鏡步驟）
    const ctrl = wrap.createDiv({ cls: "tos-replay-ctrl" });
    this.barCaptionEl = ctrl.createDiv({ cls: "tos-replay-bar-caption" });

    const topCtrl = ctrl.createDiv({ cls: "tos-replay-ctrl-row" });
    const leftActs = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.playBtnEl = leftActs.createEl("button", { cls: "tos-replay-btn is-primary" });
    this.playBtnEl.onclick = () => this.togglePlay();

    const replayBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "↺" });
    replayBtn.title = "重播本段";
    replayBtn.onclick = () => this.restartStage();

    const prevBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "←" });
    prevBtn.title = "上一步";
    prevBtn.onclick = () => this.selectStage(Math.max(0, this.state.activeStage - 1), true);

    const nextBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "→" });
    nextBtn.title = "下一步";
    nextBtn.onclick = () => {
      const pb = getPlaybook(this.state.playbookId);
      this.selectStage(Math.min(pb.stages.length - 1, this.state.activeStage + 1), true);
    };

    const speedGrp = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.speedBtns = ([0.5, 1, 2] as ReplaySpeed[]).map((sp) => {
      const b = speedGrp.createEl("button", { cls: "tos-replay-chip", text: `${sp}x` });
      b.onclick = () => this.setSpeed(sp);
      return { val: sp, el: b };
    });

    const stageRow = ctrl.createDiv({ cls: "tos-replay-stage-row" });
    const initPb = getPlaybook(this.state.playbookId);
    this.stageBtns = initPb.stages.map((st, idx) => {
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
    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
    if (!this.state.isPlaying || stage.mode !== "chart") {
      this.state.isPlaying = false;
      return;
    }
    const intervalMs = Math.round(520 / this.state.speed);
    this.timer = window.setInterval(() => {
      const curPb = getPlaybook(this.state.playbookId);
      const st = curPb.stages[this.state.activeStage];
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

  private selectPlaybook(id: string) {
    const pb = getPlaybook(id);
    const idx = Math.min(this.state.activeStage, pb.stages.length - 1);
    const st = pb.stages[idx];
    this.state.playbookId = pb.id;
    this.state.activeStage = idx;
    this.state.currentBar = st.mode === "chart" ? 1 : 0;
    this.state.isPlaying = st.mode === "chart";
    saveReplayState(this.state);
    if (this.state.isPlaying) this.restartTimer();
    else this.stopTimer();
    this.syncUiAndDraw();
  }

  private togglePlay() {
    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
    if (stage.mode === "overview") {
      this.selectStage(2, true);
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
    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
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
    const pb = getPlaybook(this.state.playbookId);
    const safeIdx = Math.max(0, Math.min(pb.stages.length - 1, idx));
    this.state.activeStage = safeIdx;
    const stage = pb.stages[safeIdx];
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
    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
    if (this.seriesEl) this.seriesEl.textContent = pb.seriesLabel;
    if (this.badgeEl) this.badgeEl.textContent = stage.badge;
    if (this.tfTagEl) this.tfTagEl.textContent = stage.tfTag;
    if (this.headlineEl) this.headlineEl.textContent = stage.headline;
    if (this.subtitleEl) this.subtitleEl.textContent = stage.subtitle;
    if (this.playBtnEl) {
      this.playBtnEl.textContent = stage.mode === "overview"
        ? "▶ 開始演練"
        : this.state.isPlaying ? "⏸ 暫停" : "▶ 播放";
    }
    if (this.barCaptionEl) {
      if (stage.mode === "overview") {
        this.barCaptionEl.textContent = "💡 點擊「▶ 開始演練」或下方 STEP 1～4 逐步觀看各時框 K 線變化";
      } else {
        const barCount = Math.max(1, Math.min(stage.bars.length, this.state.currentBar));
        const lastBar = stage.bars[barCount - 1];
        this.barCaptionEl.textContent = `K #${barCount}/${stage.bars.length}｜${lastBar.highlight || ""}`;
      }
    }
    for (const b of this.pbBtns) b.el.classList.toggle("is-active", b.id === pb.id);
    for (const b of this.speedBtns) b.el.classList.toggle("is-active", b.val === this.state.speed);
    for (const b of this.stageBtns) {
      b.el.textContent = pb.stages[b.idx]?.pill || b.el.textContent;
      b.el.classList.toggle("is-active", b.idx === this.state.activeStage);
    }
    this.drawCanvas();
  }

  private drawCanvas() {
    const canvas = this.canvasEl;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const w = Math.max(300, parent ? parent.clientWidth : 740);
    const maxByVh = Math.max(200, Math.round((window.innerHeight || 800) * 0.40));
    const h = Math.max(200, Math.min(315, maxByVh, Math.round(w * 0.44)));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
    ctx.fillStyle = "#0e131b";
    ctx.fillRect(0, 0, w, h);

    if (stage.mode === "overview") {
      this.drawOverview(ctx, w, h, stage);
    } else {
      this.drawChartStage(ctx, w, h, stage);
    }
  }

  private drawOverview(ctx: CanvasRenderingContext2D, w: number, h: number, stage: ReplayStage) {
    const steps = stage.overviewSteps || [];
    const cols = w < 560 ? 2 : 4;
    const rows = w < 560 ? 2 : 1;
    const padX = 20;
    const padY = 22;
    const gap = 12;
    const cardW = (w - padX * 2 - gap * (cols - 1)) / cols;
    const cardH = (h - padY * 2 - gap * (rows - 1)) / rows;

    steps.forEach((st, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = padX + col * (cardW + gap);
      const y = padY + row * (cardH + gap);

      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = st.color;
      ctx.font = "800 17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(st.tf, x + cardW / 2, y + 16);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 13.5px sans-serif";
      ctx.fillText(st.role, x + cardW / 2, y + 42);

      const midX = x + cardW / 2;
      const baseY = y + cardH * 0.56;
      ctx.strokeStyle = st.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX, baseY - 20);
      ctx.lineTo(midX, baseY + 22);
      ctx.stroke();
      ctx.fillStyle = st.color;
      ctx.fillRect(midX - 7, baseY - 11, 14, 18);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px sans-serif";
      st.desc.split("\n").forEach((ln, li) => {
        ctx.fillText(ln, x + cardW / 2, y + cardH - 42 + li * 16);
      });
    });
  }

  private drawChartStage(ctx: CanvasRenderingContext2D, w: number, h: number, stage: ReplayStage) {
    const bars = stage.bars;
    const barCount = Math.max(1, Math.min(bars.length, this.state.currentBar));

    const padL = 16;
    const padR = w < 520 ? 104 : 132;
    const padT = 20;
    const padB = 18;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const axisX = w - padR;

    const yOf = (p: number) => padT + ((stage.maxP - p) / (stage.maxP - stage.minP)) * plotH;
    const stepX = plotW / bars.length;
    const xOf = (idx: number) => padL + (idx + 0.5) * stepX;

    const activeLines = stage.lines.filter((ln) => barCount > (ln.startBar ?? 0));
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const p = stage.minP + ((stage.maxP - stage.minP) * i) / ticks;
      const y = yOf(p);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(axisX, y);
      ctx.stroke();
      ctx.setLineDash([]);

      const nearCustom = activeLines.some((ln) => Math.abs(yOf(ln.price) - y) < 16);
      if (!nearCustom) {
        ctx.fillStyle = "#475569";
        ctx.font = "10.5px var(--font-monospace, monospace)";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(p.toFixed(1), axisX + 8, y);
      }
    }

    if (stage.rrBox && barCount >= stage.rrBox.startIdx + 1) {
      const rb = stage.rrBox;
      const rx = xOf(rb.startIdx);
      const rw = axisX - rx;
      const yEntry = yOf(rb.entry);
      const yTp = yOf(rb.tp);
      const ySl = yOf(rb.sl);

      ctx.fillStyle = "rgba(8, 153, 129, 0.12)";
      ctx.fillRect(rx, yTp, rw, yEntry - yTp);
      ctx.fillStyle = "rgba(242, 54, 69, 0.12)";
      ctx.fillRect(rx, yEntry, rw, ySl - yEntry);

      ctx.font = "bold 11.5px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(52, 211, 153, 0.78)";
      ctx.fillText("報酬（大）", axisX - 8, yTp + 14);
      ctx.fillStyle = "rgba(248, 113, 113, 0.78)";
      ctx.fillText("風險（小）", axisX - 8, (yEntry + ySl) / 2);
    }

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
      ctx.textBaseline = "bottom";
      ctx.fillText(ob.label, obX + 2, obTop - 4);
    }

    const labelItems = activeLines
      .map((ln) => ({ ...ln, rawY: yOf(ln.price), drawY: yOf(ln.price) }))
      .sort((a, b) => a.rawY - b.rawY);

    const minGap = 15;
    for (let i = 1; i < labelItems.length; i++) {
      if (labelItems[i].drawY - labelItems[i - 1].drawY < minGap) {
        labelItems[i].drawY = labelItems[i - 1].drawY + minGap;
      }
    }
    const maxY = h - padB;
    if (labelItems.length && labelItems[labelItems.length - 1].drawY > maxY) {
      labelItems[labelItems.length - 1].drawY = maxY;
      for (let i = labelItems.length - 2; i >= 0; i--) {
        if (labelItems[i + 1].drawY - labelItems[i].drawY < minGap) {
          labelItems[i].drawY = labelItems[i + 1].drawY - minGap;
        }
      }
    }

    for (const ln of labelItems) {
      const sx = xOf(ln.startBar ?? 0);
      ctx.strokeStyle = ln.color;
      ctx.lineWidth = 1.5;
      if (ln.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, ln.rawY);
      ctx.lineTo(axisX, ln.rawY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = ln.color;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(ln.label, axisX + 8, ln.drawY);
    }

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

      const firstEma = bars[0].ema;
      if (typeof firstEma === "number") {
        ctx.fillStyle = "#f23645";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("紅 EMA50", padL, Math.min(h - padB - 14, yOf(firstEma) + 8));
      }
    }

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
      ctx.fillStyle = col;
      ctx.fillRect(cx - candleW / 2, topY, candleW, Math.max(2, botY - topY));
    }

    if (typeof stage.focusIdx === "number" && barCount >= stage.focusIdx + 1) {
      const b = bars[stage.focusIdx];
      const cx = xOf(stage.focusIdx);
      const cy = yOf((b.h + b.l) / 2);
      ctx.strokeStyle = stage.focusColor || "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(13, candleW * 0.95), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

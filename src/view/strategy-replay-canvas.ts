import { Modal, Notice, TFile } from "obsidian";

const CUSTOM_REPLAY_HTML_PATH = "System/strategy-replay.html";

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

const STORAGE_KEY = "tos-replay-canvas-v4";

// 輔助：從基準價格序列平滑計算 EMA（讓紅 EMA50 更貼近真實看盤曲線）
function buildBars(
  raw: Array<[number, number, number, number, string?]>,
  emaSeed: number,
  emaAlpha: number
): CandleBar[] {
  let ema = emaSeed;
  return raw.map(([o, h, l, c, highlight]) => {
    ema = ema + emaAlpha * (c - ema);
    return { o, h, l, c, ema: Number(ema.toFixed(2)), highlight };
  });
}

// ============================================================================
// 接近真實看盤密度的 K 線劇本（每段 28~34 根 K 線）
// ============================================================================

// 1D 日線（28 根）：前段築底震盪 → 突破盤整 → 收盤純強動能 K（收極端前 1/3）
const BARS_1D_COMMON = buildBars(
  [
    [2572, 2576, 2568, 2570, "前波空頭收尾"],
    [2570, 2574, 2566, 2569, "低檔測試支撐"],
    [2569, 2575, 2567, 2573, "買盤承接止跌"],
    [2573, 2578, 2571, 2576, "站回區間中軸"],
    [2576, 2581, 2574, 2575, "小幅回測換手"],
    [2575, 2583, 2574, 2581, "低點墊高"],
    [2581, 2585, 2578, 2580, "均線附近蓄力"],
    [2580, 2588, 2579, 2586, "逐步轉強"],
    [2586, 2590, 2582, 2584, "回踩確認"],
    [2584, 2593, 2583, 2591, "站上紅 EMA50"],
    [2591, 2595, 2588, 2590, "高檔整理"],
    [2590, 2597, 2589, 2596, "結構轉多"],
    [2596, 2602, 2594, 2599, "緩步推升"],
    [2599, 2604, 2595, 2597, "小陰洗盤"],
    [2597, 2606, 2596, 2604, "多頭承接"],
    [2604, 2609, 2601, 2607, "逼近前高"],
    [2607, 2611, 2603, 2605, "壓縮蓄勢"],
    [2605, 2614, 2604, 2612, "突破前小高"],
    [2612, 2616, 2609, 2611, "回測不破"],
    [2611, 2619, 2610, 2617, "動能開始放大"],
    [2617, 2621, 2614, 2616, "最後一次換手"],
    [2616, 2625, 2615, 2623, "多頭加速"],
    [2623, 2627, 2620, 2622, "短暫停頓"],
    [2622, 2630, 2621, 2628, "準備放量"],
    [2628, 2644, 2627, 2642, "純強動能 K（收極端前 1/3）"],
    [2642, 2648, 2639, 2646, "今日順勢延續・上方空間乾淨"],
    [2646, 2651, 2643, 2649, "遠離卡位區・定調只做多"],
    [2649, 2655, 2647, 2653, "日線多頭空間開闊"],
  ],
  2572,
  0.14
);

// 1H 小時（30 根）：前段在 EMA50 上推進 → 強動能衝出（未碰 PDH）→ 低動能階梯慢回調紅 EMA50 → 長下影煞車
const BARS_1H_COMMON = buildBars(
  [
    [2624.0, 2626.5, 2622.5, 2625.0, "亞盤區間整理"],
    [2625.0, 2627.0, 2623.8, 2624.5, "守穩 1H EMA50"],
    [2624.5, 2628.0, 2624.0, 2627.2, "買盤試探拉升"],
    [2627.2, 2628.5, 2625.5, 2626.4, "回測支撐"],
    [2626.4, 2630.2, 2626.0, 2629.6, "突破亞盤小高"],
    [2629.6, 2631.0, 2628.4, 2629.0, "小幅換手"],
    [2629.0, 2633.5, 2628.8, 2632.8, "動能逐漸展開"],
    [2632.8, 2638.0, 2632.2, 2637.4, "1H 強動能釋放開始"],
    [2637.4, 2644.5, 2637.0, 2643.8, "連續大陽推進"],
    [2643.8, 2651.5, 2643.2, 2650.6, "強動能衝高（未碰昨日高位 PDH）"],
    [2650.6, 2652.2, 2649.0, 2649.8, "高檔動能放緩"],
    [2649.8, 2650.4, 2648.2, 2648.8, "進入低動能慢回調"],
    [2648.8, 2649.4, 2647.2, 2647.8, "小實體階梯緩降"],
    [2647.8, 2648.3, 2646.3, 2646.9, "無急殺・健康回調"],
    [2646.9, 2647.5, 2645.4, 2646.0, "持續慢步修正"],
    [2646.0, 2646.6, 2644.5, 2645.1, "斜率平緩靠近 EMA50"],
    [2645.1, 2645.7, 2643.8, 2644.3, "未碰昨日高低位"],
    [2644.3, 2644.8, 2643.0, 2643.6, "逼近紅 EMA50"],
    [2643.6, 2644.2, 2642.2, 2642.8, "進入 EMA50 共振區"],
    [2642.8, 2643.4, 2641.2, 2642.1, "測紅 EMA50 出現承接"],
    [2642.1, 2642.9, 2639.6, 2641.9, "長下影線拒絕下跌（煞車力竭）"],
    [2641.9, 2644.8, 2641.5, 2644.2, "1H 轉強收陽確認"],
    [2644.2, 2647.5, 2643.8, 2646.9, "脫離均線發動"],
    [2646.9, 2650.2, 2646.4, 2649.6, "多頭動能接續"],
    [2649.6, 2652.8, 2649.0, 2652.0, "突破回調高點"],
    [2652.0, 2654.6, 2651.4, 2654.0, "順勢延續上攻"],
    [2654.0, 2656.5, 2653.5, 2655.8, "動能穩健推進"],
    [2655.8, 2657.8, 2655.0, 2657.1, "維持多頭節奏"],
  ],
  2623.0,
  0.14
);

// 新第一招 4H（28 根）：4H 也同步回調碰觸紅 EMA50 ＋ 1~2 根長下影煞車
const BARS_4H_REV1 = buildBars(
  [
    [2610, 2614, 2608, 2612, "4H 盤整區"],
    [2612, 2616, 2610, 2615, "站穩紅 EMA50 上方"],
    [2615, 2618, 2613, 2614, "小回測"],
    [2614, 2620, 2613, 2619, "多頭波段發動"],
    [2619, 2623, 2617, 2621, "墊高結構"],
    [2621, 2628, 2620, 2627, "4H 推進加速"],
    [2627, 2635, 2626, 2634, "強動能上攻"],
    [2634, 2644, 2633, 2643, "4H 強勢波段"],
    [2643, 2651, 2642, 2649, "波段高點形成"],
    [2649, 2652, 2646, 2647, "開始 4H 級別回調"],
    [2647, 2648, 2643, 2644, "回調第一段"],
    [2644, 2646, 2641, 2642, "逐步靠近 4H EMA50"],
    [2642, 2644, 2639, 2640, "接近均線共振位"],
    [2640, 2642, 2637, 2638.5, "觸碰 4H 紅 EMA50"],
    [2638.5, 2640.5, 2634.5, 2638.8, "第 1 根長下影線煞車！"],
    [2638.8, 2641.2, 2635.2, 2640.4, "第 2 根長下影＋碰紅 EMA50 ＝ 新第一招"],
    [2640.4, 2645.5, 2639.8, 2644.8, "雙時框共振反轉起漲"],
    [2644.8, 2649.2, 2644.0, 2648.5, "突破回調壓制"],
    [2648.5, 2653.0, 2647.8, 2652.0, "順勢創新高"],
    [2652.0, 2656.5, 2651.2, 2655.6, "多頭趨勢延續"],
    [2655.6, 2659.8, 2654.8, 2658.9, "達目標延伸段"],
    [2658.9, 2662.5, 2658.0, 2661.4, "趨勢完整展開"],
  ],
  2612,
  0.14
);

// 新第二招 4H（22 根）：4H 維持在紅 EMA50 上方順勢側（未碰線，僅高檔放緩）
const BARS_4H_REV2 = buildBars(
  [
    [2608, 2612, 2606, 2611, "4H 打底"],
    [2611, 2616, 2610, 2615, "脫離 EMA50"],
    [2615, 2622, 2614, 2621, "多頭推進"],
    [2621, 2628, 2620, 2627, "均線順向上彎"],
    [2627, 2635, 2626, 2634, "強勢遠離均線"],
    [2634, 2643, 2633, 2642, "連續大陽衝出"],
    [2642, 2651, 2641, 2650, "4H 強勢波段高點"],
    [2650, 2653, 2647, 2648.5, "高檔放緩・未回碰線"],
    [2648.5, 2650.5, 2646.0, 2647.5, "停在 4H EMA50 上方順勢側"],
    [2647.5, 2649.8, 2645.2, 2646.8, "窄幅休息（離紅線還很遠）"],
    [2646.8, 2649.0, 2645.0, 2648.2, "收長下影煞車 ＝ 新第二招"],
    [2648.2, 2653.5, 2647.5, 2652.8, "順大勢接力起飛"],
    [2652.8, 2658.0, 2652.0, 2657.2, "多頭加速突破"],
    [2657.2, 2662.0, 2656.4, 2661.0, "強勢延伸段"],
    [2661.0, 2665.5, 2660.0, 2664.6, "順勢拿大 R 目標"],
  ],
  2608,
  0.12
);

// 新第三招 4H（22 根）：4H 價格在紅 EMA50 下方（反側偏逆勢），目標鎖 4H EMA50
const BARS_4H_REV3 = buildBars(
  [
    [2658, 2660, 2652, 2653, "4H 前段下跌"],
    [2653, 2655, 2646, 2647, "跌破均線下方"],
    [2647, 2649, 2640, 2641, "空頭延續"],
    [2641, 2643, 2635, 2636, "處於 4H EMA50 反側"],
    [2636, 2638, 2630, 2631, "慣性下探"],
    [2631, 2634, 2627, 2629, "低檔放緩"],
    [2629, 2632, 2625.5, 2630.5, "出現長下影買盤承接"],
    [2630.5, 2634.5, 2628.0, 2633.8, "1H 翻多回調・4H 仍在線下 ＝ 新第三招"],
    [2633.8, 2638.2, 2632.5, 2637.5, "展開逆 4H 反抽段"],
    [2637.5, 2642.0, 2636.8, 2641.2, "朝 4H 紅 EMA50 靠近"],
    [2641.2, 2645.2, 2640.4, 2644.5, "逼近 4H EMA50 反壓位"],
    [2644.5, 2646.8, 2643.8, 2646.0, "觸達 4H EMA50 保守止盈目標！"],
    [2646.0, 2647.2, 2642.5, 2643.2, "遇 4H EMA50 受阻（慶幸保守止盈）"],
  ],
  2656,
  0.14
);

// 5M 進場到 1:3R 完整實戰圖（30 根，對齊圖二密度）
const BARS_5M_TREND = buildBars(
  [
    [2641.6, 2642.3, 2640.8, 2641.1, "5M 盤整蓄力"],
    [2641.1, 2642.0, 2640.6, 2641.6, "震盪洗盤"],
    [2641.6, 2642.1, 2640.5, 2640.9, "測試區間底"],
    [2640.9, 2641.7, 2640.3, 2641.4, "低波動壓縮"],
    [2641.4, 2641.8, 2640.1, 2640.6, "最後一根陰線（留下未測 OB）"],
    [2640.6, 2643.4, 2640.4, 2643.1, "強動能長陽離場"],
    [2643.1, 2645.8, 2642.9, 2645.4, "連續推進離開 OB"],
    [2645.4, 2647.9, 2645.1, 2647.4, "逼近前高結構"],
    [2647.4, 2649.4, 2647.0, 2648.9, "BOS 強勢突破結構！"],
    [2648.9, 2649.5, 2647.8, 2648.2, "高點確立・開始回調"],
    [2648.2, 2648.6, 2646.9, 2647.2, "慢速階梯回調"],
    [2647.2, 2647.5, 2645.8, 2646.1, "低動能修正"],
    [2646.1, 2646.4, 2644.9, 2645.2, "逼近未測 OB"],
    [2645.2, 2645.6, 2643.9, 2644.3, "進入 OB 上緣"],
    [2644.3, 2644.7, 2642.8, 2643.5, "測 OB 中軸"],
    [2643.5, 2644.0, 2642.0, 2643.0, "回調 OB＋紅 EMA50 掛單成交！"],
    [2643.0, 2645.2, 2642.7, 2644.9, "多頭反轉確認拉升"],
    [2644.9, 2646.8, 2644.5, 2646.4, "脫離進場成本區"],
    [2646.4, 2648.4, 2646.0, 2648.0, "浮盈達 +1R → 止損縮半至 -0.5R"],
    [2648.0, 2650.2, 2647.6, 2649.8, "接近首個 Pivot 樞軸"],
    [2649.8, 2651.5, 2649.4, 2651.0, "觸 Pivot → 止損推至 BE 保本"],
    [2651.0, 2652.8, 2650.6, 2652.2, "零風險沿 EMA50 持倉"],
    [2652.2, 2654.0, 2651.8, 2653.5, "突破 BOS 高點 (+2.1R)"],
    [2653.5, 2654.5, 2652.8, 2653.2, "小幅換手不破前低"],
    [2653.2, 2655.6, 2653.0, 2655.1, "再次加速推升 (+2.4R)"],
    [2655.1, 2657.2, 2654.8, 2656.8, "逼近 1:3R 目標"],
    [2656.8, 2658.4, 2656.2, 2658.0, "精準觸達 1:3R TP 全平收割！"],
    [2658.0, 2659.1, 2657.2, 2658.5, "止盈落袋・完美閉環"],
  ],
  2640.5,
  0.14
);

// 新三招 5M（24 根）：止盈鎖定 4H EMA50（2647.5）
const BARS_5M_REV3 = buildBars(
  [
    [2635.8, 2636.4, 2635.0, 2635.4, "5M 底部盤整"],
    [2635.4, 2636.0, 2634.8, 2635.2, "低點測試"],
    [2635.2, 2635.7, 2634.3, 2634.6, "最後一根陰線（留下未測 OB）"],
    [2634.6, 2637.4, 2634.4, 2637.1, "強動能脫離 OB"],
    [2637.1, 2639.6, 2636.9, 2639.2, "動能推升"],
    [2639.2, 2641.2, 2638.9, 2640.8, "BOS 破前高結構！"],
    [2640.8, 2641.3, 2639.6, 2640.0, "慢速回調開始"],
    [2640.0, 2640.3, 2638.6, 2639.0, "低動能階梯修正"],
    [2639.0, 2639.4, 2637.7, 2638.1, "逼近未測 OB"],
    [2638.1, 2638.5, 2636.4, 2637.0, "回調 OB＋紅 EMA50 掛單成交！"],
    [2637.0, 2639.2, 2636.8, 2638.8, "反轉向上確認"],
    [2638.8, 2640.9, 2638.5, 2640.5, "達 +1R → 止損縮半 -0.5R"],
    [2640.5, 2642.8, 2640.2, 2642.4, "推升接近 Pivot"],
    [2642.4, 2644.4, 2642.0, 2643.8, "觸 Pivot → 推 BE 保本"],
    [2643.8, 2645.8, 2643.4, 2645.3, "朝 4H EMA50 目標推進"],
    [2645.3, 2647.2, 2644.9, 2646.8, "逼近 4H EMA50 反壓"],
    [2646.8, 2648.1, 2646.3, 2647.5, "抵 4H EMA50 保守止盈全平！"],
    [2647.5, 2648.0, 2646.2, 2646.6, "反壓出現・安全離場"],
  ],
  2635.0,
  0.15
);

export const REPLAY_PLAYBOOKS: ReplayPlaybook[] = [
  {
    id: "rev1",
    tabLabel: "🌊 新第一招",
    seriesLabel: "🌊 動能回流・新第一招",
    stages: [
      {
        id: "result",
        pill: "成果",
        badge: "成果",
        tfTag: "XAUUSD · 5M · 1:3R",
        headline: "新第一招 1:3R：雙時框共振，勝率最高",
        subtitle: "1H＋4H 同碰紅 EMA50 → 5M OB 進場 → -0.5R → BE → 1:3R",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 4, top: 2643.8, bot: 2640.2, label: "未測 OB" },
        rrBox: { startIdx: 15, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 19 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 20 },
          { price: 2648.8, color: "#34d399", label: "BOS 2648.8", dashed: true, startBar: 8 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 15 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R 2640.5", dashed: true, startBar: 18 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 15 },
        ],
        focusIdx: 15,
        focusColor: "#38bdf8",
      },
      {
        id: "overview",
        pill: "總覽",
        badge: "順序",
        tfTag: "1D→1H→4H→5M",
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
        pill: "1D 定勢",
        badge: "1 / 4",
        tfTag: "1D 日線",
        headline: "1D：純強動能 K ＋ 前方空間開闊",
        subtitle: "收極端前 1/3（無釘形／吞噬），上方離月 Pivot 遠 → 只做多",
        mode: "chart",
        minP: 2562,
        maxP: 2672,
        bars: BARS_1D_COMMON,
        lines: [{ price: 2666, color: "#fbbf24", label: "月 Pivot（遠）", dashed: true, startBar: 0 }],
        focusIdx: 24,
        focusColor: "#34d399",
      },
      {
        id: "1h",
        pill: "1H 回調",
        badge: "2 / 4",
        tfTag: "1H 小時",
        headline: "1H：慢回調紅 EMA50（未碰昨高低）",
        subtitle: "強動能後低動能回調碰紅 EMA50，全程留在 PDH/PDL 內",
        mode: "chart",
        minP: 2618,
        maxP: 2662,
        bars: BARS_1H_COMMON,
        lines: [
          { price: 2659.5, color: "#f23645", label: "PDH 未碰", dashed: true, startBar: 0 },
          { price: 2621.0, color: "#64748b", label: "PDL 未碰", dashed: true, startBar: 0 },
        ],
        focusIdx: 20,
        focusColor: "#38bdf8",
      },
      {
        id: "4h",
        pill: "4H 定招",
        badge: "3 / 4",
        tfTag: "4H 定招",
        headline: "4H：同步碰紅 EMA50 ＋ 煞車 ＝ 新第一招",
        subtitle: "雙時框同時碰線共振（勝率最高）＋ 長下影線確認",
        mode: "chart",
        minP: 2604,
        maxP: 2666,
        bars: BARS_4H_REV1,
        lines: [],
        focusIdx: 15,
        focusColor: "#34d399",
      },
      {
        id: "5m",
        pill: "5M 進場",
        badge: "4 / 4",
        tfTag: "5M 進場",
        headline: "5M：BOS 回調 OB 掛單 → BE → 1:3R",
        subtitle: "先算 SL/TP ≥ 1:3R；+1R 縮損 -0.5R，觸 Pivot 推 BE",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 4, top: 2643.8, bot: 2640.2, label: "未測 OB" },
        rrBox: { startIdx: 15, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 19 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 20 },
          { price: 2648.8, color: "#34d399", label: "5M BOS", dashed: true, startBar: 8 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 15 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R", dashed: true, startBar: 18 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 15 },
        ],
        focusIdx: 15,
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
        pill: "成果",
        badge: "成果",
        tfTag: "XAUUSD · 5M · 1:3R",
        headline: "新第二招 1:3R：4H 強勢不回碰，1H 接力",
        subtitle: "4H 懸在 EMA50 順勢側 → 1H 回調 50 接力 → 順大勢拿 1:3R",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 4, top: 2643.8, bot: 2640.2, label: "未測 OB" },
        rrBox: { startIdx: 15, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 19 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 20 },
          { price: 2648.8, color: "#34d399", label: "BOS 2648.8", dashed: true, startBar: 8 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 15 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R 2640.5", dashed: true, startBar: 18 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 15 },
        ],
        focusIdx: 15,
        focusColor: "#38bdf8",
      },
      {
        id: "overview",
        pill: "總覽",
        badge: "順序",
        tfTag: "1D→1H→4H→5M",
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
        pill: "1D 定勢",
        badge: "1 / 4",
        tfTag: "1D 日線",
        headline: "1D：純強動能 K ＋ 前方空間開闊",
        subtitle: "收極端前 1/3，日線多頭動能強 → 順勢做多",
        mode: "chart",
        minP: 2562,
        maxP: 2672,
        bars: BARS_1D_COMMON,
        lines: [{ price: 2666, color: "#fbbf24", label: "月 Pivot（遠）", dashed: true, startBar: 0 }],
        focusIdx: 24,
        focusColor: "#34d399",
      },
      {
        id: "1h",
        pill: "1H 回調",
        badge: "2 / 4",
        tfTag: "1H 小時",
        headline: "1H：慢回調紅 EMA50（未碰昨高低）",
        subtitle: "4H 不回碰時，靠 1H 慢回調 EMA50 提供精準接力點",
        mode: "chart",
        minP: 2618,
        maxP: 2662,
        bars: BARS_1H_COMMON,
        lines: [
          { price: 2659.5, color: "#f23645", label: "PDH 未碰", dashed: true, startBar: 0 },
          { price: 2621.0, color: "#64748b", label: "PDL 未碰", dashed: true, startBar: 0 },
        ],
        focusIdx: 20,
        focusColor: "#38bdf8",
      },
      {
        id: "4h",
        pill: "4H 定招",
        badge: "3 / 4",
        tfTag: "4H 定招",
        headline: "4H：維持在 EMA50 上方順勢側 ＝ 新第二招",
        subtitle: "4H 僅節奏放慢、未回碰紅線，順大勢續攻",
        mode: "chart",
        minP: 2604,
        maxP: 2669,
        bars: BARS_4H_REV2,
        lines: [],
        focusIdx: 10,
        focusColor: "#fbbf24",
      },
      {
        id: "5m",
        pill: "5M 進場",
        badge: "4 / 4",
        tfTag: "5M 進場",
        headline: "5M：BOS 回調 OB 掛單 → BE → 1:3R",
        subtitle: "4H 順勢加持，+1R 縮損 -0.5R → Pivot 推 BE → 1:3R",
        mode: "chart",
        minP: 2636,
        maxP: 2661,
        bars: BARS_5M_TREND,
        obBox: { startIdx: 4, top: 2643.8, bot: 2640.2, label: "未測 OB" },
        rrBox: { startIdx: 15, entry: 2643.0, sl: 2638.0, tp: 2658.0 },
        lines: [
          { price: 2658.0, color: "#089981", label: "TP 2658.0 (+3R)", startBar: 19 },
          { price: 2650.5, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 20 },
          { price: 2648.8, color: "#34d399", label: "5M BOS", dashed: true, startBar: 8 },
          { price: 2643.0, color: "#e2e8f0", label: "Entry 2643.0", startBar: 15 },
          { price: 2640.5, color: "#fbbf24", label: "-0.5R", dashed: true, startBar: 18 },
          { price: 2638.0, color: "#f23645", label: "SL 2638.0 (-1R)", startBar: 15 },
        ],
        focusIdx: 15,
        focusColor: "#38bdf8",
      },
    ],
  },
  {
    id: "rev3",
    tabLabel: "🌊 新第三招",
    seriesLabel: "🌊 動能回流・新第三招",
    stages: [
      {
        id: "result",
        pill: "成果",
        badge: "成果",
        tfTag: "XAUUSD · 5M · 鎖 4H 50",
        headline: "新第三招：逆 4H 反抽，止盈鎖 4H EMA50",
        subtitle: "1H 守 EMA50 但 4H 在線下 → 屬反抽單，遇 4H EMA50 保守止盈",
        mode: "chart",
        minP: 2632,
        maxP: 2650,
        bars: BARS_5M_REV3,
        obBox: { startIdx: 2, top: 2637.6, bot: 2634.3, label: "未測 OB" },
        rrBox: { startIdx: 9, entry: 2637.0, sl: 2633.5, tp: 2647.5 },
        lines: [
          { price: 2647.5, color: "#089981", label: "TP 4H EMA50", startBar: 12 },
          { price: 2643.8, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 13 },
          { price: 2640.8, color: "#34d399", label: "BOS 2640.8", dashed: true, startBar: 5 },
          { price: 2637.0, color: "#e2e8f0", label: "Entry 2637.0", startBar: 9 },
          { price: 2635.2, color: "#fbbf24", label: "-0.5R 2635.2", dashed: true, startBar: 11 },
          { price: 2633.5, color: "#f23645", label: "SL 2633.5 (-1R)", startBar: 9 },
        ],
        focusIdx: 9,
        focusColor: "#38bdf8",
      },
      {
        id: "overview",
        pill: "總覽",
        badge: "順序",
        tfTag: "1D→1H→4H→5M",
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
        pill: "1D 定勢",
        badge: "1 / 4",
        tfTag: "1D 日線",
        headline: "1D：純強動能 K ＋ 確認有空間回到 4H 50",
        subtitle: "日線先收強動能反轉 K，才允許做 1H 順、4H 偏逆的第三招",
        mode: "chart",
        minP: 2562,
        maxP: 2672,
        bars: BARS_1D_COMMON,
        lines: [{ price: 2666, color: "#fbbf24", label: "月 Pivot（遠）", dashed: true, startBar: 0 }],
        focusIdx: 24,
        focusColor: "#34d399",
      },
      {
        id: "1h",
        pill: "1H 回調",
        badge: "2 / 4",
        tfTag: "1H 小時",
        headline: "1H：慢回調守住紅 EMA50（未碰昨高低）",
        subtitle: "1H 必須守在 EMA50 上方（若 1H 破線＝淘汰舊三招！）",
        mode: "chart",
        minP: 2618,
        maxP: 2662,
        bars: BARS_1H_COMMON,
        lines: [
          { price: 2659.5, color: "#f23645", label: "PDH 未碰", dashed: true, startBar: 0 },
          { price: 2621.0, color: "#64748b", label: "PDL 未碰", dashed: true, startBar: 0 },
        ],
        focusIdx: 20,
        focusColor: "#38bdf8",
      },
      {
        id: "4h",
        pill: "4H 定招",
        badge: "3 / 4",
        tfTag: "4H 定招",
        headline: "4H：價格在 EMA50 下方（反側）＝ 新第三招",
        subtitle: "4H 偏逆勢結構，上方 4H EMA50 即為關鍵止盈位",
        mode: "chart",
        minP: 2622,
        maxP: 2662,
        bars: BARS_4H_REV3,
        lines: [{ price: 2647.0, color: "#fbbf24", label: "4H EMA50 止盈", dashed: true, startBar: 6 }],
        focusIdx: 7,
        focusColor: "#fbbf24",
      },
      {
        id: "5m",
        pill: "5M 進場",
        badge: "4 / 4",
        tfTag: "5M 進場",
        headline: "5M：BOS 回調 OB → BE → 抵 4H EMA50 止盈",
        subtitle: "到 4H EMA50 前須拉得出 ≥ 1:3R（或 1:1.2 保本空間）才做",
        mode: "chart",
        minP: 2632,
        maxP: 2650,
        bars: BARS_5M_REV3,
        obBox: { startIdx: 2, top: 2637.6, bot: 2634.3, label: "未測 OB" },
        rrBox: { startIdx: 9, entry: 2637.0, sl: 2633.5, tp: 2647.5 },
        lines: [
          { price: 2647.5, color: "#089981", label: "TP 4H EMA50", startBar: 12 },
          { price: 2643.8, color: "#38bdf8", label: "Pivot → BE", dashed: true, startBar: 13 },
          { price: 2640.8, color: "#34d399", label: "5M BOS", dashed: true, startBar: 5 },
          { price: 2637.0, color: "#e2e8f0", label: "Entry 2637.0", startBar: 9 },
          { price: 2635.2, color: "#fbbf24", label: "-0.5R", dashed: true, startBar: 11 },
          { price: 2633.5, color: "#f23645", label: "SL 2633.5 (-1R)", startBar: 9 },
        ],
        focusIdx: 9,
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
  private hoverIdx: number | null = null;
  private canvasGeo: { padL: number; stepX: number; barCount: number; axisX: number } | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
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
  private forceBuiltin = false;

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

  async onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass("tos-replay-modal");
    contentEl.empty();

    let hasCustom = false;
    try {
      const f = this.app.vault.getAbstractFileByPath(CUSTOM_REPLAY_HTML_PATH);
      hasCustom = f instanceof TFile || await this.app.vault.adapter.exists(CUSTOM_REPLAY_HTML_PATH);
    } catch {
      hasCustom = false;
    }

    if (!this.forceBuiltin && hasCustom) {
      await this.renderCustomHtmlView();
      return;
    }

    this.renderBuiltinCanvasView(hasCustom);
  }

  private async renderCustomHtmlView() {
    const { contentEl } = this;
    const wrap = contentEl.createDiv({ cls: "tos-replay-shell" });
    const bar = wrap.createDiv({ cls: "tos-replay-custom-bar" });
    bar.createSpan({
      cls: "tos-replay-custom-badge",
      text: `📄 已載入自訂單檔：${CUSTOM_REPLAY_HTML_PATH}`,
    });
    const acts = bar.createDiv({ cls: "tos-replay-btn-grp" });
    const reloadBtn = acts.createEl("button", { cls: "tos-replay-chip is-active", text: "🔄 重新讀取" });
    reloadBtn.onclick = async () => {
      await this.onOpen();
      new Notice("已重新載入自訂動態演練 HTML");
    };
    const builtinBtn = acts.createEl("button", { cls: "tos-replay-chip", text: "切換內建版" });
    builtinBtn.onclick = () => {
      this.forceBuiltin = true;
      void this.onOpen();
    };

    const f = this.app.vault.getAbstractFileByPath(CUSTOM_REPLAY_HTML_PATH);
    const html = f instanceof TFile
      ? await this.app.vault.read(f)
      : await this.app.vault.adapter.read(CUSTOM_REPLAY_HTML_PATH);
    const frame = wrap.createEl("iframe", { cls: "tos-replay-iframe" });
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.srcdoc = html;
  }

  private renderBuiltinCanvasView(hasCustomFile: boolean) {
    const { contentEl } = this;
    const wrap = contentEl.createDiv({ cls: "tos-replay-shell" });

    // 1. 頂部緊湊列（招式切換 ＋ 階段／時框膠囊）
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
    if (hasCustomFile) {
      const swBtn = rightMeta.createEl("button", { cls: "tos-replay-chip is-active", text: "切回自訂版" });
      swBtn.onclick = () => {
        this.forceBuiltin = false;
        void this.onOpen();
      };
    } else {
      const hintBtn = rightMeta.createEl("button", {
        cls: "tos-replay-chip",
        text: "📄 自訂HTML",
        title: `將 Gemini 產出的單檔 .html 儲存為 ${CUSTOM_REPLAY_HTML_PATH} 即可免編譯自動載入`,
      });
      hintBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(CUSTOM_REPLAY_HTML_PATH);
        } catch {
          /* ignore */
        }
        new Notice(`將單檔 .html 存為「${CUSTOM_REPLAY_HTML_PATH}」後重開即可載入（路徑已複製）`, 6000);
      };
    }

    // 2. 標題＋副標
    const hdr = wrap.createDiv({ cls: "tos-replay-hdr" });
    this.headlineEl = hdr.createDiv({ cls: "tos-replay-headline" });
    this.subtitleEl = hdr.createDiv({ cls: "tos-replay-sub" });

    // 3. HTML5 Canvas 主舞台（圖三舒展比例，無圖四價位卡）
    const stageWrap = wrap.createDiv({ cls: "tos-replay-canvas-wrap" });
    this.canvasEl = stageWrap.createEl("canvas", { cls: "tos-replay-canvas" });
    this.canvasEl.onmousemove = (ev) => this.handleCanvasHover(ev);
    this.canvasEl.onmouseleave = () => {
      if (this.hoverIdx !== null) {
        this.hoverIdx = null;
        this.syncUiAndDraw();
      }
    };

    // 4. 底部控制列（圖外即時解說條 ＋ 播放／倍速 ＋ 步驟膠囊）
    const ctrl = wrap.createDiv({ cls: "tos-replay-ctrl" });
    this.barCaptionEl = ctrl.createDiv({ cls: "tos-replay-bar-caption" });

    const topCtrl = ctrl.createDiv({ cls: "tos-replay-ctrl-row" });
    const leftActs = topCtrl.createDiv({ cls: "tos-replay-btn-grp" });
    this.playBtnEl = leftActs.createEl("button", { cls: "tos-replay-btn is-primary" });
    this.playBtnEl.onclick = () => this.togglePlay();

    const replayBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "↺ 重播" });
    replayBtn.onclick = () => this.restartStage();

    const prevBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "←" });
    prevBtn.title = "上一步";
    prevBtn.onclick = () => this.selectStage(Math.max(0, this.state.activeStage - 1));

    const nextBtn = leftActs.createEl("button", { cls: "tos-replay-btn", text: "→" });
    nextBtn.title = "下一步";
    nextBtn.onclick = () => {
      const pb = getPlaybook(this.state.playbookId);
      this.selectStage(Math.min(pb.stages.length - 1, this.state.activeStage + 1));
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
      // 點擊跳轉先靜態停留在該階段完整畫面，按播放後再從該階段播放
      b.onclick = () => this.selectStage(idx);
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

  private handleCanvasHover(ev: MouseEvent) {
    if (!this.canvasEl || !this.canvasGeo) return;
    const rect = this.canvasEl.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const { padL, stepX, barCount, axisX } = this.canvasGeo;
    if (x < padL || x > axisX) {
      if (this.hoverIdx !== null) {
        this.hoverIdx = null;
        this.syncUiAndDraw();
      }
      return;
    }
    const idx = Math.floor((x - padL) / stepX);
    const nextIdx = idx >= 0 && idx < barCount ? idx : null;
    if (nextIdx !== this.hoverIdx) {
      this.hoverIdx = nextIdx;
      this.syncUiAndDraw();
    }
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
    const intervalMs = Math.round(320 / this.state.speed);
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
    this.hoverIdx = null;
    this.state.playbookId = pb.id;
    this.state.activeStage = idx;
    // 切換招式也預設停留在該階段完整畫面，等待按播放
    this.state.currentBar = st.mode === "chart" ? st.bars.length : 0;
    this.state.isPlaying = false;
    this.stopTimer();
    saveReplayState(this.state);
    this.syncUiAndDraw();
  }

  private togglePlay() {
    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
    if (stage.mode === "overview") {
      // 在總覽頁按播放：跳進 STEP 1 並從第 1 根開始播放
      this.state.activeStage = 2;
      this.state.currentBar = 1;
      this.state.isPlaying = true;
      saveReplayState(this.state);
      this.restartTimer();
      this.syncUiAndDraw();
      return;
    }
    if (this.state.isPlaying) {
      this.state.isPlaying = false;
      this.stopTimer();
    } else {
      // 停留在該階段完整畫面時按播放，從第 1 根開始播放該階段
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
    this.hoverIdx = null;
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

  private selectStage(idx: number) {
    const pb = getPlaybook(this.state.playbookId);
    const safeIdx = Math.max(0, Math.min(pb.stages.length - 1, idx));
    this.hoverIdx = null;
    this.state.activeStage = safeIdx;
    const stage = pb.stages[safeIdx];
    this.state.isPlaying = false;
    this.stopTimer();
    this.state.currentBar = stage.mode === "overview" ? 0 : stage.bars.length;
    saveReplayState(this.state);
    this.syncUiAndDraw();
  }

  private syncUiAndDraw() {
    const pb = getPlaybook(this.state.playbookId);
    const stage = pb.stages[this.state.activeStage];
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
        this.barCaptionEl.textContent = "💡 點選下方 STEP 1～4 先看完整結構，按「▶ 播放」即逐根演練";
      } else {
        const barCount = Math.max(1, Math.min(stage.bars.length, this.state.currentBar));
        const viewIdx = this.hoverIdx !== null && this.hoverIdx < barCount ? this.hoverIdx : barCount - 1;
        const b = stage.bars[viewIdx];
        const prefix = this.hoverIdx !== null ? "🔍 檢視" : "進度";
        this.barCaptionEl.textContent = `${prefix} K #${viewIdx + 1}/${stage.bars.length}（開 ${b.o.toFixed(1)} · 高 ${b.h.toFixed(1)} · 低 ${b.l.toFixed(1)} · 收 ${b.c.toFixed(1)}）｜${b.highlight || ""}`;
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
    const w = Math.max(300, parent ? parent.clientWidth : 780);
    const maxByVh = Math.max(220, Math.round((window.innerHeight || 820) * 0.45));
    const h = Math.max(220, Math.min(350, maxByVh, Math.round(w * 0.47)));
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
      this.canvasGeo = null;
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
      ctx.fillText(st.tf, x + cardW / 2, y + 18);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 13.5px sans-serif";
      ctx.fillText(st.role, x + cardW / 2, y + 46);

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
        ctx.fillText(ln, x + cardW / 2, y + cardH - 44 + li * 17);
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

    this.canvasGeo = { padL, stepX, barCount, axisX };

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
    }

    if (stage.obBox && barCount >= stage.obBox.startIdx + 1) {
      const ob = stage.obBox;
      const obX = xOf(ob.startIdx) - stepX * 0.4;
      const obTop = yOf(ob.top);
      const obBot = yOf(ob.bot);
      const obRight = xOf(Math.max(barCount - 1, ob.startIdx + 4)) + stepX * 0.45;
      ctx.fillStyle = "rgba(56, 189, 248, 0.13)";
      ctx.fillRect(obX, obTop, obRight - obX, obBot - obTop);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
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
      ctx.lineWidth = 1.4;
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

    // 4. Allen 唯一紅 EMA50（二次貝茲平滑曲線）
    const emaPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < barCount; i++) {
      const em = bars[i].ema;
      if (typeof em === "number") emaPts.push({ x: xOf(i), y: yOf(em) });
    }
    if (emaPts.length >= 2) {
      ctx.strokeStyle = "#f23645";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(emaPts[0].x, emaPts[0].y);
      for (let i = 1; i < emaPts.length - 1; i++) {
        const mx = (emaPts[i].x + emaPts[i + 1].x) / 2;
        const my = (emaPts[i].y + emaPts[i + 1].y) / 2;
        ctx.quadraticCurveTo(emaPts[i].x, emaPts[i].y, mx, my);
      }
      const lastPt = emaPts[emaPts.length - 1];
      ctx.lineTo(lastPt.x, lastPt.y);
      ctx.stroke();

      ctx.fillStyle = "#f23645";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("紅 EMA50", padL, Math.min(h - padB - 14, emaPts[0].y + 8));
    }

    // 5. 滑鼠懸停十字準星（Crosshair）
    if (this.hoverIdx !== null && this.hoverIdx < barCount) {
      const hb = bars[this.hoverIdx];
      const hx = xOf(this.hoverIdx);
      const hy = yOf(hb.c);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.38)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, h - padB);
      ctx.moveTo(padL, hy);
      ctx.lineTo(axisX, hy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 6. 繪製真實比例 K 線（微圓角實體＋柔和金融配色）
    const candleW = Math.max(4, Math.min(13, stepX * 0.62));
    for (let i = 0; i < barCount; i++) {
      const b = bars[i];
      const cx = xOf(i);
      const isUp = b.c >= b.o;
      const col = isUp ? "#22c55e" : "#ef4444";

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, yOf(b.h));
      ctx.lineTo(cx, yOf(b.l));
      ctx.stroke();

      const topY = yOf(Math.max(b.o, b.c));
      const botY = yOf(Math.min(b.o, b.c));
      const bodyH = Math.max(2, botY - topY);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(cx - candleW / 2, topY, candleW, bodyH, 1.5);
      ctx.fill();

      // 滑鼠懸停高亮外框
      if (this.hoverIdx === i) {
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - candleW / 2 - 2, topY - 2, candleW + 4, bodyH + 4);
      }
    }

    // 7. 關鍵動作焦點圓圈
    if (typeof stage.focusIdx === "number" && barCount >= stage.focusIdx + 1) {
      const b = bars[stage.focusIdx];
      const cx = xOf(stage.focusIdx);
      const cy = yOf((b.h + b.l) / 2);
      ctx.strokeStyle = stage.focusColor || "#38bdf8";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(11, candleW * 0.95), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

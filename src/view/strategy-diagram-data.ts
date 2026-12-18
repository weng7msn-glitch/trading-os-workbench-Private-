export interface DiagramSource {
  label: string;
  notePath: string;
  videoPath?: string;
}

export interface VideoJumpTarget {
  courseLabel: string;
  timeLabel: string;
  seconds: number;
  videoPath: string;
  notePath: string;
  topic: string;
}

export interface DiagramNoteTarget {
  courseLabel: string;
  notePath: string;
}

export interface DiagramSpec {
  imgCode: string;
  title: string;
  svg: string;
  caption: string;
  guardrail?: string;
  source: DiagramSource;
}

export const AUTO_IMG_DIR = "02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解";
const AUTO_IMG_EXTS = [".png", ".jpg", ".jpeg", ".webp"];

const C = {
  green: "var(--tos-accent-green, #22c55e)",
  red: "var(--tos-red, #ef4444)",
  purple: "#a78bfa",
  cyan: "var(--tos-cyan, #38bdf8)",
  amber: "var(--tos-amber-strong, #f59e0b)",
  muted: "var(--text-muted, #94a3b8)",
  upFill: "var(--tos-diag-up, #f8fafc)",
  dnFill: "var(--tos-diag-dn, #1e293b)",
  stroke: "var(--tos-diag-stroke, #cbd5e1)",
};

function kBar(x: number, bodyTop: number, bodyH: number, isUp: boolean, wickTop?: number, wickBot?: number, w = 11): string {
  const cx = x + w / 2;
  const wt = wickTop ?? bodyTop - 5;
  const wb = wickBot ?? bodyTop + bodyH + 5;
  const fill = isUp ? C.green : C.red;
  const stroke = isUp ? C.green : C.red;
  return `<line x1="${cx}" y1="${wt}" x2="${cx}" y2="${wb}" stroke="${C.stroke}" stroke-width="1.3"/><rect x="${x}" y="${bodyTop}" width="${w}" height="${Math.max(4, bodyH)}" rx="1.2" fill="${fill}" stroke="${stroke}" stroke-width="0.9"/>`;
}

function splitV(x = 112): string {
  return `<line x1="${x}" y1="6" x2="${x}" y2="104" stroke="${C.muted}" stroke-opacity="0.45" stroke-width="1.2"/>`;
}

function splitH(y = 55): string {
  return `<line x1="8" y1="${y}" x2="212" y2="${y}" stroke="${C.muted}" stroke-opacity="0.45" stroke-width="1.2"/>`;
}

function miniTxt(x: number, y: number, text: string, color: string, anchor = "middle"): string {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${color}">${text}</text>`;
}

function callout(cx: number, cy: number, tx: number, ty: number, text: string, color: string, anchor = "start"): string {
  return `<line x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}" stroke="${C.stroke}" stroke-width="1.1"/><circle cx="${cx}" cy="${cy}" r="2.6" fill="${C.stroke}"/><text x="${tx + (anchor === "start" ? 3 : -3)}" y="${ty + 3}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${color}">${text}</text>`;
}

function hLine(y: number, color: string, label: string, x1 = 10, x2 = 210, dashed = false, labelYOffset = -5): string {
  const dash = dashed ? ` stroke-dasharray="4 3"` : "";
  const textEl = label
    ? `<text x="${x2 - 2}" y="${y + labelYOffset}" text-anchor="end" font-size="11" font-weight="700" fill="${color}">${label}</text>`
    : "";
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="1.7"${dash}/>${textEl}`;
}

function pLine(pts: string, color: string, width = 2.2, dashed = false): string {
  const dash = dashed ? ` stroke-dasharray="4 3"` : "";
  return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
}

function tagTxt(x: number, y: number, text: string, color: string, anchor = "middle"): string {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="${color}">${text}</text>`;
}

const SVG_FONT = `"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

function wrapSvg(inner: string): string {
  return `<svg class="tos-diag-svg" viewBox="0 0 220 110" font-family='${SVG_FONT}' xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

function wrapSvg16x9(inner: string): string {
  return `<svg class="tos-diag-svg" viewBox="0 0 1200 675" font-family='${SVG_FONT}' xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

function tvBar(x: number, bodyTop: number, bodyH: number, isUp: boolean, wickTop: number, wickBot: number, w = 26): string {
  const cx = x + w / 2;
  const clr = isUp ? "#089981" : "#f23645";
  return `<line x1="${cx}" y1="${wickTop}" x2="${cx}" y2="${wickBot}" stroke="${clr}" stroke-width="3" stroke-linecap="round"/><rect x="${x}" y="${bodyTop}" width="${w}" height="${Math.max(8, bodyH)}" fill="${clr}"/>`;
}

function badgeOk(cx: number, cy: number, r = 16): string {
  const s = r * 0.46;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#4caf50"/><polyline points="${cx - s},${cy + s * 0.05} ${cx - s * 0.2},${cy + s * 0.72} ${cx + s * 0.95},${cy - s * 0.68}" fill="none" stroke="#ffffff" stroke-width="${Math.max(2.8, r * 0.24)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function badgeNo(cx: number, cy: number, r = 16): string {
  const s = r * 0.42;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f23645"/><line x1="${cx - s}" y1="${cy - s}" x2="${cx + s}" y2="${cy + s}" stroke="#ffffff" stroke-width="${Math.max(2.8, r * 0.24)}" stroke-linecap="round"/><line x1="${cx + s}" y1="${cy - s}" x2="${cx - s}" y2="${cy + s}" stroke="#ffffff" stroke-width="${Math.max(2.8, r * 0.24)}" stroke-linecap="round"/>`;
}

const NOTE_29 = "Allen/交易倫_交易清單/29_動能回流_最新更新（整理）.md";
const NOTE_V5_D2 = "Allen/Allen_正課/v5.0/v5.0_day2_動能回流（完整版）（整理）.md";
const NOTE_V5_D3 = "Allen/Allen_正課/v5.0/v5.0_day3_動能壓縮破位（整理）.md";
const NOTE_0721_RAW = "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易直播》0721 - 新規則 - 動能回流 & 動能壓縮破壞(整理).md";
const NOTE_0724 = "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易解剖》0724 - A+ 交易(整理).md";
const NOTE_1030 = "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易解剖》1030 - 大家都有各自的觀點(整理).md";
const NOTE_1103 = "Allen/回放《直播交易》+ 《交易解剖》/2026 第四季度/《交易直播》1103 - 看 我如何管理A+級別的交易(整理).md";
const NOTE_V7_D1 = "Allen/Allen_正課/v7.0/v7.0_day1_內部 & 外部流動性（整理）.md";
const NOTE_V7_D2 = "Allen/Allen_正課/v7.0/v7.0_day2_交易區間 & 判斷偏向（整理）.md";
const NOTE_V7_D3 = "Allen/Allen_正課/v7.0/v7.0_day3_交易型態 & 加倉系統（整理）.md";
const NOTE_V7_D4 = "Allen/Allen_正課/v7.0/v7.0_day4_概率系統框架（整理）.md";

const NOTE_1030_Q4 = "Allen/回放《直播交易》+ 《交易解剖》/2026 第四季度/《交易解剖》1030 - 大家都有各自的觀點(整理).md";

export const NOTE_VIDEO_MAP: Record<string, string> = {
  [NOTE_29]: "G:/我的雲端硬碟/交易倫_課程影音備份/03_Allen_交易清單/139_動能回流_最新更新.mp4",
  [NOTE_V5_D2]: "G:/我的雲端硬碟/交易倫_課程影音備份/08_v5.0_動能回流/第二天 - 動能回流 （完整版）.mp4",
  [NOTE_V5_D3]: "G:/我的雲端硬碟/交易倫_課程影音備份/08_v5.0_動能回流/第三天 - 動能壓縮破位.mp4",
  [NOTE_0721_RAW]: "G:/我的雲端硬碟/交易倫_課程影音備份/11_回放直播交易/04_2026_Q3/《交易直播》0721 - 新規則 - 動能回流 & 動能壓縮破壞.mp4",
  [NOTE_0724]: "G:/我的雲端硬碟/交易倫_課程影音備份/11_回放直播交易/04_2026_Q3/《交易解剖》0724 - A+ 交易.mp4",
  [NOTE_1030]: "G:/我的雲端硬碟/交易倫_課程影音備份/11_回放直播交易/05_2026_Q4/《交易解剖》1030 - 大家都有各自的觀點.mp4",
  [NOTE_1030_Q4]: "G:/我的雲端硬碟/交易倫_課程影音備份/11_回放直播交易/05_2026_Q4/《交易解剖》1030 - 大家都有各自的觀點.mp4",
  [NOTE_1103]: "G:/我的雲端硬碟/交易倫_課程影音備份/11_回放直播交易/05_2026_Q4/《交易直播》1103 - 看 我如何管理A+級別的交易.mp4",
  [NOTE_V7_D1]: "G:/我的雲端硬碟/交易倫_課程影音備份/10_v7.0_流動性系統/v7.0_day1_內部 & 外部流動性.mp4",
  [NOTE_V7_D2]: "G:/我的雲端硬碟/交易倫_課程影音備份/10_v7.0_流動性系統/v7.0_day2_交易區間 & 判斷偏向.mp4",
  [NOTE_V7_D3]: "G:/我的雲端硬碟/交易倫_課程影音備份/10_v7.0_流動性系統/v7.0_day3_交易型態 & 加倉系統.mp4",
  [NOTE_V7_D4]: "G:/我的雲端硬碟/交易倫_課程影音備份/10_v7.0_流動性系統/v7.0_day4_概率系統框架.mp4",
};

const SEGMENT_NOTE_HINTS: Array<{ kw: string; notePath: string; short: string }> = [
  { kw: "29課", notePath: NOTE_29, short: "29課" },
  { kw: "v5_day2", notePath: NOTE_V5_D2, short: "v5_day2" },
  { kw: "v5_day3", notePath: NOTE_V5_D3, short: "v5_day3" },
  { kw: "0721", notePath: NOTE_0721_RAW, short: "0721 直播" },
  { kw: "0724", notePath: NOTE_0724, short: "0724 解剖" },
  { kw: "1030", notePath: NOTE_1030_Q4, short: "1030 解剖" },
  { kw: "1103", notePath: NOTE_1103, short: "1103 直播" },
  { kw: "v7.0_day1", notePath: NOTE_V7_D1, short: "v7.0_day1" },
  { kw: "v7.0_day2", notePath: NOTE_V7_D2, short: "v7.0_day2" },
  { kw: "v7.0_day3", notePath: NOTE_V7_D3, short: "v7.0_day3" },
  { kw: "v7.0_day4", notePath: NOTE_V7_D4, short: "v7.0_day4" },
];

export function parseTimestampToSeconds(ts: string): number {
  const parts = ts.trim().split(":").map((n) => Number(n));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

export function resolveDiagramVideoJumps(source?: DiagramSource): VideoJumpTarget[] {
  if (!source || !source.label) return [];
  const rawSegments = source.label.split("/").map((s) => s.trim()).filter(Boolean);
  const results: VideoJumpTarget[] = [];
  const tsRegex = /\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g;

  for (const seg of rawSegments) {
    const cleanSeg = seg.replace(/^📺\s*/, "").trim();
    const matchedHint = SEGMENT_NOTE_HINTS.find((h) => cleanSeg.includes(h.kw));
    const notePath = matchedHint ? matchedHint.notePath : source.notePath;
    const videoPath = source.videoPath || NOTE_VIDEO_MAP[notePath] || "";
    if (!videoPath) continue;

    const courseLabel = matchedHint
      ? matchedHint.short
      : cleanSeg.split("·")[0].trim() || "課程影片";

    let m: RegExpExecArray | null;
    tsRegex.lastIndex = 0;
const TIMESTAMP_TOPICS: Record<string, string> = {
  [`${NOTE_29}#01:09`]: "四分屏定案與移除 EMA20",
  [`${NOTE_29}#02:47`]: "重組新三大招與砍除舊三招",
  [`${NOTE_29}#06:18`]: "4H/1H 煞車力竭與 OB 高質量共識",
  [`${NOTE_29}#08:49`]: "5M 破結構、3M 抓 OB 與 -0.5R",
  [`${NOTE_29}#12:59`]: "亞盤高低點假突破加分項",
  [`${NOTE_V5_D2}#15:01`]: "5M 入場鐵律與 1:3R 底線",
  [`${NOTE_V5_D2}#21:02`]: "管理三目標與移動止損",
  [`${NOTE_V5_D2}#29:21`]: "新第二招 4H 順勢側推進",
  [`${NOTE_V5_D2}#45:03`]: "新第三招逆勢鎖 4H EMA50",
  [`${NOTE_V5_D3}#00:07`]: "由下而上四時框架構分工",
  [`${NOTE_V5_D3}#05:46`]: "15～100K 窄箱與三次觸碰",
  [`${NOTE_V5_D3}#10:39`]: "8/21 EMA 順排與避開 200SMA",
  [`${NOTE_V5_D3}#15:42`]: "大實體撕裂最長影線破位",
  [`${NOTE_V5_D3}#19:15`]: "數據規避與 +1.2R 減倉 25%",
  [`${NOTE_V5_D3}#28:45`]: "4R 斐波鎖利 75% 與主動管理",
  [`${NOTE_0721_RAW}#03:02`]: "視覺三分法鎖純強動能日 K",
  [`${NOTE_0721_RAW}#09:19`]: "剔除包覆 K 與長影線規範",
  [`${NOTE_0721_RAW}#04:59`]: "1H 慢踩禁碰昨日高低位",
  [`${NOTE_0721_RAW}#21:16`]: "壓縮破壞三大路線與 Limit 掛單",
  [`${NOTE_0721_RAW}#21:51`]: "路徑一：昨高低內壓縮直破",
  [`${NOTE_0721_RAW}#23:04`]: "路徑二：外側 3～5K 二次壓縮",
  [`${NOTE_0721_RAW}#23:39`]: "路徑三：假破回內壓縮反轉 1:4",
  [`${NOTE_0724}#28:20`]: "掛單 2K／1:1.2 撤單與點差實務",
  [`${NOTE_1030_Q4}#`]: "破位止損避開 EMA200 獵殺區",
  [`${NOTE_1103}#46:23`]: "EJ 實戰：退化通道縮損 -0.5R",
  [`${NOTE_1103}#50:29`]: "連三次受阻立即壓損 -0.5R",
  [`${NOTE_V7_D1}#23:00`]: "內外部流動性邊界與外側出手",
  [`${NOTE_V7_D3}#00:00`]: "U 轉破位與安全損 1:1.3R",
  [`${NOTE_V7_D3}#07:47`]: "QM／W 掃／形態回調位置",
  [`${NOTE_V7_D3}#14:39`]: "頭肩雙掃／PO3／橫盤壓縮",
  [`${NOTE_V7_D3}#23:17`]: "1H 經典 K 簡化與禁原地重進",
  [`${NOTE_V7_D3}#30:04`]: "昨日高低點推演與禁中軸內耗",
  [`${NOTE_V7_D3}#39:28`]: "50% 壓縮紅線（38.2%～48%）",
  [`${NOTE_V7_D3}#53:44`]: "職業 10/20 EMA 加倉系統",
  [`${NOTE_0724}#09:46`]: "8 小時（8 根 1H）無動能離場",
  [`${NOTE_V5_D3}#54:36`]: "15M 入場與 4 套版面切換",
  [`${NOTE_V5_D3}#2:05:55`]: "連虧 3/5/10 停盤與不過夜紅線",
  [`${NOTE_V7_D2}#05:42`]: "D1 定區間＋1H Order Flow 雙時框",
  [`${NOTE_V7_D2}#40:45`]: "4H 定區間＋30M Order Flow 日內等價",
  [`${NOTE_V7_D2}#26:01`]: "遇阻動態保本與分批鎖利",
  [`${NOTE_V7_D4}#00:00`]: "100 筆小真倉試煉與期望值分級",
};

    while ((m = tsRegex.exec(cleanSeg)) !== null) {
      const timeLabel = m[1];
      const topic = TIMESTAMP_TOPICS[`${notePath}#${timeLabel}`] || cleanSeg.split("·")[0].trim() || "課程重點片段";
      results.push({
        courseLabel,
        timeLabel,
        seconds: parseTimestampToSeconds(timeLabel),
        videoPath,
        notePath,
        topic,
      });
    }
  }
  return results;
}

export function resolveDiagramNotes(source?: DiagramSource): DiagramNoteTarget[] {
  if (!source) return [];
  const rawSegments = (source.label || "").split("/").map((s) => s.trim()).filter(Boolean);
  const seen = new Set<string>();
  const out: DiagramNoteTarget[] = [];

  for (const seg of rawSegments) {
    const cleanSeg = seg.replace(/^📺\s*/, "").trim();
    const matchedHint = SEGMENT_NOTE_HINTS.find((h) => cleanSeg.includes(h.kw));
    const notePath = matchedHint ? matchedHint.notePath : source.notePath;
    if (!notePath || seen.has(notePath)) continue;
    seen.add(notePath);
    const courseLabel = matchedHint
      ? matchedHint.short
      : cleanSeg.split("·")[0].trim() || "筆記";
    out.push({ courseLabel, notePath });
  }

  if (source.notePath && !seen.has(source.notePath)) {
    const fallbackHint = SEGMENT_NOTE_HINTS.find((h) => h.notePath === source.notePath);
    out.push({ courseLabel: fallbackHint?.short || "筆記", notePath: source.notePath });
  }
  return out;
}

export const STRATEGY_DIAGRAMS: Record<string, DiagramSpec> = {
  rev_tf_4: {
    imgCode: "REV-01",
    title: "標準四分屏｜1D / 4H / 1H / 5M 與唯一紅 EMA50",
    svg: wrapSvg16x9(
      // 田字型四分屏中軸分隔線 + 頂部標題欄隔線
      `<line x1="600" y1="88" x2="600" y2="594" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      `<line x1="28" y1="340" x2="1172" y2="340" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      `<line x1="28" y1="88" x2="1172" y2="88" stroke="#ffffff" stroke-width="2" stroke-opacity="0.45"/>` +
      // 1D 格（左上）
      `<path d="M56 294 Q300 264 560 220" fill="none" stroke="#f23645" stroke-width="4"/>` +
      tvBar(110, 212, 46, true, 196, 272, 22) +
      tvBar(148, 174, 40, true, 160, 228, 22) +
      tvBar(186, 178, 32, false, 164, 224, 22) +
      tvBar(224, 146, 54, true, 132, 212, 22) +
      // 4H 格（右上）
      `<path d="M642 294 Q890 264 1144 220" fill="none" stroke="#f23645" stroke-width="4"/>` +
      tvBar(698, 210, 44, true, 196, 268, 22) +
      tvBar(736, 174, 38, true, 160, 226, 22) +
      tvBar(774, 182, 46, false, 168, 244, 22) +
      tvBar(812, 152, 52, true, 138, 218, 22) +
      // 1H 格（左下）
      `<path d="M56 544 Q300 516 560 472" fill="none" stroke="#f23645" stroke-width="4"/>` +
      tvBar(110, 462, 46, true, 448, 522, 22) +
      tvBar(148, 424, 40, true, 410, 478, 22) +
      tvBar(186, 434, 48, false, 420, 496, 22) +
      tvBar(224, 402, 54, true, 388, 470, 22) +
      // 5M 格（右下：Pivot 僅 P 線＋Killzones 底帶）
      `<rect x="642" y="380" width="128" height="196" fill="rgba(255,255,255,0.04)"/>` +
      `<rect x="820" y="380" width="140" height="196" fill="rgba(8,153,129,0.08)"/>` +
      `<line x1="642" y1="418" x2="1144" y2="418" stroke="#089981" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<path d="M642 544 Q890 516 1144 472" fill="none" stroke="#f23645" stroke-width="4"/>` +
      tvBar(704, 462, 44, true, 448, 520, 20) +
      tvBar(738, 440, 36, false, 426, 492, 20) +
      tvBar(848, 468, 42, true, 452, 526, 20) +
      tvBar(882, 428, 48, true, 412, 490, 20) +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="600" y="54" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">標準四分屏・紐約時區・唯一紅 EMA50</text>` +
      `<text x="56" y="132" fill="#ffffff" font-size="26" font-weight="800">1D（兼看 W1 / MN）</text>` +
      `<text x="56" y="164" fill="#ffffff" font-size="18" font-weight="600">FX365：上月 / 去年高低</text>` +
      `<text x="560" y="264" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">EMA50</text>` +
      `<text x="642" y="132" fill="#ffffff" font-size="26" font-weight="800">4H</text>` +
      `<text x="642" y="164" fill="#ffffff" font-size="18" font-weight="600">FX365：上週高低</text>` +
      `<text x="1144" y="264" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">EMA50</text>` +
      `<text x="56" y="384" fill="#ffffff" font-size="26" font-weight="800">1H</text>` +
      `<text x="56" y="416" fill="#ffffff" font-size="18" font-weight="600">FX365：昨日高低（PDH/PDL）</text>` +
      `<text x="560" y="516" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">EMA50</text>` +
      `<text x="642" y="384" fill="#ffffff" font-size="26" font-weight="800">5M 執行圖</text>` +
      `<text x="1144" y="406" fill="#089981" font-size="18" font-weight="700" text-anchor="end">日/週/月 Pivot（僅 P 線，關 S/R）</text>` +
      `<text x="1144" y="516" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">EMA50</text>` +
      `<text x="890" y="566" fill="#ffffff" font-size="17" font-weight="700" text-anchor="middle">Killzones 時段 ＋ Weekly Open</text>` +
      badgeNo(352, 632, 16) +
      `<text x="378" y="640" fill="#f23645" font-size="22" font-weight="800">嚴禁掛 EMA20 或 200 干擾視覺判斷（OANDA 源）</text>`
    ),
    caption: "判：1D/4H/1H/5M 統一紐約時區，僅留唯一紅 EMA50；做：5M 開日週月樞軸線（僅留 P 線，關 S/R）與 Killzones",
    guardrail: "嚴禁掛 EMA20 或 200 干擾視覺判斷。",
    source: { label: "📺 29課・動能回流最新更新 · 01:09", notePath: NOTE_29 },
  },
  rev_sub_1: {
    imgCode: "REV-06",
    title: "新第一招｜1H＋4H 同時回調 EMA50",
    svg: wrapSvg16x9(
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：4H 同步回調 EMA50
      `<path d="M48 532 Q300 492 554 416" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(88, 370, 92, true, 352, 480, 26) +
      tvBar(128, 250, 120, true, 232, 386, 26) +
      tvBar(168, 254, 48, false, 240, 316, 24) +
      tvBar(206, 302, 54, false, 288, 370, 24) +
      tvBar(244, 356, 60, false, 342, 430, 24) +
      tvBar(282, 416, 56, false, 402, 496, 24) +
      tvBar(320, 352, 72, true, 336, 442, 26) +
      tvBar(360, 258, 94, true, 238, 368, 26) +
      // 右欄：1H 回調 EMA50 ＋ 等 5M BOS 進場
      `<path d="M646 532 Q900 492 1152 416" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      `<line x1="754" y1="230" x2="1146" y2="230" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 6"/>` +
      tvBar(686, 362, 108, true, 348, 488, 26) +
      tvBar(726, 230, 132, true, 214, 376, 26) +
      tvBar(768, 232, 34, false, 220, 280, 18) +
      tvBar(796, 266, 36, false, 254, 316, 18) +
      tvBar(824, 302, 38, false, 290, 354, 18) +
      tvBar(852, 340, 40, false, 326, 394, 18) +
      tvBar(880, 380, 44, false, 366, 438, 18) +
      tvBar(908, 424, 46, false, 410, 488, 18) +
      `<line x1="917" y1="448" x2="1055" y2="144" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<polyline points="1038,156 1055,144 1060,164" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="275" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">4H 同步回調 EMA50</text>` +
      badgeOk(464, 54, 16) +
      `<text x="550" y="466" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">4H EMA50</text>` +
      `<line x1="294" y1="484" x2="366" y2="554" stroke="#ffffff" stroke-width="2.2"/><circle cx="294" cy="484" r="6" fill="#ffffff"/>` +
      `<text x="374" y="562" fill="#ffffff" font-size="20" font-weight="700">回調</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">1H 同步回調 EMA50</text>` +
      badgeOk(1064, 54, 16) +
      `<text x="1146" y="216" fill="#ffffff" font-size="20" font-weight="700" text-anchor="end">等 5M BOS 確認進場</text>` +
      `<text x="1148" y="466" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<line x1="917" y1="478" x2="962" y2="554" stroke="#ffffff" stroke-width="2.2"/><circle cx="917" cy="478" r="6" fill="#ffffff"/>` +
      `<text x="970" y="562" fill="#ffffff" font-size="20" font-weight="700">回調</text>`
    ),
    caption: "判：1H 回調 EMA50 且 4H 同時回調 EMA50；做：等 5M 破結構（BOS）確認後進場",
    source: { label: "📺 29課・動能回流最新更新 · 02:47", notePath: NOTE_29 },
  },
  rev_sub_2: {
    imgCode: "REV-07",
    title: "新第二招｜1H 回調 EMA50、4H 在順勢側",
    svg: wrapSvg16x9(
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：4H 維持在 EMA50 順勢側（未碰觸 4H EMA50，僅節奏放慢）
      `<path d="M48 560 Q300 538 554 476" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(88, 350, 92, true, 332, 458, 26) +
      tvBar(128, 240, 110, true, 224, 366, 26) +
      tvBar(168, 242, 34, false, 228, 290, 24) +
      tvBar(206, 276, 36, true, 262, 326, 24) +
      tvBar(244, 280, 32, false, 266, 328, 24) +
      tvBar(282, 246, 58, true, 228, 318, 26) +
      tvBar(322, 182, 64, true, 166, 262, 26) +
      // 右欄：1H 回調 EMA50
      `<path d="M646 532 Q900 492 1152 416" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(686, 362, 108, true, 348, 488, 26) +
      tvBar(726, 230, 132, true, 214, 376, 26) +
      tvBar(768, 232, 34, false, 220, 280, 18) +
      tvBar(796, 266, 36, false, 254, 316, 18) +
      tvBar(824, 302, 38, false, 290, 354, 18) +
      tvBar(852, 340, 40, false, 326, 394, 18) +
      tvBar(880, 380, 44, false, 366, 438, 18) +
      tvBar(908, 424, 46, false, 410, 488, 18) +
      `<line x1="917" y1="448" x2="1055" y2="144" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<polyline points="1038,156 1055,144 1060,164" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">4H 維持 EMA50 順勢側</text>` +
      badgeOk(482, 54, 16) +
      `<text x="550" y="524" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">4H EMA50</text>` +
      `<line x1="256" y1="312" x2="296" y2="394" stroke="#ffffff" stroke-width="2.2"/><circle cx="256" cy="312" r="6" fill="#ffffff"/>` +
      `<text x="304" y="402" fill="#ffffff" font-size="20" font-weight="700">（節奏放慢）</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">1H 回調 EMA50 接力</text>` +
      badgeOk(1062, 54, 16) +
      `<text x="1148" y="466" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<text x="1065" y="130" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">順日線延伸大空間</text>` +
      `<line x1="917" y1="478" x2="962" y2="554" stroke="#ffffff" stroke-width="2.2"/><circle cx="917" cy="478" r="6" fill="#ffffff"/>` +
      `<text x="970" y="562" fill="#ffffff" font-size="20" font-weight="700">回調</text>`
    ),
    caption: "判：4H 維持在 EMA50 順勢側（僅節奏放慢），1H 回調 EMA50；做：順日線趨勢延伸目標",
    source: { label: "📺 29課・動能回流最新更新 · 02:47 / v5_day2 · 29:21", notePath: NOTE_V5_D2 },
  },
  rev_sub_3: {
    imgCode: "REV-08",
    title: "新第三招｜1H 回調 EMA50、4H 在反側（偏逆勢）",
    svg: wrapSvg16x9(
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：4H 仍在 EMA50 反側（補滿K線反彈結構，止盈精準停在 4H EMA50，用圖說話不放多餘文字）
      `<path d="M48 168 Q300 186 554 228" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      `<line x1="48" y1="208" x2="554" y2="208" stroke="#089981" stroke-opacity="0.75" stroke-width="2.4" stroke-dasharray="8 6"/>` +
      tvBar(78, 390, 96, false, 374, 502, 26) +
      tvBar(116, 486, 74, false, 470, 578, 26) +
      tvBar(154, 496, 56, true, 480, 588, 26) +
      tvBar(192, 412, 84, true, 396, 512, 26) +
      tvBar(230, 414, 38, false, 400, 468, 24) +
      tvBar(266, 356, 72, true, 340, 444, 26) +
      tvBar(304, 296, 60, true, 280, 372, 26) +
      `<line x1="317" y1="286" x2="380" y2="216" stroke="#089981" stroke-width="2.6" stroke-dasharray="7 5"/>` +
      `<circle cx="380" cy="216" r="6" fill="#089981"/>` +
      // 右欄：1H 回調 EMA50（止盈停在 4H EMA50 / 日線結構）
      `<line x1="646" y1="168" x2="1152" y2="168" stroke="#089981" stroke-width="2.6" stroke-dasharray="9 6"/>` +
      `<path d="M646 538 Q900 502 1152 432" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(686, 370, 106, true, 356, 494, 26) +
      tvBar(726, 260, 110, true, 244, 384, 26) +
      tvBar(768, 262, 34, false, 248, 310, 18) +
      tvBar(796, 296, 38, false, 282, 348, 18) +
      tvBar(824, 334, 40, false, 320, 388, 18) +
      tvBar(852, 374, 44, false, 360, 434, 18) +
      tvBar(880, 418, 46, false, 404, 486, 18) +
      `<line x1="889" y1="448" x2="1042" y2="184" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<polyline points="1024,196 1042,184 1046,204" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="300" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">4H 仍在 EMA50 反側（偏逆勢）</text>` +
      `<text x="550" y="152" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">4H EMA50（在上方）</text>` +
      `<text x="550" y="244" fill="#089981" font-size="19" font-weight="700" text-anchor="end">保守止盈目標</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">1H 回調 EMA50</text>` +
      badgeOk(1030, 54, 16) +
      `<text x="1148" y="152" fill="#089981" font-size="20" font-weight="800" text-anchor="end">止盈：4H EMA50 / 日線結構</text>` +
      `<text x="1148" y="492" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<line x1="889" y1="478" x2="940" y2="568" stroke="#ffffff" stroke-width="2.2"/><circle cx="889" cy="478" r="6" fill="#ffffff"/>` +
      `<text x="948" y="576" fill="#ffffff" font-size="20" font-weight="700">回調</text>`
    ),
    caption: "判：1H 回調 EMA50 但 4H 仍在 EMA50 反側（偏逆勢）；做：保守止盈設於 4H EMA50 或日線結構",
    guardrail: "偏逆勢結構，抵 4H EMA50 或日線結構宜保守止盈。",
    source: { label: "📺 29課・動能回流最新更新 · 02:47 / v5_day2 · 45:03", notePath: NOTE_V5_D2 },
  },
  rev_sub_ban: {
    imgCode: "REV-09",
    title: "原第三招｜永久淘汰（勝率 38%）",
    svg: wrapSvg16x9(
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：4H 表面碰 EMA50
      `<path d="M48 492 Q300 468 554 422" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(110, 320, 88, true, 304, 424, 26) +
      tvBar(150, 232, 88, true, 214, 336, 26) +
      tvBar(190, 236, 54, false, 222, 306, 24) +
      tvBar(228, 290, 64, false, 276, 370, 24) +
      tvBar(266, 354, 72, false, 340, 442, 24) +
      tvBar(304, 412, 46, false, 398, 474, 24) +
      // 右欄：1H 實體已跌破 EMA50
      `<path d="M646 320 Q900 326 1152 338" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(686, 240, 62, true, 224, 316, 26) +
      tvBar(726, 200, 46, true, 184, 262, 26) +
      tvBar(766, 204, 86, false, 190, 306, 26) +
      tvBar(806, 290, 128, false, 276, 438, 28) +
      tvBar(846, 418, 96, false, 404, 534, 28) +
      badgeNo(1042, 440, 32) +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="300" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">4H 雖回調均線</text>` +
      `<text x="550" y="466" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">4H EMA50</text>` +
      `<line x1="316" y1="468" x2="366" y2="546" stroke="#ffffff" stroke-width="2.2"/><circle cx="316" cy="468" r="6" fill="#ffffff"/>` +
      `<text x="374" y="554" fill="#ffffff" font-size="20" font-weight="700">4H 回調均線</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">1H 實體已跌破 EMA50</text>` +
      badgeNo(1078, 54, 16) +
      `<text x="1148" y="316" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<line x1="820" y1="396" x2="720" y2="482" stroke="#ffffff" stroke-width="2.5"/><circle cx="820" cy="396" r="6.5" fill="#ffffff"/>` +
      `<text x="650" y="514" fill="#f23645" font-size="21" font-weight="700">實體已穿破收盤</text>` +
      `<text x="1042" y="510" fill="#f23645" font-size="23" font-weight="800" text-anchor="middle">勝率僅 38%</text>` +
      `<text x="1042" y="544" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">10 筆虧 6.5 筆・無條件跳過</text>`
    ),
    caption: "判：4H 雖碰 EMA50 但 1H 實體已跌破 EMA50（勝率約 38%，10 筆虧 6.5 筆）",
    guardrail: "見 1H 實體跌破 EMA50，無條件跳過。",
    source: { label: "📺 29課・動能回流最新更新 · 02:47", notePath: NOTE_29 },
  },
  rev_d1: {
    imgCode: "REV-02",
    title: "D1 純強動能 K 線（視覺三分法）",
    svg: wrapSvg16x9(
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      `<line x1="620" y1="365" x2="1180" y2="365" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>` +
      // 左欄幾何：日 K 在下方順勢，上方空間極大（D1 EMA50 在下方、月樞軸線在極高處）
      `<line x1="56" y1="120" x2="548" y2="120" stroke="#f23645" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<path d="M56 572 Q300 548 548 508" fill="none" stroke="#f23645" stroke-width="4"/>` +
      tvBar(110, 446, 74, true, 428, 540, 36) +
      tvBar(166, 384, 62, true, 368, 464, 36) +
      tvBar(222, 232, 152, true, 220, 412, 44) +
      `<line x1="210" y1="284" x2="360" y2="284" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="210" y1="348" x2="360" y2="348" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.6" stroke-dasharray="6 5"/>` +
      `<line x1="290" y1="220" x2="290" y2="134" stroke="#089981" stroke-width="2.6" stroke-dasharray="7 5"/>` +
      `<polyline points="278,148 290,134 302,148" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 右上格：釘型 / 包覆重疊剔除
      tvBar(695, 224, 32, true, 108, 276, 30) +
      tvBar(875, 168, 76, false, 148, 268, 28) +
      tvBar(913, 150, 110, true, 130, 280, 28) +
      tvBar(951, 174, 72, false, 154, 266, 28) +
      badgeNo(676, 312, 16) +
      badgeNo(896, 312, 16) +
      // 右下格：實畫夾在月樞軸線與 D1 EMA50 之間的尷尬卡位
      `<line x1="650" y1="435" x2="1150" y2="435" stroke="#f23645" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<path d="M650 608 Q900 594 1150 572" fill="none" stroke="#f23645" stroke-width="4"/>` +
      tvBar(760, 482, 78, true, 462, 576, 36) +
      tvBar(818, 474, 72, false, 460, 566, 36) +
      badgeNo(1035, 512, 24) +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="275" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">合格 D1（前根已收盤）</text>` +
      badgeOk(484, 54, 16) +
      `<text x="546" y="108" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">月樞軸線（遙遠無阻）</text>` +
      `<text x="546" y="556" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">D1 EMA50（順勢在後方）</text>` +
      `<text x="308" y="182" fill="#089981" font-size="20" font-weight="800">前方無障礙</text>` +
      `<text x="372" y="274" fill="#089981" font-size="22" font-weight="800">收盤落前 1/3</text>` +
      `<line x1="266" y1="252" x2="364" y2="318" stroke="#ffffff" stroke-width="2.2"/><circle cx="266" cy="252" r="6" fill="#ffffff"/>` +
      `<text x="374" y="325" fill="#ffffff" font-size="20" font-weight="700">開收價差明顯・無長逆影</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">剔除形態・直接觀望</text>` +
      badgeNo(1068, 54, 16) +
      `<text x="702" y="319" fill="#ffffff" font-size="19" font-weight="700">釘型/長逆影</text>` +
      `<text x="922" y="319" fill="#ffffff" font-size="19" font-weight="700">包覆/高重疊</text>` +
      `<text x="1148" y="422" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">月樞軸線（P）</text>` +
      `<text x="1148" y="612" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">D1 EMA50</text>` +
      `<text x="1035" y="564" fill="#f23645" font-size="20" font-weight="700" text-anchor="middle">夾在中間卡位・觀望</text>`
    ),
    caption: "判：前根已收盤日 K 收極端前 1/3（拿掉釘型／吞噬／包覆／晨星夜星／高重疊）；做：確認前方無 D1 EMA50／月樞軸線障礙",
    guardrail: "夾在 D1 EMA50 與月樞軸線間屬尷尬卡位，直接觀望。",
    source: { label: "📺 0721 直播新規 · 03:02 · 09:19", notePath: NOTE_0721_RAW },
  },
  rev_1h: {
    imgCode: "REV-03",
    title: "0721 新規｜1H 回調不碰昨日高低位",
    svg: wrapSvg16x9(
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄幾何：PDH (y=138) + PDL (y=588) + 1H EMA50 + 強動能2大陽上衝 + 低動能6小陰緩步階梯回調
      `<line x1="48" y1="138" x2="554" y2="138" stroke="#f23645" stroke-width="2.4" stroke-dasharray="10 6"/>` +
      `<line x1="48" y1="588" x2="554" y2="588" stroke="#f23645" stroke-width="2.4" stroke-dasharray="10 6"/>` +
      `<path d="M48 518 Q300 486 554 416" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      // 強動能釋放（2根陡峭大陽，留出左側上方純白文字區）
      tvBar(108, 392, 108, true, 380, 514, 28) +
      tvBar(146, 242, 150, true, 230, 404, 28) +
      // 低動能慢回調（6根極小實體緩降，第6根精準踩到 1H EMA50 y≈472）
      tvBar(184, 242, 28, false, 232, 284, 18) +
      tvBar(212, 270, 32, false, 258, 314, 18) +
      tvBar(240, 302, 28, true, 290, 342, 18) +
      tvBar(268, 326, 36, false, 314, 376, 18) +
      tvBar(296, 362, 46, false, 350, 422, 18) +
      tvBar(324, 408, 52, false, 396, 480, 18) +
      // 踩線後轉強
      tvBar(358, 352, 76, true, 336, 448, 24) +
      tvBar(394, 272, 80, true, 254, 368, 24) +
      // 右欄幾何：PDH + PDL + 先刺穿 PDH 再回調
      `<line x1="646" y1="138" x2="1152" y2="138" stroke="#f23645" stroke-width="2.4" stroke-dasharray="10 6"/>` +
      `<line x1="646" y1="588" x2="1152" y2="588" stroke="#f23645" stroke-width="2.4" stroke-dasharray="10 6"/>` +
      `<path d="M646 518 Q900 486 1152 416" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(684, 340, 110, true, 324, 464, 26) +
      tvBar(722, 224, 116, true, 210, 354, 26) +
      tvBar(760, 118, 106, true, 98, 240, 26) +
      tvBar(798, 134, 96, false, 116, 248, 26) +
      tvBar(836, 230, 96, false, 214, 342, 26) +
      tvBar(874, 326, 98, false, 310, 442, 26) +
      tvBar(912, 406, 76, false, 390, 498, 26) +
      tvBar(950, 468, 72, false, 454, 556, 26) +
      tvBar(988, 520, 62, false, 506, 598, 26) +
      badgeNo(1082, 278, 28) +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="275" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">1H 留昨日高低位內</text>` +
      badgeOk(464, 54, 16) +
      `<text x="550" y="124" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">昨日高點（PDH）</text>` +
      `<text x="550" y="618" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">昨日低點（PDL）</text>` +
      `<text x="550" y="462" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<text x="260" y="182" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">全程未碰 PDH / PDL</text>` +
      `<line x1="146" y1="300" x2="108" y2="232" stroke="#ffffff" stroke-width="2.2"/><circle cx="146" cy="300" r="5.5" fill="#ffffff"/>` +
      `<text x="48" y="218" fill="#ffffff" font-size="18" font-weight="700">強動能釋放</text>` +
      `<line x1="333" y1="472" x2="368" y2="542" stroke="#ffffff" stroke-width="2.2"/><circle cx="333" cy="472" r="6" fill="#ffffff"/>` +
      `<text x="376" y="550" fill="#ffffff" font-size="19" font-weight="700">低動能回調</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">先碰昨日高低位</text>` +
      badgeNo(1038, 54, 16) +
      `<text x="1148" y="124" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">昨日高點（PDH）</text>` +
      `<text x="1148" y="618" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">昨日低點（PDL）</text>` +
      `<text x="1148" y="462" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<line x1="773" y1="106" x2="882" y2="188" stroke="#ffffff" stroke-width="2.5"/><circle cx="773" cy="106" r="6" fill="#ffffff"/>` +
      `<text x="892" y="195" fill="#f23645" font-size="20" font-weight="700">先刺穿 PDH</text>` +
      `<text x="1082" y="336" fill="#f23645" font-size="21" font-weight="800" text-anchor="middle">假突破風險</text>` +
      `<text x="1082" y="366" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">一票否決・跳過</text>`
    ),
    caption: "判：1H 強動能釋放後低動能回調 EMA50，全程留在昨日高低位（PDH/PDL）內",
    guardrail: "回調前先碰到或突破昨日高低位，直接跳過。",
    source: { label: "📺 0721 直播新規 · 04:59", notePath: NOTE_0721_RAW },
  },
  rev_4h: {
    imgCode: "REV-04",
    title: "4H / 1H 煞車力竭（疊加 OB 更佳）",
    svg: wrapSvg16x9(
      `<defs><linearGradient id="rev04-ob-grad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.18"/><stop offset="30%" stop-color="#089981" stop-opacity="0.46"/><stop offset="100%" stop-color="#089981" stop-opacity="0.46"/></linearGradient></defs>` +
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄幾何：4H EMA50 + 2 根長下影 + 標準強陽吞噬
      `<path d="M46 500 Q290 482 548 430" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      tvBar(108, 240, 72, false, 220, 336) +
      tvBar(150, 312, 68, false, 294, 405) +
      tvBar(192, 380, 48, false, 362, 518) +
      tvBar(234, 428, 36, false, 405, 536) +
      tvBar(276, 295, 169, true, 272, 474) +
      tvBar(318, 210, 85, true, 188, 310) +
      // 右欄幾何：1H EMA50 + 未測 OB
      `<path d="M645 480 Q900 462 1150 405" fill="none" stroke="#f23645" stroke-width="4.5"/>` +
      `<rect x="759" y="365" width="375" height="122" fill="url(#rev04-ob-grad)"/>` +
      tvBar(675, 290, 82, false, 268, 405) +
      tvBar(717, 372, 78, false, 355, 478) +
      tvBar(759, 365, 95, false, 350, 496) +
      tvBar(801, 250, 145, true, 226, 408) +
      tvBar(843, 175, 75, true, 152, 265) +
      tvBar(885, 200, 74, false, 184, 292) +
      tvBar(927, 274, 88, false, 258, 388) +
      tvBar(969, 340, 78, true, 320, 452) +
      tvBar(1011, 232, 108, true, 208, 355) +
      // 第一層圖層：FluxCharts 極簡白/綠/紅三色文字＋矢量徽章
      `<text x="300" y="64" fill="#ffffff" font-size="34" font-weight="800" text-anchor="middle">4H 力竭表態（1～2 根）</text>` +
      `<text x="546" y="472" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">4H EMA50</text>` +
      `<line x1="247" y1="530" x2="365" y2="572" stroke="#ffffff" stroke-width="2.5"/><circle cx="247" cy="530" r="6" fill="#ffffff"/>` +
      `<text x="374" y="579" fill="#ffffff" font-size="21" font-weight="700">1～2 根長影線</text>` +
      badgeOk(554, 572, 15) +
      `<line x1="289" y1="322" x2="372" y2="270" stroke="#ffffff" stroke-width="2.5"/><circle cx="289" cy="322" r="6" fill="#ffffff"/>` +
      `<text x="380" y="277" fill="#ffffff" font-size="21" font-weight="700">強吞噬確認</text>` +
      badgeOk(516, 270, 15) +
      `<text x="900" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">1H EMA50（疊加 OB 質量更高）</text>` +
      `<text x="1146" y="446" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">1H EMA50</text>` +
      `<text x="1126" y="396" fill="#ffffff" font-size="20" font-weight="700" text-anchor="end">未測 OB（加分）</text>` +
      `<line x1="982" y1="435" x2="1032" y2="518" stroke="#ffffff" stroke-width="2.5"/><circle cx="982" cy="435" r="6" fill="#ffffff"/>` +
      `<text x="1040" y="525" fill="#ffffff" font-size="21" font-weight="700">高質量反轉點</text>` +
      badgeOk(1172, 518, 15) +
      badgeNo(738, 609, 15) +
      `<text x="765" y="616" fill="#f23645" font-size="21" font-weight="700">未見煞車力竭前，不盲目進場</text>`
    ),
    caption: "判：4H（1～2 根）與 1H 同步出現長影線或吞噬 K 線即屬高勝率機會（疊加 1H/4H OB 質量更高）；禁：未見煞車力竭前不盲目進場",
    source: { label: "📺 29課・動能回流最新更新 · 06:18", notePath: NOTE_29 },
  },
  rev_5m: {
    imgCode: "REV-05",
    title: "5M BOS 破結構 + OB / OTE ≥ 1:3R",
    svg: wrapSvg16x9(
      `<defs><linearGradient id="rev05-ob-grad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.16"/><stop offset="30%" stop-color="#089981" stop-opacity="0.46"/><stop offset="100%" stop-color="#089981" stop-opacity="0.46"/></linearGradient></defs>` +
      // 左區（主結構圖）
      `<line x1="48" y1="118" x2="780" y2="118" stroke="#089981" stroke-width="2.8" stroke-dasharray="10 7"/>` +
      `<line x1="150" y1="262" x2="780" y2="262" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="9 6"/>` +
      `<rect x="256" y="392" width="510" height="122" fill="url(#rev05-ob-grad)"/>` +
      `<line x1="256" y1="428" x2="766" y2="428" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="6 5"/>` +
      `<line x1="220" y1="572" x2="766" y2="572" stroke="#f23645" stroke-width="2.8"/>` +
      tvBar(88, 330, 74, false, 306, 424) +
      tvBar(130, 262, 68, true, 240, 345) +
      tvBar(172, 310, 78, false, 290, 412) +
      tvBar(214, 388, 72, false, 368, 488) +
      tvBar(256, 392, 98, false, 372, 526) +
      tvBar(298, 286, 126, true, 265, 428) +
      tvBar(340, 178, 108, true, 152, 302) +
      tvBar(382, 200, 68, false, 184, 292) +
      tvBar(424, 268, 74, false, 248, 365) +
      tvBar(466, 342, 80, false, 322, 452) +
      tvBar(508, 360, 74, true, 340, 468) +
      `<line x1="521" y1="428" x2="640" y2="132" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<polyline points="622,144 640,132 645,152" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 中央白線隔板＋右區（兩張極簡圖形化禁止對照）
      `<line x1="815" y1="18" x2="815" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      `<line x1="836" y1="358" x2="1176" y2="358" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>` +
      // 右上小圖：直接飛走不回調 ❌
      `<line x1="860" y1="230" x2="1140" y2="230" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="6 5"/>` +
      tvBar(880, 242, 48, false, 228, 305, 18) +
      tvBar(914, 198, 62, true, 184, 272, 18) +
      tvBar(948, 132, 68, true, 118, 212, 18) +
      tvBar(982, 92, 46, true, 78, 150, 18) +
      badgeNo(1072, 166, 30) +
      // 右下小圖：障礙壓頂 < 1:1.2R / 禁縮損 ❌
      `<line x1="860" y1="438" x2="1140" y2="438" stroke="#f23645" stroke-width="2.5" stroke-dasharray="7 5"/>` +
      tvBar(880, 505, 58, false, 492, 580, 18) +
      tvBar(914, 462, 66, true, 446, 540, 18) +
      `<line x1="860" y1="582" x2="1010" y2="582" stroke="#f23645" stroke-width="2.2"/>` +
      badgeNo(1072, 512, 30) +
      // 第一層圖層：FluxCharts 極簡白/綠/紅三色文字＋矢量徽章
      `<text x="415" y="62" fill="#ffffff" font-size="34" font-weight="800" text-anchor="middle">5M 破結構（BOS）回調 OB / OTE</text>` +
      `<text x="776" y="106" fill="#089981" font-size="20" font-weight="700" text-anchor="end">目標 TP ≥ 1:3R</text>` +
      `<text x="776" y="248" fill="#ffffff" font-size="20" font-weight="700" text-anchor="end">5M BOS 破結構</text>` +
      `<text x="762" y="416" fill="#ffffff" font-size="19" font-weight="700" text-anchor="end">OB（可切 3M）/ OTE 61.8%~79%</text>` +
      `<line x1="521" y1="432" x2="606" y2="486" stroke="#ffffff" stroke-width="2.5"/><circle cx="521" cy="432" r="6.5" fill="#ffffff"/>` +
      `<text x="614" y="493" fill="#ffffff" font-size="21" font-weight="700">掛 Limit 進場</text>` +
      badgeOk(772, 486, 15) +
      `<text x="762" y="606" fill="#f23645" font-size="20" font-weight="700" text-anchor="end">外側 SL（嚴禁縮窄湊數）</text>` +
      badgeNo(914, 56, 17) +
      `<text x="944" y="64" fill="#f23645" font-size="30" font-weight="800">一票否決</text>` +
      `<text x="1008" y="328" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">不回調起飛・不追高</text>` +
      `<text x="1090" y="424" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">障礙 &lt; 1:1.2R</text>` +
      `<text x="1008" y="632" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">空間不足 / 禁縮損湊數</text>`
    ),
    caption: "判：5M 強動能 BOS 且前方空間 ≥ 1:3R；做：回調未測 OB（可切 3M）或 OTE 61.8%～79% 掛限價",
    guardrail: "不回調直接起飛不追高；前方障礙拉不出 1:1~1.2R 或靠縮窄止損湊數一律跳過。",
    source: { label: "📺 29課・動能回流最新更新 · 08:49 / v5_day2 · 15:01", notePath: NOTE_29 },
  },
  rev_tl_entry: {
    imgCode: "REV-10",
    title: "進場執行｜4H/1H 力竭 → 5M BOS 回調未測 OB（可切 3M）/ OTE",
    svg: wrapSvg16x9(
      `<defs>` +
      `<linearGradient id="rev07-ob1-grad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.16"/><stop offset="30%" stop-color="#089981" stop-opacity="0.44"/><stop offset="100%" stop-color="#089981" stop-opacity="0.44"/></linearGradient>` +
      `<linearGradient id="rev07-ob2-grad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.16"/><stop offset="30%" stop-color="#089981" stop-opacity="0.44"/><stop offset="100%" stop-color="#089981" stop-opacity="0.44"/></linearGradient>` +
      `</defs>` +
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：常規執行（先 4H/1H 力竭長影線/吞噬 → 5M BOS → 回調未測 OB 可切 3M）
      `<line x1="76" y1="252" x2="560" y2="252" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<rect x="148" y="376" width="390" height="106" fill="url(#rev07-ob1-grad)"/>` +
      tvBar(88, 316, 66, false, 302, 396, 22) +
      tvBar(124, 388, 36, false, 372, 514, 22) +
      tvBar(160, 344, 88, true, 330, 444, 24) +
      tvBar(198, 266, 78, true, 252, 356, 24) +
      tvBar(236, 188, 78, true, 172, 278, 24) +
      tvBar(274, 218, 54, false, 204, 286, 22) +
      tvBar(310, 272, 60, false, 258, 348, 22) +
      tvBar(346, 332, 66, false, 318, 416, 22) +
      `<line x1="357" y1="406" x2="450" y2="170" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<polyline points="434,182 450,170 455,190" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 右欄：高勝率加分（先假突破亞盤高低點＋4H/1H 力竭 → 5M BOS → 回調未測 OB 可切 3M）
      `<line x1="646" y1="472" x2="1156" y2="472" stroke="#f23645" stroke-width="2.4" stroke-dasharray="9 6"/>` +
      `<line x1="744" y1="242" x2="1156" y2="242" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<rect x="760" y="356" width="380" height="96" fill="url(#rev07-ob2-grad)"/>` +
      tvBar(678, 384, 58, false, 370, 456, 22) +
      tvBar(714, 418, 38, false, 404, 548, 22) +
      tvBar(750, 344, 96, true, 330, 452, 24) +
      tvBar(788, 256, 88, true, 242, 356, 24) +
      tvBar(826, 178, 78, true, 162, 268, 24) +
      tvBar(864, 210, 54, false, 196, 278, 22) +
      tvBar(900, 266, 60, false, 252, 342, 22) +
      tvBar(936, 326, 58, false, 312, 402, 22) +
      `<line x1="947" y1="392" x2="1044" y2="160" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<polyline points="1028,172 1044,160 1049,180" fill="none" stroke="#089981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">常規進場（無假突破仍做）</text>` +
      badgeOk(486, 54, 16) +
      `<line x1="135" y1="504" x2="178" y2="592" stroke="#ffffff" stroke-width="2.2"/><circle cx="135" cy="504" r="6" fill="#ffffff"/>` +
      `<text x="186" y="599" fill="#ffffff" font-size="19" font-weight="700">① 4H/1H 力竭影線或吞噬</text>` +
      `<text x="558" y="238" fill="#ffffff" font-size="19" font-weight="700" text-anchor="end">② 5M BOS 破結構</text>` +
      `<text x="546" y="362" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">未測 OB（可切 3M）/ OTE</text>` +
      `<line x1="357" y1="406" x2="386" y2="532" stroke="#ffffff" stroke-width="2.2"/><circle cx="357" cy="406" r="6" fill="#ffffff"/>` +
      `<text x="394" y="539" fill="#ffffff" font-size="19" font-weight="700">③ 回調掛限價</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">亞盤假突破（高勝率加分）</text>` +
      badgeOk(1086, 54, 16) +
      `<text x="1154" y="228" fill="#ffffff" font-size="19" font-weight="700" text-anchor="end">② 5M BOS 破結構</text>` +
      `<text x="1146" y="342" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">未測 OB（可切 3M）/ OTE</text>` +
      `<text x="1154" y="502" fill="#f23645" font-size="19" font-weight="700" text-anchor="end">亞盤低點（或高點）</text>` +
      `<line x1="725" y1="540" x2="770" y2="594" stroke="#ffffff" stroke-width="2.2"/><circle cx="725" cy="540" r="6" fill="#ffffff"/>` +
      `<text x="778" y="601" fill="#ffffff" font-size="19" font-weight="700">① 亞盤假突破＋4H/1H 力竭影線/吞噬</text>`
    ),
    caption: "判：先見 4H/1H 長影線或吞噬（有亞盤假突破為高勝率加分，無仍常規做）；做：5M 破結構（BOS）直接回調未測 OB（可切 3M）或 OTE 61.8%～79% 掛限價",
    guardrail: "未見 4H/1H 力竭訊號前不盲目切入 5M；不回調直接起飛不追高。",
    source: { label: "📺 29課・動能回流最新更新 · 12:59", notePath: NOTE_29 },
  },
  rev_tl_be: {
    imgCode: "REV-11",
    title: "風險砍半至 -0.5R（倉位不變・拉近止損）",
    svg: wrapSvg16x9(
      // 全寬演進：進場 → 達 0.8~1.0R / 連三次受阻 / 通道內小通道 → 強力拉近止損至 -0.5R
      `<line x1="60" y1="210" x2="1140" y2="210" stroke="#089981" stroke-opacity="0.7" stroke-width="2.4" stroke-dasharray="10 6"/>` +
      `<line x1="60" y1="340" x2="1140" y2="340" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<line x1="60" y1="546" x2="520" y2="546" stroke="#f23645" stroke-width="3.2"/>` +
      `<line x1="390" y1="444" x2="1140" y2="444" stroke="#089981" stroke-width="3.2" stroke-dasharray="10 6"/>` +
      // K 線群組（起漲 → 三次受阻震盪／通道內小通道）
      tvBar(110, 340, 68, true, 326, 424, 30) +
      tvBar(156, 268, 72, true, 252, 354, 30) +
      tvBar(202, 224, 44, true, 210, 282, 30) +
      tvBar(248, 228, 42, false, 212, 286, 28) +
      tvBar(292, 244, 42, true, 212, 302, 28) +
      tvBar(336, 248, 40, false, 228, 306, 28) +
      tvBar(380, 246, 44, true, 212, 306, 28) +
      tvBar(424, 250, 38, false, 230, 304, 28) +
      tvBar(468, 248, 42, true, 214, 304, 28) +
      // 通道內小通道邊界斜虛線
      `<line x1="238" y1="214" x2="510" y2="214" stroke="#f23645" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="238" y1="304" x2="510" y2="304" stroke="#f23645" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="6 5"/>` +
      // 3 次受阻向下強回打動態箭頭
      `<line x1="306" y1="158" x2="306" y2="202" stroke="#f23645" stroke-width="3"/><polyline points="296,190 306,202 316,190" fill="none" stroke="#f23645" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<line x1="394" y1="158" x2="394" y2="202" stroke="#f23645" stroke-width="3"/><polyline points="384,190 394,202 404,190" fill="none" stroke="#f23645" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<line x1="482" y1="158" x2="482" y2="202" stroke="#f23645" stroke-width="3"/><polyline points="472,190 482,202 492,190" fill="none" stroke="#f23645" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 右側大動態折線箭頭：受阻 / 達標 ➔ 立即執行砍半
      `<polyline points="530,256 640,256 640,420" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="8 5"/><polyline points="628,404 640,420 652,404" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 強力上推止損線箭頭（-1R ➔ -0.5R）
      `<line x1="450" y1="538" x2="450" y2="456" stroke="#089981" stroke-width="5"/><polyline points="434,476 450,456 466,476" fill="none" stroke="#089981" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="600" y="62" fill="#ffffff" font-size="34" font-weight="800" text-anchor="middle">風險砍半至 -0.5R（倉位不變・拉近止損）</text>` +
      `<text x="1140" y="196" fill="#089981" font-size="21" font-weight="800" text-anchor="end">達 0.8～1.0R 目標區</text>` +
      `<text x="394" y="138" fill="#f23645" font-size="21" font-weight="800" text-anchor="middle">連三次受阻 ／ 退化為通道內小通道</text>` +
      `<text x="664" y="316" fill="#ffffff" font-size="21" font-weight="700">滿足任一條件 ➔ 立刻上移止損</text>` +
      `<text x="60" y="326" fill="#ffffff" font-size="20" font-weight="700">進場 Entry</text>` +
      `<text x="1140" y="428" fill="#089981" font-size="23" font-weight="800" text-anchor="end">新止損 -0.5R（風險砍半）</text>` +
      badgeOk(1162, 420, 14) +
      `<text x="60" y="580" fill="#f23645" font-size="21" font-weight="700">原止損 SL -1R</text>` +
      badgeNo(388, 622, 16) +
      `<text x="414" y="630" fill="#f23645" font-size="22" font-weight="800">動能回流嚴禁過早部分平倉（避免稀釋大 R 倍數）</text>`
    ),
    caption: "做：達 0.8~1.0R、連三次受阻或退化為通道內小通道時拉近止損砍半至 -0.5R（倉位不變）；禁：動能回流嚴禁過早部分平倉",
    guardrail: "動能回流嚴禁過早部分平倉，避免稀釋大 R 倍數。",
    source: { label: "📺 29課 · 08:49 / 1103 直播 · 46:23 · 50:29", notePath: "Allen/回放《直播交易》+ 《交易解剖》/2026 第四季度/《交易直播》1103 - 看 我如何管理A+級別的交易(整理).md" },
  },
  rev_tl_trail: {
    imgCode: "REV-12",
    title: "平價保護（BE）與 1H EMA50 三階移動止損",
    svg: wrapSvg16x9(
      // 嚴格對齊 Allen v5_day2 原意：
      // ① 觸 Pivot 推 BE → ② 沿 1H EMA50「後方（下方）」階梯移損 → ③ 大浮盈升級緊追 1H 結構前低 → 打破 1H 結構鎖利出場
      `<line x1="68" y1="366" x2="420" y2="366" stroke="#089981" stroke-opacity="0.78" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="68" y1="500" x2="302" y2="500" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 6"/>` +
      `<line x1="302" y1="500" x2="456" y2="500" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 5"/>` +
      `<line x1="68" y1="582" x2="338" y2="582" stroke="#f23645" stroke-width="2.6"/>` +
      // 1H EMA50 均線軌道（進場即位於 EMA50 上方回調處）
      `<path d="M140 536 Q580 468 1050 264" fill="none" stroke="#f23645" stroke-width="3.6"/>` +
      // ① 觸 Pivot 瞬間垂直聯動，將 SL 推至 BE
      `<line x1="302" y1="366" x2="302" y2="500" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="5 4"/>` +
      `<line x1="328" y1="576" x2="328" y2="508" stroke="#089981" stroke-width="4"/><polyline points="317,523 328,508 339,523" fill="none" stroke="#089981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      // ② 沿 1H EMA50「後方（下方）」階梯移動止損線＋箭頭
      `<polyline points="456,500 456,474 542,474 542,444 645,444" fill="none" stroke="#089981" stroke-width="2.6" stroke-dasharray="7 4"/>` +
      `<line x1="496" y1="496" x2="496" y2="478" stroke="#089981" stroke-width="3.2"/><polyline points="488,487 496,478 504,487" fill="none" stroke="#089981" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<line x1="590" y1="470" x2="590" y2="448" stroke="#089981" stroke-width="3.2"/><polyline points="582,457 590,448 598,457" fill="none" stroke="#089981" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      // ③ 大浮盈時從 EMA50 後方升級鎖定 1H 結構前低
      `<line x1="662" y1="300" x2="945" y2="300" stroke="#089981" stroke-width="2.8" stroke-dasharray="8 5"/>` +
      `<line x1="742" y1="386" x2="742" y2="308" stroke="#089981" stroke-width="4"/><polyline points="731,323 742,308 753,323" fill="none" stroke="#089981" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      // K 線群組（1H EMA50 回調進場 → 觸 Pivot → 沿 EMA50 創高 → 大浮盈形成 1H 結構前低 → 打破 1H 結構鎖利出場）
      tvBar(210, 496, 56, true, 482, 558, 24) +
      tvBar(250, 438, 58, true, 424, 506, 24) +
      tvBar(290, 354, 84, true, 340, 450, 24) +
      tvBar(330, 360, 42, false, 346, 414, 22) +
      tvBar(370, 396, 38, false, 382, 446, 22) +
      tvBar(410, 346, 82, true, 332, 438, 24) +
      tvBar(450, 278, 68, true, 264, 358, 24) +
      tvBar(490, 284, 52, false, 270, 348, 22) +
      tvBar(530, 256, 78, true, 242, 344, 24) +
      tvBar(570, 188, 68, true, 174, 266, 24) +
      tvBar(610, 196, 54, false, 182, 264, 22) +
      tvBar(650, 248, 40, false, 234, 300, 22) +
      tvBar(690, 208, 80, true, 194, 298, 24) +
      tvBar(730, 134, 74, true, 120, 218, 24) +
      tvBar(770, 106, 32, true, 92, 148, 24) +
      // 後續價格回落打破 1H 結構前低，交由移動止損鎖利出場
      tvBar(836, 122, 52, false, 108, 188, 22) +
      tvBar(874, 174, 76, false, 160, 264, 22) +
      tvBar(912, 250, 82, false, 236, 346, 22) +
      // 關鍵互動節點圓點（進場、觸 Pivot、1H 結構前低、打破 1H 結構出場）
      `<circle cx="222" cy="500" r="6" fill="#ffffff"/>` +
      `<circle cx="302" cy="366" r="6.5" fill="#ffffff"/>` +
      `<circle cx="662" cy="300" r="6.5" fill="#ffffff"/>` +
      `<circle cx="923" cy="300" r="6.5" fill="#ffffff"/>` +
      // 第一層圖層：純白/綠/紅無陰影黑體文字＋矢量徽章
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">平價保護（BE）與 1H EMA50 三階移動止損</text>` +
      `<text x="48" y="352" fill="#089981" font-size="19" font-weight="800">Pivot 樞軸線</text>` +
      `<text x="48" y="464" fill="#ffffff" font-size="18" font-weight="700">① 觸 Pivot 瞬間</text>` +
      `<text x="48" y="490" fill="#089981" font-size="19" font-weight="800">推 BE 平價保護</text>` +
      badgeOk(182, 483, 12) +
      `<text x="48" y="610" fill="#f23645" font-size="18" font-weight="700">原止損 SL</text>` +
      `<line x1="542" y1="474" x2="542" y2="538" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.8" stroke-dasharray="4 4"/>` +
      `<text x="542" y="562" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">② 沿 1H EMA50 後方階梯移損</text>` +
      `<line x1="776" y1="300" x2="800" y2="412" stroke="#ffffff" stroke-opacity="0.65" stroke-width="2"/><circle cx="776" cy="300" r="4.5" fill="#ffffff"/>` +
      `<text x="808" y="419" fill="#089981" font-size="19" font-weight="800">③ 大浮盈緊追 1H 結構前低</text>` +
      `<text x="808" y="96" fill="#089981" font-size="19" font-weight="800">大浮盈・不設固定止盈</text>` +
      `<text x="1056" y="254" fill="#f23645" font-size="19" font-weight="700">1H EMA50</text>` +
      `<line x1="923" y1="300" x2="956" y2="300" stroke="#ffffff" stroke-width="2.2"/>` +
      `<text x="962" y="307" fill="#ffffff" font-size="18" font-weight="800">打破 1H 結構鎖利出場</text>` +
      badgeOk(1164, 300, 12) +
      badgeNo(360, 636, 14) +
      `<text x="384" y="643" fill="#f23645" font-size="19" font-weight="800">不提前手動平倉，交給移動止損讓利潤奔跑</text>`
    ),
    caption: "做：觸首個 Pivot 樞軸線推平價保護（BE）；做：沿 1H EMA50 後方移損，大浮盈緊追 1H 結構前低／高",
    guardrail: "不設固定止盈天花板，交給移動止損直到打破 1H 結構才離場。",
    source: { label: "📺 v5_day2 · 21:02 / 1:34:00", notePath: NOTE_V5_D2 },
  },
  rev_tl_time_exit: {
    imgCode: "REV-13",
    title: "8 小時時間止損｜橫盤無動能主動離場",
    svg: wrapSvg16x9(
      `<defs><linearGradient id="rev13-ob" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.16"/><stop offset="100%" stop-color="#089981" stop-opacity="0.34"/></linearGradient></defs>` +
      `<line x1="600" y1="88" x2="600" y2="625" stroke="#ffffff" stroke-width="2.5" stroke-opacity="0.6"/>` +
      // 左欄：橫盤滿 8 根 1H K 線無動能 → 主動平倉離場
      `<rect x="66" y="344" width="490" height="72" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="7 5"/>` +
      `<line x1="66" y1="448" x2="556" y2="448" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(88, 366, 42, true, 354, 418, 22) +
      tvBar(132, 372, 34, false, 358, 416, 22) +
      tvBar(176, 368, 36, true, 356, 412, 22) +
      tvBar(220, 374, 32, false, 360, 414, 22) +
      tvBar(264, 366, 38, true, 354, 412, 22) +
      tvBar(308, 372, 34, false, 358, 414, 22) +
      tvBar(352, 368, 36, true, 356, 412, 22) +
      tvBar(396, 374, 34, false, 360, 416, 22) +
      // 右側掃損後才飛（示意久盤先掃再飛風險）
      tvBar(454, 402, 56, false, 392, 468, 22) +
      tvBar(496, 290, 128, true, 276, 428, 22) +
      `<line x1="88" y1="306" x2="88" y2="322" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2"/><line x1="418" y1="306" x2="418" y2="322" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2"/><line x1="88" y1="314" x2="418" y2="314" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2"/>` +
      `<circle cx="407" cy="390" r="6" fill="#ffffff"/><line x1="407" y1="390" x2="310" y2="508" stroke="#ffffff" stroke-width="2"/>` +
      // 右欄：OB 屢觸不彈 → 主動保本離場
      `<rect x="656" y="366" width="470" height="84" fill="url(#rev13-ob)"/>` +
      `<line x1="656" y1="490" x2="1126" y2="490" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(688, 292, 74, true, 278, 378, 24) +
      tvBar(738, 346, 56, false, 332, 416, 24) +
      tvBar(788, 328, 44, true, 316, 396, 24) +
      tvBar(838, 352, 52, false, 340, 418, 24) +
      tvBar(888, 336, 42, true, 324, 398, 24) +
      tvBar(938, 356, 54, false, 342, 422, 24) +
      tvBar(998, 404, 102, false, 392, 514, 24) +
      `<circle cx="950" cy="398" r="6" fill="#ffffff"/><line x1="950" y1="398" x2="890" y2="516" stroke="#ffffff" stroke-width="2"/>` +
      // 第一層文字
      `<text x="600" y="54" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">8 小時時間止損｜無動能即主動平倉離場</text>` +
      `<text x="310" y="138" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">情境 ① 橫盤滿 8 根 1H 無動能</text>` +
      `<text x="253" y="298" fill="#ffffff" font-size="19" font-weight="800" text-anchor="middle">連走 8 根 1H（8 小時）橫盤不推</text>` +
      `<text x="66" y="472" fill="#f23645" font-size="18" font-weight="800">原止損 SL</text>` +
      `<text x="310" y="532" fill="#ffffff" font-size="20" font-weight="800" text-anchor="middle">第 8 根收線主動保本離場</text>` +
      badgeOk(454, 525, 14) +
      `<text x="310" y="570" fill="#f23645" font-size="18" font-weight="700" text-anchor="middle">久盤「先掃損再飛」遠高於早平直接飛</text>` +
      `<text x="890" y="138" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">情境 ② OB 屢觸不彈（動能消耗）</text>` +
      `<text x="890" y="346" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">多次回調 OB 卻無法衝出</text>` +
      `<text x="656" y="514" fill="#f23645" font-size="18" font-weight="800">原止損 SL</text>` +
      `<text x="890" y="538" fill="#ffffff" font-size="20" font-weight="800" text-anchor="middle">主動手動平倉（優於減半硬扛）</text>` +
      badgeOk(1062, 531, 14) +
      badgeNo(340, 636, 14) +
      `<text x="364" y="643" fill="#f23645" font-size="19" font-weight="800">嚴禁於死寂橫盤將止損減半硬扛，消耗心態且易被掃損</text>`
    ),
    caption: "判：進場後連走 8 根 1H 無動能，或 OB 屢觸無法衝出；做：立即主動手動平倉保本離場",
    guardrail: "久盤先掃損再飛的機率遠高於離場後直接飛，勿減半硬扛。",
    source: { label: "📺 0724 解剖 · 09:46 / 23:13", notePath: NOTE_0724 },
  },

  sq_sub_1: {
    imgCode: "BRK-07",
    title: "① 內縮直破昨高低（0721 最高勝算）",
    svg: wrapSvg16x9(
      // 全寬實盤操作：PDH/PDL 內 15~100K 窄箱（8/21 順排）→ 撕裂最長影線直破 → 回調結構 Limit 進場＋SL 放窄箱底外側＋TP ≥1:2R
      `<line x1="68" y1="260" x2="1132" y2="260" stroke="#f23645" stroke-width="2.4" stroke-dasharray="9 6"/>` +
      `<line x1="68" y1="134" x2="1132" y2="134" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<line x1="68" y1="546" x2="1132" y2="546" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<rect x="242" y="294" width="420" height="90" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="7 5"/>` +
      `<line x1="242" y1="396" x2="900" y2="396" stroke="#f23645" stroke-width="2.4"/>` +
      `<line x1="242" y1="296" x2="730" y2="296" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="5 4"/>` +
      `<path d="M80 510 Q380 442 880 326" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<path d="M80 546 Q380 478 880 366" fill="none" stroke="#f23645" stroke-width="3"/>` +
      tvBar(96, 446, 52, true, 434, 510, 22) +
      tvBar(142, 392, 58, true, 378, 462, 22) +
      tvBar(188, 338, 56, true, 324, 406, 22) +
      tvBar(258, 312, 52, true, 296, 376, 22) +
      tvBar(304, 322, 46, false, 304, 380, 22) +
      tvBar(350, 310, 54, true, 296, 376, 22) +
      tvBar(396, 320, 48, false, 304, 380, 22) +
      tvBar(442, 312, 52, true, 296, 376, 22) +
      tvBar(488, 324, 46, false, 306, 382, 22) +
      tvBar(534, 310, 54, true, 296, 376, 22) +
      tvBar(580, 320, 46, false, 304, 380, 22) +
      tvBar(626, 312, 50, true, 298, 374, 22) +
      tvBar(698, 186, 134, true, 172, 334, 24) +
      tvBar(752, 214, 72, false, 200, 296, 22) +
      tvBar(804, 146, 86, true, 134, 246, 24) +
      `<circle cx="763" cy="292" r="6" fill="#ffffff"/><line x1="763" y1="292" x2="880" y2="288" stroke="#ffffff" stroke-width="2"/>` +
      `<circle cx="453" cy="296" r="5.5" fill="#ffffff"/><line x1="453" y1="296" x2="453" y2="196" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="826" y1="176" x2="926" y2="144" stroke="#089981" stroke-width="3" stroke-dasharray="7 4"/><polyline points="910,139 926,144 915,158" fill="none" stroke="#089981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層文字
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">① 內縮直破昨高低（0721 最高勝算）</text>` +
      `<text x="1128" y="122" fill="#089981" font-size="19" font-weight="800" text-anchor="end">TP 目標（≥ 1:2R）</text>` +
      `<text x="1128" y="248" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">昨日高點 PDH（或 PDL）</text>` +
      `<text x="1128" y="572" fill="#ffffff" font-size="17" font-weight="700" text-anchor="end">昨日低點 PDL</text>` +
      `<text x="453" y="184" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">15～100K 窄箱（≥ 3 觸＋最長影線）</text>` +
      `<text x="888" y="294" fill="#089981" font-size="19" font-weight="800">結構掛 Limit 進場</text>` +
      badgeOk(1078, 287, 13) +
      `<text x="900" y="422" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">SL 放壓縮結構外側</text>` +
      `<text x="896" y="338" fill="#ffffff" font-size="17" font-weight="700">8EMA / 21EMA 順排</text>`
    ),
    caption: "判：PDH/PDL 內形成 15～100 根窄幅壓縮（≥3 觸）；做：強動能大實體撕裂最長影線直接破出",
    source: { label: "📺 0721 直播新規 · 21:16 · 21:51", notePath: NOTE_0721_RAW },
  },
  sq_sub_2: {
    imgCode: "BRK-08",
    title: "② 外側二次壓縮再破位",
    svg: wrapSvg16x9(
      // 全寬實盤操作：衝出 PDH 外側 → 形成 3~5K 窄箱（貼 8EMA）→ 破位進場＋SL 放窄箱底外側＋TP ≥1:2R
      `<line x1="68" y1="436" x2="1132" y2="436" stroke="#f23645" stroke-width="2.4" stroke-dasharray="9 6"/>` +
      `<line x1="68" y1="126" x2="1132" y2="126" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<rect x="406" y="266" width="318" height="82" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="7 5"/>` +
      `<line x1="406" y1="362" x2="960" y2="362" stroke="#f23645" stroke-width="2.4"/>` +
      `<path d="M100 520 Q480 426 960 298" fill="none" stroke="#ffffff" stroke-width="3.2"/>` +
      `<path d="M100 556 Q480 466 960 344" fill="none" stroke="#f23645" stroke-width="3"/>` +
      tvBar(110, 456, 54, true, 442, 524, 22) +
      tvBar(162, 396, 64, true, 382, 472, 22) +
      tvBar(214, 338, 62, true, 324, 412, 22) +
      tvBar(266, 282, 58, true, 268, 354, 22) +
      tvBar(318, 296, 42, false, 282, 350, 22) +
      tvBar(424, 284, 46, true, 270, 344, 22) +
      tvBar(472, 294, 42, false, 278, 348, 22) +
      tvBar(520, 282, 46, true, 270, 342, 22) +
      tvBar(568, 292, 44, false, 276, 346, 22) +
      tvBar(616, 284, 46, true, 270, 344, 22) +
      tvBar(664, 294, 42, false, 278, 346, 22) +
      tvBar(746, 174, 124, true, 160, 310, 24) +
      tvBar(798, 206, 54, false, 192, 274, 22) +
      tvBar(850, 138, 76, true, 126, 226, 24) +
      `<circle cx="227" cy="368" r="5.5" fill="#ffffff"/><line x1="227" y1="368" x2="180" y2="236" stroke="#ffffff" stroke-width="2"/>` +
      `<circle cx="568" cy="270" r="5.5" fill="#ffffff"/><line x1="568" y1="270" x2="568" y2="188" stroke="#ffffff" stroke-width="2"/>` +
      `<circle cx="809" cy="264" r="6" fill="#ffffff"/><line x1="809" y1="264" x2="914" y2="254" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="872" y1="154" x2="964" y2="134" stroke="#089981" stroke-width="3" stroke-dasharray="7 4"/>` +
      // 第一層文字
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">② 外側二次壓縮再破位</text>` +
      `<text x="1128" y="114" fill="#089981" font-size="19" font-weight="800" text-anchor="end">TP 目標（≥ 1:2R）</text>` +
      `<text x="180" y="222" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">① 先衝出邊界外側</text>` +
      `<text x="568" y="176" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">② 外側 3～5 根窄箱（貼 8EMA）</text>` +
      `<text x="922" y="260" fill="#089981" font-size="19" font-weight="800">③ 結構 / 破位進場</text>` +
      badgeOk(1108, 253, 13) +
      `<text x="960" y="388" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">SL 放外側窄箱底端</text>` +
      `<text x="1128" y="464" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">昨日高點 PDH（或 PDL）</text>` +
      badgeNo(340, 616, 14) +
      `<text x="364" y="623" fill="#f23645" font-size="19" font-weight="800">8EMA 若遠離脫節禁追，純內部震盪一律跳過</text>`
    ),
    caption: "判：先衝出 PDH/PDL 外側形成 3～5 根以上窄箱；做：確認緊貼 8EMA 蓄力後再破位",
    source: { label: "📺 0721 直播新規 · 23:04", notePath: NOTE_0721_RAW },
  },
  sq_sub_3: {
    imgCode: "BRK-09",
    title: "③ 假破回內壓縮反轉（1:4）",
    svg: wrapSvg16x9(
      // 全寬實盤操作：衝破 PDH → 跌回區間內縮 → 第1框碰8/21＋第2框貼8EMA → 破位/結構進場＋SL放窄箱頂外側＋TP 1:4
      `<line x1="68" y1="220" x2="1132" y2="220" stroke="#f23645" stroke-width="2.4" stroke-dasharray="9 6"/>` +
      `<line x1="440" y1="274" x2="960" y2="274" stroke="#f23645" stroke-width="2.4"/>` +
      `<line x1="68" y1="574" x2="1132" y2="574" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<rect x="440" y="290" width="320" height="84" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="7 5"/>` +
      `<path d="M280 180 Q540 240 940 374" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<path d="M280 150 Q540 206 940 332" fill="none" stroke="#f23645" stroke-width="3"/>` +
      tvBar(110, 290, 68, true, 276, 372, 22) +
      tvBar(164, 224, 68, true, 210, 304, 22) +
      tvBar(218, 146, 80, true, 132, 240, 22) +
      tvBar(272, 154, 96, false, 138, 264, 22) +
      tvBar(326, 250, 74, false, 236, 338, 22) +
      tvBar(454, 308, 46, false, 294, 368, 22) +
      tvBar(502, 316, 42, true, 300, 368, 22) +
      tvBar(550, 306, 48, false, 294, 368, 22) +
      tvBar(598, 314, 44, true, 298, 368, 22) +
      tvBar(646, 308, 46, false, 294, 366, 22) +
      tvBar(694, 314, 42, true, 298, 366, 22) +
      tvBar(788, 352, 142, false, 338, 508, 24) +
      tvBar(842, 462, 74, false, 448, 550, 22) +
      `<circle cx="284" cy="220" r="6" fill="#ffffff"/><line x1="284" y1="220" x2="352" y2="128" stroke="#ffffff" stroke-width="2"/>` +
      `<circle cx="600" cy="290" r="5.5" fill="#ffffff"/><line x1="600" y1="290" x2="600" y2="438" stroke="#ffffff" stroke-width="2"/>` +
      `<circle cx="799" cy="374" r="6" fill="#ffffff"/><line x1="799" y1="374" x2="902" y2="410" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="876" y1="510" x2="948" y2="564" stroke="#089981" stroke-width="3" stroke-dasharray="8 5"/><polyline points="932,566 948,564 943,548" fill="none" stroke="#089981" stroke-width="3"/>` +
      // 第一層文字
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">③ 假破回內壓縮反轉（可抓 1:4）</text>` +
      `<text x="1128" y="206" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">昨日高點 PDH（或 PDL）</text>` +
      `<text x="360" y="124" fill="#f23645" font-size="18" font-weight="800">① 衝破昨高後強動能跌回區間內</text>` +
      `<text x="960" y="262" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">SL 放窄箱頂端外側</text>` +
      `<text x="600" y="462" fill="#ffffff" font-size="18" font-weight="700" text-anchor="middle">② 第 1 框碰 8/21＋第 2 框貼 8EMA 無障</text>` +
      `<text x="910" y="416" fill="#089981" font-size="19" font-weight="800">③ 破位結構進場</text>` +
      badgeOk(1082, 409, 13) +
      `<text x="1128" y="602" fill="#089981" font-size="19" font-weight="800" text-anchor="end">TP 目標：反轉大 R（1:4）</text>`
    ),
    caption: "判：衝破 PDH/PDL 後強動能跌回內部壓縮，且第 2 時框貼 8EMA 無障；做：第 1 時框碰 8/21 EMA 順排抓 1:4 反轉",
    source: { label: "📺 0721 直播新規 · 23:39", notePath: NOTE_0721_RAW },
  },
  sq_sub_4: {
    imgCode: "BRK-10",
    title: "逆大框短打（止盈鎖死 OB）",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝空間 ≥ 1:2R 合法短打 ✅ ｜ 右＝空間不足 1:2R 或雙障礙 跳過 ❌
      `<defs>` +
      `<linearGradient id="brk01-l-ob" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#f23645" stop-opacity="0.16"/><stop offset="100%" stop-color="#f23645" stop-opacity="0.44"/></linearGradient>` +
      `<linearGradient id="brk01-r-ob" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#f23645" stop-opacity="0.16"/><stop offset="100%" stop-color="#f23645" stop-opacity="0.44"/></linearGradient>` +
      `</defs>` +
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：空間 ≥ 1:2R
      `<rect x="74" y="138" width="460" height="62" fill="url(#brk01-l-ob)"/>` +
      `<line x1="74" y1="200" x2="534" y2="200" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="74" y1="454" x2="496" y2="454" stroke="#ffffff" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="74" y1="564" x2="410" y2="564" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(100, 466, 48, true, 452, 526, 22) +
      tvBar(140, 456, 44, false, 444, 512, 22) +
      tvBar(180, 462, 42, true, 448, 514, 22) +
      tvBar(228, 366, 92, true, 352, 470, 24) +
      tvBar(276, 282, 84, true, 268, 378, 24) +
      tvBar(324, 204, 78, true, 194, 294, 24) +
      `<line x1="418" y1="208" x2="418" y2="446" stroke="#089981" stroke-width="3.2"/><polyline points="408,224 418,208 428,224" fill="none" stroke="#089981" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<line x1="418" y1="462" x2="418" y2="556" stroke="#f23645" stroke-width="3.2"/>` +
      // 右欄：距離不足 1:2R
      `<rect x="666" y="302" width="460" height="62" fill="url(#brk01-r-ob)"/>` +
      `<line x1="666" y1="364" x2="1126" y2="364" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="666" y1="454" x2="1088" y2="454" stroke="#ffffff" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="666" y1="564" x2="1002" y2="564" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(710, 466, 48, true, 452, 526, 22) +
      tvBar(750, 456, 44, false, 444, 512, 22) +
      tvBar(790, 462, 42, true, 448, 514, 22) +
      tvBar(838, 392, 64, true, 376, 468, 24) +
      badgeNo(1038, 408, 30) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">逆大框鎖 OB ≥ 1:2R</text>` +
      badgeOk(464, 54, 16) +
      `<text x="530" y="176" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">第 3/4 框反向：最近 OB（止盈目標）</text>` +
      `<text x="436" y="336" fill="#089981" font-size="22" font-weight="800">空間 ≥ 1:2R</text>` +
      `<text x="410" y="592" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">外側 SL</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">空間不足 / 雙障礙</text>` +
      badgeNo(1056, 54, 16) +
      `<text x="1122" y="340" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">反向 OB 過近（&lt; 1:2R）</text>` +
      `<text x="900" y="608" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">空間不足或雙障礙一律跳過</text>`
    ),
    caption: "判：第 3／4 時框均線反向，進場前量至最近反向 OB；做：空間 ≥ 1:2R 方可短打",
    guardrail: "逆大框距離 OB 不足 1:2R 一律放棄。",
    source: { label: "📺 v5_day3_動能壓縮破位 · 00:07 / 10:39", notePath: NOTE_V5_D3 },
  },
  sq_sub_ban: {
    imgCode: "BRK-11",
    title: "純內部震盪（100% 跳過）",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝全程卡 PDH/PDL 內部震盪（11 根 tvBar）❌ ｜ 右＝遠離 8EMA 貼臉 4H 200EMA ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：純內部震盪
      `<line x1="74" y1="210" x2="544" y2="210" stroke="#f23645" stroke-width="2.4" stroke-dasharray="8 6"/>` +
      `<line x1="74" y1="490" x2="544" y2="490" stroke="#f23645" stroke-width="2.4" stroke-dasharray="8 6"/>` +
      tvBar(96, 330, 82, true, 314, 424, 22) +
      tvBar(148, 250, 80, true, 236, 344, 22) +
      tvBar(200, 260, 108, false, 246, 382, 22) +
      tvBar(252, 368, 86, false, 354, 466, 22) +
      tvBar(304, 312, 86, true, 298, 412, 22) +
      tvBar(356, 264, 54, true, 250, 332, 22) +
      tvBar(408, 290, 96, false, 276, 400, 22) +
      tvBar(460, 356, 68, false, 342, 438, 22) +
      badgeNo(310, 350, 30) +
      // 右欄：遠離 8EMA 貼 4H 200SMA
      `<line x1="656" y1="226" x2="1126" y2="226" stroke="#f23645" stroke-width="3"/>` +
      `<path d="M670 510 Q890 458 1110 388" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      tvBar(710, 426, 52, true, 412, 492, 22) +
      tvBar(766, 356, 72, true, 342, 442, 24) +
      tvBar(822, 286, 72, true, 272, 372, 24) +
      tvBar(878, 238, 56, true, 228, 308, 24) +
      tvBar(934, 246, 48, false, 232, 306, 24) +
      badgeNo(1038, 286, 30) +
      // 第一層文字
      `<text x="275" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">純內部震盪未破出</text>` +
      badgeNo(454, 54, 16) +
      `<text x="540" y="196" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">PDH 昨日高點</text>` +
      `<text x="540" y="518" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">PDL 昨日低點</text>` +
      `<text x="310" y="582" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">未破出邊界只會震盪・100% 跳過</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">遠離 8EMA 貼 200SMA</text>` +
      badgeNo(1090, 54, 16) +
      `<text x="1122" y="212" fill="#f23645" font-size="19" font-weight="800" text-anchor="end">4H 200SMA 強阻力</text>` +
      `<text x="1108" y="424" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">8EMA 遠遠落後</text>` +
      `<text x="900" y="582" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">空間封死・堅決跳過</text>`
    ),
    caption: "判：全程卡在 PDH/PDL 內來回震盪，且遠離 8EMA 貼臉 4H 200SMA",
    guardrail: "嚴禁在昨日高低內對賭區間邊界，100% 跳過。",
    source: { label: "📺 0721 直播新規 · 23:04", notePath: NOTE_0721_RAW },
  },
  sq_path: {
    imgCode: "BRK-03",
    title: "0721 三大合法路徑檢核",
    svg: wrapSvg16x9(
      // 三欄純 K 線波段對比（無文字盒）：① 昨高低內縮直破 ｜ ② 外側二次壓縮再破 ｜ ③ 假破回內反轉 1:4
      `<line x1="400" y1="88" x2="400" y2="610" stroke="#ffffff" stroke-width="2.5" stroke-opacity="0.65"/>` +
      `<line x1="800" y1="88" x2="800" y2="610" stroke="#ffffff" stroke-width="2.5" stroke-opacity="0.65"/>` +
      // 欄 1：內縮直破
      `<line x1="48" y1="274" x2="366" y2="274" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<rect x="74" y="314" width="144" height="68" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="6 4"/>` +
      tvBar(88, 326, 42, true, 316, 378, 18) +
      tvBar(122, 334, 36, false, 322, 378, 18) +
      tvBar(156, 324, 42, true, 316, 376, 18) +
      tvBar(190, 332, 36, false, 320, 376, 18) +
      tvBar(240, 188, 134, true, 174, 332, 22) +
      `<line x1="252" y1="184" x2="320" y2="146" stroke="#089981" stroke-width="2.8" stroke-dasharray="6 4"/><polyline points="304,142 320,146 312,160" fill="none" stroke="#089981" stroke-width="2.8"/>` +
      // 欄 2：外側二次壓縮
      `<line x1="434" y1="396" x2="766" y2="396" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<rect x="520" y="276" width="130" height="58" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="6 4"/>` +
      tvBar(454, 344, 90, true, 330, 446, 20) +
      tvBar(534, 286, 36, false, 276, 332, 18) +
      tvBar(568, 284, 36, true, 276, 330, 18) +
      tvBar(602, 288, 34, false, 278, 332, 18) +
      tvBar(668, 168, 114, true, 154, 294, 22) +
      `<line x1="680" y1="166" x2="740" y2="132" stroke="#089981" stroke-width="2.8" stroke-dasharray="6 4"/><polyline points="724,128 740,132 732,146" fill="none" stroke="#089981" stroke-width="2.8"/>` +
      // 欄 3：假破回內反轉
      `<line x1="834" y1="264" x2="1152" y2="264" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<rect x="936" y="302" width="112" height="54" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="6 4"/>` +
      tvBar(850, 210, 82, true, 196, 304, 20) +
      tvBar(886, 220, 96, false, 204, 330, 20) +
      tvBar(948, 312, 34, false, 302, 354, 18) +
      tvBar(982, 314, 32, true, 304, 354, 18) +
      tvBar(1016, 310, 34, false, 302, 352, 18) +
      tvBar(1070, 346, 134, false, 332, 492, 22) +
      `<line x1="1082" y1="484" x2="1138" y2="534" stroke="#089981" stroke-width="2.8" stroke-dasharray="6 4"/><polyline points="1122,534 1138,534 1135,518" fill="none" stroke="#089981" stroke-width="2.8"/>` +
      // 第一層文字
      `<text x="600" y="54" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">0721 動能壓縮破位三大合法路徑</text>` +
      `<text x="180" y="114" fill="#ffffff" font-size="22" font-weight="800" text-anchor="middle">① 昨高低內縮直破</text>` +
      badgeOk(306, 107, 13) +
      `<text x="200" y="534" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">最高勝算與盈虧比</text>` +
      `<text x="580" y="114" fill="#ffffff" font-size="22" font-weight="800" text-anchor="middle">② 外側二次壓縮再破</text>` +
      badgeOk(718, 107, 13) +
      `<text x="600" y="534" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">外側 3～5K 緊貼 8EMA</text>` +
      `<text x="980" y="114" fill="#ffffff" font-size="22" font-weight="800" text-anchor="middle">③ 假破回內反轉 1:4</text>` +
      badgeOk(1118, 107, 13) +
      `<text x="1000" y="534" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">第 1 框 8/21＋第 2 框 8EMA</text>` +
      badgeNo(340, 634, 14) +
      `<text x="364" y="641" fill="#f23645" font-size="19" font-weight="800">純在昨日高低內壓縮未突破者，只會震盪一律跳過</text>`
    ),
    caption: "判：只做昨高內直破、昨高外二次壓縮、假破回內反轉；做：進場前必對齊三路徑之一",
    source: { label: "📺 0721 直播新規 · 21:16 · 23:04 · 23:39", notePath: NOTE_0721_RAW },
  },
  sq_box: {
    imgCode: "BRK-04",
    title: "15～100 根窄箱 ＋ 8/21 EMA 順排",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝15~100K 影線點觸＋8/21 順排緊貼 ✅ ｜ 右＝超 100K / 8/21 交叉 / 遠離 8EMA ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：合法蓄力
      `<rect x="120" y="220" width="380" height="92" fill="none" stroke="#089981" stroke-width="2" stroke-dasharray="7 5"/>` +
      `<path d="M80 480 Q290 425 530 340" fill="none" stroke="#ffffff" stroke-width="3.2"/>` +
      `<path d="M80 526 Q290 472 530 388" fill="none" stroke="#f23645" stroke-width="3"/>` +
      tvBar(140, 240, 54, true, 222, 304, 22) +
      tvBar(188, 250, 48, false, 232, 306, 22) +
      tvBar(236, 242, 52, true, 222, 304, 22) +
      tvBar(284, 252, 46, false, 234, 306, 22) +
      tvBar(332, 240, 54, true, 222, 304, 22) +
      tvBar(380, 250, 46, false, 232, 304, 22) +
      tvBar(428, 242, 52, true, 222, 302, 22) +
      `<circle cx="151" cy="222" r="5.5" fill="#089981"/><circle cx="343" cy="222" r="5.5" fill="#089981"/><circle cx="439" cy="222" r="5.5" fill="#089981"/>` +
      // 右欄：寬幅超 100 根或均線交叉遠離
      `<path d="M670 430 Q840 370 1100 410" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<path d="M670 400 Q840 420 1100 375" fill="none" stroke="#f23645" stroke-width="3"/>` +
      tvBar(690, 256, 98, true, 240, 368, 22) +
      tvBar(746, 286, 110, false, 270, 412, 22) +
      tvBar(802, 238, 108, true, 224, 360, 22) +
      tvBar(858, 274, 118, false, 260, 404, 22) +
      tvBar(914, 248, 96, true, 232, 358, 22) +
      tvBar(970, 282, 108, false, 268, 402, 22) +
      badgeNo(1062, 326, 28) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">15～100K ＋ 8/21 順排</text>` +
      badgeOk(474, 54, 16) +
      `<text x="310" y="196" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">影線對影線 ≥ 3 次點觸</text>` +
      `<text x="530" y="330" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">8EMA 緊貼</text>` +
      `<text x="530" y="418" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">21EMA 順排無交叉</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">寬幅 / 交叉 / 遠離 8EMA</text>` +
      badgeNo(1082, 54, 16) +
      `<text x="900" y="544" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">&lt;15K、&gt;100K 寬幅或 8/21 交叉 → 跳過</text>`
    ),
    caption: "判：Shift 量測 15～100 根 K（≥3 次觸碰）；做：入場與第 1/2 框 8/21 EMA 順排且緊貼 8EMA",
    source: { label: "📺 v5_day3_動能壓縮破位 · 05:46 / 10:39", notePath: NOTE_V5_D3 },
  },
  sq_brk: {
    imgCode: "BRK-05",
    title: "撕裂最長影線 ＋ 收盤掛 Limit",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝0721 大實體超越最長影線收盤掛結構 Limit ✅ ｜ 右＝原版市價進收 Pinbar 秒平 ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：0721 收盤結構掛 Limit
      `<line x1="74" y1="316" x2="544" y2="316" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      tvBar(96, 360, 56, true, 316, 430, 22) +
      tvBar(146, 370, 54, false, 336, 438, 22) +
      tvBar(196, 362, 52, true, 332, 428, 22) +
      tvBar(256, 198, 162, true, 184, 374, 26) +
      tvBar(316, 246, 70, false, 232, 326, 22) +
      tvBar(366, 166, 84, true, 152, 264, 24) +
      `<circle cx="327" cy="316" r="6" fill="#ffffff"/><line x1="327" y1="316" x2="366" y2="472" stroke="#ffffff" stroke-width="2.2"/>` +
      `<line x1="382" y1="224" x2="480" y2="132" stroke="#089981" stroke-width="3" stroke-dasharray="8 5"/><polyline points="462,129 480,132 476,150" fill="none" stroke="#089981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 右欄：市價追入反轉收 Pinbar
      `<line x1="666" y1="316" x2="1126" y2="316" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      tvBar(706, 360, 56, true, 316, 430, 22) +
      tvBar(756, 370, 54, false, 336, 438, 22) +
      tvBar(806, 362, 52, true, 332, 428, 22) +
      tvBar(872, 316, 42, false, 186, 372, 26) +
      tvBar(924, 362, 74, false, 348, 450, 24) +
      badgeNo(1038, 290, 30) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">收盤結構掛 Limit</text>` +
      badgeOk(454, 54, 16) +
      `<text x="540" y="304" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">區間最長影線邊界</text>` +
      `<text x="374" y="480" fill="#ffffff" font-size="19" font-weight="700">掛回調結構 Limit（非昨高低）</text>` +
      `<text x="310" y="566" fill="#089981" font-size="18" font-weight="800" text-anchor="middle">15M+ 有 79% 不回調・踏空禁追單</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">反轉收 Pinbar 秒平</text>` +
      badgeNo(1062, 54, 16) +
      `<text x="900" y="544" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">市價進場若收拒絕長影線 → 零情緒秒平</text>`
    ),
    caption: "判：突破大實體收盤須超越區間最長影線；做：邊界掛 Limit 等回調，市價進收 Pinbar 秒平",
    source: { label: "📺 v5_day3_動能壓縮破位 · 15:42 / 0721", notePath: NOTE_V5_D3 },
  },
  sq_obs: {
    imgCode: "BRK-06",
    title: "數據避雷 ＋ 避開 4H 200SMA",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝貼 8EMA＋上方開闊＋0.5~1h 無數據 ✅ ｜ 右＝遠離 8EMA 貼臉 4H 200SMA ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：上方空間開闊＋避開大數據
      `<line x1="74" y1="156" x2="544" y2="156" stroke="#089981" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<path d="M90 500 Q300 436 520 330" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      tvBar(140, 412, 48, true, 398, 472, 22) +
      tvBar(190, 418, 42, false, 404, 472, 22) +
      tvBar(240, 410, 46, true, 396, 468, 22) +
      tvBar(290, 326, 86, true, 312, 424, 24) +
      tvBar(342, 246, 82, true, 232, 340, 24) +
      `<line x1="380" y1="258" x2="466" y2="174" stroke="#089981" stroke-width="3" stroke-dasharray="8 5"/><polyline points="448,174 466,174 463,192" fill="none" stroke="#089981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 右欄：遠離 8EMA 貼 4H 200SMA
      `<line x1="656" y1="230" x2="1126" y2="230" stroke="#f23645" stroke-width="3"/>` +
      `<path d="M670 510 Q890 458 1110 388" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      tvBar(710, 434, 48, true, 420, 494, 22) +
      tvBar(770, 360, 76, true, 346, 448, 24) +
      tvBar(830, 294, 68, true, 280, 374, 24) +
      tvBar(890, 244, 56, true, 232, 314, 24) +
      badgeNo(1038, 286, 30) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">無數據＋空間開闊</text>` +
      badgeOk(454, 54, 16) +
      `<text x="540" y="142" fill="#089981" font-size="18" font-weight="800" text-anchor="end">上方無阻礙（0.5~1h 無大數據）</text>` +
      `<text x="520" y="366" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">緊貼 8EMA</text>` +
      `<text x="310" y="566" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">美指等 09:30 後・高點差銅鉑金剔除</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">遠離 8EMA 貼 200SMA</text>` +
      badgeNo(1090, 54, 16) +
      `<text x="1122" y="216" fill="#f23645" font-size="19" font-weight="800" text-anchor="end">4H 200SMA 強阻力</text>` +
      `<text x="1108" y="424" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">8EMA 遠遠落後</text>` +
      `<text x="900" y="566" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">數據將至先減平・雙障礙直接跳過</text>`
    ),
    caption: "判：進場後 0.5～1 小時須避開重大數據（美指等 09:30 後）；禁：遠離 8EMA 卻貼近 4H 200SMA",
    guardrail: "破位單止損須避開所有 EMA200 之外，防回調掃流動性。",
    source: { label: "📺 v5_day3 · 10:39 · 19:15 / 1030 解剖", notePath: "Allen/回放《直播交易》+ 《交易解剖》/2026 第四季度/《交易解剖》1030 - 大家都有各自的觀點(整理).md" },
  },
  sq_tl_limit: {
    imgCode: "BRK-12",
    title: "0721 掛單 2K / 1:1.2 撤單鐵律",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝掛結構 Limit 逾 2K / 先觸 1:1.2 撤單 ❌ ｜ 右＝成交即反向深跌少虧平出 ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：2K / 1:1.2 撤單
      `<line x1="74" y1="206" x2="544" y2="206" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 6"/>` +
      `<line x1="74" y1="454" x2="544" y2="454" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 5"/>` +
      `<line x1="74" y1="546" x2="420" y2="546" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(110, 326, 128, true, 312, 468, 24) +
      tvBar(190, 286, 56, true, 272, 356, 22) +
      tvBar(270, 244, 54, true, 230, 312, 22) +
      tvBar(350, 186, 72, true, 172, 272, 24) +
      badgeNo(480, 320, 28) +
      // 右欄：成交未 U 轉反向深跌 → 主動少虧平出
      `<line x1="656" y1="420" x2="1126" y2="420" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 5"/>` +
      `<line x1="656" y1="546" x2="1050" y2="546" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(710, 290, 128, true, 276, 432, 24) +
      tvBar(790, 336, 94, false, 320, 444, 24) +
      tvBar(870, 424, 96, false, 410, 534, 24) +
      `<circle cx="802" cy="420" r="6" fill="#ffffff"/>` +
      badgeNo(1038, 474, 28) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">逾 2K / 先觸 1:1.2 撤單</text>` +
      badgeNo(490, 54, 16) +
      `<text x="540" y="192" fill="#089981" font-size="18" font-weight="800" text-anchor="end">先觸 1:1.2（未成交即撤單）</text>` +
      `<text x="540" y="440" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">回調結構 Limit（4 的倍數手數）</text>` +
      `<text x="202" y="264" fill="#ffffff" font-size="17" font-weight="700" text-anchor="middle">1K</text>` +
      `<text x="282" y="220" fill="#ffffff" font-size="17" font-weight="700" text-anchor="middle">2K</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">成交深跌立即平出</text>` +
      badgeNo(1062, 54, 16) +
      `<text x="1122" y="406" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">Limit 成交位</text>` +
      `<text x="900" y="608" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">未迅速 U 轉反深跌 → 少虧即主動平出</text>`
    ),
    caption: "做：收盤掛 Limit 後僅等 2 根 K 線；禁：未成交前已先抵 1:1.2 目標立即撤單",
    source: { label: "📺 0724 A+ 覆盤 · 28:20 / 0721", notePath: NOTE_0724 },
  },
  sq_tl_be: {
    imgCode: "BRK-13",
    title: "+1.2R 零風險點 ＋ 4R 斐波鎖利",
    svg: wrapSvg16x9(
      // 全寬動態移損：進場（未到 1.2R 不減險）→ 觸 +1.2R 平 25%（鎖 +0.3R）移損破位前高低 → 4R 鎖 75%
      `<line x1="68" y1="538" x2="460" y2="538" stroke="#f23645" stroke-width="2.6"/>` +
      `<line x1="360" y1="490" x2="720" y2="490" stroke="#089981" stroke-width="2.4" stroke-dasharray="7 5"/>` +
      `<line x1="68" y1="444" x2="1080" y2="444" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="68" y1="316" x2="1080" y2="316" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<line x1="68" y1="156" x2="1080" y2="156" stroke="#089981" stroke-width="2.8" stroke-dasharray="8 5"/>` +
      tvBar(140, 408, 42, true, 394, 464, 24) +
      tvBar(196, 366, 46, true, 352, 424, 24) +
      tvBar(252, 382, 38, false, 368, 434, 22) +
      tvBar(308, 314, 72, true, 300, 398, 24) +
      tvBar(364, 242, 74, true, 228, 328, 24) +
      tvBar(420, 152, 92, true, 138, 258, 24) +
      `<circle cx="320" cy="316" r="6" fill="#ffffff"/><line x1="320" y1="316" x2="320" y2="490" stroke="#ffffff" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="5 4"/>` +
      `<line x1="348" y1="532" x2="348" y2="496" stroke="#089981" stroke-width="3.6"/><polyline points="338,510 348,496 358,510" fill="none" stroke="#089981" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>` +
      // 第一層文字
      `<text x="600" y="54" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">+1.2R 零風險點（平 25% 鎖 +0.3R）＋ 4R 鎖利</text>` +
      `<text x="68" y="568" fill="#f23645" font-size="18" font-weight="700">原止損 SL</text>` +
      `<text x="720" y="518" fill="#089981" font-size="19" font-weight="800" text-anchor="end">移至破位前高低位（剩 0.3R 風險互抵歸零）</text>` +
      `<text x="1076" y="430" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">進場價（不急著拉 BE 防被回調洗掉）</text>` +
      `<text x="1076" y="302" fill="#089981" font-size="21" font-weight="800" text-anchor="end">① 觸 +1.2R：平 25% 入袋 +0.3R</text>` +
      `<text x="1076" y="142" fill="#089981" font-size="21" font-weight="800" text-anchor="end">② &gt; 4R：斐波鎖 75% 或清倉</text>` +
      badgeNo(320, 622, 14) +
      `<text x="344" y="629" fill="#f23645" font-size="19" font-weight="800">未達 +1.2R 前不隨便減險或推 BE（0724 鐵律）</text>`
    ),
    caption: "做：觸 +1.2R 先平 25% 並移損鎖 +0.3R；做：4R 斐波鎖 75%，大起飛改跟 M15 EMA21",
    source: { label: "📺 v5_day3_動能壓縮破位 · 19:15 / 28:45", notePath: NOTE_V5_D3 },
  },
  sq_tf_5m: {
    imgCode: "BRK-01",
    title: "5M 起步｜由下而上 5 時框分工",
    svg: wrapSvg16x9(
      `<text x="600" y="56" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">壓縮破位 5 時框（5M 起步：由下而上）</text>` +
      `<rect x="70" y="138" width="310" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="225" y="192" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">① 入場時框：5M</text>` +
      `<text x="225" y="248" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">15～100 根窄幅壓縮</text>` +
      `<text x="225" y="294" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">≥ 3 次點觸（影線對影線）</text>` +
      `<text x="225" y="340" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">突破超越最長影線</text>` +
      `<text x="225" y="404" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">極窄止損・快速到 1.2R</text>` +
      `<line x1="395" y1="333" x2="435" y2="333" stroke="#ffffff" stroke-width="3"/><polyline points="423,323 435,333 423,343" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<rect x="445" y="138" width="310" height="390" rx="14" fill="#1e222d" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2"/>` +
      `<text x="600" y="192" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">② 第 1/2 框：15M · 1H</text>` +
      `<text x="600" y="254" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">8 / 21 EMA 順排無交叉</text>` +
      `<text x="600" y="302" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">價格緊貼 8EMA（不遠離）</text>` +
      `<text x="600" y="350" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">剛從 21EMA 推出最強</text>` +
      `<text x="600" y="408" fill="#ffffff" font-size="18" font-weight="700" text-anchor="middle">大起飛可改跟 M15 EMA21</text>` +
      `<line x1="770" y1="333" x2="810" y2="333" stroke="#ffffff" stroke-width="3"/><polyline points="798,323 810,333 798,343" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<rect x="820" y="138" width="310" height="390" rx="14" fill="#1e222d" stroke="#f23645" stroke-width="2.2"/>` +
      `<text x="975" y="192" fill="#f23645" font-size="24" font-weight="800" text-anchor="middle">③ 第 3/4 框：4H · 1D</text>` +
      `<text x="975" y="254" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">檢查前方大框障礙與 OB</text>` +
      `<text x="975" y="302" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">設定主要止盈目標位</text>` +
      `<text x="975" y="350" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">反向＝逆大框鎖 OB ≥ 1:2R</text>` +
      badgeNo(315, 608, 14) +
      `<text x="340" y="615" fill="#f23645" font-size="20" font-weight="800">5M 短線嚴禁過夜；98% 人禁用 1M；須與動能回流分帳</text>`
    ),
    caption: "做：5M 找 15～100 根窄箱 → 15M/1H 驗 8/21 EMA 順排貼 8EMA → 4H/1D 定止盈與障礙",
    guardrail: "5M 短線嚴禁過夜；98% 人禁用 1M，必與動能回流獨立帳戶。",
    source: { label: "📺 v5_day3_動能壓縮破位 · 00:07 / 54:36", notePath: NOTE_V5_D3 },
  },
  sq_tf_15m: {
    imgCode: "BRK-02",
    title: "15M 起步｜新手推薦 5 時框節奏",
    svg: wrapSvg16x9(
      `<text x="600" y="56" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">壓縮破位 5 時框（15M 起步：新手推薦）</text>` +
      `<rect x="70" y="138" width="310" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="225" y="192" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">① 入場時框：15M</text>` +
      `<text x="225" y="254" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">每週約 1～3 筆高品質機會</text>` +
      `<text x="225" y="302" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">倫敦盤每小時整點輪詢掃盤</text>` +
      `<text x="225" y="350" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">Shift 計數 15～100 根 K</text>` +
      `<line x1="395" y1="333" x2="435" y2="333" stroke="#ffffff" stroke-width="3"/><polyline points="423,323 435,333 423,343" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<rect x="445" y="138" width="310" height="390" rx="14" fill="#1e222d" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2"/>` +
      `<text x="600" y="192" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">② 第 1/2 框：1H · 4H</text>` +
      `<text x="600" y="254" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">三時框 8 / 21 EMA 順排</text>` +
      `<text x="600" y="302" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">H H / H L 或 L H / L L 一致</text>` +
      `<text x="600" y="350" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">未遠離 8EMA 才合格</text>` +
      `<line x1="770" y1="333" x2="810" y2="333" stroke="#ffffff" stroke-width="3"/><polyline points="798,323 810,333 798,343" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<rect x="820" y="138" width="310" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.2"/>` +
      `<text x="975" y="192" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">③ 第 3/4 框：1D · 1W</text>` +
      `<text x="975" y="254" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">確認大波段止盈空間</text>` +
      `<text x="975" y="302" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">15M+ 限價 79% 不回調</text>` +
      `<text x="975" y="350" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">踏空屬常態・絕不追單</text>` +
      badgeOk(295, 608, 14) +
      `<text x="320" y="615" fill="#089981" font-size="20" font-weight="800">新手必從 15M 起步，避免 1M 點差與算手數手忙腳亂</text>`
    ),
    caption: "做：15M 找壓縮 → 1H/4H 驗 8/21 EMA 順排 → 1D/1W 定目標（限價 79% 不回調禁追單）",
    source: { label: "📺 v5_day3 · 54:36 / 2:05:55", notePath: NOTE_V5_D3 },
  },
  sq_tl_4r: {
    imgCode: "BRK-14",
    title: "4R 斐波分段鎖利與四大主觀處置",
    svg: wrapSvg16x9(
      // 雙欄實戰：左＝<4R 25% / 超長 K 中點 40%~50% / >4R 75% ｜ 右＝大起飛 M15 EMA21 / 盤整無動能離場 K 線對照
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：斐波分段鎖利（含超長 K 中點 40%~50% 水平線）
      `<line x1="74" y1="510" x2="544" y2="510" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="74" y1="350" x2="544" y2="350" stroke="#089981" stroke-width="2.2" stroke-dasharray="8 5"/>` +
      `<line x1="160" y1="256" x2="544" y2="256" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="5 4"/>` +
      `<line x1="74" y1="168" x2="544" y2="168" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 5"/>` +
      tvBar(100, 426, 82, true, 412, 518, 22) +
      tvBar(150, 350, 76, true, 336, 438, 22) +
      tvBar(200, 174, 174, true, 160, 362, 26) +
      `<circle cx="213" cy="256" r="6" fill="#ffffff"/>` +
      `<circle cx="213" cy="168" r="6" fill="#089981"/>` +
      // 右欄上：沿 M15 EMA21 / 8EMA 移損；右欄下：盤整無動能離場
      `<path d="M666 364 Q870 300 1090 166" fill="none" stroke="#f23645" stroke-width="3"/>` +
      tvBar(700, 290, 54, true, 276, 356, 20) +
      tvBar(746, 226, 64, true, 212, 302, 20) +
      tvBar(792, 162, 64, true, 148, 238, 20) +
      tvBar(838, 176, 38, false, 162, 226, 20) +
      tvBar(884, 118, 62, true, 106, 192, 20) +
      `<line x1="848" y1="322" x2="848" y2="270" stroke="#089981" stroke-width="3"/><polyline points="839,282 848,270 857,282" fill="none" stroke="#089981" stroke-width="3"/>` +
      // 右下：橫盤無動能 5 根平 K
      `<line x1="656" y1="416" x2="1136" y2="416" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>` +
      tvBar(690, 480, 34, true, 468, 526, 20) +
      tvBar(740, 484, 30, false, 470, 524, 20) +
      tvBar(790, 480, 34, true, 468, 526, 20) +
      tvBar(840, 484, 32, false, 470, 526, 20) +
      badgeNo(940, 496, 22) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">4R 斐波分段鎖利</text>` +
      badgeOk(454, 54, 16) +
      `<text x="540" y="496" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">進場價（已過 +1.2R 減 25%）</text>` +
      `<text x="540" y="336" fill="#089981" font-size="18" font-weight="800" text-anchor="end">&lt; 4R 依斐波鎖 25%</text>` +
      `<text x="540" y="244" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">超長 K 鎖中點 40%～50%</text>` +
      `<text x="540" y="154" fill="#089981" font-size="19" font-weight="800" text-anchor="end">&gt; 4R 鎖 75% 浮盈或清倉</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">均線追蹤與盤整離場</text>` +
      badgeOk(1062, 54, 16) +
      `<text x="1116" y="154" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">大起飛跟 M15 EMA21</text>` +
      `<text x="1116" y="346" fill="#ffffff" font-size="17" font-weight="700" text-anchor="end">K 過大飛走平 25% 跟 8EMA</text>` +
      `<text x="900" y="576" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">持續盤整無動能 → 主動手動離場</text>`
    ),
    caption: "做：<4R 斐波鎖 25%（長 K 鎖中點）、>4R 鎖 75% 或清倉；做：大起飛跟 M15 EMA21，K 飛走平 25% 跟 8EMA，盤整手動走",
    source: { label: "📺 v5_day3_動能壓縮破位 · 28:45 / 19:15", notePath: NOTE_V5_D3 },
  },
  sq_tl_rule: {
    imgCode: "BRK-15",
    title: "不過夜、停盤熔斷與獨立分帳紅線",
    svg: wrapSvg16x9(
      `<text x="600" y="56" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">壓縮破位三大鐵血紅線（違規即停）</text>` +
      `<rect x="70" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#f23645" stroke-width="2.5"/>` +
      badgeNo(235, 200, 22) +
      `<text x="235" y="256" fill="#f23645" font-size="24" font-weight="800" text-anchor="middle">1M / 5M 嚴禁過夜</text>` +
      `<text x="235" y="314" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">當日收盤前全平</text>` +
      `<text x="235" y="362" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">AXI 持倉須滿 3 分鐘</text>` +
      `<text x="235" y="410" fill="#089981" font-size="18" font-weight="700" text-anchor="middle">僅 1H 以上入場可過夜</text>` +
      `<rect x="435" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#f23645" stroke-width="2.5"/>` +
      badgeNo(600, 200, 22) +
      `<text x="600" y="256" fill="#f23645" font-size="24" font-weight="800" text-anchor="middle">連虧強制停盤熔斷</text>` +
      `<text x="600" y="314" fill="#ffffff" font-size="21" font-weight="800" text-anchor="middle">日連虧 3 單 → 停當日</text>` +
      `<text x="600" y="362" fill="#ffffff" font-size="21" font-weight="800" text-anchor="middle">週連虧 5 單 → 停當週</text>` +
      `<text x="600" y="410" fill="#ffffff" font-size="21" font-weight="800" text-anchor="middle">月連虧 10 單 → 停整月</text>` +
      `<text x="600" y="464" fill="#089981" font-size="18" font-weight="700" text-anchor="middle">（平價保護 BE 不算虧損）</text>` +
      `<rect x="800" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      badgeOk(965, 200, 22) +
      `<text x="965" y="256" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">雙策略獨立分帳</text>` +
      `<text x="965" y="314" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">長線：動能回流帳戶</text>` +
      `<text x="965" y="362" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">短線：壓縮破位帳戶</text>` +
      `<text x="965" y="410" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">嚴禁混單、多空衝突</text>` +
      `<text x="600" y="608" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">點差過高品種（如銅、鉑金）直接剔除，不消耗精力</text>`
    ),
    caption: "禁：1M/5M 嚴禁過夜（AXI 須滿 3 分鐘）；禁：日連虧 3 / 週 5 / 月 10 強制停盤（BE 不算），雙策略獨立分帳",
    source: { label: "📺 v5_day3_動能壓縮破位 · 2:05:55", notePath: NOTE_V5_D3 },
  },

  v7_sub_1: {
    imgCode: "LIQ-07",
    title: "六大微觀形態（PO3 / 雙掃）",
    svg: wrapSvg16x9(
      // 左欄：Allen 最愛 PO3（A→M→D＋50% 生死線＋SL/TP）｜ 右欄：QM / W 掃 / U 轉微觀輪廓＋>50% 必棄
      `<line x1="700" y1="88" x2="700" y2="600" stroke="#ffffff" stroke-width="2.5" stroke-opacity="0.65"/>` +
      // 左欄：標準 PO3 實戰執行（A -> M -> D）
      `<line x1="60" y1="210" x2="660" y2="210" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="60" y1="138" x2="520" y2="138" stroke="#f23645" stroke-width="2.4"/>` +
      `<rect x="82" y="256" width="150" height="82" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.8" stroke-dasharray="6 4"/>` +
      tvBar(94, 274, 46, true, 262, 332, 18) +
      tvBar(124, 282, 42, false, 268, 334, 18) +
      tvBar(154, 272, 46, true, 260, 330, 18) +
      tvBar(184, 280, 44, false, 266, 334, 18) +
      tvBar(240, 212, 68, true, 196, 290, 20) +
      tvBar(274, 184, 52, true, 156, 248, 20) +
      tvBar(308, 204, 146, false, 166, 362, 22) +
      tvBar(344, 344, 72, false, 332, 428, 22) +
      `<line x1="356" y1="286" x2="660" y2="286" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.8" stroke-dasharray="5 4"/>` +
      tvBar(392, 354, 42, true, 340, 408, 20) +
      tvBar(426, 314, 42, true, 302, 368, 20) +
      tvBar(460, 326, 38, false, 312, 376, 20) +
      tvBar(494, 356, 128, false, 342, 496, 22) +
      `<line x1="60" y1="536" x2="660" y2="536" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<circle cx="505" cy="364" r="6" fill="#ffffff"/><line x1="505" y1="364" x2="570" y2="394" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="516" y1="478" x2="600" y2="524" stroke="#089981" stroke-width="2.8" stroke-dasharray="6 4"/><polyline points="586,526 600,524 594,510" fill="none" stroke="#089981" stroke-width="2.8"/>` +
      // 右欄上：QM 形態（左高破底再回調左高）
      `<line x1="740" y1="156" x2="1120" y2="156" stroke="#f23645" stroke-opacity="0.6" stroke-width="1.8" stroke-dasharray="5 4"/>` +
      tvBar(760, 174, 46, true, 156, 232, 16) +
      tvBar(792, 162, 74, false, 142, 248, 16) +
      tvBar(824, 214, 52, false, 204, 278, 16) +
      tvBar(856, 160, 64, true, 152, 236, 16) +
      tvBar(888, 176, 86, false, 166, 274, 16) +
      `<circle cx="864" cy="158" r="5" fill="#089981"/>` +
      // 右欄中：W 掃蕩（右腳刺破前低收回）
      `<line x1="740" y1="360" x2="1120" y2="360" stroke="#089981" stroke-opacity="0.6" stroke-width="1.8" stroke-dasharray="5 4"/>` +
      tvBar(760, 294, 62, false, 284, 362, 16) +
      tvBar(792, 314, 42, true, 304, 368, 16) +
      tvBar(824, 326, 46, false, 316, 386, 16) +
      tvBar(856, 286, 74, true, 276, 372, 16) +
      `<circle cx="864" cy="360" r="5" fill="#089981"/>` +
      // 右欄下：U 轉＋橫盤壓縮（>50% 必棄）
      `<line x1="740" y1="454" x2="1120" y2="454" stroke="#f23645" stroke-opacity="0.6" stroke-width="1.8" stroke-dasharray="5 4"/>` +
      tvBar(760, 476, 48, true, 464, 536, 16) +
      tvBar(792, 434, 46, true, 418, 492, 16) +
      tvBar(824, 456, 56, false, 444, 524, 16) +
      tvBar(856, 502, 52, false, 490, 566, 16) +
      // 第一層文字
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">六大微觀形態（PO3 主戰＋QM / W 掃 / U 轉）</text>` +
      `<text x="60" y="126" fill="#f23645" font-size="18" font-weight="800">SL 放 M 高點外側（留呼吸空間）</text>` +
      `<text x="660" y="198" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">BSL 掃蕩線</text>` +
      `<text x="157" y="368" fill="#ffffff" font-size="17" font-weight="700" text-anchor="middle">A 累積</text>` +
      `<text x="660" y="274" fill="#ffffff" font-size="17" font-weight="700" text-anchor="end">50% 線（最佳 38.2~48%）</text>` +
      `<text x="576" y="400" fill="#089981" font-size="19" font-weight="800">D 進場</text>` +
      badgeOk(656, 393, 13) +
      `<text x="660" y="564" fill="#089981" font-size="18" font-weight="800" text-anchor="end">TP：下方未測 SSL（≥ 1:2R）</text>` +
      `<text x="940" y="206" fill="#ffffff" font-size="18" font-weight="800">QM 回調左側影線</text>` +
      `<text x="940" y="346" fill="#ffffff" font-size="18" font-weight="800">W 掃／頭肩雙掃收回</text>` +
      `<text x="940" y="504" fill="#089981" font-size="18" font-weight="800">U 轉＋橫盤壓縮（≤50%）</text>` +
      badgeNo(280, 622, 14) +
      `<text x="304" y="629" fill="#f23645" font-size="19" font-weight="800">壓縮回調 &gt; 50% 必棄・大 K 走遠不追・打損不原地重進</text>`
    ),
    caption: "判：A 外部累積 → M 掃蕩洗盤 → D 破位確認（壓縮回調最佳 38.2%~48%，超 50% 必棄）；做：延遲入場等 D 段破位，大 K 走遠即棄",
    guardrail: "同位被打損嚴禁原位重進，必等新形態。",
    source: { label: "📺 v7.0_day3 · 00:00 / 14:39", notePath: NOTE_V7_D3 },
  },
  v7_sub_2: {
    imgCode: "LIQ-08",
    title: "大實體真破位（Breakout）",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝單根大實體收盤站穩邊界外＋SL 放起點外＋TP 下個流動性池 ✅ ｜ 右＝長上影未站穩（假突破禁追）❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：真破位執行
      `<line x1="66" y1="404" x2="546" y2="404" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="66" y1="534" x2="430" y2="534" stroke="#f23645" stroke-width="2.4"/>` +
      `<line x1="250" y1="158" x2="546" y2="158" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      tvBar(86, 424, 52, true, 412, 488, 22) +
      tvBar(132, 418, 48, false, 408, 478, 22) +
      tvBar(178, 422, 50, true, 410, 484, 22) +
      tvBar(234, 266, 178, true, 254, 456, 26) +
      tvBar(290, 294, 44, false, 280, 354, 22) +
      tvBar(342, 230, 74, true, 216, 316, 24) +
      `<circle cx="301" cy="348" r="6" fill="#ffffff"/><line x1="301" y1="348" x2="354" y2="390" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="366" y1="226" x2="460" y2="170" stroke="#089981" stroke-width="3" stroke-dasharray="7 4"/><polyline points="444,166 460,170 454,185" fill="none" stroke="#089981" stroke-width="3"/>` +
      // 右欄：長影線未站穩（假突破）
      `<line x1="656" y1="404" x2="1136" y2="404" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      tvBar(686, 424, 52, true, 412, 488, 22) +
      tvBar(736, 418, 48, false, 408, 478, 22) +
      tvBar(796, 366, 56, true, 246, 434, 24) +
      tvBar(848, 408, 92, false, 396, 514, 24) +
      badgeNo(1038, 340, 28) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">大實體站穩真破位</text>` +
      badgeOk(464, 54, 16) +
      `<text x="542" y="144" fill="#089981" font-size="19" font-weight="800" text-anchor="end">TP：下個未測流動性池（≥ 1:2R）</text>` +
      `<text x="362" y="396" fill="#089981" font-size="18" font-weight="800">收盤站穩／小回調進</text>` +
      `<text x="430" y="562" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">SL 放突破大 K 起點外側</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">長影線刺破未站穩</text>` +
      badgeNo(1062, 54, 16) +
      `<text x="900" y="562" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">收盤未站穩線外 → 假突破禁追高</text>`
    ),
    caption: "判：單根強動能大實體衝出流動性邊界站穩；做：順破位方向看向下個未測試流動性池",
    source: { label: "📺 v7.0_day3 · 14:39 / v7.0_day1 · 23:00", notePath: NOTE_V7_D3 },
  },
  v7_sub_3: {
    imgCode: "LIQ-09",
    title: "1H 經典 K 簡化（不看 5M 微觀）",
    svg: wrapSvg16x9(
      // 雙欄對照：左＝1H Pin Bar / 吞噬右側進場＋SL 放影線外＋TP 對側 ✅ ｜ 右＝1H 晨星 / 夜星＋止損過大棄單 ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：1H Pin Bar / 吞噬執行
      `<line x1="66" y1="158" x2="546" y2="158" stroke="#f23645" stroke-width="2.4"/>` +
      `<line x1="66" y1="240" x2="546" y2="240" stroke="#f23645" stroke-width="2" stroke-dasharray="8 6"/>` +
      `<line x1="66" y1="536" x2="546" y2="536" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      tvBar(110, 290, 74, true, 276, 378, 24) +
      tvBar(166, 250, 46, false, 174, 312, 24) +
      tvBar(222, 286, 118, false, 272, 418, 24) +
      tvBar(278, 396, 92, false, 384, 502, 24) +
      `<circle cx="234" cy="404" r="6" fill="#ffffff"/><line x1="234" y1="404" x2="308" y2="338" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="308" y1="450" x2="410" y2="526" stroke="#089981" stroke-width="2.8" stroke-dasharray="6 4"/><polyline points="394,528 410,526 404,510" fill="none" stroke="#089981" stroke-width="2.8"/>` +
      // 右欄：1H 夜星/晨星 ＋ 止損過大對照
      `<line x1="656" y1="240" x2="1136" y2="240" stroke="#f23645" stroke-width="2" stroke-dasharray="8 6"/>` +
      tvBar(710, 276, 72, true, 262, 362, 24) +
      tvBar(766, 246, 32, true, 192, 292, 24) +
      tvBar(822, 266, 134, false, 252, 414, 24) +
      badgeOk(914, 336, 16) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">1H Pin Bar / 吞噬</text>` +
      badgeOk(454, 54, 16) +
      `<text x="542" y="144" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">SL 放 1H 影線高點外側</text>` +
      `<text x="542" y="226" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">1H 流動性外側</text>` +
      `<text x="316" y="336" fill="#089981" font-size="19" font-weight="800">收盤進場</text>` +
      `<text x="542" y="564" fill="#089981" font-size="19" font-weight="800" text-anchor="end">TP：對側流動性池（≥ 1:2R）</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">1H 晨星 / 夜星簡化</text>` +
      badgeOk(1062, 54, 16) +
      `<text x="900" y="486" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">3 根經典 K 收盤即確認（免盯 5M）</text>` +
      `<text x="900" y="564" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">若 1H 止損過大毀賠率 → 等回調或棄單 ❌</text>`
    ),
    caption: "判：價格處於 1H 流動性外側；做：退回 1H 等 Pin Bar、吞噬、晨星或夜星收盤確認（止損過大則等回調或棄單）",
    source: { label: "📺 v7.0_day3 · 23:17", notePath: NOTE_V7_D3 },
  },
  v7_sub_4: {
    imgCode: "LIQ-10",
    title: "高階 10/20 EMA 加倉（限個人帳）",
    svg: wrapSvg16x9(
      `<text x="600" y="54" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">高階 10/20 EMA 加倉（僅限穩盈個人帳）</text>` +
      `<line x1="70" y1="516" x2="540" y2="516" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<path d="M90 494 Q540 426 980 226" fill="none" stroke="#ffffff" stroke-width="3"/>` +
      `<path d="M90 528 Q540 464 980 274" fill="none" stroke="#f23645" stroke-width="3.5"/>` +
      tvBar(140, 456, 56, true, 442, 522, 22) +
      tvBar(240, 416, 26, true, 404, 452, 22) +
      tvBar(272, 420, 24, false, 408, 454, 22) +
      tvBar(304, 340, 74, true, 326, 424, 22) +
      tvBar(440, 316, 24, true, 304, 352, 22) +
      tvBar(472, 320, 22, false, 308, 354, 22) +
      tvBar(504, 238, 76, true, 224, 324, 22) +
      `<circle cx="315" cy="340" r="6" fill="#089981"/><text x="330" y="336" fill="#089981" font-size="19" font-weight="800">壓縮→收盤破位（獨立 1:2R）</text>` +
      `<circle cx="515" cy="238" r="6" fill="#089981"/><text x="530" y="234" fill="#089981" font-size="19" font-weight="800">二次壓縮加倉（獨立 1:2R）</text>` +
      `<text x="70" y="544" fill="#089981" font-size="18" font-weight="800">前提：底倉已推 BE 保本</text>` +
      `<text x="988" y="230" fill="#ffffff" font-size="18" font-weight="700">10 EMA</text>` +
      `<text x="988" y="280" fill="#f23645" font-size="18" font-weight="800">20 EMA（全倉損移此外）</text>` +
      `<text x="740" y="450" fill="#f23645" font-size="21" font-weight="800">⚡ 10 / 20 EMA 交叉全部手動平倉</text>` +
      badgeNo(300, 622, 14) +
      `<text x="324" y="629" fill="#f23645" font-size="19" font-weight="800">自營機構考核嚴禁同向加倉，避免單邊重倉押注違規</text>`
    ),
    caption: "判：僅限穩盈個人帳（首選 15M）且底倉已推 BE；做：壓縮破位獨立計 1:2R，見 10/20 EMA 交叉全平",
    guardrail: "自營機構考核嚴禁同向加倉，避免單邊重倉違規。",
    source: { label: "📺 v7.0_day3 · 53:44", notePath: NOTE_V7_D3 },
  },
  v7_sub_ban: {
    imgCode: "LIQ-11",
    title: "中軸內耗 / 單看 PDH（嚴禁）",
    svg: wrapSvg16x9(
      `<text x="600" y="54" fill="#f23645" font-size="32" font-weight="800" text-anchor="middle">嚴格禁止：箱體中軸內耗 / 單看 PDH / 週線定偏向</text>` +
      `<line x1="100" y1="168" x2="1100" y2="168" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<line x1="100" y1="530" x2="1100" y2="530" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 6"/>` +
      `<rect x="140" y="256" width="920" height="190" fill="#f23645" fill-opacity="0.1" stroke="#f23645" stroke-width="2.2" stroke-dasharray="7 5"/>` +
      `<line x1="140" y1="350" x2="1060" y2="350" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<polyline points="200,360 320,280 440,415 560,295 680,420 800,300 920,390" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3.5"/>` +
      badgeNo(600, 350, 40) +
      `<text x="1094" y="154" fill="#089981" font-size="20" font-weight="800" text-anchor="end">BSL 外部流動性（唯一合法做空區）</text>` +
      `<text x="1094" y="558" fill="#089981" font-size="20" font-weight="800" text-anchor="end">SSL 外部流動性（唯一合法做多區）</text>` +
      `<text x="600" y="236" fill="#f23645" font-size="22" font-weight="800" text-anchor="middle">50% 箱體中軸真空禁區（雙向洗盤絞肉區）</text>` +
      badgeNo(260, 622, 14) +
      `<text x="284" y="629" fill="#f23645" font-size="19" font-weight="800">禁於中軸開火、禁單看 PDH/PDL 自製盲點、禁拿週線定日內偏向</text>`
    ),
    caption: "判：僅 BSL/SSL 流動性外側為合法出手區",
    guardrail: "禁於 50% 箱體中軸內耗、單看 PDH/PDL 或以週線定日內偏向。",
    source: { label: "📺 v7.0_day1 · 23:00 / v7.0_day3 · 30:04", notePath: NOTE_V7_D1 },
  },
  v7_range: {
    imgCode: "LIQ-03",
    title: "D1 外部區間 ＋ 1H Order Flow",
    svg: wrapSvg16x9(
      // 全寬 15 根真實波段：D1 上下轉折＋PMH/PDH ＋ 內部容錯區塊（Zone 非單線）＋ Plan A/B/C 三警報 ＋ 1H 牛流測距
      `<defs><linearGradient id="liq01-zone" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.14"/><stop offset="100%" stop-color="#089981" stop-opacity="0.34"/></linearGradient></defs>` +
      `<line x1="68" y1="146" x2="1132" y2="146" stroke="#f23645" stroke-width="2.4" stroke-dasharray="9 6"/>` +
      `<line x1="68" y1="546" x2="1132" y2="546" stroke="#089981" stroke-width="2.4" stroke-dasharray="9 6"/>` +
      `<rect x="110" y="348" width="660" height="58" fill="url(#liq01-zone)"/>` +
      tvBar(110, 466, 66, true, 452, 542, 22) +
      tvBar(156, 396, 72, true, 382, 480, 22) +
      tvBar(202, 404, 38, false, 390, 456, 20) +
      tvBar(248, 346, 62, true, 332, 420, 22) +
      tvBar(294, 360, 42, false, 346, 414, 20) +
      tvBar(340, 294, 68, true, 280, 376, 22) +
      tvBar(386, 306, 38, false, 292, 358, 20) +
      tvBar(432, 244, 64, true, 230, 320, 22) +
      tvBar(478, 256, 38, false, 242, 308, 20) +
      tvBar(524, 198, 60, true, 184, 270, 22) +
      tvBar(570, 210, 42, false, 196, 264, 20) +
      tvBar(616, 158, 56, true, 144, 226, 22) +
      `<circle cx="212" cy="456" r="5" fill="#ffffff"/><circle cx="396" cy="358" r="5" fill="#ffffff"/><circle cx="580" cy="264" r="5" fill="#ffffff"/>` +
      `<line x1="654" y1="184" x2="800" y2="156" stroke="#089981" stroke-width="3" stroke-dasharray="7 4"/><polyline points="784,151 800,156 788,170" fill="none" stroke="#089981" stroke-width="3"/>` +
      // 第一層文字
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">D1 外部區間 ＋ 1H Order Flow（空間測距）</text>` +
      `<text x="1128" y="132" fill="#f23645" font-size="19" font-weight="800" text-anchor="end">D1 上方轉折 / PMH / PDH（目標燃料池）</text>` +
      `<text x="1128" y="574" fill="#089981" font-size="19" font-weight="800" text-anchor="end">D1 下方轉折 / PML / PDL</text>` +
      `<text x="780" y="382" fill="#089981" font-size="19" font-weight="800">內部容錯區塊（畫 Zone 非單線）</text>` +
      `<text x="808" y="238" fill="#ffffff" font-size="20" font-weight="800">1H 單一 Order Flow</text>` +
      badgeOk(1018, 231, 14) +
      `<text x="808" y="278" fill="#ffffff" font-size="18" font-weight="700">強推緩回＝牛流（Plan A/B/C 設警報）</text>` +
      `<text x="808" y="316" fill="#ffffff" font-size="18" font-weight="700">階梯低點下方＝散戶止損燃料池</text>` +
      badgeNo(280, 622, 14) +
      `<text x="304" y="629" fill="#f23645" font-size="19" font-weight="800">1H 混亂或積累期跳過・禁 5M 雙刷・禁單看 PDH 或週線定偏向</text>`
    ),
    caption: "判：D1 畫定現價上下兩點與 PMH/PDH 區間；做：搭配 1H（或 4H+30M）單一 Order Flow（混亂或積累期跳過）",
    source: { label: "📺 v7.0_day1 · 23:00", notePath: NOTE_V7_D1 },
  },
  v7_outer: {
    imgCode: "LIQ-04",
    title: "外側黃金法則（不進中軸）",
    svg: wrapSvg16x9(
      // 全寬 14 根真實波段：上方/下方外側容錯區塊（Zone）合法掃蕩收回 ｜ 中軸 50% 禁區喝茶等待
      `<defs>` +
      `<linearGradient id="liq01-topz" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.16"/><stop offset="100%" stop-color="#089981" stop-opacity="0.34"/></linearGradient>` +
      `<linearGradient id="liq01-botz" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#089981" stop-opacity="0.16"/><stop offset="100%" stop-color="#089981" stop-opacity="0.34"/></linearGradient>` +
      `</defs>` +
      `<rect x="74" y="138" width="1052" height="58" fill="url(#liq01-topz)"/>` +
      `<rect x="74" y="488" width="1052" height="58" fill="url(#liq01-botz)"/>` +
      `<rect x="110" y="254" width="980" height="176" fill="#f23645" fill-opacity="0.08" stroke="#f23645" stroke-width="2" stroke-dasharray="7 5"/>` +
      `<line x1="74" y1="196" x2="1126" y2="196" stroke="#089981" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="74" y1="488" x2="1126" y2="488" stroke="#089981" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      tvBar(120, 326, 62, true, 312, 400, 22) +
      tvBar(170, 266, 64, true, 252, 344, 22) +
      tvBar(220, 280, 68, false, 266, 362, 22) +
      tvBar(270, 336, 76, false, 322, 424, 22) +
      tvBar(320, 394, 96, false, 380, 526, 22) +
      tvBar(370, 412, 84, true, 400, 510, 22) +
      tvBar(420, 344, 72, true, 330, 428, 22) +
      tvBar(470, 286, 64, true, 272, 364, 22) +
      tvBar(520, 206, 84, true, 192, 304, 22) +
      tvBar(570, 152, 58, true, 134, 224, 22) +
      tvBar(620, 184, 92, false, 162, 290, 22) +
      `<circle cx="381" cy="488" r="6" fill="#ffffff"/>` +
      `<circle cx="631" cy="196" r="6" fill="#ffffff"/>` +
      badgeOk(684, 174, 16) +
      badgeOk(434, 514, 16) +
      badgeNo(880, 342, 28) +
      // 第一層文字
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">外側黃金法則：流動性外側出手・中軸禁區等待</text>` +
      `<text x="1120" y="176" fill="#089981" font-size="20" font-weight="800" text-anchor="end">上方 BSL 容錯區塊（掃蕩收回做空）</text>` +
      `<text x="1120" y="524" fill="#089981" font-size="20" font-weight="800" text-anchor="end">下方 SSL 容錯區塊（掃蕩收回做多）</text>` +
      `<text x="880" y="294" fill="#f23645" font-size="22" font-weight="800" text-anchor="middle">50% 中軸真空禁區</text>` +
      `<text x="880" y="402" fill="#ffffff" font-size="18" font-weight="700" text-anchor="middle">設 Plan A/B/C 三警報喝茶等待</text>`
    ),
    caption: "判：價格明確觸及 BSL/SSL 流動性外側；做：只等右側拉回或真破位，中軸內禁區不出手",
    source: { label: "📺 v7.0_day1 · 23:00 / v7.0_day3 · 30:04", notePath: NOTE_V7_D1 },
  },
  v7_pat: {
    imgCode: "LIQ-05",
    title: "右側確認（掃蕩收回／真破位）",
    svg: wrapSvg16x9(
      // 雙欄實戰對照：左＝右側實體收回（伴掃蕩＋BOS＋OB）＋SL＋TP ✅ ｜ 右＝左側接飛刀／實體未收回 ❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：右側實體收盤拉回區間
      `<defs><linearGradient id="liq02-ob" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#f23645" stop-opacity="0.16"/><stop offset="100%" stop-color="#f23645" stop-opacity="0.42"/></linearGradient></defs>` +
      `<rect x="190" y="182" width="340" height="58" fill="url(#liq02-ob)"/>` +
      `<line x1="66" y1="240" x2="546" y2="240" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="66" y1="138" x2="480" y2="138" stroke="#f23645" stroke-width="2.4"/>` +
      `<line x1="66" y1="540" x2="546" y2="540" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      tvBar(96, 290, 68, true, 276, 372, 22) +
      tvBar(144, 246, 52, true, 232, 312, 22) +
      tvBar(192, 184, 62, true, 162, 258, 22) +
      tvBar(240, 244, 118, false, 206, 376, 24) +
      tvBar(288, 344, 64, false, 330, 422, 24) +
      tvBar(336, 254, 92, true, 240, 358, 22) +
      tvBar(384, 242, 114, false, 228, 370, 24) +
      `<circle cx="395" cy="240" r="6" fill="#ffffff"/><line x1="395" y1="240" x2="438" y2="306" stroke="#ffffff" stroke-width="2"/>` +
      `<line x1="406" y1="362" x2="480" y2="526" stroke="#089981" stroke-width="2.8" stroke-dasharray="6 4"/><polyline points="464,520 480,526 482,508" fill="none" stroke="#089981" stroke-width="2.8"/>` +
      // 右欄：左側接飛刀（實體未收回或直穿 OB）
      `<line x1="656" y1="240" x2="1136" y2="240" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      tvBar(710, 286, 62, true, 272, 360, 22) +
      tvBar(764, 226, 64, true, 212, 304, 22) +
      tvBar(818, 174, 56, true, 160, 244, 22) +
      `<circle cx="775" cy="240" r="6" fill="#f23645"/>` +
      badgeNo(940, 210, 28) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">右側實體收回進場</text>` +
      badgeOk(464, 54, 16) +
      `<text x="480" y="124" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">SL 放掃蕩高點外側</text>` +
      `<text x="530" y="218" fill="#f23645" font-size="17" font-weight="700" text-anchor="end">有效 OB（掃蕩＋BOS）</text>` +
      `<text x="444" y="314" fill="#089981" font-size="18" font-weight="800">回調 OB 進場</text>` +
      `<text x="542" y="568" fill="#089981" font-size="19" font-weight="800" text-anchor="end">TP：對側流動性</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">未收盤左側接飛刀</text>` +
      badgeNo(1062, 54, 16) +
      `<text x="900" y="476" fill="#f23645" font-size="20" font-weight="800" text-anchor="middle">實體未收進區間／孤立 OB 直穿即棄</text>` +
      `<text x="900" y="520" fill="#ffffff" font-size="18" font-weight="700" text-anchor="middle">遇央行加息等新聞絕不預猜方向</text>`
    ),
    caption: "判：流動性邊界必等掃蕩後實體拉回或大實體真破位；禁：絕不盲目摸頂底",
    source: { label: "📺 v7.0_day3 · 14:39 / 23:17", notePath: NOTE_V7_D3 },
  },
  v7_rr: {
    imgCode: "LIQ-06",
    title: "外側止損反推入場 ≥ 1:2R",
    svg: wrapSvg16x9(
      // 雙欄實戰測量：左＝先定外側 SL 與對側 TP 反推出 ≥ 1:2R 入場 ✅ ｜ 右＝入場太深 < 1:1.3R（切激進損/等回調/放棄）❌
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：反推 ≥ 1:2R
      `<line x1="70" y1="146" x2="540" y2="146" stroke="#f23645" stroke-width="2.6"/>` +
      `<line x1="70" y1="256" x2="540" y2="256" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 5"/>` +
      `<line x1="70" y1="536" x2="540" y2="536" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 5"/>` +
      tvBar(110, 210, 56, true, 182, 278, 22) +
      tvBar(154, 246, 84, false, 220, 344, 22) +
      tvBar(198, 256, 36, true, 242, 306, 20) +
      tvBar(242, 276, 114, false, 264, 404, 22) +
      `<circle cx="209" cy="256" r="6" fill="#ffffff"/>` +
      `<line x1="360" y1="152" x2="360" y2="250" stroke="#f23645" stroke-width="3.2"/>` +
      `<line x1="360" y1="262" x2="360" y2="528" stroke="#089981" stroke-width="3.2"/><polyline points="350,512 360,528 370,512" fill="none" stroke="#089981" stroke-width="3.2"/>` +
      // 右欄：空間不足 1:1.3R
      `<line x1="660" y1="146" x2="1130" y2="146" stroke="#f23645" stroke-width="2.6"/>` +
      `<line x1="660" y1="412" x2="1130" y2="412" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 5"/>` +
      `<line x1="660" y1="536" x2="1130" y2="536" stroke="#089981" stroke-width="2.6" stroke-dasharray="8 5"/>` +
      tvBar(710, 210, 56, true, 182, 278, 22) +
      tvBar(754, 256, 152, false, 242, 422, 22) +
      `<circle cx="765" cy="412" r="6" fill="#f23645"/>` +
      `<line x1="910" y1="152" x2="910" y2="404" stroke="#f23645" stroke-width="3.2"/>` +
      `<line x1="910" y1="420" x2="910" y2="528" stroke="#089981" stroke-width="3.2"/>` +
      badgeNo(1040, 470, 26) +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">先定損反推 ≥ 1:2R</text>` +
      badgeOk(454, 54, 16) +
      `<text x="536" y="134" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">① 先定外側安全 SL（留白）</text>` +
      `<text x="536" y="244" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">③ 反推合法入場區</text>` +
      `<text x="378" y="400" fill="#089981" font-size="21" font-weight="800">≥ 1:2R</text>` +
      `<text x="536" y="564" fill="#089981" font-size="19" font-weight="800" text-anchor="end">② 對側流動性目標</text>` +
      `<text x="875" y="64" fill="#f23645" font-size="30" font-weight="800" text-anchor="middle">空間不足 &lt; 1:1.3R</text>` +
      badgeNo(1062, 54, 16) +
      `<text x="1126" y="400" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">追進太深（SL 距離過大）</text>` +
      `<text x="900" y="586" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">切微觀激進損／等深回調／直接棄單</text>`
    ),
    caption: "判：先定外側安全止損，至對側流動性須 ≥ 1:2R；做：安全損門檻 ≥ 1:1.3R",
    source: { label: "📺 v7.0_day3 · 07:47 / 39:28", notePath: NOTE_V7_D3 },
  },
  v7_tl_rr: {
    imgCode: "LIQ-12",
    title: "止損留白防甩尾＆不原地重進",
    svg: wrapSvg16x9(
      `<text x="600" y="54" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">外側止損留白防甩尾 ＆ 打損嚴禁原地重進</text>` +
      `<line x1="600" y1="96" x2="600" y2="610" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2.5"/>` +
      // 左欄：外側止損留呼吸空間
      `<line x1="80" y1="210" x2="540" y2="210" stroke="#089981" stroke-width="2.6"/>` +
      `<line x1="80" y1="274" x2="540" y2="274" stroke="#f23645" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="6 5"/>` +
      tvBar(180, 326, 76, false, 240, 414, 26) +
      tvBar(250, 356, 108, false, 280, 476, 26) +
      `<text x="310" y="148" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">① 外側安全損留呼吸空間</text>` +
      `<text x="536" y="196" fill="#089981" font-size="19" font-weight="800" text-anchor="end">安全損（≥ 1:1.3R 不切激進損）✅</text>` +
      `<text x="536" y="260" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">死貼影線極限（易被甩尾掃掉）❌</text>` +
      `<text x="310" y="544" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">留足緩衝空間防微觀甩尾洗盤</text>` +
      // 右欄：打損不原地重進
      `<line x1="660" y1="256" x2="1120" y2="256" stroke="#f23645" stroke-width="2.4" stroke-dasharray="8 6"/>` +
      tvBar(730, 276, 62, false, 260, 350, 24) +
      tvBar(800, 174, 108, true, 160, 294, 24) +
      badgeNo(880, 212, 24) +
      tvBar(970, 316, 78, false, 300, 408, 24) +
      badgeOk(1046, 356, 18) +
      `<text x="890" y="148" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">② 被掃停手，等全新形態再看</text>` +
      `<text x="1116" y="242" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">原位打損（複合重複清掃）</text>` +
      `<text x="890" y="486" fill="#f23645" font-size="21" font-weight="800" text-anchor="middle">嚴禁同位或更高處連續硬補單</text>` +
      `<text x="890" y="544" fill="#089981" font-size="20" font-weight="800" text-anchor="middle">耐心等全新結構形態確立才重新評估</text>`
    ),
    caption: "判：安全損達 1:1.3R 不切激進損；做：外側止損留呼吸空間防掃蕩，打損停手等新形態",
    source: { label: "📺 v7.0_day3 · 00:00 / 39:28", notePath: NOTE_V7_D3 },
  },
  v7_tf_std: {
    imgCode: "LIQ-01",
    title: "標準雙時框｜D1 區間 ＋ 1H 訂單流",
    svg: wrapSvg16x9(
      `<text x="600" y="56" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">v7.0 標準雙時框（純淨價格行為・無 EMA50）</text>` +
      `<rect x="70" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="235" y="196" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">① 外部區間：D1</text>` +
      `<text x="235" y="256" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">標定現價上下兩轉折點</text>` +
      `<text x="235" y="306" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">疊加 PMH/PML、PDH/PDL</text>` +
      `<text x="235" y="356" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">內部流動性框選容錯區塊</text>` +
      `<rect x="435" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2"/>` +
      `<text x="600" y="196" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">② 訂單流：1H</text>` +
      `<text x="600" y="256" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">判定單一 Order Flow 方向</text>` +
      `<text x="600" y="306" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">盤前設 Plan A/B/C 三警報</text>` +
      `<text x="600" y="356" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">震盪積累或混亂即跳過</text>` +
      `<rect x="800" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="965" y="196" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">③ 右側進場：15M / 5M</text>` +
      `<text x="965" y="256" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">外側等六大微觀形態</text>` +
      `<text x="965" y="306" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">看不清直退 1H 經典 K</text>` +
      `<text x="965" y="356" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">外側止損反推 ≥ 1:2R</text>` +
      badgeNo(260, 608, 14) +
      `<text x="284" y="615" fill="#f23645" font-size="20" font-weight="800">嚴禁只看 PDH/PDL、拿週線定日內偏向或 5M 臨時雙刷</text>`
    ),
    caption: "做：D1 兩點定區間 → 1H 定單一 Order Flow → 15M/5M 或 1H 經典 K 於外側進場",
    guardrail: "禁只看 PDH/PDL 或週線定日內偏向；1H 混亂或積累期直接跳過。",
    source: { label: "📺 v7.0_day2 · 05:42", notePath: NOTE_V7_D2 },
  },
  v7_tf_intra: {
    imgCode: "LIQ-02",
    title: "日內等價｜4H 區間 ＋ 30M 訂單流 ＋ 5M",
    svg: wrapSvg16x9(
      `<text x="600" y="56" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">v7.0 日內等價映射（4H ＋ 30M ＋ 5M）</text>` +
      `<rect x="70" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="235" y="196" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">① 外部區間：4H</text>` +
      `<text x="235" y="258" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">圈定日內波段流動性邊界</text>` +
      `<text x="235" y="310" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">鎖定上下未測流動性池</text>` +
      `<rect x="435" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2"/>` +
      `<text x="600" y="196" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">② 訂單流：30M</text>` +
      `<text x="600" y="258" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">強推緩回＝牛／急殺緩彈＝熊</text>` +
      `<text x="600" y="310" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">單一方向不猜新聞數據</text>` +
      `<rect x="800" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="965" y="196" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">③ 入場：5M（加倉 15M）</text>` +
      `<text x="965" y="258" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">右側掃蕩收回或真破位</text>` +
      `<text x="965" y="310" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">個人穩盈帳加倉首選 15M</text>` +
      badgeOk(295, 608, 14) +
      `<text x="320" y="615" fill="#089981" font-size="20" font-weight="800">兼職或疲勞期停主力大帳，優先切回 15M～1H 穩健節奏</text>`
    ),
    caption: "做：4H 定區間 → 30M 定 Order Flow → 5M 右側進場（高階 EMA 加倉首選 15M）",
    source: { label: "📺 v7.0_day2 · 40:45 / 55:38", notePath: NOTE_V7_D2 },
  },
  v7_tl_be: {
    imgCode: "LIQ-13",
    title: "動態保本（BE）與遇阻分批落袋",
    svg: wrapSvg16x9(
      // 雙欄實戰操作（零文字盒）：左＝飛離成本/遇 PMH/PML 阻礙推 BE（或先減半倉）✅ ｜ 右＝反側掃蕩不創新高（3R→2.2R）分批落袋 ✅
      `<line x1="600" y1="18" x2="600" y2="657" stroke="#ffffff" stroke-width="3" stroke-opacity="0.75"/>` +
      // 左欄：遇 PMH/PML 阻礙推 BE
      `<line x1="66" y1="182" x2="546" y2="182" stroke="#f23645" stroke-width="2.2" stroke-dasharray="8 6"/>` +
      `<line x1="66" y1="484" x2="546" y2="484" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<line x1="66" y1="556" x2="360" y2="556" stroke="#f23645" stroke-width="2.4"/>` +
      tvBar(100, 424, 58, true, 410, 494, 22) +
      tvBar(148, 360, 64, true, 346, 436, 22) +
      tvBar(196, 294, 66, true, 280, 372, 22) +
      tvBar(244, 226, 68, true, 194, 306, 22) +
      tvBar(292, 210, 46, false, 186, 270, 22) +
      `<line x1="255" y1="186" x2="255" y2="480" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="5 4"/>` +
      `<line x1="112" y1="550" x2="112" y2="492" stroke="#089981" stroke-width="3.6"/><polyline points="102,506 112,492 122,506" fill="none" stroke="#089981" stroke-width="3.6"/>` +
      // 右欄：反側掃蕩不創新高（3R -> 2.2R）果斷落袋
      `<line x1="656" y1="210" x2="1136" y2="210" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<line x1="656" y1="484" x2="1136" y2="484" stroke="#089981" stroke-width="2.2" stroke-dasharray="8 5"/>` +
      tvBar(690, 390, 92, true, 376, 496, 22) +
      tvBar(740, 296, 94, true, 282, 404, 22) +
      tvBar(790, 212, 84, true, 196, 310, 22) +
      tvBar(840, 226, 48, false, 206, 290, 22) +
      tvBar(890, 250, 44, true, 222, 308, 22) +
      tvBar(940, 278, 74, false, 264, 368, 22) +
      `<circle cx="951" cy="316" r="6" fill="#ffffff"/><line x1="951" y1="316" x2="1010" y2="366" stroke="#ffffff" stroke-width="2"/>` +
      // 第一層文字
      `<text x="275" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">飛離／遇阻推 BE</text>` +
      badgeOk(454, 54, 16) +
      `<text x="542" y="168" fill="#f23645" font-size="18" font-weight="800" text-anchor="end">PMH / PML 關鍵阻礙</text>` +
      `<text x="542" y="470" fill="#089981" font-size="19" font-weight="800" text-anchor="end">推 BE 保本（或先減半倉）</text>` +
      `<text x="360" y="584" fill="#f23645" font-size="18" font-weight="700" text-anchor="end">原 SL</text>` +
      `<text x="875" y="64" fill="#ffffff" font-size="30" font-weight="800" text-anchor="middle">不創新高分批落袋</text>` +
      badgeOk(1062, 54, 16) +
      `<text x="1132" y="196" fill="#ffffff" font-size="18" font-weight="700" text-anchor="end">前高 3R（反側掃蕩未破）</text>` +
      `<text x="1016" y="374" fill="#089981" font-size="20" font-weight="800">回撤 2.2R 落袋</text>` +
      `<text x="900" y="564" fill="#ffffff" font-size="19" font-weight="700" text-anchor="middle">遇阻果斷落袋・保護既得大 R 利潤</text>`
    ),
    caption: "做：飛離成本或遇 PMH/PML 阻礙推 BE；做：反側掃蕩不創新高（如 3R→2.2R）分批落袋",
    source: { label: "📺 v7.0_day2 · 26:01", notePath: NOTE_V7_D2 },
  },
  v7_tl_add: {
    imgCode: "LIQ-14",
    title: "職業 10/20 EMA 加倉分支（限個人帳）",
    svg: wrapSvg16x9(
      // 全寬時間軸演進：底倉 BE → 加倉 ①/② 獨立 1:2R → 全倉止損沿 20EMA 外階梯抬升 → 右側 10/20 EMA 實際交叉白圓點全平
      `<line x1="68" y1="536" x2="360" y2="536" stroke="#089981" stroke-width="2.4" stroke-dasharray="8 5"/>` +
      `<path d="M90 500 Q540 240 1050 286" fill="none" stroke="#ffffff" stroke-width="3.2"/>` +
      `<path d="M90 540 Q560 320 1050 250" fill="none" stroke="#f23645" stroke-width="3.4"/>` +
      `<polyline points="290,536 290,466 470,466 470,382 690,382" fill="none" stroke="#089981" stroke-width="2.6" stroke-dasharray="7 4"/>` +
      `<line x1="360" y1="528" x2="360" y2="474" stroke="#089981" stroke-width="3.2"/><polyline points="352,484 360,474 368,484" fill="none" stroke="#089981" stroke-width="3.2"/>` +
      `<line x1="560" y1="458" x2="560" y2="390" stroke="#089981" stroke-width="3.2"/><polyline points="552,400 560,390 568,400" fill="none" stroke="#089981" stroke-width="3.2"/>` +
      tvBar(110, 474, 58, true, 460, 542, 22) +
      tvBar(210, 412, 28, true, 398, 452, 20) +
      tvBar(244, 418, 26, false, 404, 456, 20) +
      tvBar(278, 336, 78, true, 322, 426, 22) +
      tvBar(410, 306, 26, true, 292, 344, 20) +
      tvBar(444, 312, 24, false, 298, 348, 20) +
      tvBar(478, 226, 82, true, 212, 320, 22) +
      tvBar(620, 210, 48, false, 196, 272, 22) +
      tvBar(670, 246, 56, false, 232, 316, 22) +
      tvBar(720, 278, 62, false, 264, 354, 22) +
      `<circle cx="776" cy="272" r="7" fill="#ffffff"/>` +
      `<circle cx="289" cy="336" r="6" fill="#089981"/>` +
      `<circle cx="489" cy="226" r="6" fill="#089981"/>` +
      `<line x1="776" y1="272" x2="840" y2="366" stroke="#f23645" stroke-width="2.4"/>` +
      `<text x="600" y="52" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">職業 10/20 EMA 滾動加倉（僅穩盈個人帳・首選 15M）</text>` +
      `<text x="68" y="564" fill="#089981" font-size="18" font-weight="800">前提：底倉已推 BE</text>` +
      `<text x="298" y="324" fill="#089981" font-size="18" font-weight="800">加倉 ①（獨立 1:2R）</text>` +
      `<text x="498" y="214" fill="#089981" font-size="18" font-weight="800">加倉 ②（獨立 1:2R）</text>` +
      `<text x="470" y="516" fill="#089981" font-size="18" font-weight="800">全倉止損沿 20EMA 外側上移</text>` +
      `<text x="1056" y="294" fill="#ffffff" font-size="18" font-weight="700">10 EMA</text>` +
      `<text x="1056" y="256" fill="#f23645" font-size="18" font-weight="800">20 EMA</text>` +
      `<text x="846" y="378" fill="#f23645" font-size="21" font-weight="800">10/20 交叉 → 全部手動平倉</text>` +
      badgeNo(280, 622, 14) +
      `<text x="304" y="629" fill="#f23645" font-size="19" font-weight="800">自營機構考核嚴禁加倉（判單邊押注違規）；未收盤破位不提前加</text>`
    ),
    caption: "判：僅穩盈個人帳（首選 15M）且底倉推 BE；做：只做「壓縮→收盤破位」獨立計 1:2R，移損至 20EMA 外、10/20 交叉全平",
    guardrail: "自營考核嚴禁使用加倉系統；壓縮未收盤確認不提前加。",
    source: { label: "📺 v7.0_day3 · 53:44", notePath: NOTE_V7_D3 },
  },
  v7_tl_100: {
    imgCode: "LIQ-15",
    title: "百筆小真倉試煉｜機率大腦重塑",
    svg: wrapSvg16x9(
      `<text x="600" y="56" fill="#ffffff" font-size="32" font-weight="800" text-anchor="middle">單一系統 100 筆小真倉試煉（建立機率思維）</text>` +
      `<rect x="70" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="235" y="196" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">① 固定風險・小真倉</text>` +
      `<text x="235" y="258" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">每單固定風險（如 1%）</text>` +
      `<text x="235" y="308" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">單筆盈虧彼此隨機獨立</text>` +
      `<text x="235" y="358" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">連虧 10 單風險減半</text>` +
      `<rect x="435" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#ffffff" stroke-opacity="0.6" stroke-width="2"/>` +
      `<text x="600" y="196" fill="#ffffff" font-size="24" font-weight="800" text-anchor="middle">② 過程零違規＝A 級</text>` +
      `<text x="600" y="258" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">分析・管理・記錄三位一體</text>` +
      `<text x="600" y="308" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">瑕疵單存私人圖庫解踏空</text>` +
      `<text x="600" y="358" fill="#089981" font-size="19" font-weight="800" text-anchor="middle">1:2 僅需 33% 勝率打平</text>` +
      `<rect x="800" y="140" width="330" height="390" rx="14" fill="#1e222d" stroke="#089981" stroke-width="2.5"/>` +
      `<text x="965" y="196" fill="#089981" font-size="24" font-weight="800" text-anchor="middle">③ 滿百筆才 EV 分級</text>` +
      `<text x="965" y="258" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">滿 100 筆統計正期望值</text>` +
      `<text x="965" y="308" fill="#ffffff" font-size="20" font-weight="700" text-anchor="middle">篩出王牌形態再做加碼</text>` +
      `<text x="965" y="358" fill="#f23645" font-size="19" font-weight="800" text-anchor="middle">中途換策略須歸零重算</text>` +
      badgeNo(315, 608, 14) +
      `<text x="340" y="615" fill="#f23645" font-size="20" font-weight="800">嚴禁模擬倉／重播刷單充數；大帳戶鎖緊、激進用小帳戶</text>`
    ),
    caption: "做：固定風險（如 1%）以小真倉跑滿 100 筆（連虧 10 單減半、中途換策略歸零）；做：滿百筆再做 EV 分級加碼",
    guardrail: "嚴禁拿模擬倉或重播刷單充數。",
    source: { label: "📺 v7.0_day4 · 00:00", notePath: NOTE_V7_D4 },
  },
};

export function resolveDiagramSpec(item: any): DiagramSpec | null {
  if (!item) return null;
  const key = String(item.diagramKey || item.key || "").trim();
  const base = key ? STRATEGY_DIAGRAMS[key] : undefined;
  const customCap = String(item.caption || "").trim();
  const customImg = String(item.image || "").trim();
  if (!base && !customCap && !customImg) return null;
  return {
    imgCode: base?.imgCode || key,
    title: String(item.title || item.name || item.head || base?.title || ""),
    svg: base?.svg || "",
    caption: customCap || base?.caption || "",
    guardrail: base?.guardrail,
    source: base?.source || { label: "", notePath: "" },
  };
}

function isVaultFile(f: any): boolean {
  return Boolean(f && typeof f === "object" && typeof f.path === "string" && !("children" in f));
}

const SVG_COLOR_LABEL_RE =
  /^(?:目標|BOS\s*)?(?:紅|綠|紫|青|藍|黃|橙|灰|白)(?:色)?(?:虛線|實線|線|框|箱|區間|區|圓點|點|實體)(?:\s*[A-Z])?$/;

export function sanitizeCaptionForCustomImage(caption: string): string {
  return caption
    .split(/[；]/)
    .map((seg) => seg.trim())
    .filter(Boolean)
    .map((seg) => {
      const idx = seg.indexOf("：");
      if (idx > 0) {
        const prefix = seg.slice(0, idx).trim();
        if (SVG_COLOR_LABEL_RE.test(prefix)) {
          return seg.slice(idx + 1).trim();
        }
      }
      return seg;
    })
    .filter(Boolean)
    .join("；");
}

export function countCoveredDiagrams(app: any): { covered: number; total: number } {
  const entries = Object.entries(STRATEGY_DIAGRAMS);
  const total = entries.length;
  if (!app?.vault) return { covered: 0, total };
  let covered = 0;
  for (const [key, spec] of entries) {
    if (
      resolveAutoImagePath(app, { diagramKey: key }, spec) ||
      findAutoSvgFile(app, { diagramKey: key }, spec)
    ) {
      covered++;
    }
  }
  return { covered, total };
}

function findAutoSvgFile(app: any, item: any, spec: DiagramSpec): any | null {
  if (!app?.vault) return null;
  const diagKey = String(item?.diagramKey || item?.key || "").trim();
  const names = [
    spec.imgCode,
    spec.imgCode && diagKey ? `${spec.imgCode}_${diagKey}` : "",
    diagKey,
  ].filter(Boolean);
  for (const name of names) {
    const f = app.vault.getAbstractFileByPath(`${AUTO_IMG_DIR}/${name}.svg`);
    if (isVaultFile(f)) return f;
  }
  return null;
}

export function resolveAutoSvgContent(app: any, item: any, spec: DiagramSpec): string {
  const f = findAutoSvgFile(app, item, spec);
  if (!f) return "";
  if (typeof f.content === "string" && f.content.includes("<svg")) {
    return f.content;
  }
  try {
    const basePath = app?.vault?.adapter?.basePath;
    const req = (typeof window !== "undefined" ? (window as any).require : undefined) as any;
    if (basePath && req) {
      const fs = req("fs");
      const path = req("path");
      const fullPath = path.join(basePath, f.path);
      if (fs.existsSync(fullPath)) {
        const txt = String(fs.readFileSync(fullPath, "utf8") || "");
        if (txt.includes("<svg")) {
          return txt.replace(/<rect\b[^>]*data-export-bg=["']1["'][^>]*\/?>/gi, "");
        }
      }
    }
  } catch {
    // fallback to built-in svg
  }
  return "";
}

export function resolveAutoImagePath(app: any, item: any, spec: DiagramSpec): string {
  const manual = String(item?.image || "").trim();
  if (manual && app?.vault) {
    const f = app.vault.getAbstractFileByPath(manual);
    if (isVaultFile(f)) return app.vault.getResourcePath(f);
  }
  if (!app?.vault) return "";
  const diagKey = String(item?.diagramKey || item?.key || "").trim();
  const codes = [spec.imgCode, diagKey].filter(Boolean);
  for (const code of codes) {
    for (const ext of AUTO_IMG_EXTS) {
      const f = app.vault.getAbstractFileByPath(`${AUTO_IMG_DIR}/${code}${ext}`);
      if (isVaultFile(f)) return app.vault.getResourcePath(f);
    }
  }
  return "";
}

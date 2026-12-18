// @ts-nocheck
import { ItemView, Modal, Notice, TFile, requestUrl } from "obsidian";
import {
  getNyParts as coreGetNyParts,
  getForexTradingDayKey as coreGetForexTradingDayKey,
  todayStrForMode,
  weekStartStrForMode,
  detectSessionLabel as coreDetectSessionLabel,
  calcHoldingStr as coreCalcHoldingStr,
  formatCountdown as coreFormatCountdown,
  getNyClockMeta as coreGetNyClockMeta,
} from "./core/time";
import {
  formatTradeId as coreFormatTradeId,
  classifyTrade as coreClassifyTrade,
  calcTradeMetrics as coreCalcTradeMetrics,
  groupMetrics as coreGroupMetrics,
  computePositionSize,
  inferSymbolPipSpec as coreInferSymbolPipSpec,
} from "./core/metrics";
import {
  reorderCardInLayout,
  updateCardPrefInLayout,
  TAB_CARD_REGISTRY,
} from "./core/layout";
import { DEFAULT_PATHS, DEFAULT_PLUGIN_SETTINGS, DEFAULT_THEME } from "./core/defaults";
import { applyThemeToContainer, normalizeTheme } from "./view/theme-engine";
import { renderCommandBar } from "./view/command-bar";
import { renderPlaybookSpotlightCard } from "./view/playbook-card";
import { createBoardHost } from "./view/layout-host";
import { countCoveredDiagrams, highlightPlainTextNodes, renderDiagramDrawer, resolveDiagramSpec } from "./view/strategy-diagrams";
import { StrategyReplayModal } from "./view/strategy-replay-canvas";
import { renderCustomModuleCard } from "./view/custom-modules";
import { ModulePickerModal, CustomModuleEditorModal } from "./modals/module-picker";
import { UnifiedEditorModal } from "./modals/unified-editor";

// v2.0.0 (Hearth-inspired Modular Architecture)

const VIEW_TYPE_TOS = "trading-os-workbench-view";

const ALLEN_SERIES = [
  { prefix: "Allen/交易倫_基礎班(新手村)/", label: "基礎班 (新手村)", moc: "Allen/交易倫_基礎班(新手村)/MOC_AL_Basic.md" },
  { prefix: "Allen/交易倫_工具篇/", label: "工具篇 (裸 K 8 集)", moc: "Allen/交易倫_工具篇/MOC_AL_Tools.md" },
  { prefix: "Allen/Allen_正課/v1_0/", label: "v1.0 基礎班 (核心趨勢)", moc: "Allen/Allen_正課/v1_0/MOC_AL_v1_0.md" },
  { prefix: "Allen/Allen_正課/v5.0/", label: "v5.0 動能回流核心", moc: "Allen/Allen_正課/v5.0/MOC_AL_v5.0.md" },
  { prefix: "Allen/交易倫_交易清單/", label: "交易清單 (29 課更新)", moc: "Allen/交易倫_交易清單/MOC_AL_TL.md" },
  { prefix: "Allen/Allen_正課/v4.0_交易心理學/", label: "v4.0 交易心理學", moc: "Allen/Allen_正課/v4.0_交易心理學/MOC_AL_v4.0.md" },
  { prefix: "Allen/Allen_正課/v6.0/", label: "v6.0 高階與加倉", moc: "Allen/Allen_正課/v6.0/MOC_AL_v6.0.md" },
  { prefix: "Allen/Allen_正課/v7.0/", label: "v7.0 流動性系統", moc: "Allen/Allen_正課/v7.0/MOC_AL_v7.0.md" },
];

const EXCLUDED_COURSE_PARTS = ["逐字稿", "詳錄", "v3.0_ICT", "archive", "暫存", "backups"];

let HW_DIR = "02_實戰練功與交易帳本/3_看圖作業_HW";
let PB_DIR = "02_實戰練功與交易帳本/4_A+圖庫_PB";
let TRADE_DIR = "02_實戰練功與交易帳本/1_單筆交易日誌";
let DRC_DIR = "02_實戰練功與交易帳本/2_每日成績單_DRC";
let TEMPLATE_DIR = "02_實戰練功與交易帳本/模板";
let HOME_MOC_PATH = "01_我的交易憲法與SOP/0_交易員總控台.md";
let VACCINE_NOTE_PATH = "01_我的交易憲法與SOP/2_虧損疫苗庫(錯題本).md";

const SYMBOL_MARKET_MAP = {
  XAUUSD: "COMMODITIES",
  NSXUSD: "INDICES",
  SPXUSD: "INDICES",
  EURUSD: "FOREX",
  GBPUSD: "FOREX",
  USDJPY: "FOREX",
};

const INTEL_SYMBOL_MAP = [
  { symbol: "XAUUSD", flags: ["XAU", "USD"], tvTicker: "OANDA:XAUUSD", ticker: "GC=F", label: "黃金現貨/美元", dec: 2, isFuturesStruct: true },
  { symbol: "NSXUSD", flags: ["NSX", "USD"], tvTicker: null, ticker: "NQ=F", label: "納指100/美元", dec: 2, isFuturesStruct: true },
  { symbol: "SPXUSD", flags: ["SPX", "USD"], tvTicker: null, ticker: "ES=F", label: "標普500/美元", dec: 2, isFuturesStruct: true },
  { symbol: "EURUSD", flags: ["EUR", "USD"], tvTicker: "OANDA:EURUSD", ticker: "EURUSD=X", label: "歐元/美元", dec: 5, isFuturesStruct: false },
  { symbol: "GBPUSD", flags: ["GBP", "USD"], tvTicker: "OANDA:GBPUSD", ticker: "GBPUSD=X", label: "英鎊/美元", dec: 5, isFuturesStruct: false },
  { symbol: "USDJPY", flags: ["USD", "JPY"], tvTicker: "OANDA:USDJPY", ticker: "USDJPY=X", label: "美元/日元", dec: 3, isFuturesStruct: false },
];

const INTEL_BTC_SPEC = {
  symbol: "BTCUSD",
  flags: ["BTC", "USD"],
  tvTicker: "COINBASE:BTCUSD",
  ticker: "BTC-USD",
  label: "比特幣/美元 (24/7)",
  dec: 2,
  isFuturesStruct: false,
  isOptionalBtc: true,
};

const INTEL_CURRENCIES = new Set(["USD", "EUR", "GBP", "JPY"]);

const INTEL_CCY_BADGE = {
  USD: "USD",
  EUR: "EUR",
  GBP: "GBP",
  JPY: "JPY",
};

function getFlagSvgMarkup(code) {
  switch (code) {
    case "USD":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#fff"/><rect y="0" width="24" height="3.4" fill="#d93025"/><rect y="6.8" width="24" height="3.4" fill="#d93025"/><rect y="13.6" width="24" height="3.4" fill="#d93025"/><rect y="20.4" width="24" height="3.6" fill="#d93025"/><rect width="12" height="13.6" fill="#1a4789"/><circle cx="3.2" cy="3.4" r="0.9" fill="#fff"/><circle cx="6.2" cy="3.4" r="0.9" fill="#fff"/><circle cx="9.2" cy="3.4" r="0.9" fill="#fff"/><circle cx="4.7" cy="6.6" r="0.9" fill="#fff"/><circle cx="7.7" cy="6.6" r="0.9" fill="#fff"/><circle cx="3.2" cy="9.8" r="0.9" fill="#fff"/><circle cx="6.2" cy="9.8" r="0.9" fill="#fff"/><circle cx="9.2" cy="9.8" r="0.9" fill="#fff"/></svg>`;
    case "EUR":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#003399"/><g fill="#ffcc00"><circle cx="12" cy="4.2" r="1.1"/><circle cx="15.9" cy="5.2" r="1.1"/><circle cx="18.8" cy="8.1" r="1.1"/><circle cx="19.8" cy="12" r="1.1"/><circle cx="18.8" cy="15.9" r="1.1"/><circle cx="15.9" cy="18.8" r="1.1"/><circle cx="12" cy="19.8" r="1.1"/><circle cx="8.1" cy="18.8" r="1.1"/><circle cx="5.2" cy="15.9" r="1.1"/><circle cx="4.2" cy="12" r="1.1"/><circle cx="5.2" cy="8.1" r="1.1"/><circle cx="8.1" cy="5.2" r="1.1"/></g></svg>`;
    case "GBP":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#012169"/><path d="M0,0 L24,24 M24,0 L0,24" stroke="#fff" stroke-width="4"/><path d="M0,0 L24,24 M24,0 L0,24" stroke="#c8102e" stroke-width="2"/><path d="M12,0 V24 M0,12 H24" stroke="#fff" stroke-width="6.5"/><path d="M12,0 V24 M0,12 H24" stroke="#c8102e" stroke-width="3.8"/></svg>`;
    case "JPY":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#ffffff"/><circle cx="12" cy="12" r="6.2" fill="#bc002d"/></svg>`;
    case "XAU":
      return `<svg viewBox="0 0 24 24"><defs><linearGradient id="auGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><rect width="24" height="24" fill="url(#auGrad)"/><text x="12" y="15.5" text-anchor="middle" font-size="10.5" font-weight="800" font-family="sans-serif" fill="#451a03">Au</text></svg>`;
    case "NSX":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#0284c7"/><text x="12" y="15" text-anchor="middle" font-size="8.5" font-weight="800" font-family="sans-serif" fill="#ffffff">NDX</text></svg>`;
    case "SPX":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#dc2626"/><text x="12" y="15" text-anchor="middle" font-size="8.5" font-weight="800" font-family="sans-serif" fill="#ffffff">SPX</text></svg>`;
    case "BTC":
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#f7931a"/><text x="12" y="16.5" text-anchor="middle" font-size="13.5" font-weight="800" font-family="sans-serif" fill="#ffffff">₿</text></svg>`;
    default:
      return `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#475569"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${code}</text></svg>`;
  }
}

function appendDualFlagBadge(parentEl, baseCode, quoteCode) {
  const wrap = parentEl.createSpan({ cls: "tos-flag-pair" });
  if (quoteCode) {
    const back = wrap.createSpan({ cls: "tos-flag-circle is-back" });
    back.innerHTML = getFlagSvgMarkup(quoteCode);
    const front = wrap.createSpan({ cls: "tos-flag-circle is-front" });
    front.innerHTML = getFlagSvgMarkup(baseCode);
  } else {
    const single = wrap.createSpan({ cls: "tos-flag-circle is-single" });
    single.innerHTML = getFlagSvgMarkup(baseCode);
  }
}

const CAL_TERM_MAP = [
  ["Federal Funds Rate", "聯準會利率決議"],
  ["FOMC Economic Projections", "FOMC 經濟預測報告"],
  ["FOMC Press Conference", "聯準會主席記者會"],
  ["FOMC Meeting Minutes", "FOMC 會議紀要"],
  ["FOMC Statement", "FOMC 利率聲明"],
  ["Main Refinancing Rate", "歐洲央行利率決議"],
  ["ECB Press Conference", "歐洲央行記者會"],
  ["ECB Monetary Policy Statement", "歐洲央行貨幣政策聲明"],
  ["Monetary Policy Statement", "央行貨幣政策聲明"],
  ["Monetary Policy Summary", "央行貨幣政策摘要"],
  ["BOJ Policy Rate", "日本央行利率決議"],
  ["BOJ Press Conference", "日本央行記者會"],
  ["BOJ Outlook Report", "日本央行經濟展望報告"],
  ["MPC Official Bank Rate Votes", "英國央行利率投票"],
  ["Official Bank Rate", "英國央行利率決議"],
  ["Non-Farm Employment Change", "美國非農就業人數 (NFP)"],
  ["ADP Non-Farm Employment Change", "小非農 ADP 就業人數"],
  ["Average Hourly Earnings", "平均每小時工資"],
  ["Unemployment Claims", "初領失業金人數"],
  ["Unemployment Rate", "失業率"],
  ["JOLTS Job Openings", "JOLTS 職位空缺"],
  ["Claimant Count Change", "失業金申請人數變化"],
  ["Employment Change", "就業人數變化"],
  ["Core PCE Price Index", "核心 PCE 物價指數"],
  ["PCE Price Index", "PCE 物價指數"],
  ["Tokyo Core CPI", "東京核心 CPI"],
  ["Core CPI", "核心 CPI 消費者物價"],
  ["CPI", "CPI 消費者物價指數"],
  ["Core PPI", "核心 PPI 生產者物價"],
  ["PPI", "PPI 生產者物價指數"],
  ["Core Retail Sales", "核心零售銷售"],
  ["Retail Sales", "零售銷售"],
  ["ISM Manufacturing PMI", "ISM 製造業 PMI"],
  ["ISM Services PMI", "ISM 服務業 PMI"],
  ["Flash Manufacturing PMI", "製造業 PMI 初值"],
  ["Flash Services PMI", "服務業 PMI 初值"],
  ["Manufacturing PMI", "製造業 PMI"],
  ["Services PMI", "服務業 PMI"],
  ["Advance GDP", "GDP 國內生產毛額 (初值)"],
  ["Prelim GDP", "GDP 國內生產毛額 (修正值)"],
  ["Final GDP", "GDP 國內生產毛額 (終值)"],
  ["GDP", "GDP 國內生產毛額"],
  ["Prelim UoM Consumer Sentiment", "密大消費者信心指數 (初值)"],
  ["UoM Consumer Sentiment", "密大消費者信心指數"],
  ["Empire State Manufacturing Index", "紐約聯儲製造業指數"],
  ["Philly Fed Manufacturing Index", "費城聯儲製造業指數"],
  ["Tankan Manufacturing Index", "日銀短觀製造業指數"],
  ["Industrial Production", "工業生產"],
  ["Trade Balance", "貿易帳"],
];

function translateCalendarTitle(rawTitle) {
  const src = String(rawTitle || "").trim();
  if (!src) return "";
  let out = src;
  let matched = false;
  for (const [en, zh] of CAL_TERM_MAP) {
    const re = new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (re.test(out)) {
      out = out.replace(re, zh);
      matched = true;
      break;
    }
  }
  if (!matched && /Speaks$/i.test(out)) {
    out = out.replace(/\s*Speaks$/i, " 發表談話");
    matched = true;
  }
  out = out
    .replace(/\bm\/m\b/gi, "(月率)")
    .replace(/\bq\/q\b/gi, "(季率)")
    .replace(/\by\/y\b/gi, "(年率)")
    .replace(/\bPrelim\b/gi, "初值")
    .replace(/\bRevised\b/gi, "修正值")
    .replace(/\bFinal\b/gi, "終值");
  return matched || out !== src ? out : src;
}

function isCoreCalendarEvent(ev) {
  if (!ev || ev.impact !== "High") return false;
  const t = String(ev.title || "").toLowerCase();
  if (
    t.includes("interest rate") ||
    t.includes("federal funds rate") ||
    t.includes("fomc") ||
    t.includes("monetary policy") ||
    t.includes("policy rate") ||
    t.includes("bank rate") ||
    t.includes("main refinancing") ||
    t.includes("ecb press conference") ||
    t.includes("boj press conference") ||
    t.includes("boj outlook")
  ) {
    return true;
  }
  if (/\bspeaks?\b|\btestif(y|ies)\b/i.test(t)) return false;
  if (
    t.includes("non-farm") ||
    t.includes("nonfarm") ||
    t.includes("nfp") ||
    t.includes("adp ") ||
    t.includes("unemployment rate") ||
    t.includes("jolts")
  ) {
    return true;
  }
  if (t.includes("cpi") || t.includes("pce") || t.includes("inflation")) {
    return true;
  }
  if (
    t.includes("gdp") ||
    t.includes("ism manufacturing") ||
    t.includes("ism services") ||
    t.includes("retail sales")
  ) {
    return true;
  }
  return false;
}

function classifyCalendarEvent(title, impact) {
  const t = String(title || "").toLowerCase();
  if (
    t.includes("interest rate") ||
    t.includes("federal funds rate") ||
    t.includes("fomc") ||
    t.includes("monetary policy") ||
    t.includes("policy rate") ||
    t.includes("bank rate") ||
    t.includes("main refinancing")
  ) {
    return { level: "ban", tag: "🛑 央行利率決議", rule: "當天停做／公布前浮盈推 BE、虧損考慮離場" };
  }
  if (t.includes("non-farm") || t.includes("nonfarm") || t.includes("nfp")) {
    return { level: "ban", tag: "⚠️ 非農數據", rule: "週五不交易｜防滑價、Prop Firm 前後 3m 禁單" };
  }
  if (t.includes("cpi") || t.includes("pce") || t.includes("inflation")) {
    return { level: "warn", tag: "⚠️ 通膨數據", rule: "拉開約 5h 緩衝｜Prop Firm 前後 3m 禁開平倉" };
  }
  if (impact === "High") {
    return { level: "high", tag: "🔴 紅標數據", rule: "Prop Firm 前後 3m 禁開平倉｜浮盈推 BE" };
  }
  return { level: "med", tag: "🟠 橘標數據", rule: "留意波動加劇" };
}

function formatCountdown(targetMs, nowMs) {
  const diff = targetMs - nowMs;
  if (diff <= -15 * 60 * 1000) return { text: "✅ 已公布", state: "past" };
  if (diff <= 0) return { text: "🔥 公布中", state: "live" };
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return { text: `⏳ ${mins}m 後`, state: mins <= 30 ? "imminent" : "soon" };
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return { text: `⏳ ${h}h ${m}m`, state: h <= 2 ? "soon" : "upcoming" };
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return { text: `📅 ${d}d ${remH}h`, state: "future" };
}

function getNyParts(dateObj) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  }).formatToParts(dateObj);
  const get = (k) => parts.find((p) => p.type === k)?.value || "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: get("weekday"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    tzName: get("timeZoneName"),
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

// 依紐約 17:00 切換交易日（對齊 TradingView / FX365 日線，無夏冬令切換日 1h 邊界漂移）
function getForexTradingDayKey(tsSec) {
  const ny = getNyParts(new Date(tsSec * 1000));
  if (ny.hour >= 17) {
    const next = new Date(Date.UTC(ny.year, ny.month - 1, ny.day + 1));
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
  }
  return ny.dateStr;
}

const DEFAULT_SETTINGS = {
  symbol: "XAUUSD",
  balance: 10000,
  riskPct: 1.0,
  slPips: 20,
  pipVal: 10,
};

const CONSTITUTION_ITEMS = [
  { key: "g1", title: "1️⃣ 時段乾淨、避開數據雷區？", desc: "避開紅標數據前後 3 分鐘；處於有效盤面（外匯倫敦/紐約、美指 09:30 後）→ 不在垃圾時段開單" },
  { key: "g2", title: "2️⃣ 風險合規、未達連虧停盤？", desc: "單筆風險鎖死；未達停盤紅線（回流連虧 3 / 週 -6R；壓縮日 3 / 週 5 / 月 10）；長短帳戶隔離未混打" },
  { key: "g3", title: "3️⃣ 心流清醒、接受預設止損？", desc: "非報復、FOMO 或手癢單；已設好結構止損且完全接受虧損 → 絕不往虧損方向移遠止損" },
];

const VACCINE_DICT = [
  { tag: "#錯_提前進場", def: "沒等結構確認／K 線收線就搶先市價追進", rx: "強制等收線確認；寧可踏空，絕不提前猜測" },
  { tag: "#錯_未撤單", def: "逾 2 根 K 線未成交或先跑 1:1.2 仍捨不得撤", rx: "設鬧鐘盯 2 根 K 線，時間到秒撤不猶豫" },
  { tag: "#錯_逆大勢", def: "忽視日線／4H 偏向，在強勢單邊摸頂抄底", rx: "開盤先鎖定大週期方向，只看同向機會" },
  { tag: "#錯_報復交易", def: "剛止損不甘心，15 分鐘內情緒化連開單", rx: "止損後強制離屏 30 分鐘；日虧 3 單硬性鎖機" },
  { tag: "#錯_移止損", def: "浮虧逼近止損時心存僥倖將止損拉遠（最高紅牌）", rx: "下單即鎖死止損，絕不往虧損方向移動任何 1 點" },
  { tag: "#錯_手癢雜訊單", def: "明知非 A+（< 1:3R 或盤整雜訊），無聊下單", rx: "改開 TV 重播練模擬，絕不碰實時爛盤" },
  { tag: "#錯_碰昨日高低位", def: "違反 0721 鐵律，1H 回調前已觸碰 PDH/PDL 仍硬做", rx: "摸過昨日高低位直接跳過，改等下一輪結構" },
  { tag: "#錯_障礙空間不足", def: "前方月 Pivot／D1 EMA50 卡位，保本空間 < 1:1.2 或 < 1:3R", rx: "先量 TP 與障礙距離再掛單，空間不夠堅決放棄" },
  { tag: "#錯_未推減半或BE", def: "已達 +0.8R～1.0R 或觸 Pivot 卻未壓 -0.5R／BE 導致反轉全損", rx: "到點機械式執行減半與推平保，不幻想直接破高" },
  { tag: "#錯_數據或重倉硬幹", def: "紅標新聞前硬進、風險超標（>1% 或半倉期 >0.5%）、熔斷偷下單", rx: "開盤先對日曆，算倉鎖死風險百分比，熔斷強制離席" },
];

let CONFIG_PATH = "System/trading-os-config.json";

let ACTIVE_CONSTITUTION = CONSTITUTION_ITEMS;
let ACTIVE_VACCINES = VACCINE_DICT;
let ACTIVE_SERIES = ALLEN_SERIES;
let ACTIVE_FILTERS = [];

// 舊版設定檔只有 text 欄位：自動轉成「題目＋說明」
function normFilter(f, i) {
  const o = f || {};
  return {
    key: o.key || `f${i + 1}`,
    title: o.title != null && o.title !== "" ? o.title : o.text || "",
    desc: o.desc || "",
  };
}
let ACTIVE_GATES = { hwGoal: 20, pbGoal: 25, tradeGoal: 100, pfTarget: 2.0 };
let ACTIVE_LINKS = [
  { label: "🏆 養成 SOP", path: "01_我的交易憲法與SOP/3_頂級交易員養成SOP.md" },
  { label: "📖 終極實戰攻略", path: "Allen/交易倫_五大分卷/07_交易倫_終極實戰操作攻略.md" },
  { label: "🧠 心理學精華", path: "Allen/交易倫_五大分卷/08_交易倫_交易心理學(v4.0精華).md" },
  { label: "🔧 實戰排雷 FAQ", path: "Allen/交易倫_五大分卷/09_交易倫_實戰排雷FAQ(學員QNA與直播精華).md" },
  { label: "📺 直播解剖 MOC", path: "Allen/回放《直播交易》+ 《交易解剖》/MOC_AL_Live.md" },
  { label: "🗺️ Allen 沙盤", path: "Allen/《Allen 交易倫・全體系作戰地圖》.canvas" },
  { label: "📚 JeaFx 90堂", path: "JeaFx/MOC_JeaFx_總控台.md" },
  { label: "🗺️ JeaFx 沙盤", path: "JeaFx/《JeaFx 系統地圖》.canvas" },
  { label: "📦 JLaw 二階段儲備", path: "JLaw/MOC_JL_TR.md" },
];

const DEFAULT_SIZER_SYMBOLS = [
  { symbol: "XAUUSD", label: "黃金", pipVal: 10, unitHint: "0.1$=1pip" },
  { symbol: "NSXUSD", label: "納指100", pipVal: 1, unitHint: "1點=$1" },
  { symbol: "SPXUSD", label: "標普500", pipVal: 1, unitHint: "1點=$1" },
  { symbol: "EURUSD", label: "歐美", pipVal: 10, unitHint: "0.0001=1pip" },
  { symbol: "GBPUSD", label: "鎊美", pipVal: 10, unitHint: "0.0001=1pip" },
  { symbol: "USDJPY", label: "美日", pipVal: 6.5, unitHint: "0.01=1pip" },
];
let ACTIVE_SIZER_SYMBOLS = DEFAULT_SIZER_SYMBOLS;
const DEFAULT_LEDGER_SYMBOLS = DEFAULT_SIZER_SYMBOLS.map((x) => x.symbol);
let ACTIVE_LEDGER_SYMBOLS = [...DEFAULT_LEDGER_SYMBOLS];
const DEFAULT_KILLZONES = [
  { name: "🌏 亞洲盤 Killzone", nyStart: "19:00", nyEnd: "23:00" },
  { name: "🇬🇧 倫敦盤 Killzone", nyStart: "01:00", nyEnd: "05:00" },
  { name: "🇺🇸 美股開盤 Killzone", nyStart: "09:30", nyEnd: "11:00" },
];
let ACTIVE_KILLZONES = DEFAULT_KILLZONES.map((x) => ({ ...x }));
let ACTIVE_DAY_CUTOFF_MODE = "ny17";
let ACTIVE_UI_TITLES = {};
let ACTIVE_CARD_LAYOUTS = {};
let ACTIVE_CUSTOM_MODULES = [];

function uiTitle(key, fallback) {
  const v = ACTIVE_UI_TITLES && typeof ACTIVE_UI_TITLES[key] === "string" ? ACTIVE_UI_TITLES[key].trim() : "";
  return v || fallback;
}

function getDayCutoffBadgeText() {
  if (ACTIVE_DAY_CUTOFF_MODE === "taipei") return "台北自然日 (00:00｜GMT+8)";
  const ny = getNyParts(new Date());
  return `紐約交易日 (NY 17:00｜${ny.tzName || "EST"})`;
}

const DEFAULT_CONFIG = {
  _說明: "改這個檔案就能改工作台內容；存檔後切換分頁即生效。不要刪掉 key，陣列可增減項目。",
  constitution: CONSTITUTION_ITEMS,
  filters: ACTIVE_FILTERS,
  vaccines: VACCINE_DICT,
  gates: ACTIVE_GATES,
  series: ALLEN_SERIES,
  links: ACTIVE_LINKS,
  strategies: [],
  killzones: DEFAULT_KILLZONES,
  dayCutoffMode: "ny17",
  symbols: DEFAULT_SIZER_SYMBOLS,
  ledgerSymbols: DEFAULT_LEDGER_SYMBOLS,
  uiTitles: {},
  cardLayouts: {},
  customModules: [],
};

function applyConfig(cfg) {
  const c = cfg || {};
  if (Array.isArray(c.constitution) && c.constitution.length) ACTIVE_CONSTITUTION = c.constitution;
  if (Array.isArray(c.filters)) ACTIVE_FILTERS = c.filters.map(normFilter);
  if (Array.isArray(c.vaccines) && c.vaccines.length) ACTIVE_VACCINES = c.vaccines;
  if (Array.isArray(c.series) && c.series.length) ACTIVE_SERIES = c.series;
  if (Array.isArray(c.links) && c.links.length) ACTIVE_LINKS = c.links;
  if (Array.isArray(c.strategies) && c.strategies.length) ACTIVE_STRATEGIES = c.strategies;
  if (Array.isArray(c.symbols) && c.symbols.length) ACTIVE_SIZER_SYMBOLS = c.symbols;
  if (Array.isArray(c.ledgerSymbols)) {
    ACTIVE_LEDGER_SYMBOLS = c.ledgerSymbols
      .map((x) => String(x || "").trim().toUpperCase())
      .filter(Boolean);
  } else {
    ACTIVE_LEDGER_SYMBOLS = [...DEFAULT_LEDGER_SYMBOLS];
  }
  if (Array.isArray(c.killzones) && c.killzones.length) {
    ACTIVE_KILLZONES = c.killzones
      .map((x) => ({
        name: String(x.name || "").trim() || "🕒 Killzone",
        nyStart: String(x.nyStart || "").trim(),
        nyEnd: String(x.nyEnd || "").trim(),
      }))
      .filter((x) => x.nyStart && x.nyEnd);
  } else {
    ACTIVE_KILLZONES = DEFAULT_KILLZONES.map((x) => ({ ...x }));
  }
  ACTIVE_DAY_CUTOFF_MODE = c.dayCutoffMode === "taipei" ? "taipei" : "ny17";
  ACTIVE_UI_TITLES = c.uiTitles && typeof c.uiTitles === "object" ? c.uiTitles : {};
  ACTIVE_CARD_LAYOUTS = c.cardLayouts && typeof c.cardLayouts === "object" ? c.cardLayouts : {};
  ACTIVE_CUSTOM_MODULES = Array.isArray(c.customModules) ? c.customModules : [];
  if (c.gates && typeof c.gates === "object") {
    ACTIVE_GATES = {
      hwGoal: Number(c.gates.hwGoal) || 20,
      pbGoal: Number(c.gates.pbGoal) || 25,
      tradeGoal: Number(c.gates.tradeGoal) || 100,
      pfTarget: Number(c.gates.pfTarget) || 2.0,
    };
  }
}

function todayStr() {
  if (ACTIVE_DAY_CUTOFF_MODE === "ny17") {
    return getForexTradingDayKey(Math.floor(Date.now() / 1000));
  }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatTradeId(name, fallback = "") {
  const m = String(name || "").match(/(\d{2})_(\d{2})_(\d{2})_(\d{3})/);
  if (m) return `${m[1]}_${m[2]}_${m[3]}_${m[4]}`;
  return fallback || String(name || "");
}

function nowDateTimeStr() {
  const d = new Date();
  return `${todayStr()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function detectSessionLabel() {
  const nyParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const h = Number(nyParts.find((p) => p.type === "hour")?.value || 0);
  if (h >= 19 || h < 1) return "亞洲盤";
  if (h >= 1 && h < 8) return "倫敦盤";
  return "紐約盤";
}

function calcHoldingStr(openStr, closeStr) {
  if (!openStr || !closeStr) return "-";
  const t1 = Date.parse(String(openStr).replace(" ", "T"));
  const t2 = Date.parse(String(closeStr).replace(" ", "T"));
  if (Number.isNaN(t1) || Number.isNaN(t2) || t2 < t1) return "-";
  const mins = Math.round((t2 - t1) / 60000);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return remH > 0 ? `${d}d ${remH}h` : `${d}d`;
}

function weekStartStr() {
  const base = todayStr();
  const [y, m, da] = base.split("-").map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1, da || 1));
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function isCourseFile(file) {
  if (!file || file.extension !== "md") return false;
  if (EXCLUDED_COURSE_PARTS.some((x) => file.path.includes(x))) return false;
  if (file.name.startsWith("MOC") || file.name.startsWith("00_")) return false;
  return file.name.includes("（整理）") || file.name.includes("Lesson") || /^\d+/.test(file.name);
}

function calcTradeMetrics(list) {
  const n = list.length;
  if (!n) return { n: 0, winRate: 0, avgLossR: 0, avgWinR: 0, pf: 0, totalR: 0, netPnl: 0, compRate: 0 };
  let wins = 0, losses = 0, winR = 0, lossR = 0, totalR = 0, netPnl = 0, comp = 0;
  for (const t of list) {
    totalR += t.rVal;
    netPnl += t.netPnl;
    if (t.compliant) comp += 1;
    if (t.rVal > 0 || t.outcome.includes("WIN") || t.outcome.includes("盈")) {
      wins += 1;
      winR += t.rVal;
    } else if (t.rVal < 0 || t.outcome.includes("LOSS") || t.outcome.includes("虧")) {
      losses += 1;
      lossR += t.rVal;
    }
  }
  const pf = Math.abs(lossR) > 0 ? winR / Math.abs(lossR) : winR > 0 ? 99.9 : 0;
  return {
    n,
    winRate: (wins / n) * 100,
    avgLossR: losses > 0 ? lossR / losses : 0,
    avgWinR: wins > 0 ? winR / wins : 0,
    pf,
    totalR,
    netPnl,
    compRate: (comp / n) * 100,
  };
}

function classifyTrade(t) {
  if (t.isOpen) return "open";
  const oc = String(t.outcome || "").toUpperCase();
  if (oc.includes("LOSS") || oc.includes("虧") || t.rVal < 0) return "loss";
  if (t.rVal > 0 || oc.includes("WIN") || oc.includes("盈")) return "win";
  return "be";
}

function groupMetrics(list, keyName) {
  const map = {};
  for (const t of list) {
    const k = t[keyName];
    if (!map[k]) map[k] = [];
    map[k].push(t);
  }
  return Object.entries(map).map(([key, arr]) => ({ [keyName]: key, ...calcTradeMetrics(arr) }));
}

class TradeEditModal extends Modal {
  constructor(app, trade, onSaved) {
    super(app);
    this.trade = trade;
    this.onSaved = onSaved;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.className = "modal-content tos-trade-modal";
    if (this.modalEl) this.modalEl.classList.add("tos-modal-trade-wide");

    const hdr = contentEl.createDiv({ cls: "tos-editor-headbar" });
    hdr.createEl("h3", { text: `✏️ 交易結算與編輯｜${this.trade.name}` });
    const netPreviewBadge = hdr.createSpan({ cls: "tos-badge neutral", text: "" });

    const scrollBody = contentEl.createDiv({ cls: "tos-trade-scroll" });
    const addField = (parent, label, el) => {
      const box = parent.createDiv({ cls: "tos-field" });
      box.createSpan({ text: label });
      box.appendChild(el);
      return el;
    };

    // 分區 1：基本與策略資訊（3 欄）
    const sec1 = scrollBody.createDiv({ cls: "tos-ed-group" });
    sec1.createDiv({ cls: "tos-ed-group-title", text: "📋 基本與策略資訊" });
    const g1 = sec1.createDiv({ cls: "tos-trade-grid-3" });

    const symbolInp = addField(g1, "商品 (Symbol)", document.createElement("input"));
    symbolInp.type = "text";
    symbolInp.value = this.trade.symbol === "-" ? "" : this.trade.symbol;

    const dirSel = addField(g1, "多空方向", document.createElement("select"));
    for (const d of ["LONG", "SHORT", "空"]) {
      const opt = dirSel.createEl("option", { value: d, text: d });
      const curDir = String(this.trade.direction || "").trim();
      if (curDir === d || curDir.toUpperCase() === d) opt.selected = true;
    }

    const outcomeSel = addField(g1, "交易結果", document.createElement("select"));
    const curOcClass = classifyTrade(this.trade);
    for (const oc of ["持倉中 （OPEN）", "盈利 （WIN）", "虧損 （LOSS）", "平保 （BE）"]) {
      const opt = outcomeSel.createEl("option", { value: oc, text: oc });
      if (
        this.trade.outcome === oc ||
        (curOcClass === "open" && oc.includes("OPEN")) ||
        (curOcClass === "win" && oc.includes("WIN")) ||
        (curOcClass === "loss" && oc.includes("LOSS")) ||
        (curOcClass === "be" && oc.includes("BE"))
      ) {
        opt.selected = true;
      }
    }

    // 100% 動態從現行策略聖經（ACTIVE_STRATEGIES）讀取非禁做子招式之第一個配對鍵，讓「編排／全域設定」改了立即同步至此下拉選單！
    const dynSetups: string[] = [];
    for (const st of ACTIVE_STRATEGIES || []) {
      for (const sub of st.subSetups || []) {
        if (sub.ban) continue;
        const firstKey = Array.isArray(sub.keys) && sub.keys.length ? String(sub.keys[0]).trim() : "";
        if (firstKey && !dynSetups.includes(firstKey)) dynSetups.push(firstKey);
      }
      const defS = String(st.defaultSetup || "").trim();
      if (defS && !dynSetups.includes(defS)) dynSetups.push(defS);
    }
    const setupOptions = dynSetups.length
      ? dynSetups
      : [
        "動能回流 1",
        "動能回流 2",
        "動能回流 3",
        "動能壓縮-內縮直破",
        "動能壓縮-外側二次",
        "動能壓縮-假破反轉",
        "動能壓縮-逆大框短打",
        "動能壓縮破位",
        "流動性（六大形態）",
        "流動性（真破位）",
        "流動性（1H 經典 K）",
        "流動性（EMA 加倉）",
      ];
    const curSetup = this.trade.setup && this.trade.setup !== "-" ? String(this.trade.setup) : "";
    if (curSetup && !setupOptions.includes(curSetup)) setupOptions.push(curSetup);
    const setupSel = addField(g1, "策略 Setup", document.createElement("select"));
    for (const sOpt of setupOptions) {
      const opt = setupSel.createEl("option", { value: sOpt, text: sOpt });
      if (curSetup === sOpt) opt.selected = true;
    }

    const gradeSel = addField(g1, "交易評級", document.createElement("select"));
    for (const g of ["A+", "A", "B", "C", "D", "E", "未評級"]) {
      const opt = gradeSel.createEl("option", { value: g === "未評級" ? "" : g, text: g });
      if ((this.trade.grade || "未評級") === g) opt.selected = true;
    }

    const lotInp = addField(g1, "手數 (Lot Size)", document.createElement("input"));
    lotInp.type = "number";
    lotInp.step = "any";
    lotInp.value = String(this.trade.lots === "-" ? 0 : this.trade.lots);

    // 分區 2：價位軌跡（含前方障礙 1:1.2 保本空間預覽）
    const sec2 = scrollBody.createDiv({ cls: "tos-ed-group" });
    const sec2Head = sec2.createDiv({ cls: "tos-ed-group-head" });
    sec2Head.createDiv({ cls: "tos-ed-group-title", text: "🎯 價位軌跡" });
    const obsPreviewBadge = sec2Head.createSpan({ cls: "tos-badge neutral" });
    const g2 = sec2.createDiv({ cls: "tos-trade-grid-4" });

    const entryInp = addField(g2, "進場價 (Entry)", document.createElement("input"));
    entryInp.type = "number";
    entryInp.step = "any";
    entryInp.value = String(this.trade.entryPrice || 0);

    const exitInp = addField(g2, "出場價 (Exit)", document.createElement("input"));
    exitInp.type = "number";
    exitInp.step = "any";
    exitInp.value = String(this.trade.exitPrice || 0);

    const slInp = addField(g2, "止損 (SL)", document.createElement("input"));
    slInp.type = "number";
    slInp.step = "any";
    slInp.value = String(this.trade.sl || 0);

    const tpInp = addField(g2, "止盈 (TP)", document.createElement("input"));
    tpInp.type = "number";
    tpInp.step = "any";
    tpInp.value = String(this.trade.tp || 0);

    const obsInp = addField(g2, "前方阻力 / 支撐價位", document.createElement("input"));
    obsInp.type = "number";
    obsInp.step = "any";
    obsInp.placeholder = "例：前高低或 Pivot 價（選填）";
    obsInp.value = this.trade.obstacle ? String(this.trade.obstacle) : "";

    const updateObsPreview = () => {
      const en = Number(entryInp.value) || 0;
      const sl = Number(slInp.value) || 0;
      const ob = Number(obsInp.value) || 0;
      const riskDist = Math.abs(en - sl);
      if (en > 0 && riskDist > 0 && ob > 0) {
        const obsR = Math.abs(ob - en) / riskDist;
        obsPreviewBadge.textContent =
          obsR >= 1.2
            ? `✅ 距障礙 ${obsR.toFixed(2)}R（夠空間推 BE）`
            : `⚠️ 距障礙僅 ${obsR.toFixed(2)}R（未達 1.2R，小心撞牆）`;
        obsPreviewBadge.className = `tos-badge ${obsR >= 1.2 ? "ok" : "warn"}`;
      } else {
        obsPreviewBadge.textContent = "填前方阻力/支撐價，確認夠不夠空間推 BE";
        obsPreviewBadge.className = "tos-badge neutral";
      }
    };
    updateObsPreview();
    entryInp.addEventListener("input", updateObsPreview);
    slInp.addEventListener("input", updateObsPreview);
    obsInp.addEventListener("input", updateObsPreview);

    // 分區 3：結算績效（4 欄並排 ＋ 即時淨盈虧預覽）
    const sec3 = scrollBody.createDiv({ cls: "tos-ed-group" });
    sec3.createDiv({ cls: "tos-ed-group-title", text: "💰 結算績效" });
    const g3 = sec3.createDiv({ cls: "tos-trade-grid-4" });

    const usdInp = addField(g3, "獲利金額 (USD)", document.createElement("input"));
    usdInp.type = "number";
    usdInp.step = "any";
    usdInp.value = String(this.trade.retUsd || 0);

    const feesInp = addField(g3, "手續費 (Fees)", document.createElement("input"));
    feesInp.type = "number";
    feesInp.step = "any";
    feesInp.value = String(this.trade.fees || 0);

    const rInp = addField(g3, "R 倍數", document.createElement("input"));
    rInp.type = "number";
    rInp.step = "0.01";
    rInp.value = String(this.trade.rVal || 0);

    const balInp = addField(g3, "帳戶餘額", document.createElement("input"));
    balInp.type = "number";
    balInp.step = "any";
    balInp.value = String(this.trade.balance || 10000);

    const updateNetPreview = () => {
      const net = (Number(usdInp.value) || 0) - (Number(feesInp.value) || 0);
      const rV = Number(rInp.value) || 0;
      netPreviewBadge.textContent = `淨盈虧 ${net === 0 ? "" : net > 0 ? "+" : "-"}$${Math.abs(net).toFixed(2)} ｜ ${rV >= 0 ? "+" : ""}${rV.toFixed(2)}R`;
      netPreviewBadge.className = `tos-badge ${net > 0 ? "good" : net < 0 ? "bad" : "neutral"}`;
    };
    usdInp.oninput = updateNetPreview;
    feesInp.oninput = updateNetPreview;
    rInp.oninput = updateNetPreview;
    updateNetPreview();

    // 分區 4：執行紀律、違紀疫苗與檢討備註
    const sec4 = scrollBody.createDiv({ cls: "tos-ed-group" });
    sec4.createDiv({ cls: "tos-ed-group-title", text: "🛡️ 執行紀律與檢討" });

    const flagsRow = sec4.createDiv({ cls: "tos-row tos-modal-flags" });
    const makeFlag = (label, checked) => {
      const lbl = flagsRow.createEl("label", { cls: "tos-check" });
      const cb = lbl.createEl("input", { type: "checkbox" });
      cb.checked = checked;
      lbl.createSpan({ text: label });
      return { cb, lbl };
    };
    const cbBe = makeFlag("BE 保本", this.trade.be).cb;
    const cbHalf = makeFlag("-0.5R 砍半", this.trade.halfRisk).cb;
    const cb2k = makeFlag("2K 撤單", Boolean(this.trade.cancel2k)).cb;
    const cbOvernight = makeFlag("過夜減半", Boolean(this.trade.overnightHalf)).cb;
    const compFlag = makeFlag("行為合規", this.trade.compliant);
    const cbComp = compFlag.cb;

    this.app.vault.read(this.trade.file).then((bodyText) => {
      const m2k = bodyText.match(/^- (\[[xX ]\]|✅|⬜) \*\*2K 撤單\*\*/m);
      if (m2k) cb2k.checked = m2k[1].toLowerCase().includes("x") || m2k[1] === "✅";
      const mOv = bodyText.match(/^- (\[[xX ]\]|✅|⬜) \*\*過夜減半\*\*/m);
      if (mOv) cbOvernight.checked = mOv[1].toLowerCase().includes("x") || mOv[1] === "✅";
      const mHalf = bodyText.match(/^- (\[[xX ]\]|✅|⬜) \*\*減半 `-0\.5R`\*\*/m);
      if (mHalf && (mHalf[1].toLowerCase().includes("x") || mHalf[1] === "✅")) cbHalf.checked = true;
      const mBe = bodyText.match(/^- (\[[xX ]\]|✅|⬜) \*\*推平保 `BE`\*\*/m);
      if (mBe && (mBe[1].toLowerCase().includes("x") || mBe[1] === "✅")) cbBe.checked = true;

      const pickSec2 = (label) => {
        const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const m = bodyText.match(new RegExp(`^(?:- |\\d+\\. )\\*\\*${esc}\\*\\*：(.*)$`, "m"));
        return m ? m[1].trim() : "";
      };
      edD1.value = pickSec2("D1 偏向");
      edH4.value = pickSec2("4H / 1H 結構與 EMA 50");
      edM5.value = pickSec2("5M / 1H 入場觸發點");
      edDev1.value = pickSec2("最大潛在盲點 1");
      edDev2.value = pickSec2("最大潛在盲點 2");
      edDef.value = pickSec2("防禦對策");
      sec2Loaded = true;
    }).catch(() => { });

    const vacWrap = sec4.createDiv({ cls: "tos-field" });
    vacWrap.createSpan({ text: "💉 違紀疫苗標籤（勾選即鎖定為違紀，計入錯題次數）" });
    const vacRow = vacWrap.createDiv({ cls: "tos-trade-vac-grid" });
    const existingErr = new Set(this.trade.errTags || []);
    const vacChecks = ACTIVE_VACCINES.map((v) => {
      const lbl = vacRow.createEl("label", { cls: "tos-check tos-vac-pill" });
      lbl.title = `${v.def}\n處方：${v.rx}`;
      const cb = lbl.createEl("input", { type: "checkbox" });
      cb.checked = existingErr.has(v.tag);
      lbl.classList.toggle("is-bad-picked", cb.checked);
      lbl.createSpan({ text: v.tag });
      return { tag: v.tag.replace(/^#/, ""), cb, lbl };
    });

    const syncCompLock = (fromUser = false) => {
      const hasErr = vacChecks.some((x) => x.cb.checked);
      for (const x of vacChecks) x.lbl.classList.toggle("is-bad-picked", x.cb.checked);
      if (hasErr) {
        cbComp.checked = false;
        cbComp.disabled = true;
        compFlag.lbl.classList.add("tos-is-locked");
      } else {
        cbComp.disabled = false;
        if (fromUser) cbComp.checked = true;
        compFlag.lbl.classList.remove("tos-is-locked");
      }
    };
    for (const x of vacChecks) x.cb.onchange = () => syncCompLock(true);
    syncCompLock(false);

    const notesWrap = sec4.createDiv({ cls: "tos-field" });
    notesWrap.createSpan({ text: "📝 檢討備註 (Notes)" });
    const notesInp = notesWrap.createEl("textarea");
    notesInp.rows = 3;
    notesInp.placeholder = "輸入檢討備註（儲存時自動加上 💉 前綴）";
    notesInp.value = this.trade.notes || "";

    // 分區 5：2️⃣ 進場邏輯＆風險盲點（預設折疊，雙向同步第 2 節內文）
    const secLogic = scrollBody.createEl("details", { cls: "tos-ed-group" });
    const secLogicSum = secLogic.createEl("summary", { cls: "tos-ed-group-head", attr: { style: "cursor:pointer;list-style:none;" } });
    secLogicSum.createDiv({ cls: "tos-ed-group-title", text: "📝 2️⃣ 進場邏輯＆風險盲點（展開可編輯）" });
    const logicGrid = secLogic.createDiv({ cls: "tos-trade-grid-2", attr: { style: "margin-top:8px;" } });
    const edD1 = addField(logicGrid, "D1 偏向", document.createElement("input"));
    edD1.type = "text";
    const edH4 = addField(logicGrid, "4H / 1H 結構與 EMA 50", document.createElement("input"));
    edH4.type = "text";
    const edM5 = addField(logicGrid, "5M / 1H 入場觸發點", document.createElement("input"));
    edM5.type = "text";
    const edDev1 = addField(logicGrid, "最大潛在盲點 1", document.createElement("input"));
    edDev1.type = "text";
    const edDev2 = addField(logicGrid, "最大潛在盲點 2", document.createElement("input"));
    edDev2.type = "text";
    const edDef = addField(logicGrid, "防禦對策", document.createElement("input"));
    edDef.type = "text";
    let sec2Loaded = false;

    const btns = contentEl.createDiv({ cls: "tos-editor-foot tos-editor-foot-split" });
    const btnsLeft = btns.createDiv({ cls: "tos-row" });
    const openRawBtn = btnsLeft.createEl("button", { cls: "tos-ext-btn", text: "📄 打開原檔（貼圖用）" });
    openRawBtn.onclick = async () => {
      this.close();
      const leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(this.trade.file);
    };
    const btnsRight = btns.createDiv({ cls: "tos-row" });
    const cancelBtn = btnsRight.createEl("button", { text: "取消" });
    cancelBtn.onclick = () => this.close();

    const saveBtn = btnsRight.createEl("button", { cls: "tos-btn-lesson", text: "💾 寫回筆記" });
    saveBtn.onclick = async () => {
      try {
        const oc = outcomeSel.value;
        const isNowOpen = oc.includes("OPEN");
        const retUsd = Number(usdInp.value) || 0;
        const fees = Number(feesInp.value) || 0;
        const rVal = Number(rInp.value) || 0;
        const bal = Number(balInp.value) || 0;

        await this.app.fileManager.processFrontMatter(this.trade.file, (fm) => {
          fm.status = isNowOpen ? "open" : "closed";
          if (symbolInp.value.trim()) fm["商品_Symbol"] = symbolInp.value.trim().toUpperCase();
          fm["多空_Direction"] = dirSel.value;
          fm["交易結果_Outcome"] = oc;
          fm["交易評級_Grade"] = gradeSel.value;
          if (setupSel.value) fm["交易策略_Setup"] = setupSel.value;
          fm["Lot_Size"] = Number(lotInp.value) || 0;
          fm["進場價_Entry_Price"] = Number(entryInp.value) || 0;
          fm["Planned_SL"] = Number(slInp.value) || 0;
          fm["Planned_TP"] = Number(tpInp.value) || 0;
          fm["前方障礙_Obstacle"] = Number(obsInp.value) || 0;
          fm["出場價_Exit_Price"] = Number(exitInp.value) || 0;
          fm["獲利金額_Return_USD"] = retUsd;
          fm["手續費_Fees"] = fees;
          fm["淨盈虧_Net_PNL"] = Number((retUsd - fees).toFixed(2));
          fm["R倍數_R_Multiple"] = rVal;
          fm["帳戶餘額_Account_Balance"] = bal;
          if (bal > 0) fm["報酬率_Return_Pct"] = Number(((retUsd / bal) * 100).toFixed(2));
          const pickedErr = vacChecks.filter((x) => x.cb.checked).map((x) => x.tag);
          fm["平價保護_BE"] = cbBe.checked;
          fm["風險砍半_Half_Risk"] = cbHalf.checked;
          fm["2K撤單_2K_Cancel"] = cb2k.checked;
          fm["過夜減半_Overnight_Half"] = cbOvernight.checked;
          fm["行為合規_Compliant"] = pickedErr.length > 0 ? false : cbComp.checked;
          const rawNotes = notesInp.value.trim();
          const cleanNotes = rawNotes.replace(/^(?:📌|💊|💉)\s*/, "");
          fm["Notes_備註"] = cleanNotes ? `💉 ${cleanNotes}` : "";
          const baseTags = Array.isArray(fm.tags) ? fm.tags.filter((t) => !String(t).includes("錯_")) : [];
          fm.tags = [...new Set([...baseTags, ...pickedErr])];
          if (!isNowOpen && !fm["平倉時間_Closing_Trade"]) {
            fm["平倉時間_Closing_Trade"] = nowDateTimeStr();
          }
          if (!isNowOpen && fm["開倉時間_Open_Trade"] && fm["平倉時間_Closing_Trade"]) {
            fm["持倉時間_Holding_Time"] = calcHoldingStr(fm["開倉時間_Open_Trade"], fm["平倉時間_Closing_Trade"]);
          }
        });

        await this.app.vault.process(this.trade.file, (text) => {
          let out = text;
          const setSec2Line = (prefix, label, val) => {
            const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const re = new RegExp(`^(${prefix}\\*\\*${esc}\\*\\*：).*$`, "m");
            if (re.test(out)) {
              out = out.replace(re, `$1${val ? " " + val.trim() : ""}`);
            }
          };
          const newSl = Number(slInp.value) || 0;
          const newTp = Number(tpInp.value) || 0;
          const newObs = Number(obsInp.value) || 0;
          if (newTp > 0 || newSl > 0) {
            const tpSlTxt = `TP ${newTp}${newObs > 0 ? `（障礙 ${newObs} 前）` : ""} ／ SL ${newSl}`;
            setSec2Line("- ", "止盈／止損依據", tpSlTxt);
          }
          if (sec2Loaded) {
            setSec2Line("- ", "D1 偏向", edD1.value);
            setSec2Line("- ", "4H / 1H 結構與 EMA 50", edH4.value);
            setSec2Line("- ", "5M / 1H 入場觸發點", edM5.value);
            setSec2Line("1\\. ", "最大潛在盲點 1", edDev1.value);
            setSec2Line("2\\. ", "最大潛在盲點 2", edDev2.value);
            setSec2Line("3\\. ", "防禦對策", edDef.value);
          }

          const mark2k = cb2k.checked ? "[x]" : "[ ]";
          const markHalf = cbHalf.checked ? "[x]" : "[ ]";
          const markBe = cbBe.checked ? "[x]" : "[ ]";
          const markOv = cbOvernight.checked ? "[x]" : "[ ]";
          out = out.replace(/^- (?:\[[xX ]\]|✅|⬜) (\*\*2K 撤單\*\*)/m, `- ${mark2k} $1`);
          out = out.replace(/^- (?:\[[xX ]\]|✅|⬜) (\*\*減半 `-0\.5R`\*\*)/m, `- ${markHalf} $1`);
          out = out.replace(/^- (?:\[[xX ]\]|✅|⬜) (\*\*推平保 `BE`\*\*)/m, `- ${markBe} $1`);
          out = out.replace(/^- (?:\[[xX ]\]|✅|⬜) (\*\*過夜減半\*\*)/m, `- ${markOv} $1`);
          const pickedErr = vacChecks.filter((x) => x.cb.checked).map((x) => `#${x.tag}`);
          const outcomeText = [
            oc,
            gradeSel.value ? `評級 ${gradeSel.value}` : "",
            pickedErr.length ? pickedErr.join(" ") : "",
          ].filter(Boolean).join(" ｜ ");
          out = out.replace(/^(- \*\*出場方式／評級\*\*：).*$/m, `$1 ${outcomeText}`);
          const cleanNotes = notesInp.value.trim().replace(/^(?:📌|💊|💉)\s*/, "");
          if (cleanNotes) {
            out = out.replace(/^(- \*\*最核心 1 句教訓\*\*：).*$/m, `$1 ${cleanNotes}`);
          }
          return out;
        });

        await new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            this.app.metadataCache.offref(ref);
            resolve();
          };
          const ref = this.app.metadataCache.on("changed", (f) => {
            if (f && f.path === this.trade.file.path) finish();
          });
          window.setTimeout(finish, 300);
        });

        new Notice(`✅ 已更新交易：${this.trade.name}`);
        this.close();
        await this.onSaved();
      } catch (err) {
        console.error(err);
        new Notice(`❌ 寫入失敗：${err?.message || err}`);
      }
    };
  }
}

class PreTradeCreateModal extends Modal {
  constructor(app, preset, onConfirm) {
    super(app);
    this.preset = preset;
    this.onConfirm = onConfirm;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.className = "modal-content tos-trade-modal";
    if (this.modalEl) this.modalEl.classList.add("tos-modal-trade-wide");

    const hdr = contentEl.createDiv({ cls: "tos-editor-headbar" });
    hdr.createEl("h3", { text: `🧾 建立交易卡前確認｜${this.preset.symbol}` });
    hdr.createSpan({ cls: "tos-badge ok", text: `🟢 閘門 ${this.preset.gateLabel} 已通過` });

    const scrollBody = contentEl.createDiv({ cls: "tos-trade-scroll" });
    const addField = (parent, label, el) => {
      const box = parent.createDiv({ cls: "tos-field" });
      box.createSpan({ text: label });
      box.appendChild(el);
      return el;
    };

    // 自動帶入摘要條
    const autoSec = scrollBody.createDiv({ cls: "tos-ed-group" });
    autoSec.createDiv({ cls: "tos-ed-group-title", text: "⚡ 系統自動帶入（來自閘門與手數試算）" });
    const autoInfo = autoSec.createDiv({ cls: "tos-alert-box ok" });
    autoInfo.textContent = `商品：${this.preset.symbol} ｜ 策略：${this.preset.setup} ｜ 手數：${this.preset.lots} 手（風險 ${this.preset.riskPct}% / 餘額 $${this.preset.balance} / 止損距離 ${this.preset.slPips} 點）`;

    // 分區 1：方向與訂單類型
    const sec1 = scrollBody.createDiv({ cls: "tos-ed-group" });
    sec1.createDiv({ cls: "tos-ed-group-title", text: "🧭 方向與價位軌跡（必填）" });
    const g1 = sec1.createDiv({ cls: "tos-trade-grid-2" });

    const dirSel = addField(g1, "多空方向", document.createElement("select"));
    for (const d of ["LONG", "SHORT"]) {
      dirSel.createEl("option", { value: d, text: d === "LONG" ? "LONG（做多）" : "SHORT（做空）" });
    }

    const orderSel = addField(g1, "訂單類型", document.createElement("select"));
    for (const o of ["限價單 （Limit Order）", "市價單 （Market Order）"]) {
      orderSel.createEl("option", { value: o, text: o });
    }

    // 價位軌跡（4 欄 + 障礙預覽）
    const headRow = sec1.createDiv({ cls: "tos-ed-group-head", attr: { style: "margin-top:10px;" } });
    const rrBadge = headRow.createSpan({ cls: "tos-badge neutral", text: "R:R 試算中" });
    const obsBadge = headRow.createSpan({ cls: "tos-badge neutral", text: "保本空間試算中" });

    const g2 = sec1.createDiv({ cls: "tos-trade-grid-4" });
    const entryInp = addField(g2, "進場價 (Entry)", document.createElement("input"));
    entryInp.type = "number";
    entryInp.step = "any";
    entryInp.value = this.preset.livePrice > 0 ? String(this.preset.livePrice) : "";
    entryInp.placeholder = "輸入進場價";

    const slInp = addField(g2, "止損 (SL)", document.createElement("input"));
    slInp.type = "number";
    slInp.step = "any";
    slInp.placeholder = "輸入止損價";

    const tpInp = addField(g2, "止盈 (TP)", document.createElement("input"));
    tpInp.type = "number";
    tpInp.step = "any";
    tpInp.placeholder = "輸入止盈價";

    const obsInp = addField(g2, "前方阻力 / 支撐價位", document.createElement("input"));
    obsInp.type = "number";
    obsInp.step = "any";
    obsInp.placeholder = "例：前高低或 Pivot 價（選填）";

    const pipStep = this.preset.pipStep || 0.1;
    const dec = this.preset.dec ?? 2;
    const autoFillSlTp = () => {
      const en = Number(entryInp.value) || 0;
      const pips = Number(this.preset.slPips) || 0;
      if (en > 0 && pips > 0) {
        const dist = pips * pipStep;
        const isLong = dirSel.value === "LONG";
        slInp.value = (isLong ? en - dist : en + dist).toFixed(dec);
        tpInp.value = (isLong ? en + dist * 3 : en - dist * 3).toFixed(dec);
      }
      updatePriceChecks();
    };

    const updatePriceChecks = () => {
      const en = Number(entryInp.value) || 0;
      const sl = Number(slInp.value) || 0;
      const tp = Number(tpInp.value) || 0;
      const ob = Number(obsInp.value) || 0;
      const riskDist = Math.abs(en - sl);
      if (en > 0 && riskDist > 0 && tp > 0) {
        const rr = Math.abs(tp - en) / riskDist;
        rrBadge.textContent = rr >= 3 ? `✅ 盈虧比 ${rr.toFixed(2)}R (≥3R)` : `⚠️ 盈虧比 ${rr.toFixed(2)}R (<3R)`;
        rrBadge.className = `tos-badge ${rr >= 3 ? "ok" : "warn"}`;
      } else {
        rrBadge.textContent = "請輸入 Entry / SL / TP";
        rrBadge.className = "tos-badge neutral";
      }
      if (en > 0 && riskDist > 0 && ob > 0) {
        const obsR = Math.abs(ob - en) / riskDist;
        obsBadge.textContent =
          obsR >= 1.2
            ? `✅ 距障礙 ${obsR.toFixed(2)}R（夠空間推 BE）`
            : `⚠️ 距障礙僅 ${obsR.toFixed(2)}R（未達 1.2R，小心撞牆）`;
        obsBadge.className = `tos-badge ${obsR >= 1.2 ? "ok" : "warn"}`;
      } else {
        obsBadge.textContent = "填前方阻力/支撐價，確認夠不夠空間推 BE";
        obsBadge.className = "tos-badge neutral";
      }
    };

    if (Number(entryInp.value) > 0 && Number(this.preset.slPips) > 0) {
      autoFillSlTp();
    } else {
      updatePriceChecks();
    }
    dirSel.onchange = autoFillSlTp;
    entryInp.oninput = updatePriceChecks;
    slInp.oninput = updatePriceChecks;
    tpInp.oninput = updatePriceChecks;
    obsInp.oninput = updatePriceChecks;

    // 分區 2：進場邏輯摘要（寫入內文與 Notes）
    const sec2 = scrollBody.createDiv({ cls: "tos-ed-group" });
    sec2.createDiv({ cls: "tos-ed-group-title", text: "📝 進場邏輯摘要（填齊才正式建立交易卡）" });
    const mtfGrid = sec2.createDiv({ cls: "tos-trade-grid-2" });

    const d1Inp = addField(mtfGrid, "D1 偏向（必填）", document.createElement("input"));
    d1Inp.type = "text";
    d1Inp.placeholder = "例：純強動能收前 1/3，前方無卡位";

    const h4Inp = addField(mtfGrid, "4H / 1H 結構與 EMA50（必填）", document.createElement("input"));
    h4Inp.type = "text";
    h4Inp.placeholder = "例：新第一招雙碰 50＋長下影，未碰 PDH/L";

    const m5Inp = addField(mtfGrid, "5M / 1H 入場觸發點（必填）", document.createElement("input"));
    m5Inp.type = "text";
    m5Inp.placeholder = "例：5M BOS 回調未測 OB / OTE";

    const devilInp1 = addField(mtfGrid, "最大潛在盲點 1（魔鬼代言人）", document.createElement("input"));
    devilInp1.type = "text";
    devilInp1.placeholder = "例：距離某數據或障礙過近（選填）";

    const devilInp2 = addField(mtfGrid, "最大潛在盲點 2（選填）", document.createElement("input"));
    devilInp2.type = "text";
    devilInp2.placeholder = "第二個可能導致虧損的風險點";

    const defenseInp = addField(mtfGrid, "防禦對策（選填）", document.createElement("input"));
    defenseInp.type = "text";
    defenseInp.placeholder = "例：嚴守 2K 撤單、0.9R 砍半、Pivot 推 BE";

    const btns = contentEl.createDiv({ cls: "tos-editor-foot" });
    const cancelBtn = btns.createEl("button", { text: "取消（不建卡）" });
    cancelBtn.onclick = () => this.close();

    const confirmBtn = btns.createEl("button", { cls: "tos-btn-lesson", text: "✅ 確認並建立交易卡" });
    confirmBtn.onclick = async () => {
      const en = Number(entryInp.value) || 0;
      const sl = Number(slInp.value) || 0;
      const tp = Number(tpInp.value) || 0;
      if (en <= 0 || sl <= 0 || tp <= 0) {
        new Notice("⚠️ 請填寫完整的進場價 (Entry)、止損 (SL) 與止盈 (TP)！");
        return;
      }
      if (!d1Inp.value.trim() || !h4Inp.value.trim() || !m5Inp.value.trim()) {
        new Notice("⚠️ 請先填齊 D1、4H/1H 與 5M 進場邏輯摘要後再建卡！");
        return;
      }
      this.close();
      await this.onConfirm({
        symbol: this.preset.symbol,
        lots: this.preset.lots,
        setup: this.preset.setup,
        direction: dirSel.value,
        orderType: orderSel.value,
        entryPrice: en,
        sl,
        tp,
        obstacle: Number(obsInp.value) || 0,
        l0Passed: true,
        d1Note: d1Inp.value.trim(),
        h4Note: h4Inp.value.trim(),
        m5Note: m5Inp.value.trim(),
        devilNote1: devilInp1.value.trim(),
        devilNote2: devilInp2.value.trim(),
        defenseNote: defenseInp.value.trim(),
      });
    };
  }
}

class MistakeListModal extends Modal {
  constructor(app, tag, files, view) {
    super(app);
    this.tag = tag;
    this.files = files;
    this.view = view;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: `💉 ${this.tag}（共 ${this.files.length} 筆違紀紀錄）` });
    const list = contentEl.createDiv({ cls: "tos-day-list" });
    for (const f of [...this.files].reverse()) {
      const row = list.createDiv({ cls: "tos-mistake-item" });
      row.classList.add("tos-modal-row", "tos-is-clickable");
      const idText = formatTradeId(f.basename, f.basename);
      const symMatch = f.basename.match(/_\d{3}_(?:範例_)?([A-Z0-9]+)$/);
      const title = symMatch ? `${idText} · ${symMatch[1]}` : f.basename;
      row.createDiv({ cls: "tos-mistake-link", text: `📄 ${title}` });
      row.onclick = () => {
        this.close();
        this.view.openNotePath(f.path);
      };
    }
  }
}

class DayDetailModal extends Modal {
  constructor(app, dateStr, trades, drcPath, view) {
    super(app);
    this.dateStr = dateStr;
    this.trades = trades;
    this.drcPath = drcPath;
    this.view = view;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: `📅 ${this.dateStr} 當日紀錄（${this.trades.length} 筆交易）` });

    if (this.drcPath) {
      const drcBtn = contentEl.createEl("button", { text: "🌙 開啟當日 DRC 成績單" });
      drcBtn.classList.add("tos-modal-btn-gap");
      drcBtn.onclick = () => {
        this.close();
        this.view.openNotePath(this.drcPath);
      };
    }

    const list = contentEl.createDiv({ cls: "tos-day-list" });
    for (const t of this.trades) {
      const row = list.createDiv({ cls: "tos-series-row" });
      row.classList.add("tos-modal-row");
      const head = row.createDiv({ cls: "tos-series-head" });
      const titleLink = head.createSpan({ cls: "tos-mistake-link", text: `${t.name}（${t.symbol} · ${t.direction}）` });
      titleLink.onclick = () => {
        this.close();
        this.view.openNotePath(t.file.path);
      };
      head.createSpan({ text: t.isOpen ? "🟡 OPEN" : `${t.rVal >= 0 ? "+" : ""}${t.rVal.toFixed(2)}R` });

      const meta = row.createDiv({ cls: "tos-row" });
      meta.createSpan({ text: `${t.outcome} ｜ ${t.setup} ｜ ${t.grade}` });
      const editBtn = meta.createEl("button", { cls: "tos-btn-lesson", text: "✏️ 結算 / 編輯" });
      editBtn.onclick = () => {
        this.close();
        new TradeEditModal(this.app, t, () => this.view.render()).open();
      };
    }
  }
}

class CardListModal extends Modal {
  constructor(app, title, items, view, subtitle = "") {
    super(app);
    this.title = title;
    this.items = items;
    this.view = view;
    this.subtitle = subtitle;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: `${this.title}（${this.items.length}）` });
    if (this.subtitle) {
      contentEl.createDiv({ cls: "tos-modal-rule-tip", text: this.subtitle });
    }
    const list = contentEl.createDiv({ cls: "tos-mini-list" });
    for (const it of this.items) {
      const hasDetail = Boolean(it.hint || it.badge);
      const row = list.createDiv({ cls: `tos-mini-row${hasDetail ? " has-hint" : ""}` });
      if (hasDetail) {
        const top = row.createDiv({ cls: "tos-mini-row-top" });
        top.createSpan({ cls: "tos-mini-row-title", text: `📄 ${it.name}` });
        const right = top.createDiv({ cls: "tos-mini-row-meta" });
        if (it.date) right.createSpan({ cls: "tos-muted", text: it.date });
        if (it.badge) {
          right.createSpan({ cls: `tos-badge ${it.badge.cls || "neutral"}`, text: it.badge.text });
        }
        if (it.hint) {
          row.createDiv({ cls: "tos-mini-row-hint", text: it.hint });
        }
      } else {
        row.createSpan({ text: `📄 ${it.name}` });
        row.createSpan({ cls: "tos-muted", text: it.date || "" });
      }
      row.onclick = () => {
        this.close();
        this.view.openNotePath(it.file.path);
      };
    }
  }
}


const DEFAULT_STRATEGIES = [
  {
    id: "reversion",
    title: "🌊 動能回流（新三大招）",
    sub: "由上而下：1D 強動能 → 1H 慢回調 EMA50 → 4H 定招 → 5M 進場",
    pill: "中長線｜v5.0 29課",
    pillCls: "main",
    keys: ["動能回流"],
    defaultSetup: "動能回流 1",
    rule: "⛔ 原課鐵律：四分屏只留唯一紅 EMA50（刪 EMA20 與 5M 20/200）；勝率僅 38% 的原第三招已永久淘汰。",
    ladders: [
      { lbl: "標準四分屏", diagramKey: "rev_tf_4", steps: [["1D", "純強動能 K 定向"], ["4H", "判斷新三大招"], ["1H", "動能回調 EMA50"], ["5M", "破結構回調 OB/OTE"]] },
    ],
    specs: [
      { k: "均線系統", v: "{red:唯一紅 EMA50}（紐約時區 **America/New_York**，OANDA 源）" },
      { k: "FX365", v: "**1D** 看上月（兼週／去年）｜**4H** 看上週｜**1H** 看昨日｜**5M** 全開" },
      { k: "5M 雷達", v: "日／週／月 Pivot（{red:只留 P 線，關 S/R}；機構考核改開日 `R1/R2·S1/S2`）＋ **Weekly Open** ＋ **Killzones**" },
    ],
    checks: [
      { key: "rev_d1", tag: "D1", cls: "", title: "D1 純強動能 K（無障礙）？", txt: "前根收盤在極端前 1/3（剔除釘型／吞噬／包覆／晨星夜星／高重疊）；前方無 **D1 EMA50／月 Pivot／緊通道**卡位（0918）→ 空間乾淨才往下看" },
      { key: "rev_1h", tag: "否決", cls: "veto", title: "1H 回調 EMA50＋未碰昨日高低位？", txt: "1H 強動能釋放後**慢速回調 EMA50**，且回調前**未觸碰昨日高低位**（0721，週一二開盤跳空無視）→ {red:已碰昨高低直接放棄}" },
      { key: "rev_4h", tag: "共識", cls: "", title: "屬新三大招＋4H/1H 煞車力竭？", txt: "4H 屬新 1/2/3 招（淘汰 38% 舊第三招）；4H（1~2 根）與 1H 見長影線／釘形／吞噬煞車即屬高勝率（踩 **1H/4H OB** 反轉質量更高）" },
      { key: "rev_5m", tag: "否決", cls: "veto", title: "5M 破結構回調 OB/OTE 且 ≥ 1:3R？", txt: "等 5M 破結構（BOS）回調未測 **OB（可切 3M）／OTE 61.8%~79%**，歐美 SL ≥ **5 點**（創高用反向 **1.272**，0504）→ {red:嚴禁縮損湊 1:3R}" },
    ],
    subSetups: [
      { name: "新第一招", diagramKey: "rev_sub_1", desc: "看圖：**1H 回調 EMA50 ＋ 4H 也剛好碰 EMA50** → 雙時框共振，{green:勝率最高}，順勢看遠方目標（≥ 1:3R）", keys: ["動能回流 1"] },
      { name: "新第二招", diagramKey: "rev_sub_2", desc: "看圖：**1H 回調 EMA50 ＋ 4H 還沒碰線**（做多在線上／做空在線下）→ 4H 強勢順跑，順大勢拿目標（≥ 1:3R）", keys: ["動能回流 2"] },
      { name: "新第三招", diagramKey: "rev_sub_3", desc: "看圖：**1H 回調 EMA50 ＋ 4H 在反側**（做多在線下／做空在線上）→ 搶 4H 反抽，{amber:目標鎖定 4H EMA50 或日線結構}", keys: ["動能回流 3", "動能回流 4"] },
      { name: "原第三招", diagramKey: "rev_sub_ban", desc: "看圖：**4H 雖碰 EMA50，但 1H 已收破反側** → 勝率僅 38%（10 單虧 6.5 單），{red:看到直接跳過}", keys: [], ban: true, staticKpi: "永久淘汰" },
    ],
    timeline: [
      { cls: "", diagramKey: "rev_tl_entry", head: "進場執行（OB / OTE）", desc: "4H / 1H 煞車力竭後，切 5M 等破結構（BOS）→ 直接掛限價在未測 **OB（可切 3M）** 或 **OTE 61.8%~79%**；若有亞盤假突破則勝率大幅加分" },
      { cls: "guard", diagramKey: "rev_tl_be", head: "風險砍半至 -0.5R", desc: "浮盈達 **0.8～1.0R**、或進場後**連三次受阻／退化成小通道（1103）** → 立刻拉近止損至 {amber:-0.5R}（倉位不變）；動能回流{red:嚴禁提前部分平倉}" },
      { cls: "guard", diagramKey: "rev_tl_trail", head: "平價保護與 1H EMA50 移損", desc: "碰到第 1 個 **Pivot 樞軸線** → 止損推成本價（BE）保本；後續沿 **1H EMA50** 及 **1H 結構前高低**移動止損讓利潤奔跑（創歷史新高改用反向 **1.272** 止盈，0504）" },
      { cls: "exit", diagramKey: "rev_tl_time_exit", head: "跨時段無動能／8h 離場", desc: "進場後橫盤滿 **8 小時**無動能（0724）、或從**倫敦盤拖到紐約盤仍推不動（1030）**、或 **OB 屢觸不彈** → 主動減半或直接手動平倉" },
    ],
    links: [
      { label: "📖 29 課最新定案", path: "Allen/交易倫_交易清單/29_動能回流_最新更新（整理）.md" },
      { label: "⚡ 0721 新規", path: "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易直播》0721 - 新規則 - 動能回流 & 動能壓縮破壞(整理).md" },
      { label: "🛡️ 0918 排雷", path: "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易解剖》0918 - 非常棒的交易表現(整理).md" },
      { label: "⏱️ 1030 / 1103", path: "Allen/回放《直播交易》+ 《交易解剖》/2026 第四季度/《交易直播》1103 - 看 我如何管理A+級別的交易(整理).md" },
    ],
  },
  {
    id: "squeeze",
    title: "⚡ 動能壓縮破位（5 時框）",
    sub: "由下而上：5M/15M 找窄箱 → 第 1/2 框順排 → 第 3/4 框定目標",
    pill: "短線｜獨立工作區",
    pillCls: "sub",
    keys: ["動能壓縮"],
    defaultSetup: "動能壓縮破位",
    rule: "⚠️ 原課紅線：必與動能回流獨立帳戶隔離；98% 人禁用 1M；日連虧 3 / 週 5 / 月 10 強制停盤（平保不算）。",
    ladders: [
      { lbl: "5M 起步", diagramKey: "sq_tf_5m", steps: [["入場", "5M"], ["第 1/2 框", "15M · 1H"], ["第 3/4 框", "4H · 1D"]] },
      { lbl: "15M 起步", diagramKey: "sq_tf_15m", steps: [["入場", "15M"], ["第 1/2 框", "1H · 4H"], ["第 3/4 框", "1D · 1W"]] },
    ],
    specs: [
      { k: "獨立四均線", v: "黑 **8EMA** · 藍 **21EMA** · {red:紅 50EMA} · 青 **200SMA**" },
      { k: "排列鐵律", v: "入場與第 1/2 時框須 **8 / 21 EMA 順排無交叉**、緊貼 **8EMA**（剛由 **21EMA** 推出最強）" },
      { k: "量測工具", v: "鎖利斐波刻度 **0 / 0.25 / 0.6 / 0.75 / 1.25**；按住 **Shift** 鍵拉計 K 線數" },
    ],
    checks: [
      { key: "sq_path", tag: "0721", cls: "bonus", title: "符合 0721 三大合法路徑之一？", txt: "① 昨高低內壓縮直破（最高勝算）；② 外側壓縮 3~5 根再破；③ 假破回內壓縮反轉（可抓 1:4R）→ 擇一成立才做" },
      { key: "sq_box", tag: "蓄力", cls: "", title: "15～100 根窄箱＋≥3 觸＋8/21 順排？", txt: "Shift 計數 **15～100 根 K** 水平窄箱 ≥ **3 次**點觸（影線對影線最佳），三框 **8/21** 順排無交叉且貼 **8EMA** → 不符直接跳過" },
      { key: "sq_brk", tag: "否決", cls: "veto", title: "撕裂最長影線／收盤掛 Limit？", txt: "大實體徹底超越**最長影線**（市價進收 Pinbar 秒平；0721 收盤於**回調結構處**掛 Limit，15M+ 79% 不回調踏空）→ {red:嚴禁追單}" },
      { key: "sq_obs", tag: "否決", cls: "veto", title: "進場後半～1h 無數據＋大框空間夠？", txt: "進場後 **0.5～1h** 無大數據（美指等 **09:30** 後；數據前先減平）；避遠離 8EMA 貼 **4H 200SMA**、雙障礙與銅鉑金；逆大框鎖 OB ≥ {green:1:2R}" },
    ],
    subSetups: [
      { name: "① 內縮直破昨高低", diagramKey: "sq_sub_1", desc: "看圖：**昨高低內窄箱蓄力後，強動能直接破出** → {green:0721 最高勝算}，收盤於結構掛 Limit 順勢做", keys: ["動能壓縮-內縮直破", "動能壓縮破位"] },
      { name: "② 外側二次壓縮", diagramKey: "sq_sub_2", desc: "看圖：**衝出昨高低外側後，再擠出 3～5 根窄箱再破** → 等二次破位收盤於結構掛 Limit 跟進", keys: ["動能壓縮-外側二次"] },
      { name: "③ 假破回內反轉", diagramKey: "sq_sub_3", desc: "看圖：**破昨高低後急拉回內部壓縮**（第 1 框碰 8/21＋第 2 框貼 8EMA 無障）→ 逆勢抓反轉，目標可看 **1:4R**", keys: ["動能壓縮-假破反轉"] },
      { name: "逆大框短打", diagramKey: "sq_sub_4", desc: "看圖：**第 3/4 時框均線反向** → 只打短線波段，{amber:止盈鎖死最近 OB（≥ 1:2R）}", keys: ["動能壓縮-逆大框短打"] },
      { name: "純內部震盪", diagramKey: "sq_sub_ban", desc: "看圖：**全程卡在昨高低內沒破出，或遠離 8EMA 貼 4H 200SMA** → {red:100% 跳過不做}", keys: [], ban: true, staticKpi: "100% 跳過" },
    ],
    timeline: [
      { cls: "", diagramKey: "sq_tl_limit", head: "4 倍手數與 0721 掛單", desc: "下單一律用 **0.04 / 0.4 / 4 手**（4 的倍數方便減倉）；0721 等突破 K 收盤於回調結構處掛 Limit → 逾 **2 根 K** 未成交或先觸 **1:1.2** → {red:立即撤單}；市價進若收 Pinbar → {red:秒平離場}" },
      { cls: "guard", diagramKey: "sq_tl_be", head: "+1.2R 零風險點", desc: "未達 **1:1.2R** 前 → 不隨便減險（0724）；觸及 {green:+1.2R} → 先平 **25%**（鎖住 {green:+0.3R}）並把止損推到破位前高低位" },
      { cls: "guard", diagramKey: "sq_tl_4r", head: "4R 斐波分段鎖利", desc: "**< 4R** → 依斐波鎖 25%（超長 K 鎖中點 40%~50%）；**> 4R** → {green:鎖 75% 或清倉}；大起飛改跟 **M15 EMA21**；**K 線過大飛走**先平 25% 跟 **8EMA**；**盤整無動能** → 主動離場" },
      { cls: "exit", diagramKey: "sq_tl_rule", head: "不過夜與停盤紅線", desc: "**1M / 5M** 短線單 → {red:嚴禁過夜}（AXI 須持滿 3 分鐘）；日連虧 **3**／週 **5**／月 **10**（平保不算）→ {red:強制關機停盤}" },
    ],
    links: [
      { label: "⚡ v5_day3 壓縮破位", path: "Allen/Allen_正課/v5.0/v5.0_day3_動能壓縮破位（整理）.md" },
      { label: "🔥 0721 三大路徑", path: "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易直播》0721 - 新規則 - 動能回流 & 動能壓縮破壞(整理).md" },
      { label: "💎 0724 1:1.2 紀律", path: "Allen/回放《直播交易》+ 《交易解剖》/2026 第三季度/《交易解剖》0724 - A+ 交易(整理).md" },
    ],
  },
  {
    id: "v7",
    title: "💧 v7.0 流動性系統",
    sub: "純價格行為：D1/4H 定區間 → 1H/30M 訂單流 → 外側右側進場",
    pill: "純價格行為｜百單試煉",
    pillCls: "alt",
    keys: ["流動性"],
    defaultSetup: "流動性（六大形態）",
    rule: "📌 原課鐵律：屬 6.0 後獨立另招（前 90 天主攻動能回流勿混用）；無 EMA50（穩盈個人帳加倉用 10/20 EMA）；禁中軸與單看 PDH/PDL。",
    ladders: [
      { lbl: "標準雙時框", diagramKey: "v7_tf_std", steps: [["外部區間", "D1 兩點＋PMH/L·PDH/L"], ["訂單流", "1H 方向"], ["右側進場", "15M/5M（或 1H 經典 K）"]] },
      { lbl: "日內等價", diagramKey: "v7_tf_intra", steps: [["外部區間", "4H 兩點"], ["訂單流", "30M 方向"], ["右側進場", "5M（加倉看 15M）"]] },
    ],
    specs: [
      { k: "圖表規格", v: "**純價格行為（無 EMA50）**；先寫好 2～3 種劇本設警報，專注內外部流動性" },
      { k: "區間與容錯", v: "D1 畫現價上下兩點＋**PMH/L、PDH/L**；內部流動性**框選整個容錯區塊**（不畫單線）" },
      { k: "高階加倉", v: "**10 / 20 EMA** 僅限穩盈個人帳（首選 15M）；自營考核{red:嚴禁加倉}（防判單邊押注）" },
    ],
    checks: [
      { key: "v7_range", tag: "區間", cls: "", title: "D1 外部區間＋1H Order Flow 對齊？", txt: "D1 外部區間＋1H Order Flow（或 4H+30M）單一方向不雙刷；1H 混亂或積累期跳過 → {red:禁單看 PDH/PDL 或週線定偏向}" },
      { key: "v7_outer", tag: "否決", cls: "veto", title: "位於流動性外側（非箱體中軸）？", txt: "價格已觸及外部／內部流動性或 PDH/PDL **外側** → {red:絕不在箱體中軸開單內耗}" },
      { key: "v7_pat", tag: "形態", cls: "", title: "掃蕩收回（六形態/1H經典K）或真破？", txt: "先寫劇本等警報，掃蕩後等實體收回（六形態回調 **38.2%～48%**，**> 50% 必棄**；或 **1H 經典 K**）；OB 須掃蕩＋BOS → {red:右側確認不接飛刀}" },
      { key: "v7_rr", tag: "否決", cls: "veto", title: "外側止損反推入場 ≥ 1:2R？", txt: "先定外側止損（留呼吸空間）與對側目標，反推須達 {green:≥ 1:2R}（安全損門檻 **1:1.3R**）→ 過遠則切微觀激進損／等回調／棄單" },
    ],
    subSetups: [
      { name: "六大微觀形態", diagramKey: "v7_sub_1", desc: "看圖：**掃蕩邊界後出現 U 轉 / QM / W 掃 / 頭肩雙掃 / PO3 / 橫盤壓縮**（壓縮回調最佳 38.2%～48%）→ 右側進場看對側流動性；{red:回調 > 50% 或大 K 走遠必棄}", keys: ["流動性（六大形態）", "v7.0 流動性（六大形態）"] },
      { name: "大實體真破位", diagramKey: "v7_sub_2", desc: "看圖：**單根強動能大實體衝出邊界且收線站穩** → 順破位追擊，目標看下個未測流動性池", keys: ["流動性（真破位）", "v7.0 流動性（真破位）"] },
      { name: "1H 經典 K 簡化", diagramKey: "v7_sub_3", desc: "看圖：**看不清 5M 六形態時，直接看 1H Pin Bar / 吞噬 / 晨星 / 夜星** → 順 1H 收線進場；{amber:止損過大毀賠率則等回調或棄單}", keys: ["流動性（1H 經典 K）", "v7.0 流動性（1H 經典 K）", "流動性 SBL / 1H 簡化"] },
      { name: "高階 EMA 加倉", diagramKey: "v7_sub_4", desc: "看圖：**僅限穩盈個人帳：底倉推 BE 後，出現「壓縮 → 收盤破位」** → 獨立算 **1:2R** 加倉，{amber:10/20 EMA 交叉全平}", keys: ["流動性（EMA 加倉）", "v7.0 流動性（EMA 加倉）"] },
      { name: "中軸 / 單看 PDH", diagramKey: "v7_sub_ban", desc: "看圖：**卡在箱體中軸內耗、只看 PDH/PDL、或被掃止損原地重進** → {red:嚴格禁止，立即放棄}", keys: [], ban: true, staticKpi: "嚴格禁止" },
    ],
    timeline: [
      { cls: "", diagramKey: "v7_tl_rr", head: "反推入場＆止損留白", desc: "先定外側止損（留呼吸空間防甩尾）與對側目標，反推須達 {green:≥ 1:2R} 才進場；安全損達 **1:1.3R** 不切激進損；被掃止損 → {red:嚴禁原地重進}" },
      { cls: "guard", diagramKey: "v7_tl_be", head: "動態保本與分批", desc: "價格飛離成本區、遇 **PMH/PML** 阻礙、或反側掃蕩不創新高 → **分批落袋或推 BE 保本**（防急推洗出可先減半倉）" },
      { cls: "guard", diagramKey: "v7_tl_add", head: "職業 EMA 加倉分支", desc: "僅限穩盈個人帳（首選 15M）：底倉保本後每筆加倉視為**獨立交易（初設 1:2R）**，止損移至 **20EMA 外**；出現 **10/20 EMA 交叉** → {amber:全部平倉}" },
      { cls: "exit", diagramKey: "v7_tl_100", head: "百筆小真倉試煉", desc: "固定風險（如 **1%**）用**小真倉**打滿 **100 筆**重塑機率大腦（{red:禁模擬／重播充數}；連虧 10 單可減半；中途換策略歸零重算）→ 滿百筆再做 EV 分級" },
    ],
    links: [
      { label: "💧 MOC_AL_v7.0", path: "Allen/Allen_正課/v7.0/MOC_AL_v7.0.md" },
      { label: "🧭 Day1 內外部流動性", path: "Allen/Allen_正課/v7.0/v7.0_day1_內部 & 外部流動性（整理）.md" },
      { label: "🎯 Day3 六形態與加倉", path: "Allen/Allen_正課/v7.0/v7.0_day3_交易型態 & 加倉系統（整理）.md" },
      { label: "📖 Day5 1H 簡化版", path: "Allen/Allen_正課/v7.0/v7.0_day5_流動性簡化（整理）.md" },
    ],
  },
];

let ACTIVE_STRATEGIES = DEFAULT_STRATEGIES;
DEFAULT_CONFIG.strategies = DEFAULT_STRATEGIES;

class TradingOSView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.clockTimer = null;
    this.intelAutoTimer = null;
    this.activeTab = "ops";
    this._prevTab = "ops";
    this.statsRange = "all";
    this.statsLeftTab = "setup";
    this.statsRightTab = "grade";
    this.ledgerView = "all";
    this.ledgerSymbol = "ALL";
    this.ledgerSetupKeys = null;
    this.ledgerSetupLabel = "";
    this.ledgerDisplayMode = "table";
    this.kanbanCompact = false;
    this.cachedStats = null;
    const now = new Date();
    this.calYear = now.getFullYear();
    this.calMonth = now.getMonth();
    this.filterState = {};
    this.showAllVaccines = false;
    this.calcState = Object.assign({}, DEFAULT_SETTINGS, plugin.settings || {});
    this.saveTimer = null;
    this.lawChecks = {};
    this.activeStrategyId = "reversion";
    this.stratStageFilter = "all";
    this.strategyChecks = {};
    this.arrangeMode = false;
    this._onVisChange = null;
    const savedCal = Array.isArray(plugin.settings?.calCacheData) ? plugin.settings.calCacheData : [];
    const savedCalAt = Number(plugin.settings?.calCacheAt || 0);
    const savedMkt = Array.isArray(plugin.settings?.mktCacheData) ? plugin.settings.mktCacheData : [];
    const savedMktAt = Number(plugin.settings?.mktCacheAt || 0);
    this.intelState = {
      loading: false,
      lastCalAt: savedCalAt,
      lastMktAt: savedMktAt,
      lastLiveAt: 0,
      calendar: savedCal,
      markets: savedMkt,
      btcMarket: null,
      calError: "",
      calNotice: "",
      calSource: "",
      mktError: "",
      mktNotice: "",
      showSecondaryHigh: false,
      showMedium: false,
      showPast: false,
      showBtc: false,
      autoSync: true,
      attempted: false,
    };
    this.intelDomRefs = new Map();
    this.intelSyncTimeEl = null;
  }

  getViewType() {
    return VIEW_TYPE_TOS;
  }

  getDisplayText() {
    return "Trading OS 工作台";
  }

  getIcon() {
    return "compass";
  }

  isViewVisible() {
    if (typeof document !== "undefined" && document.hidden) return false;
    return Boolean(this.contentEl && this.contentEl.isConnected && this.contentEl.offsetParent !== null);
  }

  async saveConfigPatch(mutator) {
    const f = this.app.vault.getAbstractFileByPath(CONFIG_PATH);
    let cur = Object.assign({}, DEFAULT_CONFIG);
    if (f instanceof TFile) {
      try {
        cur = Object.assign({}, DEFAULT_CONFIG, JSON.parse(await this.app.vault.read(f)));
      } catch (_) { }
    }
    mutator(cur);
    const txt = JSON.stringify(cur, null, 2);
    if (f instanceof TFile) await this.app.vault.modify(f, txt);
    else await this.app.vault.create(CONFIG_PATH, txt);
    applyConfig(cur);
  }

  makeBoardHost(parent, tabId) {
    const activeTheme = normalizeTheme(this.plugin?.settings?.theme);
    const host = createBoardHost(parent, {
      app: this.app,
      tabId,
      arrangeMode: this.arrangeMode,
      cardLayouts: ACTIVE_CARD_LAYOUTS,
      customModules: ACTIVE_CUSTOM_MODULES,
      uiTitles: ACTIVE_UI_TITLES,
      theme: activeTheme,
      onReorder: async (tId, fromId, toId) => {
        const nextList = reorderCardInLayout(tId, fromId, toId, ACTIVE_CARD_LAYOUTS, ACTIVE_CUSTOM_MODULES);
        await this.saveConfigPatch((c) => {
          c.cardLayouts = Object.assign({}, c.cardLayouts || {}, { [tId]: nextList });
        });
        this.render(false);
      },
      onUpdateCard: async (tId, cardId, patch) => {
        const nextList = updateCardPrefInLayout(
          tId,
          cardId,
          { span: patch.span, hidden: patch.hidden },
          ACTIVE_CARD_LAYOUTS,
          ACTIVE_CUSTOM_MODULES
        );
        await this.saveConfigPatch((c) => {
          c.cardLayouts = Object.assign({}, c.cardLayouts || {}, { [tId]: nextList });
          if (patch.titleKey && patch.titleOverride !== undefined) {
            const nextTitles = Object.assign({}, c.uiTitles || {});
            if (patch.titleOverride) nextTitles[patch.titleKey] = patch.titleOverride;
            else delete nextTitles[patch.titleKey];
            c.uiTitles = nextTitles;
          }
          if (patch.span && Array.isArray(c.customModules)) {
            const cm = c.customModules.find((m) => m.id === cardId);
            if (cm) cm.span = patch.span;
          }
        });
        this.render(false);
      },
      onResetTabLayout: async (tId) => {
        await this.saveConfigPatch((c) => {
          const nextLayouts = Object.assign({}, c.cardLayouts || {});
          delete nextLayouts[tId];
          c.cardLayouts = nextLayouts;
        });
        this.render(false);
      },
      onUpdateTheme: async (patch) => {
        const nextTheme = normalizeTheme({ ...activeTheme, ...(patch || {}) });
        await this.plugin.saveSettings({
          ...this.plugin.settings,
          theme: nextTheme,
        });
        this.render(false);
      },
      onOpenModulePicker: (tId) => {
        new ModulePickerModal(this.app, tId, async (newMod) => {
          await this.saveConfigPatch((c) => {
            const arr = Array.isArray(c.customModules) ? [...c.customModules] : [];
            arr.push(newMod);
            c.customModules = arr;
          });
          this.render(false);
        }).open();
      },
      onOpenCardEditor: ({ tabId: tId, cardId, cardLabel, titleKey, currentSpan, currentHidden, editorSection, sourceHint, customDef }) => {
        if (customDef) {
          new CustomModuleEditorModal(
            this.app,
            customDef,
            async (updated) => {
              await this.saveConfigPatch((c) => {
                const arr = Array.isArray(c.customModules) ? [...c.customModules] : [];
                const idx = arr.findIndex((m) => m.id === updated.id);
                if (idx >= 0) arr[idx] = updated;
                else arr.push(updated);
                c.customModules = arr;
              });
              new Notice(`✅ 已更新模組「${updated.title}」`);
              this.render(false);
            },
            async () => {
              await this.saveConfigPatch((c) => {
                c.customModules = (c.customModules || []).filter((m) => m.id !== customDef.id);
              });
              this.render(false);
            }
          ).open();
          return;
        }
        this.openUnifiedEditor({
          mode: "card",
          tabId: tId,
          cardId,
          cardLabel,
          titleKey,
          currentSpan,
          currentHidden,
          editorSection,
          sourceHint,
          activeStrategyId: this.activeStrategyId,
        });
      },
      onDeleteCustomModule: async (modId) => {
        await this.saveConfigPatch((c) => {
          c.customModules = (c.customModules || []).filter((m) => m.id !== modId);
          if (c.cardLayouts && Array.isArray(c.cardLayouts[tabId])) {
            c.cardLayouts[tabId] = c.cardLayouts[tabId].filter((p) => p.id !== modId);
          }
        });
        new Notice("已移除自訂模組");
        this.render(false);
      },
      onOpenGlobalEditor: (initialTab) => {
        this.openUnifiedEditor({
          mode: "global",
          initialNav: initialTab || this.activeTab || "global",
          activeStrategyId: this.activeStrategyId,
        });
      },
      onExitArrange: () => {
        this.arrangeMode = false;
        this.render(false);
      },
    });

    // 自動將該分頁的所有自訂／強化模組掛入網格
    const origFinalize = host.finalize;
    host.finalize = () => {
      const tabMods = (ACTIVE_CUSTOM_MODULES || []).filter((m) => m && m.tabId === tabId);
      if (tabMods.length) {
        const modScratch = document.createElement("div");
        for (const mod of tabMods) {
          const cardEl = renderCustomModuleCard(modScratch, mod, {
            app: this.app,
            stats: this.cachedStats,
            todayKey: todayStr(),
            openNotePath: (p) => this.openNotePath(p),
            createPbCard: () => this.createCard("pb"),
          });
          host.mountCard(mod.id, cardEl);
        }
      }
      origFinalize();
    };
    return host;
  }

  startInlineTitleEdit(el, titleKey, fallback) {
    if (!this.arrangeMode || el.dataset.editing === "1") return;
    el.dataset.editing = "1";
    const curVal = uiTitle(titleKey, fallback);
    const inp = document.createElement("input");
    inp.type = "text";
    inp.className = "tos-inline-rename-inp";
    inp.value = curVal;
    inp.placeholder = fallback;
    el.textContent = "";
    el.appendChild(inp);
    inp.focus();
    inp.select();

    let committed = false;
    const commit = async (save) => {
      if (committed) return;
      committed = true;
      el.dataset.editing = "";
      if (save) {
        const nextVal = inp.value.trim();
        await this.saveConfigPatch((c) => {
          const titles = Object.assign({}, c.uiTitles || {});
          if (nextVal && nextVal !== fallback) titles[titleKey] = nextVal;
          else delete titles[titleKey];
          c.uiTitles = titles;
        });
      }
      this.render(false);
    };

    inp.onkeydown = (ev) => {
      ev.stopPropagation();
      if (ev.key === "Enter") {
        ev.preventDefault();
        commit(true);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        commit(false);
      }
    };
    inp.onblur = () => commit(true);
  }

  openUnifiedEditor(opts) {
    new UnifiedEditorModal(
      this.app,
      this,
      {
        defaultConfig: DEFAULT_CONFIG,
        defaultSymbols: DEFAULT_SIZER_SYMBOLS,
        getConfigPath: () => CONFIG_PATH,
        applyConfig,
      },
      opts || { mode: "global", initialNav: this.activeTab || "global" }
    ).open();
  }

  getCommandActions() {
    const cycleSkin = async () => {
      const order = ["classic", "m3"];
      const names = { classic: "⚔️ 經典戰術", m3: "🌌 柔和星空" };
      const cur = normalizeTheme(this.plugin?.settings?.theme);
      const nextStyle = order[(order.indexOf(cur.style) + 1) % order.length];
      await this.plugin.saveSettings({
        ...this.plugin.settings,
        theme: { ...cur, style: nextStyle },
      });
      new Notice(`已切換外觀皮膚：${names[nextStyle]}`);
      this.render(false);
    };
    return [
      { id: "new_trade", label: "📝 建立單筆交易卡", hint: "套用目前手數試算參數與策略", keywords: "trade 建單 開倉", run: () => this.createCard("trade") },
      { id: "new_hw", label: "✍️ 建立裸 K 畫圖作業 (HW)", hint: "於看圖作業資料夾建檔", keywords: "hw 作業 畫圖", run: () => this.createCard("hw") },
      { id: "new_pb", label: "🎯 建立 A+ 圖庫卡 (PB)", hint: "於 Playbook 資料夾建檔", keywords: "pb playbook 截圖", run: () => this.createCard("pb") },
      { id: "strat_rev", label: "🌊 切換策略：動能回流（新三大招）", hint: "同步至今日作戰與策略聖經", keywords: "reversion 回流", run: () => { this.activeStrategyId = "reversion"; this.activeTab = "ops"; this.render(false); } },
      { id: "strat_sq", label: "⚡ 切換策略：動能壓縮破位", hint: "同步至今日作戰（自動 4 倍手數）", keywords: "squeeze 壓縮 0721", run: () => { this.activeStrategyId = "squeeze"; this.activeTab = "ops"; this.render(false); } },
      { id: "strat_v7", label: "💧 切換策略：v7.0 流動性系統", hint: "同步至今日作戰與策略聖經", keywords: "v7 流動性 liquidity", run: () => { this.activeStrategyId = "v7"; this.activeTab = "ops"; this.render(false); } },
      { id: "toggle_arrange", label: this.arrangeMode ? "✅ 結束佈局編排模式" : "🎛️ 開啟佈局編排工作室", hint: "拖曳卡片、新增模組、換皮膚色系與原地改名", keywords: "arrange layout 佈局 拖曳", run: () => { this.arrangeMode = !this.arrangeMode; this.render(false); } },
      { id: "cycle_skin", label: "🎨 切換外觀皮膚（經典戰術 / 柔和星空）", hint: "免重載即時套用", keywords: "theme skin 外觀 皮膚 星空", run: cycleSkin },
      {
        id: "toggle_pb_widget", label: "🖼️ 切換今日作戰 A+ 輪播卡", hint: "顯示／隱藏每日視覺錨定截圖", keywords: "playbook 輪播 截圖", run: async () => {
          const cur = normalizeTheme(this.plugin?.settings?.theme);
          await this.plugin.saveSettings({ ...this.plugin.settings, theme: { ...cur, showPlaybookWidget: !cur.showPlaybookWidget } });
          this.activeTab = "ops";
          this.render(false);
        }
      },
      { id: "open_editor", label: "🔧 開啟全域設定中心", hint: "雙欄依分頁順序編輯策略、紀律、商品與模組", keywords: "edit config 設定 進階 全域", run: () => this.openUnifiedEditor({ mode: "global", initialNav: this.activeTab }) },
      { id: "open_wizard", label: "🚀 啟動安裝與分享精靈", hint: "3 步驟設定 Vault 路徑、時區與皮膚", keywords: "wizard setup 安裝 精靈 分享", run: () => this.plugin?.openSetupWizard?.() },
      { id: "refresh_intel", label: "🔄 強制同步財經日曆與即時報價", hint: "切換至每日資訊並強制刷新", keywords: "refresh intel 日曆 報價", run: async () => { this.activeTab = "intel"; await this.ensureIntelData(true); this.render(false); } },
    ];
  }

  async onOpen() {
    await this.render();
    this.clockTimer = window.setInterval(() => {
      if (this.isViewVisible()) this.updateClockDom();
    }, 1000);
    this.intelAutoTimer = window.setInterval(() => {
      if (this.isViewVisible()) this.tickIntelAutoSync();
    }, 60 * 1000);
    if (typeof document !== "undefined") {
      this._onVisChange = () => {
        if (this.isViewVisible()) this.updateClockDom();
      };
      document.addEventListener("visibilitychange", this._onVisChange);
    }
  }

  async onClose() {
    if (this.clockTimer) {
      window.clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.intelAutoTimer) {
      window.clearInterval(this.intelAutoTimer);
      this.intelAutoTimer = null;
    }
    if (this._onVisChange && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisChange);
      this._onVisChange = null;
    }
  }

  getFm(file) {
    return this.app.metadataCache.getFileCache(file)?.frontmatter || {};
  }

  collectVaultStats() {
    const allFiles = this.app.vault.getMarkdownFiles();

    // 1. 現代必修課程統計（分系列 + 總計 + 下一課）
    let coursesDone = 0;
    let coursesTotal = 0;
    let nextLesson = null;
    let nextSeries = "";
    const seriesStats = [];

    for (const s of ACTIVE_SERIES) {
      const matched = allFiles
        .filter((f) => f.path.startsWith(s.prefix) && isCourseFile(f))
        .sort((a, b) => a.name.localeCompare(b.name, "zh-Hant", { numeric: true }));

      let sDone = 0;
      for (const f of matched) {
        const fm = this.getFm(f);
        coursesTotal += 1;
        if (String(fm.watched).toLowerCase() === "true") {
          coursesDone += 1;
          sDone += 1;
        } else if (!nextLesson) {
          nextLesson = f;
          nextSeries = s.label;
        }
      }
      seriesStats.push({ label: s.label, moc: s.moc, done: sDone, total: matched.length });
    }

    // 2. HW 與 PB 統計與清單
    let hwCount = 0;
    let pbCount = 0;
    const hwList = [];
    const pbList = [];
    for (const f of allFiles) {
      const inHw = f.path.startsWith(HW_DIR + "/");
      const inPb = f.path.startsWith(PB_DIR + "/");
      if (!inHw && !inPb) continue;
      if (f.name.toUpperCase().includes("README")) continue;
      const fm = this.getFm(f);
      const isExample = f.name.includes("範例") || String(fm.status).toLowerCase() === "example";
      const item = {
        file: f,
        name: f.basename,
        date: String(fm.date || fm.date_occurred || fm.created || "").slice(0, 10) || "-",
        symbol: String(fm.symbol || fm["商品_Symbol"] || "").replace(/^.*:/, "") || "-",
        timeframe: String(fm.timeframe || ""),
        concept: String(fm.concept || ""),
        strategy: String(fm.strategy || ""),
        direction: String(fm.direction || ""),
        session: String(fm.session || ""),
        rr: Number(String(fm.max_rr ?? "").replace(/^1:/, "").trim()) || 0,
        isExample,
      };
      if (inPb && (fm.type === "playbook" || f.name.toUpperCase().startsWith("PB-"))) {
        if (!isExample) pbCount += 1;
        pbList.push(item);
      } else if (inHw && (fm.type === "chart-homework" || f.name.toUpperCase().startsWith("HW-"))) {
        if (!isExample) hwCount += 1;
        hwList.push(item);
      }
    }
    hwList.sort((a, b) => (a.isExample !== b.isExample ? (a.isExample ? 1 : -1) : b.name.localeCompare(a.name)));
    pbList.sort((a, b) => (a.isExample !== b.isExample ? (a.isExample ? 1 : -1) : b.name.localeCompare(a.name)));

    // 3. 交易單、1016 日/週熔斷、違紀警語、戰情明細
    const today = todayStr();
    const weekStart = weekStartStr();
    let todayConsecLoss = 0;
    let maxTodayConsecLoss = 0;
    let weekR = 0;
    const recentMistakes = [];
    const mistakeCounts = {};
    const tradeDetails = [];
    const openTrades = [];

    const trades = allFiles
      .filter((f) => f.path.startsWith(TRADE_DIR + "/") && !f.name.includes("範例"))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const f of trades) {
      const fm = this.getFm(f);
      if (String(fm.status).toLowerCase() === "example") continue;
      const cache = this.app.metadataCache.getFileCache(f);
      const tags = (cache?.tags || []).map((t) => t.tag).filter((t) => t.includes("錯_"));
      const fmTags = Array.isArray(fm.tags) ? fm.tags.filter((t) => String(t).includes("錯_")) : [];
      const allErrTags = [...new Set([...tags, ...fmTags.map((t) => (String(t).startsWith("#") ? t : `#${t}`))])];

      if (String(fm.status).toLowerCase() === "open") {
        openTrades.push({
          file: f,
          name: f.basename,
          symbol: String(fm["商品_Symbol"] || "-"),
          direction: String(fm["多空_Direction"] || "-"),
          outcome: "持倉中 (OPEN)",
          grade: String(fm["交易評級_Grade"] || "未評級"),
          session: String(fm["交易時段_Session"] || "未填"),
          setup: String(fm["交易策略_Setup"] || "-"),
          lots: fm["Lot_Size"] ?? "-",
          entryPrice: Number(fm["進場價_Entry_Price"] || 0),
          sl: Number(fm["Planned_SL"] || 0),
          tp: Number(fm["Planned_TP"] || 0),
          obstacle: Number(fm["前方障礙_Obstacle"] || 0),
          balance: Number(fm["帳戶餘額_Account_Balance"] || 10000),
          exitPrice: Number(fm["出場價_Exit_Price"] || 0),
          retUsd: Number(fm["獲利金額_Return_USD"] || 0),
          fees: Number(fm["手續費_Fees"] || 0),
          notes: String(fm["Notes_備註"] || ""),
          errTags: allErrTags,
          rVal: 0,
          netPnl: 0,
          halfRisk: Boolean(fm["風險砍半_Half_Risk"]),
          be: Boolean(fm["平價保護_BE"]),
          cancel2k: Boolean(fm["2K撤單_2K_Cancel"]),
          overnightHalf: Boolean(fm["過夜減半_Overnight_Half"]),
          compliant: fm["行為合規_Compliant"] !== false,
          closeStr: String(fm["開倉時間_Open_Trade"] || ""),
          isOpen: true,
        });
        continue;
      }

      const closeStr = String(fm["平倉時間_Closing_Trade"] || fm["開倉時間_Open_Trade"] || "");
      const datePrefix = closeStr.slice(0, 10);
      const outcome = String(fm["交易結果_Outcome"] || "").toUpperCase();
      const retUsd = Number(fm["獲利金額_Return_USD"] || 0);
      const fees = Number(fm["手續費_Fees"] || 0);
      let rVal = Number(fm["R倍數_R_Multiple"]);
      if (Number.isNaN(rVal)) {
        const bal = Number(fm["帳戶餘額_Account_Balance"] || 0);
        const rPct = Number(fm["風險_Risk_Pct"] || 0);
        const oneR = bal * (rPct / 100);
        rVal = oneR > 0 ? retUsd / oneR : 0;
      }

      const openStr = String(fm["開倉時間_Open_Trade"] || "");
      const rawHold = String(fm["持倉時間_Holding_Time"] || "").trim();
      const holdingTime = rawHold || calcHoldingStr(openStr, fm["平倉時間_Closing_Trade"]);
      const compliant = fm["行為合規_Compliant"] !== false;
      tradeDetails.push({
        file: f,
        name: f.basename,
        symbol: String(fm["商品_Symbol"] || "-"),
        direction: String(fm["多空_Direction"] || "-"),
        outcome: String(fm["交易結果_Outcome"] || "-"),
        grade: String(fm["交易評級_Grade"] || "未評級"),
        session: String(fm["交易時段_Session"] || "未填"),
        setup: String(fm["交易策略_Setup"] || "-"),
        lots: fm["Lot_Size"] ?? "-",
        holdingTime,
        entryPrice: Number(fm["進場價_Entry_Price"] || 0),
        sl: Number(fm["Planned_SL"] || 0),
        tp: Number(fm["Planned_TP"] || 0),
        obstacle: Number(fm["前方障礙_Obstacle"] || 0),
        balance: Number(fm["帳戶餘額_Account_Balance"] || 10000),
        exitPrice: Number(fm["出場價_Exit_Price"] || 0),
        retUsd,
        fees,
        notes: String(fm["Notes_備註"] || ""),
        errTags: allErrTags,
        rVal,
        netPnl: retUsd - fees,
        halfRisk: Boolean(fm["風險砍半_Half_Risk"]),
        be: Boolean(fm["平價保護_BE"]),
        cancel2k: Boolean(fm["2K撤單_2K_Cancel"]),
        overnightHalf: Boolean(fm["過夜減半_Overnight_Half"]),
        compliant,
        closeStr,
        isOpen: false,
      });

      if (datePrefix >= weekStart) {
        weekR += rVal;
      }

      const isLoss = outcome.includes("LOSS") || outcome.includes("虧") || rVal < 0;
      if (closeStr.startsWith(today)) {
        if (isLoss) {
          todayConsecLoss += 1;
          maxTodayConsecLoss = Math.max(maxTodayConsecLoss, todayConsecLoss);
        } else {
          todayConsecLoss = 0;
        }
      }

      for (const et of allErrTags) {
        if (!mistakeCounts[et]) mistakeCounts[et] = { count: 0, lastFile: f, files: [] };
        mistakeCounts[et].count += 1;
        mistakeCounts[et].lastFile = f;
        mistakeCounts[et].files.push(f);
      }

      if (!compliant) {
        recentMistakes.push({
          file: f,
          tags: allErrTags.length ? allErrTags.join(" ") : "#違紀單",
        });
      }
    }

    const tradeCount = tradeDetails.length;
    const isDayBreaker = maxTodayConsecLoss >= 3;
    const isWeekBreaker = weekR <= -6;
    let breakerLevel = "ok";
    let breakerText = `✅ 全倉 1.0R 正常作戰（本週 ${weekR >= 0 ? "+" : ""}${weekR.toFixed(1)}R）`;
    if (isDayBreaker) {
      breakerLevel = "warn";
      breakerText = "🚨 觸發日熔斷（連虧 3 單）：今日強制關機";
    } else if (isWeekBreaker) {
      breakerLevel = "warn";
      breakerText = `⚠️ 觸發週熔斷（本週 ${weekR.toFixed(1)}R）：強制 0.5R 半倉`;
    } else if (maxTodayConsecLoss === 2) {
      breakerLevel = "caution";
      breakerText = "⚠️ 連虧 2 單警戒（建議減速／嚴選）";
    } else if (tradeCount === 0) {
      breakerLevel = "standby";
      breakerText = "🧪 待開首單（全倉 1.0R 就緒）";
    }

    // 4. 分組統計（北極星、評級、時段、策略 Setup、25 筆切片）
    const northStar = calcTradeMetrics(tradeDetails);
    const byGradeMap = {};
    const bySessionMap = {};
    const bySetupMap = {};
    for (const t of tradeDetails) {
      if (!byGradeMap[t.grade]) byGradeMap[t.grade] = [];
      byGradeMap[t.grade].push(t);
      if (!bySessionMap[t.session]) bySessionMap[t.session] = [];
      bySessionMap[t.session].push(t);
      if (!bySetupMap[t.setup]) bySetupMap[t.setup] = [];
      bySetupMap[t.setup].push(t);
    }
    const byGrade = Object.entries(byGradeMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([grade, arr]) => ({ grade, ...calcTradeMetrics(arr) }));
    const bySession = Object.entries(bySessionMap)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([session, arr]) => ({ session, ...calcTradeMetrics(arr) }));
    const bySetup = Object.entries(bySetupMap)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([setup, arr]) => ({ setup, ...calcTradeMetrics(arr) }));

    // 5. 最近 7 天 DRC 明日唯一過程目標
    const recentDrcs = allFiles
      .filter((f) => f.path.startsWith(DRC_DIR + "/") && !f.name.includes("範例"))
      .map((f) => {
        const fm = this.getFm(f);
        if (String(fm.status).toLowerCase() === "example") return null;
        return {
          file: f,
          date: String(fm.date || f.basename.slice(0, 10)),
          mentalScore: fm.mental_score ?? "-",
          dayR: fm.day_r ?? "-",
          goal: String(fm.tomorrow_one_goal || ""),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7);

    const slices25 = [];
    for (let i = 0; i < Math.max(1, Math.ceil(tradeDetails.length / 25)); i++) {
      const start = i * 25;
      const chunk = tradeDetails.slice(start, start + 25);
      if (chunk.length > 0 || i === 0) {
        const label = `#${String(start + 1).padStart(3, "0")}–#${String(start + 25).padStart(3, "0")}`;
        slices25.push({ label, ...calcTradeMetrics(chunk) });
      }
    }

    return {
      coursesDone,
      coursesTotal,
      seriesStats,
      nextLesson,
      nextSeries,
      hwCount,
      pbCount,
      hwList,
      pbList,
      tradeCount,
      tradeDetails,
      openTrades,
      northStar,
      byGrade,
      bySession,
      bySetup,
      recentDrcs,
      slices25,
      weekR,
      isWeekBreaker,
      recentMistakes: recentMistakes.slice(-3).reverse(),
      mistakeCounts,
      breakerLevel,
      breakerText,
      isBreakerWarn: isDayBreaker || isWeekBreaker,
    };
  }

  updateClockDom() {
    if (!this.clockEl || !this.kzEl || !this.clockEl.isConnected) return;
    const now = new Date();
    const fmt = (tz) =>
      new Intl.DateTimeFormat("zh-TW", {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).format(now);
    const nyParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const nyWeekday = nyParts.find((p) => p.type === "weekday")?.value || "";
    const nyH = Number(nyParts.find((p) => p.type === "hour")?.value || 0);
    const nyM = Number(nyParts.find((p) => p.type === "minute")?.value || 0);
    const mins = nyH * 60 + nyM;

    const isWeekendClosed =
      nyWeekday === "Sat" ||
      (nyWeekday === "Fri" && mins >= 17 * 60) ||
      (nyWeekday === "Sun" && mins < 17 * 60);

    this.clockEl.textContent = `🕒 台北 ${fmt("Asia/Taipei")} ｜ 🗽 紐約 ${fmt("America/New_York")}`;
    let kz = "⏸️ 非 Killzone";
    let ok = false;
    if (isWeekendClosed) {
      kz = "🏖️ 週末休市";
    } else if (mins >= 19 * 60 && mins < 23 * 60) {
      kz = "🌏 亞盤 Killzone";
      ok = true;
    } else if (mins >= 1 * 60 && mins < 5 * 60) {
      kz = "🇬🇧 倫敦盤 Killzone";
      ok = true;
    } else if (mins >= 9 * 60 + 30 && mins < 11 * 60) {
      kz = "🇺🇸 美股開盤 Killzone";
      ok = true;
    }
    this.kzEl.textContent = kz;
    this.kzEl.className = `tos-pill ${ok ? "kz" : ""}`;
  }

  async openNotePath(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) {
      new Notice(`找不到檔案：${path}`);
      return;
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file);
  }

  async markLessonWatched(file) {
    await this.app.fileManager.processFrontMatter(file, (fm) => {
      fm.watched = true;
    });
    new Notice(`✅ 已標記完課：${file.basename}`);
    await this.render();
  }

  getTemplateFile(name) {
    for (const dir of [TEMPLATE_DIR, "System/Templates"]) {
      const f = this.app.vault.getAbstractFileByPath(`${dir}/${name}`);
      if (f instanceof TFile) return f;
    }
    return null;
  }

  async createCard(kind, opts = {}) {
    const files = this.app.vault.getMarkdownFiles();
    const today = todayStr();
    let targetPath = "";
    let content = "";

    if (kind === "hw") {
      let maxN = 0;
      for (const f of files) {
        const m = f.name.match(/^HW-(\d+)/i);
        if (m) maxN = Math.max(maxN, Number(m[1]));
      }
      const nextId = `HW-${String(maxN + 1).padStart(3, "0")}`;
      targetPath = `${HW_DIR}/${nextId}_裸K結構畫圖.md`;
      const tpl = this.getTemplateFile("模板_看圖作業卡.md");
      if (tpl instanceof TFile) {
        content = (await this.app.vault.read(tpl))
          .replace("HW-XXX_觀念名稱", `${nextId}_裸K結構畫圖`)
          .replace(/<%.*?%>/g, today)
          .replace("# 📝 看圖作業卡：", `# 📝 看圖作業卡：${nextId}`);
      } else {
        content = `---\ntitle: ${nextId}_裸K結構畫圖\ntype: chart-homework\ndate: ${today}\nstatus: draft\n---\n# ${nextId}\n`;
      }
    } else if (kind === "pb") {
      let maxN = 0;
      for (const f of files) {
        const m = f.name.match(/^PB-(\d+)/i);
        if (m) maxN = Math.max(maxN, Number(m[1]));
      }
      const nextId = `PB-${String(maxN + 1).padStart(3, "0")}`;
      targetPath = `${PB_DIR}/${nextId}_XAUUSD_動能回流A+.md`;
      const tpl = this.getTemplateFile("模板_A+Playbook截圖卡.md");
      if (tpl instanceof TFile) {
        content = (await this.app.vault.read(tpl)).replace(/PB-001/g, nextId).replace(/YYYY-MM-DD/g, today);
      } else {
        content = `---\ntype: playbook\nstatus: active\ncard_id: "${nextId}"\nsymbol: "XAUUSD"\ndate_occurred: "${today}"\n---\n# ${nextId}\n`;
      }
    } else if (kind === "trade") {
      const yy = today.slice(2).replace(/-/g, "_");
      let maxSeq = 0;
      for (const f of files) {
        const m = f.name.match(new RegExp(`^${yy}_(\\d+)`));
        if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
      }
      const code = `${yy}_${String(maxSeq + 1).padStart(3, "0")}`;
      const sym = String(opts.symbol || this.calcState.symbol || "XAUUSD").trim().toUpperCase() || "XAUUSD";
      const market = SYMBOL_MARKET_MAP[sym] || "COMMODITIES";
      targetPath = `${TRADE_DIR}/${code}_${sym}.md`;
      const nowTime = nowDateTimeStr();
      const curSession = detectSessionLabel();
      const riskUsd = this.calcState.balance * (this.calcState.riskPct / 100);
      const denom = this.calcState.slPips * this.calcState.pipVal;
      const calcLots = opts.lots != null ? Number(Number(opts.lots).toFixed(2)) : (denom > 0 ? Number((riskUsd / denom).toFixed(2)) : 0);
      const curStrat = ACTIVE_STRATEGIES.find((x) => x.id === this.activeStrategyId) || ACTIVE_STRATEGIES[0];
      const defaultSetup = opts.setup || curStrat?.defaultSetup || "動能回流 1";
      const tpl = this.getTemplateFile("模板_單筆交易日誌.md");
      if (tpl instanceof TFile) {
        content = (await this.app.vault.read(tpl))
          .replace(/YY_MM_DD_###/g, `${code}_${sym}`)
          .replace(/商品_Symbol:\s*[^\r\n]*/, `商品_Symbol: ${sym}`)
          .replace(/多空_Direction:\s*[^\r\n]*/, `多空_Direction: ${opts.direction || "LONG"}`)
          .replace(/訂單類型_Order_Type:\s*[^\r\n]*/, `訂單類型_Order_Type: ${opts.orderType || "限價單 （Limit Order）"}`)
          .replace(/市場_Market:\s*[^\r\n]*/, `市場_Market: ${market}`)
          .replace(/交易策略_Setup:\s*[^\r\n]*/, `交易策略_Setup: ${defaultSetup}`)
          .replace(/開倉時間_Open_Trade:\s*[^\r\n]*/, `開倉時間_Open_Trade: ${nowTime}`)
          .replace(/交易時段_Session:\s*[^\r\n]*/, `交易時段_Session: ${curSession}`)
          .replace(/帳戶餘額_Account_Balance:\s*[^\r\n]*/, `帳戶餘額_Account_Balance: ${this.calcState.balance}`)
          .replace(/風險_Risk_Pct:\s*[^\r\n]*/, `風險_Risk_Pct: ${this.calcState.riskPct}`)
          .replace(/Lot_Size:\s*[^\r\n]*/, `Lot_Size: ${calcLots}`)
          .replace(/進場價_Entry_Price:\s*[^\r\n]*/, `進場價_Entry_Price: ${opts.entryPrice ?? 0}`)
          .replace(/Planned_SL:\s*[^\r\n]*/, `Planned_SL: ${opts.sl ?? 0}`)
          .replace(/Planned_TP:\s*[^\r\n]*/, `Planned_TP: ${opts.tp ?? 0}`)
          .replace(/前方障礙_Obstacle:\s*[^\r\n]*/, `前方障礙_Obstacle: ${opts.obstacle ?? 0}`);

        if (opts.l0Passed) {
          if (Array.isArray(opts.gateLines) && opts.gateLines.length) {
            const gateBlock = opts.gateLines
              .map((g) => (g.desc && g.desc !== g.title ? `- [x] **${g.title}**：${g.desc}` : `- [x] **${g.title}**`))
              .join("\n");
            content = content.replace(
              /(## 1️⃣ 開單前 L0 核對（全過才准建卡）\r?\n\r?\n)[\s\S]*?(?=\r?\n## 2️⃣)/,
              `$1${gateBlock}\n`
            );
          } else {
            content = content.replace(/^- (?:\[ \]|⬜) (\*\*)/gm, "- [x] $1");
          }
        }
        const setMdLine = (prefix, label, val) => {
          if (!val) return;
          const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          content = content.replace(new RegExp(`^(${prefix}\\*\\*${esc}\\*\\*：).*$`, "m"), `$1 ${val}`);
        };
        setMdLine("- ", "D1 偏向", opts.d1Note);
        setMdLine("- ", "4H / 1H 結構與 EMA 50", opts.h4Note);
        setMdLine("- ", "5M / 1H 入場觸發點", opts.m5Note);
        if (opts.tp && opts.sl) {
          const tpSlNote = `TP ${opts.tp}${opts.obstacle ? `（障礙 ${opts.obstacle} 前）` : ""} ／ SL ${opts.sl}`;
          setMdLine("- ", "止盈／止損依據", tpSlNote);
        }
        setMdLine("1\\. ", "最大潛在盲點 1", opts.devilNote1 || opts.devilNote);
        setMdLine("2\\. ", "最大潛在盲點 2", opts.devilNote2);
        setMdLine("3\\. ", "防禦對策", opts.defenseNote);
      } else {
        content = `---\ntype: trade-log\nstatus: open\n商品_Symbol: ${sym}\n市場_Market: ${market}\n交易策略_Setup: ${defaultSetup}\n交易時段_Session: ${curSession}\n開倉時間_Open_Trade: ${nowTime}\nLot_Size: ${calcLots}\n風險_Risk_Pct: ${this.calcState.riskPct}\n帳戶餘額_Account_Balance: ${this.calcState.balance}\n---\n# ${code}\n`;
      }
    }

    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    let createdFile = existing;
    if (!(existing instanceof TFile)) {
      createdFile = await this.app.vault.create(targetPath, content);
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(createdFile);
    new Notice(`✅ 已建立並開啟：${createdFile.basename}`);
    await this.render();
  }

  async ensureTodayDrcFile() {
    const today = todayStr();
    const drcPath = `${DRC_DIR}/${today}_DRC.md`;
    let file = this.app.vault.getAbstractFileByPath(drcPath);
    if (!(file instanceof TFile)) {
      const tpl = this.getTemplateFile("模板_每日成績單_DRC.md");
      let baseTxt = `---\ntype: drc\nstatus: draft\ndate: ${today}\nmental_score: null\ntomorrow_one_goal: ""\n---\n# 📋 每日成績單（DRC）｜${today}\n`;
      if (tpl instanceof TFile) {
        baseTxt = (await this.app.vault.read(tpl)).replace(/YYYY-MM-DD/g, today);
      }
      file = await this.app.vault.create(drcPath, baseTxt);
      new Notice(`📝 已建立今日 DRC：${file.basename}`);
    }
    return file;
  }

  async ensureAndSaveDrc(score, lesson, goal, markDone) {
    const today = todayStr();
    const file = await this.ensureTodayDrcFile();
    const stats = this.collectVaultStats();
    const todayClosed = (stats.tradeDetails || []).filter(
      (t) => String(t.closeStr || "").slice(0, 10) === today
    );
    const dayR = Number(todayClosed.reduce((s, x) => s + (Number(x.rVal) || 0), 0).toFixed(2));
    const dayPnlUsd = Number(todayClosed.reduce((s, x) => s + (Number(x.netPnl) || 0), 0).toFixed(2));
    const ruleViolations = todayClosed.filter((x) => !x.compliant).length;

    await this.app.fileManager.processFrontMatter(file, (fm) => {
      fm.status = markDone ? "done" : "draft";
      fm.mental_score = Number(score);
      fm.trades_count = todayClosed.length;
      fm.day_r = dayR;
      fm.day_pnl_usd = dayPnlUsd;
      fm.rule_violations = ruleViolations;
      if (goal.trim()) fm.tomorrow_one_goal = goal.trim();
    });

    if (lesson.trim()) {
      const cur = await this.app.vault.read(file);
      const block = `## 📝 駕駛艙快速復盤\n- ${lesson.trim()}\n`;
      const updated = cur.includes("## 📝 駕駛艙快速復盤")
        ? cur.replace(/## 📝 駕駛艙快速復盤[\s\S]*?(?=\n## |$)/, block)
        : `${cur.trimEnd()}\n\n---\n\n${block}`;
      await this.app.vault.modify(file, updated);
    }

    const rBadge = `${dayR >= 0 ? "+" : ""}${dayR.toFixed(1)}R`;
    new Notice(
      markDone
        ? `🏁 今日 DRC 已完成 (${today}｜${todayClosed.length} 單 ${rBadge})`
        : `💾 已暫存 DRC 草稿 (${today}｜${todayClosed.length} 單 ${rBadge})`
    );
    await this.render();
  }

  scheduleSaveCalc() {
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      this.plugin.saveSettings(this.calcState);
    }, 250);
  }

  getNyClockMeta() {
    const now = new Date();
    const ny = getNyParts(now);
    const isDST = ny.tzName === "EDT";
    const mins = ny.hour * 60 + ny.minute;
    const isWeekendClosed =
      ny.weekday === "Sat" ||
      (ny.weekday === "Fri" && mins >= 17 * 60) ||
      (ny.weekday === "Sun" && mins < 17 * 60);

    let activeKz = "非 Killzone（觀望／等結構）";
    let inKz = false;
    if (isWeekendClosed) activeKz = "週末休市";
    else if (mins >= 19 * 60 && mins < 23 * 60) {
      activeKz = "🌏 亞盤 Killzone (19:00–23:00 NY)";
      inKz = true;
    } else if (mins >= 1 * 60 && mins < 5 * 60) {
      activeKz = "🇬🇧 倫敦盤 Killzone (01:00–05:00 NY)";
      inKz = true;
    } else if (mins >= 9 * 60 + 30 && mins < 11 * 60) {
      activeKz = "🇺🇸 美股開盤 Killzone (09:30–11:00 NY)";
      inKz = true;
    }

    const weekdayTips = [];
    if (ny.weekday === "Mon" || ny.weekday === "Tue") {
      weekdayTips.push("📌 週一／二規則：收開盤跳空無視（0918/1030/1103）");
    }
    if (ny.weekday === "Fri") {
      weekdayTips.push("🏖️ 週五避險提醒：盡量於收盤前平倉，不持倉過週末賭跳空");
    }
    if (!isDST) {
      weekdayTips.push("❄️ 冬令時間 (EST)：美股開盤延後 1 小時（台北 22:30）");
    } else {
      weekdayTips.push("☀️ 夏令時間 (EDT)：美股開盤（台北 21:30）");
    }

    return { now, ny, isDST, mins, isWeekendClosed, activeKz, inKz, weekdayTips };
  }

  async fetchTvCalendarEvents() {
    const now = new Date();
    const fromIso = new Date(now.getTime() - 4 * 86400000).toISOString().slice(0, 10) + "T00:00:00.000Z";
    const toIso = new Date(now.getTime() + 10 * 86400000).toISOString().slice(0, 10) + "T23:59:59.000Z";
    const url = `https://economic-calendar.tradingview.com/events?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}&countries=US,EU,GB,JP,AU,CA,CH,NZ`;
    const resp = await requestUrl({
      url,
      method: "GET",
      headers: {
        "Origin": "https://www.tradingview.com",
        "Referer": "https://www.tradingview.com/",
        "Accept": "application/json",
      },
    });
    const list = Array.isArray(resp.json?.result) ? resp.json.result : (Array.isArray(resp.json) ? resp.json : []);
    return list.map((it) => {
      const unit = it.unit ? String(it.unit) : "";
      const fmtNum = (v) => (v == null || v === "") ? "" : `${v}${unit}`;
      return {
        title: it.title || "",
        country: it.currency || "",
        tsMs: Date.parse(it.date),
        impact: Number(it.importance) >= 1 ? "High" : Number(it.importance) === 0 ? "Medium" : "Low",
        actual: fmtNum(it.actual),
        forecast: fmtNum(it.forecast) || "-",
        previous: fmtNum(it.previous) || "-",
      };
    });
  }

  async fetchCalendarData() {
    // 方案 A：TradingView Economic Calendar 為主源（原生含公布值 actual、免 Key、無 429）＋ ForexFactory JSON 備援
    let sourceItems = [];
    let sourceName = "";
    try {
      const tvList = await this.fetchTvCalendarEvents();
      if (Array.isArray(tvList) && tvList.length) {
        sourceItems = tvList.map((t) => ({ ...t, actual: t.actual || "-" }));
        sourceName = "TradingView";
      }
    } catch (_) {
      sourceItems = [];
    }

    if (!sourceItems.length) {
      const ffUrl = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
      const ffResp = await requestUrl({
        url: ffUrl,
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json",
        },
      });
      const raw = Array.isArray(ffResp?.json) ? ffResp.json : [];
      sourceItems = raw.map((e) => ({
        title: e.title || "",
        country: e.country || "",
        impact: e.impact || "",
        forecast: e.forecast || "-",
        previous: e.previous || "-",
        actual: e.actual || "-",
        tsMs: Date.parse(e.date),
      }));
      if (sourceItems.length) sourceName = "ForexFactory 備援";
    }

    if (!sourceItems.length) throw new Error("日曆來源暫時無回應，請稍後刷新或點右上角開啟 ForexFactory 原站");
    this.intelState.calSource = sourceName;

    const fmtTw = (ms) => {
      const parts = new Intl.DateTimeFormat("zh-TW", {
        timeZone: "Asia/Taipei",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date(ms));
      const g = (k) => parts.find((p) => p.type === k)?.value || "";
      const wd = g("weekday").replace("週", "");
      return `${g("month")}/${g("day")} (${wd}) ${g("hour")}:${g("minute")}`;
    };

    const fmtNy = (ms) => {
      const parts = new Intl.DateTimeFormat("zh-TW", {
        timeZone: "America/New_York",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).formatToParts(new Date(ms));
      const g = (k) => parts.find((p) => p.type === k)?.value || "";
      const wd = g("weekday").replace("週", "");
      return `${g("month")}/${g("day")} (${wd}) ${g("hour")}:${g("minute")}`;
    };

    return sourceItems
      .filter((e) => INTEL_CURRENCIES.has(e.country) && (e.impact === "High" || e.impact === "Medium"))
      .map((e) => {
        const tsMs = e.tsMs;
        const nyP = getNyParts(new Date(tsMs));
        const cls = classifyCalendarEvent(e.title, e.impact);
        const rawTitle = e.title || "";
        return {
          title: rawTitle,
          zhTitle: translateCalendarTitle(rawTitle),
          country: e.country || "",
          ccyBadge: INTEL_CCY_BADGE[e.country] || e.country || "",
          impact: e.impact || "",
          actual: e.actual || "-",
          forecast: e.forecast || "-",
          previous: e.previous || "-",
          tsMs,
          nyDateStr: nyP.dateStr,
          nyTimeText: fmtNy(tsMs),
          twTimeText: fmtTw(tsMs),
          ...cls,
        };
      })
      .sort((a, b) => a.tsMs - b.tsMs);
  }

  async fetchOneMarket(spec) {
    const hosts = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"];
    let result = null;
    let lastErr = null;
    for (const host of hosts) {
      try {
        const url = `https://${host}/v8/finance/chart/${encodeURIComponent(spec.ticker)}?interval=1h&range=10d`;
        const resp = await requestUrl({
          url,
          method: "GET",
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
        });
        const r = resp.json?.chart?.result?.[0];
        if (r) {
          result = r;
          break;
        }
        lastErr = new Error(`${spec.symbol} 無回傳資料`);
      } catch (e) {
        lastErr = e;
      }
    }
    if (!result) throw (lastErr instanceof Error ? lastErr : new Error(String(lastErr || `${spec.symbol} 無回傳資料`)));

    const meta = result.meta || {};
    const timestamps = result.timestamp || [];
    const quote = result.indicators?.quote?.[0] || {};
    const highs = quote.high || [];
    const lows = quote.low || [];
    const closes = quote.close || [];

    const dayBuckets = new Map();
    const asianBars = [];
    for (let i = 0; i < timestamps.length; i++) {
      const h = highs[i];
      const l = lows[i];
      const c = closes[i];
      if (h == null || l == null) continue;
      const tsSec = timestamps[i];
      const dKey = getForexTradingDayKey(tsSec);
      if (!dayBuckets.has(dKey)) dayBuckets.set(dKey, { high: h, low: l, close: c });
      else {
        const b = dayBuckets.get(dKey);
        if (h > b.high) b.high = h;
        if (l < b.low) b.low = l;
        if (c != null) b.close = c;
      }
      const ny = getNyParts(new Date(tsSec * 1000));
      if (ny.hour >= 19 && ny.hour < 23) {
        asianBars.push({ dKey, high: h, low: l });
      }
    }

    const sortedDays = Array.from(dayBuckets.keys()).sort();
    const todayKey = sortedDays[sortedDays.length - 1];
    const yestKey = sortedDays.length >= 2 ? sortedDays[sortedDays.length - 2] : null;
    const todayB = todayKey ? dayBuckets.get(todayKey) : null;
    const yestB = yestKey ? dayBuckets.get(yestKey) : null;

    // 亞盤高低位：取最新交易日的亞盤 19:00-23:00 NY
    const latestAsian = asianBars.filter((x) => x.dKey === todayKey);
    const fallbackAsian = latestAsian.length ? latestAsian : asianBars.slice(-4);
    const asianH = fallbackAsian.length ? Math.max(...fallbackAsian.map((x) => x.high)) : null;
    const asianL = fallbackAsian.length ? Math.min(...fallbackAsian.map((x) => x.low)) : null;

    // 上週高低位（取最近 5 個已完成交易日近似週區間，扣除今日）
    const prevWeekDays = sortedDays.slice(Math.max(0, sortedDays.length - 6), Math.max(0, sortedDays.length - 1));
    const pwh = prevWeekDays.length ? Math.max(...prevWeekDays.map((k) => dayBuckets.get(k).high)) : null;
    const pwl = prevWeekDays.length ? Math.min(...prevWeekDays.map((k) => dayBuckets.get(k).low)) : null;

    const price = Number(meta.regularMarketPrice ?? todayB?.close ?? 0);
    const prevClose = Number(yestB?.close ?? meta.chartPreviousClose ?? price);
    const chgPct = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;

    const pdh = yestB ? yestB.high : null;
    const pdl = yestB ? yestB.low : null;
    const touchedPDH = Boolean(todayB && pdh != null && todayB.high >= pdh);
    const touchedPDL = Boolean(todayB && pdl != null && todayB.low <= pdl);

    return {
      ...spec,
      price,
      chgPct,
      pdh,
      pdl,
      touchedPDH,
      touchedPDL,
      asianH,
      asianL,
      pwh,
      pwl,
    };
  }

  async fetchTvRealtimeQuotes() {
    const specs = this.intelState.showBtc ? [...INTEL_SYMBOL_MAP, INTEL_BTC_SPEC] : INTEL_SYMBOL_MAP;
    const tickers = specs.map((s) => s.tvTicker).filter(Boolean);
    const out = new Map();
    if (!tickers.length) return out;
    const resp = await requestUrl({
      url: "https://scanner.tradingview.com/global/scan",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbols: { tickers, query: { types: [] } },
        columns: ["name", "close", "change", "high", "low"],
      }),
    });
    const rows = resp.json?.data || [];
    for (const row of rows) {
      const d = row.d || [];
      if (d.length >= 5 && d[1] != null) {
        out.set(row.s, {
          price: Number(d[1]),
          chgPct: Number(d[2] ?? 0),
          high: d[3] != null ? Number(d[3]) : null,
          low: d[4] != null ? Number(d[4]) : null,
        });
      }
    }
    return out;
  }

  async tickIntelAutoSync() {
    if (this.activeTab !== "intel" || !this.intelState.autoSync || this.intelState.loading) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const meta = this.getNyClockMeta();
    if (meta.isWeekendClosed && !this.intelState.showBtc) return;
    if (!this.intelState.markets.length) return;

    try {
      const tvMap = await this.fetchTvRealtimeQuotes();
      if (!tvMap || !tvMap.size) return;
      this.intelState.lastLiveAt = Date.now();
      const targets = [...this.intelState.markets, ...(this.intelState.btcMarket ? [this.intelState.btcMarket] : [])];
      for (const m of targets) {
        const live = m.tvTicker ? tvMap.get(m.tvTicker) : null;
        if (!live) continue;
        m.price = live.price;
        m.chgPct = live.chgPct;
        m.isLiveOanda = true;
        if (!m.isFuturesStruct) {
          if (m.pdh != null && live.high != null && live.high >= m.pdh) m.touchedPDH = true;
          if (m.pdl != null && live.low != null && live.low <= m.pdl) m.touchedPDL = true;
        }
        // 局部無閃爍 DOM 更新
        const refs = this.intelDomRefs.get(m.symbol);
        if (refs) {
          const f = (v) => (v != null ? Number(v).toFixed(m.dec) : "-");
          if (refs.priceEl) refs.priceEl.textContent = f(m.price);
          if (refs.chgEl) {
            refs.chgEl.className = `tos-pill ${m.chgPct >= 0 ? "ok" : "warn"}`;
            refs.chgEl.textContent = `${m.chgPct >= 0 ? "+" : ""}${m.chgPct.toFixed(2)}%`;
          }
          if (refs.touchEl) {
            if (m.touchedPDH || m.touchedPDL) {
              const flags = [m.touchedPDH ? "破PDH" : "", m.touchedPDL ? "破PDL" : ""].filter(Boolean).join(" & ");
              refs.touchEl.className = "tos-pill warn";
              refs.touchEl.textContent = `🔴 今日已觸碰 (${flags})`;
            } else {
              refs.touchEl.className = "tos-pill ok";
              refs.touchEl.textContent = "🟢 尚未觸碰 PDH/L";
            }
          }
        }
      }
      if (this.intelSyncTimeEl && this.intelSyncTimeEl.isConnected) {
        const t = new Date(this.intelState.lastLiveAt).toLocaleTimeString("zh-TW", { hour12: false });
        this.intelSyncTimeEl.textContent = `最後更新：${t}`;
      }
    } catch (_e) {
      // 靜默忽略單次背景輪詢失敗，不打擾使用者
    }
  }

  async ensureIntelData(force = false) {
    if (this.intelState.loading) return;
    const now = Date.now();
    const needCal = force || !this.intelState.calendar.length || now - this.intelState.lastCalAt > 30 * 60 * 1000;
    const needMkt = force || !this.intelState.markets.length || now - this.intelState.lastMktAt > 5 * 60 * 1000;
    const needBtc = this.intelState.showBtc && (force || !this.intelState.btcMarket || now - this.intelState.lastMktAt > 5 * 60 * 1000);
    const needLive = force || !this.intelState.markets.length || (this.intelState.showBtc && !this.intelState.btcMarket) || now - this.intelState.lastLiveAt > 30 * 1000;
    if (!needCal && !needMkt && !needBtc && !needLive) return;

    this.intelState.loading = true;
    this.intelState.attempted = true;
    try {
      const tasks = [];
      let tvMap = null;
      let tvErr = "";
      let yahooOkList = null;
      let yahooErr = "";

      if (needCal) {
        tasks.push(
          this.fetchCalendarData()
            .then(async (cal) => {
              this.intelState.calendar = cal;
              this.intelState.lastCalAt = Date.now();
              this.intelState.calError = "";
              this.intelState.calNotice = "";
              if (this.plugin?.saveSettings) {
                await this.plugin.saveSettings({
                  ...this.plugin.settings,
                  calCacheAt: this.intelState.lastCalAt,
                  calCacheData: cal,
                });
              }
            })
            .catch((e) => {
              const msg = String(e?.message || e);
              if (this.intelState.calendar.length) {
                // 已有本地持久化快取時，遇到 429 不清空畫面，溫和提示即可
                this.intelState.calError = "";
                this.intelState.calNotice = msg.includes("429")
                  ? "⏳ ForexFactory 暫時限流 (429)，目前顯示本地快取日曆"
                  : `⏳ 日曆更新暫緩，目前顯示本地快取`;
              } else {
                this.intelState.calError = msg.includes("429")
                  ? "ForexFactory 請求過於頻繁 (429 限流)，請靜待數分鐘後再點刷新"
                  : msg;
              }
            })
        );
      }
      if (needLive) {
        tasks.push(
          this.fetchTvRealtimeQuotes()
            .then((m) => {
              tvMap = m;
              this.intelState.lastLiveAt = Date.now();
            })
            .catch((e) => {
              tvMap = null;
              tvErr = String(e?.message || e || "");
            })
        );
      }
      if (needMkt) {
        tasks.push(
          Promise.allSettled(INTEL_SYMBOL_MAP.map((s) => this.fetchOneMarket(s)))
            .then((resList) => {
              const okList = resList.filter((r) => r.status === "fulfilled").map((r) => r.value);
              if (okList.length) {
                yahooOkList = okList;
              } else {
                const firstFail = resList.find((r) => r.status === "rejected");
                yahooErr = firstFail && firstFail.status === "rejected"
                  ? String(firstFail.reason?.message || firstFail.reason || "")
                  : "無回傳資料";
              }
            })
        );
      }
      if (needBtc) {
        tasks.push(
          this.fetchOneMarket(INTEL_BTC_SPEC)
            .then((bm) => {
              this.intelState.btcMarket = bm;
            })
            .catch(() => { })
        );
      }
      await Promise.all(tasks);

      if (needMkt) {
        if (yahooOkList && yahooOkList.length) {
          this.intelState.markets = yahooOkList;
          this.intelState.lastMktAt = Date.now();
          this.intelState.mktError = "";
          this.intelState.mktNotice = "";
        } else if (tvMap && tvMap.size) {
          // Yahoo 節點暫時受阻時，優先以 TradingView 即時掃描資料保底呈現，避免手機端全空白
          this.intelState.markets = INTEL_SYMBOL_MAP.map((spec) => {
            const live = spec.tvTicker ? tvMap.get(spec.tvTicker) : null;
            return {
              ...spec,
              price: live ? live.price : 0,
              chgPct: live ? live.chgPct : 0,
              pdh: null,
              pdl: null,
              touchedPDH: false,
              touchedPDL: false,
              asianH: null,
              asianL: null,
              pwh: null,
              pwl: null,
              isLiveOanda: Boolean(live),
            };
          }).filter((x) => x.price > 0);
          if (this.intelState.markets.length) {
            this.intelState.lastMktAt = Date.now();
            this.intelState.mktError = "";
            this.intelState.mktNotice = "⏳ 結構位來源暫時無回應，目前顯示 TradingView 即時報價";
          }
        }
        if (!yahooOkList?.length && !(tvMap && tvMap.size && this.intelState.markets.length)) {
          const reason = [yahooErr ? `Yahoo: ${yahooErr}` : "", tvErr ? `TV: ${tvErr}` : ""].filter(Boolean).join("｜") || "報價來源暫時無回應";
          if (this.intelState.markets.length) {
            this.intelState.mktError = "";
            this.intelState.mktNotice = `⏳ 報價更新暫緩，目前顯示上次快取（${reason}）`;
          } else {
            this.intelState.mktError = reason;
          }
        }
        if (this.intelState.markets.length && this.plugin?.saveSettings) {
          await this.plugin.saveSettings({
            ...this.plugin.settings,
            mktCacheAt: this.intelState.lastMktAt,
            mktCacheData: this.intelState.markets,
          });
        }
      }

      // 將 0 延遲即時報價合併入 markets（含選配 BTC）
      if (tvMap && tvMap.size) {
        const targets = [...this.intelState.markets, ...(this.intelState.btcMarket ? [this.intelState.btcMarket] : [])];
        for (const m of targets) {
          const live = m.tvTicker ? tvMap.get(m.tvTicker) : null;
          if (live) {
            m.price = live.price;
            m.chgPct = live.chgPct;
            m.isLiveOanda = true;
            if (!m.isFuturesStruct) {
              if (m.pdh != null && live.high != null && live.high >= m.pdh) m.touchedPDH = true;
              if (m.pdl != null && live.low != null && live.low <= m.pdl) m.touchedPDL = true;
            }
          }
        }
      }
    } finally {
      this.intelState.loading = false;
    }
  }

  renderIntelBanner(wrap) {
    const host = wrap.createDiv({ cls: "tos-intel-banner-host" });
    const paint = () => {
      host.empty();
      const meta = this.getNyClockMeta();
      const todayNy = meta.ny.dateStr;
      const nowMs = Date.now();
      const todayHighs = this.intelState.calendar.filter(
        (e) => e.nyDateStr === todayNy && isCoreCalendarEvent(e)
      );
      const todaySecondaryCount = this.intelState.calendar.filter(
        (e) => e.nyDateStr === todayNy && e.impact === "High" && !isCoreCalendarEvent(e)
      ).length;
      const hasPendingHigh = todayHighs.some((e) => e.tsMs > nowMs - 15 * 60 * 1000);
      const bannerTone = !this.intelState.calendar.length && this.intelState.loading
        ? ""
        : todayHighs.length
          ? (hasPendingHigh ? "is-ban" : "")
          : this.intelState.calError
            ? "is-warn"
            : "is-ok";

      const banner = host.createDiv({
        cls: `tos-intel-banner ${bannerTone}`.trim(),
      });
      const left = banner.createDiv({ cls: "tos-intel-banner-left" });
      if (!this.intelState.calendar.length && this.intelState.loading) {
        left.createSpan({ text: "📡 正在同步今日紅標避雷日曆..." });
      } else if (todayHighs.length) {
        const nextEv = todayHighs.find((e) => e.tsMs > nowMs - 15 * 60 * 1000) || todayHighs[0];
        const cd = formatCountdown(nextEv.tsMs, nowMs);
        const labelTitle = nextEv.zhTitle && nextEv.zhTitle !== nextEv.title ? `${nextEv.zhTitle} (${nextEv.title})` : nextEv.title;
        left.createSpan({
          text: `${nextEv.tag}｜今日 ${todayHighs.length} 筆紅標：${nextEv.ccyBadge || nextEv.country} ${labelTitle}（台北 ${nextEv.twTimeText.slice(6)} · ${cd.text}）`,
        });
      } else if (this.intelState.calError) {
        left.createSpan({ text: `⚠️ 紅標日曆離線（${this.intelState.calError}）` });
      } else {
        const extraNote = todaySecondaryCount > 0 ? `（已略過 ${todaySecondaryCount} 筆次級紅標）` : "";
        left.createSpan({ text: `🟢 今日無 USD/EUR/GBP/JPY 核心紅標數據｜環境乾淨可依 0721 執行${extraNote}` });
      }

      if (meta.weekdayTips.length) {
        left.createSpan({ cls: "tos-intel-banner-tip", text: meta.weekdayTips[0] });
      }
    };

    paint();
    if (!this.intelState.calendar.length && !this.intelState.loading) {
      this.ensureIntelData(false).then(() => {
        if (this.activeTab === "ops" && host.isConnected) paint();
      });
    }
  }

  buildIntelBriefingText(stats = null) {
    const meta = this.getNyClockMeta();
    const todayNy = meta.ny.dateStr;
    const todayHighs = this.intelState.calendar.filter((e) => e.nyDateStr === todayNy && isCoreCalendarEvent(e));
    const openTrades = Array.isArray(stats?.openTrades) ? stats.openTrades : [];
    const breakerLine = stats?.breakerText || "未載入（請於工作台確認 1016 狀態）";
    const openLine = openTrades.length
      ? openTrades.map((t) => `${t.symbol} ${t.direction} (${t.setup})`).join("、")
      : "空手無持倉";
    const lines = [
      `# 📡 Trading OS 每日盤前簡報 (${todayNy} NY / ${meta.isDST ? "夏令 EDT" : "冬令 EST"})`,
      `- 時段狀態：${meta.activeKz}`,
      ...(meta.weekdayTips.map((t) => `- ${t}`)),
      "",
      "## 🛡️ 1016 風控與熔斷狀態",
      `- 熔斷狀態：${breakerLine}`,
      `- 本週累計：${stats && typeof stats.weekR === "number" ? `${stats.weekR >= 0 ? "+" : ""}${stats.weekR.toFixed(1)}R` : "-"}`,
      `- 當前持倉：${openLine}`,
      "",
      "## 🔴 今日紅標數據避雷",
      ...(todayHighs.length
        ? todayHighs.map((e) => `- [${e.country}] ${e.zhTitle || e.title} (${e.title})｜台北 ${e.twTimeText}｜${e.tag}（${e.rule}）`)
        : ["- 🟢 今日無核心紅標數據"]),
      "",
      "## 📊 6 大品種結構參考位（PDH/PDL & 亞盤高低）",
      ...this.intelState.markets.map((m) => {
        const f = (v) => (v != null ? Number(v).toFixed(m.dec) : "-");
        const touch = m.touchedPDH || m.touchedPDL ? "⚠️已觸碰PDH/L" : "🟢未觸碰";
        return `- ${m.badge || ""} **${m.symbol}**: 現價 ${f(m.price)} (${m.chgPct >= 0 ? "+" : ""}${m.chgPct.toFixed(2)}%) | PDH ${f(m.pdh)} / PDL ${f(m.pdl)} [${touch}] | 亞盤 ${f(m.asianH)} / ${f(m.asianL)}`;
      }),
    ];
    return lines.join("\n");
  }

  saveBriefingSnapshot(stats = null) {
    if (!this.intelState.calendar.length && !this.intelState.markets.length) return;
    const text = this.buildIntelBriefingText(stats);
    if (this._lastBriefingSnapshot === text) return;
    this._lastBriefingSnapshot = text;
    try {
      this.app.vault.adapter.write("System/latest_briefing.md", text).catch(() => { });
    } catch (_) { }
  }

  copyIntelBriefing(stats = null) {
    const text = this.buildIntelBriefingText(stats);
    this.saveBriefingSnapshot(stats);
    navigator.clipboard.writeText(text);
    new Notice("📋 已複製今日盤前簡報（含 1016 熔斷狀態）到剪貼簿！");
  }

  async renderIntelTab(wrap, stats) {
    // 若尚未載入資料，先非同步抓完再重繪；若已載入但即時報價逾 30 秒則背景無感刷新
    const liveStale = Date.now() - (this.intelState.lastLiveAt || 0) > 30 * 1000;
    if (!this.intelState.calendar.length && !this.intelState.markets.length && !this.intelState.loading && !this.intelState.attempted) {
      const loadingBox = wrap.createDiv({ cls: "tos-card" });
      loadingBox.createDiv({ text: "⏳ 正在同步財經避雷日曆與即時報價..." });
      await this.ensureIntelData(false);
      if (this.activeTab === "intel") {
        this.render(false);
      }
      return;
    } else if (liveStale && !this.intelState.loading && !this.intelState.mktError) {
      this.ensureIntelData(false).then(() => {
        if (this.activeTab === "intel" && wrap.isConnected) this.render(false);
      });
    }

    const meta = this.getNyClockMeta();
    this.saveBriefingSnapshot(stats);
    const board = this.makeBoardHost(wrap, "intel");
    const scratch = document.createElement("div");

    // 左欄：作戰控制與週期規則（標準標題列＋結構化高對比提醒條列）
    const ctrl = scratch.createDiv({ cls: "tos-card tos-intel-ctrl" });
    const ctrlTitle = ctrl.createDiv({ cls: "tos-card-title" });
    ctrlTitle.createSpan({ text: uiTitle("card_intel_ctrl", "📡 Allen 每日即時作戰資訊") });
    const lastUpdateMs = Math.max(this.intelState.lastLiveAt || 0, this.intelState.lastMktAt || 0);
    const syncText = lastUpdateMs
      ? `同步 ${new Date(lastUpdateMs).toLocaleTimeString("zh-TW", { hour12: false })}`
      : "尚未同步";
    const ctrlRight = ctrlTitle.createDiv({ cls: "tos-row" });
    this.intelSyncTimeEl = ctrlRight.createSpan({ cls: "tos-badge neutral", text: syncText });
    const btnCopy = ctrlRight.createEl("button", { cls: "tos-ghost-btn tos-sec-act-btn", text: "📋 複製盤前簡報" });
    btnCopy.onclick = () => this.copyIntelBriefing(stats);

    const tipsList = ctrl.createDiv({ cls: "tos-intel-tip-list" });
    for (const t of meta.weekdayTips) {
      tipsList.createDiv({ cls: "tos-intel-tip-item", text: t });
    }

    // 右欄：雙時區與 Killzone 戰術計時器（紐約／台北雙色分層 ＋ 活躍 LIVE 徽章）
    const tzCard = scratch.createDiv({ cls: "tos-card" });
    const tzHead = tzCard.createDiv({ cls: "tos-card-title" });
    const tzTitleLeft = tzHead.createDiv({ cls: "tos-row" });
    tzTitleLeft.createSpan({ text: uiTitle("card_intel_tz", "🕒 紐約基準時區、Killzones") });
    tzHead.createSpan({ cls: "tos-badge neutral tos-tz-badge", text: `🕒 ${getDayCutoffBadgeText()}` });
    const tzGrid = tzCard.createDiv({ cls: "tos-intel-tz-grid" });

    const parseHHMM = (s) => {
      const m = String(s || "").trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return null;
      const h = Number(m[1]);
      const mm = Number(m[2]);
      if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
      return h * 60 + mm;
    };
    const fmtHHMM = (mins) => {
      const n = ((mins % 1440) + 1440) % 1440;
      return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
    };
    const kzList = ACTIVE_KILLZONES.length ? ACTIVE_KILLZONES : DEFAULT_KILLZONES;
    const dstOffsetMins = meta.isDST ? 12 * 60 : 13 * 60;
    for (const kz of kzList) {
      const sMin = parseHHMM(kz.nyStart);
      const eMin = parseHHMM(kz.nyEnd);
      const nyText = sMin !== null && eMin !== null
        ? `${fmtHHMM(sMin)}–${fmtHHMM(eMin)} NY`
        : `${kz.nyStart || "--"}–${kz.nyEnd || "--"} NY`;
      const twText = sMin !== null && eMin !== null
        ? `台北 ${fmtHHMM(sMin + dstOffsetMins)}–${fmtHHMM(eMin + dstOffsetMins)}`
        : "台北 --";
      const inRange = sMin !== null && eMin !== null
        ? (sMin <= eMin ? (meta.mins >= sMin && meta.mins < eMin) : (meta.mins >= sMin || meta.mins < eMin))
        : false;
      const isLive = !meta.isWeekendClosed && inRange;
      const box = tzGrid.createDiv({ cls: `tos-kz-box ${isLive ? "is-active" : ""}` });
      const nameWrap = box.createDiv({ cls: "tos-kz-left" });
      nameWrap.createSpan({ cls: "tos-kz-name", text: kz.name || "🕒 Killzone" });
      if (isLive) nameWrap.createSpan({ cls: "tos-kz-live", text: "LIVE" });
      const timeWrap = box.createDiv({ cls: "tos-kz-times" });
      timeWrap.createSpan({ cls: "tos-kz-ny", text: nyText });
      timeWrap.createSpan({ cls: "tos-kz-tw", text: twText });
    }

    // 卡片 2：紅標數據避雷日曆
    const calCard = scratch.createDiv({ cls: "tos-card" });
    const calHead = calCard.createDiv({ cls: "tos-cal-head" });
    calHead.createDiv({ cls: "tos-card-title", text: uiTitle("card_intel_cal", "📅 本週核心數據避雷日曆（USD / EUR / GBP / JPY）") });
    const calCtrl = calHead.createDiv({ cls: "tos-row" });
    if (this.intelState.calSource) {
      calCtrl.createSpan({ cls: "tos-badge neutral", text: `來源：${this.intelState.calSource}` });
    }
    const ffLink = calCtrl.createEl("a", {
      cls: "tos-ghost-btn tos-ext-link-btn",
      text: "🌐 ForexFactory ↗",
      href: "https://www.forexfactory.com/calendar",
    });
    ffLink.target = "_blank";
    ffLink.rel = "noopener noreferrer";
    const nowMs = Date.now();
    const secondaryHighCount = this.intelState.calendar.filter(
      (e) => e.impact === "High" && !isCoreCalendarEvent(e) && (this.intelState.showPast || e.tsMs > nowMs - 15 * 60 * 1000)
    ).length;
    if (secondaryHighCount > 0 || this.intelState.showSecondaryHigh) {
      const btnSec = calCtrl.createEl("button", {
        cls: `tos-ghost-btn tos-toggle-btn ${this.intelState.showSecondaryHigh ? "is-on" : ""}`,
        text: this.intelState.showSecondaryHigh ? `✓ 🔍 次級紅標已顯示 (${secondaryHighCount})` : `🔍 顯示次級紅標 (${secondaryHighCount})`,
      });
      btnSec.onclick = () => {
        this.intelState.showSecondaryHigh = !this.intelState.showSecondaryHigh;
        this.render();
      };
    }
    const btnToggleMed = calCtrl.createEl("button", {
      cls: `tos-ghost-btn tos-toggle-btn ${this.intelState.showMedium ? "is-on is-med" : ""}`,
      text: this.intelState.showMedium ? "✓ 🟠 橘標已顯示" : "🟠 顯示橘標",
    });
    btnToggleMed.onclick = () => {
      this.intelState.showMedium = !this.intelState.showMedium;
      this.render();
    };

    if (this.intelState.calError) {
      calCard.createDiv({ cls: "tos-alert-box warn", text: `⚠️ 日曆載入失敗：${this.intelState.calError}` });
    } else {
      if (this.intelState.calNotice) {
        calCard.createDiv({ cls: "tos-muted", text: this.intelState.calNotice });
      }
      const baseList = this.intelState.calendar.filter((e) => {
        if (e.impact === "High") {
          return this.intelState.showSecondaryHigh ? true : isCoreCalendarEvent(e);
        }
        return this.intelState.showMedium;
      });
      const pastCount = baseList.filter((e) => e.tsMs <= nowMs - 15 * 60 * 1000).length;
      const list = this.intelState.showPast
        ? baseList
        : baseList.filter((e) => e.tsMs > nowMs - 15 * 60 * 1000);

      if (pastCount > 0) {
        const btnPast = calCtrl.createEl("button", {
          cls: `tos-ghost-btn tos-toggle-btn ${this.intelState.showPast ? "is-on" : ""}`,
          text: this.intelState.showPast ? `✓ 👁️ 已公布已顯示 (${pastCount})` : `👁️ 顯示已公布 (${pastCount})`,
        });
        btnPast.onclick = () => {
          this.intelState.showPast = !this.intelState.showPast;
          this.render();
        };
      }

      if (!list.length) {
        calCard.createDiv({ cls: "tos-alert-box ok", text: "🟢 本週後續無未公布之核心紅標數據（可點右上角查看已公布紀錄）" });
      } else {
        const tblWrap = calCard.createDiv({ cls: "tos-table-wrap" });
        const tbl = tblWrap.createEl("table", { cls: "tos-table tos-table-wide tos-cal-tbl" });
        const hr = tbl.createEl("thead").createEl("tr");
        for (const h of ["時間與倒數", "幣別", "事件內容（中英對照）", "Allen 處置規則"]) {
          hr.createEl("th", { text: h });
        }
        const tb = tbl.createEl("tbody");
        // 同時間＋同幣別自動合併為同一列
        const rankMap = { ban: 4, warn: 3, high: 2, med: 1 };
        const grouped = [];
        const groupMap = new Map();
        for (const ev of list) {
          const gKey = `${ev.tsMs}_${ev.country}`;
          if (!groupMap.has(gKey)) {
            const g = {
              tsMs: ev.tsMs,
              nyDateStr: ev.nyDateStr,
              twTimeText: ev.twTimeText,
              nyTimeText: ev.nyTimeText,
              country: ev.country,
              ccyBadge: ev.ccyBadge,
              level: ev.level,
              tag: ev.tag,
              rule: ev.rule,
              items: [ev],
            };
            groupMap.set(gKey, g);
            grouped.push(g);
          } else {
            const g = groupMap.get(gKey);
            g.items.push(ev);
            if ((rankMap[ev.level] || 0) > (rankMap[g.level] || 0)) {
              g.level = ev.level;
              g.tag = ev.tag;
              g.rule = ev.rule;
            }
          }
        }

        for (const grp of grouped) {
          const cd = formatCountdown(grp.tsMs, nowMs);
          const isToday = grp.nyDateStr === meta.ny.dateStr;
          const tr = tb.createEl("tr", { cls: isToday ? "tos-cal-today" : cd.state === "past" ? "tos-cal-past" : "" });

          // 1. 時間與倒數（台北/紐約垂直對齊 ＋ 獨立倒數膠囊）
          const tdTime = tr.createEl("td", { cls: "tos-cal-time-cell" });
          tdTime.createDiv({ cls: "tos-cal-tw-time", text: `台北 ${grp.twTimeText}` });
          tdTime.createDiv({ cls: "tos-cal-ny-time", text: `紐約 ${grp.nyTimeText}` });
          const cdWrap = tdTime.createDiv({ cls: "tos-cal-cd-wrap" });
          cdWrap.createSpan({
            cls: `tos-pill ${cd.state === "imminent" || cd.state === "live" ? "warn" : cd.state === "soon" ? "caution" : ""}`,
            text: cd.text,
          });

          // 2. 幣別
          const tdCcy = tr.createEl("td");
          const ccyBadge = tdCcy.createSpan({ cls: "tos-ccy-badge" });
          appendDualFlagBadge(ccyBadge, grp.country, null);
          ccyBadge.createSpan({ text: grp.country });

          // 3. 事件內容（中英兼容，同時間多筆條列；數值細節收進懸停提示）
          const tdEv = tr.createEl("td", { cls: "tos-cal-ev-cell" });
          for (let idx = 0; idx < grp.items.length; idx++) {
            const ev = grp.items[idx];
            const itemBox = tdEv.createDiv({ cls: idx > 0 ? "tos-cal-ev-sub" : "" });
            const valParts = [];
            if (ev.actual && ev.actual !== "-") valParts.push(`公布 ${ev.actual}`);
            if (ev.forecast && ev.forecast !== "-") valParts.push(`預測 ${ev.forecast}`);
            if (ev.previous && ev.previous !== "-") valParts.push(`前值 ${ev.previous}`);
            if (valParts.length) {
              itemBox.title = valParts.join(" ｜ ");
            }
            const hasZh = ev.zhTitle && ev.zhTitle !== ev.title;
            itemBox.createDiv({ cls: "tos-cal-ev-zh", text: hasZh ? ev.zhTitle : ev.title });
            if (hasZh) {
              itemBox.createDiv({ cls: "tos-cal-ev-en", text: ev.title });
            }
          }

          // 4. Allen 處置規則（取該時段最高警戒等級）
          const tdRule = tr.createEl("td", { cls: "tos-cal-rule-cell" });
          tdRule.createSpan({ cls: `tos-pill ${grp.level === "ban" ? "warn" : grp.level === "warn" ? "caution" : ""}`, text: grp.tag });
          tdRule.createDiv({ cls: "tos-cal-rule-desc", text: grp.rule });
        }
      }
    }

    // 卡片 3：6 大品種即時報價＆結構關鍵位
    const mktCard = scratch.createDiv({ cls: "tos-card" });
    const mktHead = mktCard.createDiv({ cls: "tos-cal-head" });
    mktHead.createDiv({ cls: "tos-card-title", text: uiTitle("card_intel_mkt", "📊 6 大品種結構位掃描（0721 昨日高低位 ＋ 亞盤高低位 ＋ 週高低位）") });
    const mktCtrl = mktHead.createDiv({ cls: "tos-row" });
    const btnAuto = mktCtrl.createEl("button", {
      cls: `tos-ghost-btn tos-toggle-btn ${this.intelState.autoSync ? "is-on" : ""}`,
      text: this.intelState.autoSync ? "✓ 🟢 自動同步 (60s)" : "⏸️ 自動同步已暫停",
    });
    btnAuto.onclick = async () => {
      this.intelState.autoSync = !this.intelState.autoSync;
      this.render();
      if (this.intelState.autoSync) {
        await this.tickIntelAutoSync();
      }
    };
    const btnToggleBtc = mktCtrl.createEl("button", {
      cls: `tos-ghost-btn tos-toggle-btn ${this.intelState.showBtc ? "is-on is-btc" : ""}`,
      text: this.intelState.showBtc ? "✓ ₿ BTC 已顯示" : "₿ 顯示 BTC",
    });
    btnToggleBtc.onclick = async () => {
      this.intelState.showBtc = !this.intelState.showBtc;
      if (this.intelState.showBtc && !this.intelState.btcMarket) {
        await this.ensureIntelData(false);
      }
      this.render();
    };
    if (this.intelState.mktError) {
      mktCard.createDiv({ cls: "tos-alert-box warn", text: `⚠️ 報價載入失敗：${this.intelState.mktError}` });
    } else if (this.intelState.markets.length) {
      if (this.intelState.mktNotice) {
        mktCard.createDiv({ cls: "tos-alert-box", text: this.intelState.mktNotice });
      }
      const mWrap = mktCard.createDiv({ cls: "tos-table-wrap" });
      const mtbl = mWrap.createEl("table", { cls: "tos-table tos-table-wide tos-intel-tbl" });
      const mhr = mtbl.createEl("thead").createEl("tr");
      for (const h of ["品種", "現價", "日漲跌", "昨日高低 (PDH / PDL)", "0721 觸碰檢查", "亞盤高低 (19-23 NY)", "上週高低 (PWH / PWL)"]) {
        mhr.createEl("th", { text: h });
      }
      const mtb = mtbl.createEl("tbody");
      this.intelDomRefs.clear();
      const displayMarkets =
        this.intelState.showBtc && this.intelState.btcMarket
          ? [...this.intelState.markets, this.intelState.btcMarket]
          : this.intelState.markets;
      for (const m of displayMarkets) {
        const f = (v) => (v != null ? Number(v).toFixed(m.dec) : "-");
        const tr = mtb.createEl("tr");
        const tdSym = tr.createEl("td");
        const symRow = tdSym.createDiv({ cls: "tos-sym-badge-row" });
        appendDualFlagBadge(symRow, m.flags[0], m.flags[1]);
        symRow.createEl("strong", { text: m.symbol });
        tdSym.createDiv({ cls: "tos-muted", text: m.label });
        const tdPrice = tr.createEl("td");
        const priceEl = tdPrice.createDiv({ cls: "tos-price-main", text: f(m.price) });
        tdPrice.createSpan({
          cls: `tos-live-tag ${m.isLiveOanda ? "is-live" : "is-delay"}`,
          text: m.isLiveOanda ? (m.isOptionalBtc ? "⚡ 即時" : "⚡ OANDA 即時") : "⏱️ 延遲 10m",
        });
        const tdChg = tr.createEl("td");
        const chgEl = tdChg.createSpan({
          cls: `tos-pill ${m.chgPct >= 0 ? "ok" : "warn"}`,
          text: `${m.chgPct >= 0 ? "+" : ""}${m.chgPct.toFixed(2)}%`,
        });
        tr.createEl("td", { text: `${f(m.pdh)} / ${f(m.pdl)}` });
        const tdTouch = tr.createEl("td");
        let touchEl;
        if (m.touchedPDH || m.touchedPDL) {
          const flags = [m.touchedPDH ? "破PDH" : "", m.touchedPDL ? "破PDL" : ""].filter(Boolean).join(" & ");
          touchEl = tdTouch.createSpan({ cls: "tos-pill warn", text: `🔴 今日已觸碰 (${flags})` });
        } else {
          touchEl = tdTouch.createSpan({ cls: "tos-pill ok", text: "🟢 尚未觸碰 PDH/L" });
        }
        this.intelDomRefs.set(m.symbol, { priceEl, chgEl, touchEl });
        tr.createEl("td", { text: `${f(m.asianH)} / ${f(m.asianL)}` });
        tr.createEl("td", { text: `${f(m.pwh)} / ${f(m.pwl)}` });
      }
    }

    board.mountCard("intel_ctrl", ctrl);
    board.mountCard("intel_tz", tzCard);
    board.mountCard("intel_cal", calCard);
    board.mountCard("intel_mkt", mktCard);
    board.finalize();
  }

  async renderOpsTab(wrap, stats) {
    const curStrat = ACTIVE_STRATEGIES.find((x) => x.id === this.activeStrategyId) || ACTIVE_STRATEGIES[0];
    this.renderIntelBanner(wrap);
    const board = this.makeBoardHost(wrap, "ops");
    const scratch = document.createElement("div");

    if (!this.strategyChecks[curStrat.id]) this.strategyChecks[curStrat.id] = {};
    const stratChecks = Array.isArray(curStrat.checks) ? curStrat.checks : [];
    const stripRich = (s) =>
      String(s || "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\{(?:red|green|amber|white):([^}]+)\}/g, "$1");

    // 區塊 1：盤中開倉閘門（通用紀律 3 題 ＋ 當前策略專屬題，零重複）
    const checkCard = scratch.createDiv({ cls: "tos-card tos-ops-check" });
    const chkHdr = checkCard.createDiv({ cls: "tos-card-hdr" });
    const totalGate = ACTIVE_CONSTITUTION.length + stratChecks.length;
    chkHdr.createDiv({ cls: "tos-card-title", text: `${uiTitle("card_gate", "🚦 盤中開倉閘門")}（${totalGate} 題）` });
    const chkHdrBtns = chkHdr.createDiv({ cls: "tos-row" });
    const lawSelectAll = chkHdrBtns.createEl("button", { cls: "tos-ext-btn tos-card-hdr-btn", text: "✓ 全選" });
    lawSelectAll.onclick = () => {
      for (const item of ACTIVE_CONSTITUTION) this.lawChecks[item.key] = true;
      if (!this.strategyChecks[curStrat.id]) this.strategyChecks[curStrat.id] = {};
      stratChecks.forEach((chk, idx) => {
        const ckKey = chk.key || `s_${idx}`;
        this.strategyChecks[curStrat.id][ckKey] = true;
      });
      this.render(false);
    };
    const lawReset = chkHdrBtns.createEl("button", { cls: "tos-ext-btn tos-card-hdr-btn", text: "↺ 重置" });
    lawReset.onclick = () => {
      for (const item of ACTIVE_CONSTITUTION) this.lawChecks[item.key] = false;
      this.strategyChecks[curStrat.id] = {};
      this.render(false);
    };

    // 全域策略切換條（與 📐 策略聖經 雙向同步）
    const stratSwitch = checkCard.createDiv({ cls: "tos-ops-strat-switch" });
    const shortLabels = { reversion: "🌊 動能回流", squeeze: "⚡ 動能壓縮", v7: "💧 v7.0 流動性" };
    for (const st of ACTIVE_STRATEGIES) {
      const pill = stratSwitch.createEl("button", {
        cls: `tos-ops-strat-pill${st.id === curStrat.id ? " active" : ""}`,
        text: shortLabels[st.id] || st.title,
      });
      pill.onclick = () => {
        this.activeStrategyId = st.id;
        this.render(false);
      };
    }

    const checkBanner = checkCard.createDiv({ cls: "tos-alert-box warn" });

    // 小組 A：跨策略通用紀律
    checkCard.createDiv({ cls: "tos-gate-subhdr", text: `通用紀律（${ACTIVE_CONSTITUTION.length} 題）` });
    const lawList = checkCard.createDiv({ cls: "tos-gate-list" });
    for (const item of ACTIVE_CONSTITUTION) {
      const checked = Boolean(this.lawChecks[item.key]);
      const lbl = lawList.createEl("label", { cls: `tos-check${checked ? " is-checked" : ""}` });
      lbl.setAttribute("title", item.desc || "");
      const cb = lbl.createEl("input", { type: "checkbox" });
      cb.checked = checked;
      cb.onchange = () => {
        this.lawChecks[item.key] = cb.checked;
        lbl.classList.toggle("is-checked", cb.checked);
        updatePermit();
      };
      lbl.createSpan({ text: item.title });
    }

    // 小組 B：當前策略專屬題（直接讀取自 📐 策略聖經 原課設定）
    const stratSubHdr = checkCard.createDiv({ cls: "tos-gate-subhdr tos-gate-subhdr-row" });
    stratSubHdr.createSpan({ text: `${shortLabels[curStrat.id] || curStrat.title} 專屬（${stratChecks.length} 題）` });

    const stratList = checkCard.createDiv({ cls: "tos-gate-list" });
    stratChecks.forEach((chk, idx) => {
      const ckKey = chk.key || `s_${idx}`;
      const checked = Boolean(this.strategyChecks[curStrat.id][ckKey]);
      const lbl = stratList.createEl("label", { cls: `tos-check${checked ? " is-checked" : ""}` });
      lbl.setAttribute("title", stripRich(chk.txt));
      const cb = lbl.createEl("input", { type: "checkbox" });
      cb.checked = checked;
      cb.onchange = () => {
        this.strategyChecks[curStrat.id][ckKey] = cb.checked;
        lbl.classList.toggle("is-checked", cb.checked);
        updatePermit();
      };
      if (chk.tag) lbl.createSpan({ cls: `tos-dot-tag${chk.cls ? " " + chk.cls : ""}`, text: chk.tag });
      lbl.createSpan({ text: chk.title || stripRich(chk.txt) });
    });

    // 區塊 2：獨立手數試算卡（六大商品 3×2 徽章盤 ＋ 易讀性儀表板 ＋ 方案 A 准許徽章）
    const sizerCard = scratch.createDiv({ cls: "tos-card tos-ops-sizer" });
    const sizerHdr = sizerCard.createDiv({ cls: "tos-card-hdr" });
    sizerHdr.createDiv({ cls: "tos-card-title", text: uiTitle("card_sizer", "🧮 手數試算") });
    const permitPill = sizerHdr.createSpan({ cls: "tos-permit-pill locked", text: "" });

    // 上艙：參數設定艙（目前商品下拉＋自訂輸入 ＋ 2×2 單位內嵌輸入格）
    const inputBay = sizerCard.createDiv({ cls: "tos-sizer-bay" });
    let unitHintEl = null;
    let pipValInp = null;
    let riskPctInp = null;
    let symPresetSel = null;
    const riskQuickBtns = [];

    const curSymUpper = () => String(this.calcState.symbol || "XAUUSD").trim().toUpperCase();
    const inferSymbolPipSpec = (sym) => {
      const s = String(sym || "").trim().toUpperCase();
      if (!s) return null;
      const preset = ACTIVE_SIZER_SYMBOLS.find((x) => x.symbol === s);
      if (preset) return { pipVal: Number(preset.pipVal) || 10, unitHint: preset.unitHint || "" };
      if (/^(USOIL|UKOIL|WTI|BRENT|XTIUSD|XBRUSD)$/.test(s)) return { pipVal: 10, unitHint: "參考 0.01$=1pip" };
      if (/^(US30|US100|US500|NAS100|SPX500|NDX|SPX|JP225|NI225|HK50|DE40|GER40|UK100|DJ30)$/.test(s)) {
        return { pipVal: 1, unitHint: "參考 1點=$1" };
      }
      if (/^(BTCUSD|ETHUSD|SOLUSD|BTCUSDT|ETHUSDT)$/.test(s)) return { pipVal: 1, unitHint: "參考 $1=1點" };
      if (/^(XAUUSD|XAGUSD|GOLD|SILVER)$/.test(s)) return { pipVal: 10, unitHint: "參考 0.1$=1pip" };
      if (/^[A-Z]{3}JPY$/.test(s)) return { pipVal: 6.5, unitHint: "參考 0.01=1pip" };
      if (/^[A-Z]{3}USD$/.test(s)) return { pipVal: 10, unitHint: "參考 0.0001=1pip" };
      if (/^USDCAD$/.test(s)) return { pipVal: 7.3, unitHint: "參考，依匯率微調" };
      if (/^USDCHF$/.test(s)) return { pipVal: 11, unitHint: "參考，依匯率微調" };
      if (/^[A-Z]{3}GBP$/.test(s)) return { pipVal: 12.7, unitHint: "參考，依匯率微調" };
      if (/^[A-Z]{3}(CAD|AUD|NZD|CHF|EUR)$/.test(s)) return { pipVal: 7, unitHint: "交叉盤參考，請核對券商" };
      return null;
    };

    const syncSymHighlight = () => {
      const curS = curSymUpper();
      const spec = inferSymbolPipSpec(curS);
      if (unitHintEl) unitHintEl.textContent = spec?.unitHint ? `(${spec.unitHint})` : "(請核對點值)";
    };

    // 目前商品列：單一輸入框（可點擊展開下拉選取，亦可直接打字輸入自訂代號）
    const customSymRow = inputBay.createDiv({ cls: "tos-sizer-custom-sym" });
    customSymRow.createSpan({ cls: "tos-sizer-custom-lbl", text: "目前商品" });
    const comboWrap = customSymRow.createDiv({ cls: "tos-combo-wrap" });
    const symInp = comboWrap.createEl("input", { type: "text", cls: "tos-combo-input" });
    symInp.value = curSymUpper();
    symInp.placeholder = "選取預設或輸入商品代號（如 USOIL）";
    const comboCaret = comboWrap.createEl("button", { cls: "tos-combo-caret", text: "▾", title: "展開預設商品清單" });
    comboCaret.type = "button";
    const comboMenu = comboWrap.createDiv({ cls: "tos-combo-menu" });

    const closeComboMenu = () => comboMenu.classList.remove("is-open");
    const renderComboMenu = (showAll = false) => {
      comboMenu.empty();
      const q = showAll ? "" : symInp.value.trim().toUpperCase();
      const curS = curSymUpper();
      const items = ACTIVE_SIZER_SYMBOLS.filter(
        (sp) => !q || sp.symbol.includes(q) || String(sp.label || "").toUpperCase().includes(q)
      );
      const list = items.length ? items : ACTIVE_SIZER_SYMBOLS;
      for (const sp of list) {
        const optBtn = comboMenu.createEl("button", {
          cls: `tos-combo-opt${sp.symbol === curS ? " is-active" : ""}`,
        });
        optBtn.type = "button";
        optBtn.createSpan({ cls: "tos-combo-code", text: sp.symbol });
        if (sp.label) optBtn.createSpan({ cls: "tos-combo-lbl", text: sp.label });
        optBtn.onmousedown = (ev) => {
          ev.preventDefault();
          this.calcState.symbol = sp.symbol;
          symInp.value = sp.symbol;
          if (Number(sp.pipVal) > 0) {
            this.calcState.pipVal = Number(sp.pipVal);
            if (pipValInp) pipValInp.value = String(this.calcState.pipVal);
          }
          syncSymHighlight();
          updatePermit();
          this.scheduleSaveCalc();
          closeComboMenu();
        };
      }
      comboMenu.classList.add("is-open");
    };

    symInp.onfocus = () => renderComboMenu(true);
    symInp.onclick = () => renderComboMenu(true);
    comboCaret.onmousedown = (ev) => {
      ev.preventDefault();
      if (comboMenu.classList.contains("is-open")) {
        closeComboMenu();
      } else {
        symInp.focus();
        renderComboMenu(true);
      }
    };
    symInp.onblur = () => setTimeout(closeComboMenu, 140);
    symInp.onkeydown = (ev) => {
      if (ev.key === "Escape") closeComboMenu();
    };
    symInp.oninput = () => {
      const nextSym = symInp.value.trim().toUpperCase();
      this.calcState.symbol = nextSym || "XAUUSD";
      const spec = inferSymbolPipSpec(nextSym);
      if (spec && Number(spec.pipVal) > 0) {
        this.calcState.pipVal = Number(spec.pipVal);
        if (pipValInp) pipValInp.value = String(this.calcState.pipVal);
      }
      syncSymHighlight();
      updatePermit();
      this.scheduleSaveCalc();
      renderComboMenu(false);
    };

    // 精簡四輸入欄（固定字在左、輸入框在右；風險支援下拉 0.5% / 1% / 2% 與自訂輸入）
    const formGrid = inputBay.createDiv({ cls: "tos-form-grid tos-sizer-form" });
    const addNumField = (label, key, unitLabel, presets) => {
      const fd = formGrid.createDiv({ cls: "tos-field tos-sizer-field" });
      const row = fd.createDiv({ cls: "tos-sizer-field-row" });
      row.createSpan({ cls: "tos-sizer-lbl", text: label });
      const inpWrap = row.createDiv({ cls: "tos-inp-unit-wrap tos-combo-wrap" });
      const inp = inpWrap.createEl("input", { type: "number" });
      inp.value = String(this.calcState[key]);
      inp.step = "any";
      inp.oninput = () => {
        this.calcState[key] = Number(inp.value) || 0;
        updatePermit();
        this.scheduleSaveCalc();
      };
      if (Array.isArray(presets) && presets.length) {
        const caret = inpWrap.createEl("button", { cls: "tos-combo-caret", text: "▾", title: "選取預設百分比" });
        caret.type = "button";
        const menu = inpWrap.createDiv({ cls: "tos-combo-menu" });
        const closeMenu = () => menu.classList.remove("is-open");
        const openMenu = () => {
          menu.empty();
          const curVal = Number(this.calcState[key]) || 0;
          for (const pv of presets) {
            const btn = menu.createEl("button", {
              cls: `tos-combo-opt${Math.abs(curVal - pv) < 1e-6 ? " is-active" : ""}`,
            });
            btn.type = "button";
            btn.createSpan({ cls: "tos-combo-code", text: `${pv}%` });
            btn.createSpan({ cls: "tos-combo-lbl", text: pv === 1 ? "標準" : pv < 1 ? "保守" : "積極" });
            btn.onmousedown = (ev) => {
              ev.preventDefault();
              this.calcState[key] = pv;
              inp.value = String(pv);
              updatePermit();
              this.scheduleSaveCalc();
              closeMenu();
            };
          }
          menu.classList.add("is-open");
        };
        inp.onfocus = openMenu;
        inp.onclick = openMenu;
        caret.onmousedown = (ev) => {
          ev.preventDefault();
          if (menu.classList.contains("is-open")) {
            closeMenu();
          } else {
            inp.focus();
            openMenu();
          }
        };
        inp.onblur = () => setTimeout(closeMenu, 140);
        inp.onkeydown = (ev) => {
          if (ev.key === "Escape") closeMenu();
        };
      }
      if (unitLabel) inpWrap.createSpan({ cls: "tos-inp-unit", text: unitLabel });
      return { inp, fd, row };
    };

    addNumField("餘額", "balance", "USD");
    riskPctInp = addNumField("風險", "riskPct", "%", [0.5, 1, 2]).inp;
    addNumField("止損", "slPips", "點");
    const pipField = addNumField("點值", "pipVal", "$/手");
    pipValInp = pipField.inp;
    unitHintEl = pipField.fd.createDiv({ cls: "tos-field-sub tos-sizer-pip-hint", text: "" });

    // 下艙：計算輸出艙（雙主角手數儀表板 ＋ 策略點位語意雙格 ＋ 鐵律條）
    const outputBay = sizerCard.createDiv({ cls: "tos-sizer-output-bay locked" });
    const lotBox = outputBay.createDiv({ cls: "tos-lot-result tos-sizer-dash locked" });
    const lotCol = lotBox.createDiv({ cls: "tos-dash-cell is-lots" });
    lotCol.createSpan({ cls: "tos-dash-k", text: "建議手數" });
    const lotBig = lotCol.createDiv({ cls: "tos-lot-big", text: "0.00 手" });
    const lotSub = lotCol.createDiv({ cls: "tos-lot-sub", text: "" });

    const riskCol = lotBox.createDiv({ cls: "tos-dash-cell is-risk" });
    riskCol.createSpan({ cls: "tos-dash-k", text: "單筆風險" });
    const riskBig = riskCol.createDiv({ cls: "tos-risk-big", text: "$0" });
    const riskSub = riskCol.createDiv({ cls: "tos-lot-sub", text: "" });

    // 策略管理點位條（2 欄寬格 ＋ 下方 1 行鐵律，不擠字）
    const rStrip = outputBay.createDiv({ cls: "tos-sizer-rstrip-2" });
    const rRuleNote = outputBay.createDiv({ cls: "tos-sizer-rule-note" });

    const sizerActions = sizerCard.createDiv({ cls: "tos-row tos-sizer-actions" });
    const newTradeFromSizerBtn = sizerActions.createEl("button", { cls: "tos-btn-lesson", text: "📝 帶入建交易卡" });

    const computeLot = () => {
      const balance = Number(this.calcState.balance) || 0;
      const riskPct = Number(this.calcState.riskPct) || 0;
      const slPips = Number(this.calcState.slPips) || 0;
      const pipVal = Number(this.calcState.pipVal) || 0;
      const riskUsd = balance * (riskPct / 100);
      const denom = slPips * pipVal;
      const rawLots = denom > 0 ? riskUsd / denom : 0;
      // 動能壓縮破位建議 4 倍手數（向下取整到 0.04 倍數，方便秒算 25% 減倉）
      const lots4x = rawLots >= 0.04 ? Math.floor((rawLots + 1e-9) / 0.04) * 0.04 : rawLots;
      return { riskUsd, riskPct, slPips, rawLots, lots4x };
    };

    const updatePermit = () => {
      const nGen = ACTIVE_CONSTITUTION.filter((x) => this.lawChecks[x.key]).length;
      const nStr = stratChecks.filter((c, i) => this.strategyChecks[curStrat.id][c.key || `s_${i}`]).length;
      const passed = nGen + nStr;
      const all = totalGate > 0 && passed === totalGate;

      checkBanner.className = `tos-alert-box ${all ? "ok" : "warn"}`;
      checkBanner.textContent = all
        ? `🟢 ${passed} / ${totalGate} 全數通過｜准許依手數試算執行`
        : `🔒 ${passed} / ${totalGate} 通過｜只要有一題未答，寧可空手。`;

      permitPill.className = `tos-permit-pill ${all ? "pass" : "locked"}`;
      permitPill.textContent = all ? "🟢 准許實盤下單" : `🔒 閘門 ${passed}/${totalGate}（預演）`;

      const { riskUsd, riskPct, slPips, rawLots, lots4x } = computeLot();
      const isSqueeze = curStrat.id === "squeeze";
      const recLots = isSqueeze ? lots4x : rawLots;

      outputBay.className = `tos-sizer-output-bay ${all ? "pass" : "locked"}`;
      lotBox.className = `tos-lot-result tos-sizer-dash ${all ? "pass" : "locked"}`;
      lotBig.textContent = `${recLots.toFixed(2)} 手`;
      if (isSqueeze) {
        lotSub.textContent = `4 倍手數｜25%＝${(recLots / 4).toFixed(2)} 手`;
      } else {
        lotSub.textContent = `${curSymUpper()} 標準手`;
      }
      lotBig.dataset.lots = recLots.toFixed(2);

      riskBig.textContent = `$${riskUsd.toFixed(0)}`;
      riskSub.textContent = `${riskPct.toFixed(2)}% 本金`;

      // 依當前策略渲染 2 欄寬格 ＋ 1 行鐵律
      rStrip.empty();
      const addWidePill = (k, v, tone = "risk") => {
        const it = rStrip.createDiv({ cls: `tos-rstrip-item is-${tone}` });
        it.createSpan({ cls: "tos-rstrip-k", text: k });
        it.createSpan({ cls: "tos-rstrip-v", text: v });
      };
      const fmtSignedUsd = (v) => `${v >= 0 ? "+" : "-"}$${Math.abs(v).toFixed(0)}`;
      const fallbackGuides = {
        reversion: {
          leftLabel: "🛡️ 浮盈 +1R（止損推一半）",
          leftR: 1,
          leftRiskMult: -0.5,
          leftDesc: "最多只虧 {usd}",
          rightLabel: "🎯 目標 1:3R（全部止盈）",
          rightR: 3,
          rightDesc: "全平賺 {usd}",
          ruleNote: "📌 碰到第 1 個 Pivot 立刻將止損推至成本價 (BE)｜動能回流嚴禁提前平倉一部分",
        },
        squeeze: {
          leftLabel: "💰 浮盈 +1.2R（先平 25%）",
          leftR: 1.2,
          leftRiskMult: 0.3,
          leftDesc: "先入袋 {usd}",
          rightLabel: "🎯 目標 4R（斐波鎖 75%）",
          rightR: 4,
          rightDesc: "鎖利 75% 賺 {usd}",
          ruleNote: "📌 0721 收盤掛 Limit：超過 2 根 K 未進場，或先碰到 +1.2R，立即撤單",
        },
        v7: {
          leftLabel: "🛡️ 1:1.3R（安全停損門檻）",
          leftR: 1.3,
          leftRiskMult: 1.3,
          leftDesc: "達標 ({usd}) 才開單",
          rightLabel: "🎯 目標 1:2R ～ 1:3R 止盈",
          rightR: 3,
          rightDesc: "賺 {usd}",
          ruleNote: "📌 止損放結構外側留空間｜嚴禁在箱體中間開單內耗",
        },
      };
      const baseG = fallbackGuides[curStrat.id] || fallbackGuides.reversion;
      const sg = { ...baseG, ...(curStrat.sizerGuide || {}) };
      const leftUsdStr = fmtSignedUsd(riskUsd * (Number(sg.leftRiskMult) || 0));
      const rightUsdStr = fmtSignedUsd(riskUsd * (Number(sg.rightR) || 0));
      const leftNoteTxt = String(sg.leftDesc || "").replace(/\{usd\}/g, leftUsdStr);
      const rightNoteTxt = String(sg.rightDesc || "").replace(/\{usd\}/g, rightUsdStr);
      const leftPrefix = curStrat.id === "v7" ? "空間達" : "浮盈";
      const leftVal = slPips > 0
        ? `${leftPrefix} +${(slPips * (Number(sg.leftR) || 1)).toFixed(1)} 點${leftNoteTxt ? ` → ${leftNoteTxt}` : ""}`
        : "-";
      const rightVal = slPips > 0
        ? (curStrat.id === "v7" && !curStrat.sizerGuide?.rightDesc
          ? `浮盈 +${(slPips * 2).toFixed(0)} / +${(slPips * 3).toFixed(0)} 點 → 賺 +$${(riskUsd * 2).toFixed(0)} / +$${(riskUsd * 3).toFixed(0)}`
          : `浮盈 +${(slPips * (Number(sg.rightR) || 3)).toFixed(1)} 點${rightNoteTxt ? ` → ${rightNoteTxt}` : ""}`)
        : "-";
      addWidePill(sg.leftLabel, leftVal, "risk");
      addWidePill(sg.rightLabel, rightVal, "target");
      rRuleNote.textContent = sg.ruleNote;
    };

    lotCol.style.cursor = "pointer";
    lotCol.title = "點擊複製建議手數";
    lotCol.onclick = async () => {
      const val = lotBig.dataset.lots || "0.00";
      await navigator.clipboard.writeText(val);
      new Notice(`已複製手數：${val} 手`);
    };
    newTradeFromSizerBtn.onclick = () => {
      const nGen = ACTIVE_CONSTITUTION.filter((x) => this.lawChecks[x.key]).length;
      const nStr = stratChecks.filter((c, i) => this.strategyChecks[curStrat.id][c.key || `s_${i}`]).length;
      const passed = nGen + nStr;
      if (totalGate > 0 && passed < totalGate) {
        new Notice(`🔒 盤中開倉閘門尚未全數通過（${passed}/${totalGate}），請先完成所有條件確認再建卡！`);
        return;
      }
      const sym = curSymUpper();
      const val = Number(lotBig.dataset.lots || 0);
      const mkt = this.intelState.markets.find((m) => String(m.symbol || "").toUpperCase() === sym);
      const decMap = { XAUUSD: 2, USDJPY: 3, EURUSD: 5, GBPUSD: 5, NSXUSD: 2, SPXUSD: 2, BTCUSD: 2 };
      const pipStepMap = { XAUUSD: 0.1, USDJPY: 0.01, EURUSD: 0.0001, GBPUSD: 0.0001, NSXUSD: 1, SPXUSD: 1, BTCUSD: 1 };
      new PreTradeCreateModal(
        this.app,
        {
          symbol: sym,
          lots: val,
          setup: curStrat.defaultSetup,
          riskPct: this.calcState.riskPct,
          balance: this.calcState.balance,
          slPips: this.calcState.slPips,
          livePrice: mkt?.price ? Number(mkt.price) : 0,
          pipStep: pipStepMap[sym] ?? 0.1,
          dec: mkt?.dec ?? decMap[sym] ?? 2,
          gateLabel: `${passed}/${totalGate}`,
        },
        async (payload) => {
          const gateLines = [
            ...ACTIVE_CONSTITUTION.map((x) => ({ title: x.title, desc: x.desc || "" })),
            ...stratChecks.map((c) => ({ title: c.title || stripRich(c.txt), desc: stripRich(c.txt) })),
          ];
          await this.createCard("trade", { ...payload, gateLines });
          for (const item of ACTIVE_CONSTITUTION) this.lawChecks[item.key] = false;
          this.strategyChecks[curStrat.id] = {};
          this.render(false);
        }
      ).open();
    };

    syncSymHighlight();
    updatePermit();


    // 第三欄：疫苗庫與 DRC 上下堆疊，補满欄高不留空
    // 區塊 3：違紀次數與疫苗處方拆成兩張獨立卡片
    // 3-1 近期違紀與犯錯次數
    const violCard = scratch.createDiv({ cls: "tos-card" });
    const hasViolations = stats.recentMistakes.length > 0;
    violCard.createDiv({
      cls: `tos-card-title${hasViolations ? " is-danger" : ""}`,
      text: uiTitle("card_ops_viol", "🚨 近期違紀、犯錯次數"),
    });

    const vacAlert = violCard.createDiv({
      cls: `tos-alert-box ${stats.recentMistakes.length ? "warn" : "ok"}`,
    });
    if (stats.recentMistakes.length) {
      vacAlert.createDiv({ cls: "tos-alert-title", text: `⚠️ 近期違紀 ${stats.recentMistakes.length} 筆｜開單先照鏡` });
      for (const mk of stats.recentMistakes.slice(0, 3)) {
        const item = vacAlert.createDiv({ cls: "tos-mistake-item" });
        const top = item.createDiv({ cls: "tos-mistake-top" });
        const bn = mk.file.basename;
        const symMatch = bn.match(/_\d{3}_(?:範例_)?([A-Z0-9]+)$/);
        const idText = formatTradeId(bn, bn);
        const link = top.createSpan({ cls: "tos-mistake-link", text: symMatch ? `${idText} · ${symMatch[1]}` : idText });
        link.onclick = () => this.openNotePath(mk.file.path);

        const rawTags = String(mk.tags || "").split(/\s+/).filter(Boolean);
        const cleanLabel = rawTags.map((t) => t.replace(/^#?錯_?/, "").replace(/_/g, " ")).join("、") || "違紀單";
        top.createSpan({ cls: "tos-ktag is-bad", text: `🚨 ${cleanLabel}` });
      }
    } else {
      vacAlert.createDiv({ text: "🟢 紀律狀態良好：近期無違紀紀錄" });
    }

    const countedVaccines = ACTIVE_VACCINES.filter((v) => stats.mistakeCounts[v.tag]);
    if (countedVaccines.length) {
      const vWrap = violCard.createDiv({ cls: "tos-table-wrap" });
      const vtbl = vWrap.createEl("table", { cls: "tos-table" });
      const vhr = vtbl.createEl("tr");
      for (const h of ["錯誤標籤", "次數"]) vhr.createEl("th", { text: h });
      for (const v of countedVaccines) {
        const info = stats.mistakeCounts[v.tag];
        const tr = vtbl.createEl("tr", { cls: "tos-link-row" });
        tr.onclick = () => {
          if (info.files && info.files.length > 1) {
            new MistakeListModal(this.app, v.tag, info.files, this).open();
          } else {
            this.openNotePath(info.lastFile.path);
          }
        };
        tr.createEl("td", { cls: "tos-nowrap", text: v.tag });
        const tdCnt = tr.createEl("td", { cls: "tos-nowrap" });
        tdCnt.createSpan({ cls: "tos-badge bad", text: `${info.count} 次` });
      }
    } else {
      violCard.createDiv({ cls: "tos-vac-zero", text: "近 7 日沒有違紀，次數全為 0。" });
    }

    // 3-2 疫苗處方（行為定義 × 處方）
    const rxCard = scratch.createDiv({ cls: "tos-card tos-rx-card" });
    const rxHead = rxCard.createDiv({ cls: "tos-card-hdr" });
    rxHead.createDiv({ cls: "tos-card-title", text: uiTitle("card_ops_rx", "💉 疫苗處方（行為定義 × 處方）") });
    rxCard.title = "點卡片可收起／展開處方";

    const rxRows = this.showAllVaccines ? ACTIVE_VACCINES : countedVaccines;
    if (rxRows.length) {
      const rWrap = rxCard.createDiv({ cls: "tos-table-wrap" });
      const rtbl = rWrap.createEl("table", { cls: "tos-table" });
      const rhr = rtbl.createEl("tr");
      for (const h of ["錯誤標籤", "行為定義", "疫苗處方"]) rhr.createEl("th", { text: h });
      for (const v of rxRows) {
        const tr = rtbl.createEl("tr");
        tr.createEl("td", { cls: "tos-nowrap", text: v.tag });
        tr.createEl("td", { text: v.def });
        tr.createEl("td", { text: v.rx });
      }
    } else {
      rxCard.createDiv({ cls: "tos-vac-zero", text: "目前零違紀，沒有需要接種的處方。" });
    }

    const vacToggle = rxCard.createEl("button", {
      cls: "tos-ext-btn",
      text: this.showAllVaccines ? "收起零違紀處方" : `顯示全部 ${ACTIVE_VACCINES.length} 項處方`,
    });
    vacToggle.onclick = (ev) => {
      ev.stopPropagation();
      this.showAllVaccines = !this.showAllVaccines;
      this.render(false);
    };
    rxCard.onclick = () => {
      this.showAllVaccines = !this.showAllVaccines;
      this.render(false);
    };

    // 區塊 4：今日 DRC 結算
    const rightCard = scratch.createDiv({ cls: "tos-card tos-ops-drc" });
    const today = todayStr();
    const drcFile = this.app.vault.getAbstractFileByPath(`${DRC_DIR}/${today}_DRC.md`);
    const drcFm = drcFile instanceof TFile ? this.getFm(drcFile) : {};
    const initScore = Number(drcFm.mental_score) || 8;
    const initGoal =
      drcFm.tomorrow_one_goal && drcFm.tomorrow_one_goal !== "寫下明天唯一要改進的 1 個具體過程目標"
        ? drcFm.tomorrow_one_goal
        : "";
    let initLesson = "";
    if (drcFile instanceof TFile) {
      const drcText = await this.app.vault.read(drcFile);
      const m = drcText.match(/## 📝 駕駛艙快速復盤\s*\r?\n([\s\S]*?)(?=\r?\n---|\r?\n## |$)/);
      if (m && m[1]) {
        initLesson = m[1]
          .split(/\r?\n/)
          .map((line) => line.replace(/^\s*-\s*/, "").trim())
          .filter(Boolean)
          .join("\n");
      }
    }

    const isDrcDone = String(drcFm.status).toLowerCase() === "done";
    const statusText = isDrcDone ? "已結算" : drcFile ? "草稿" : "未建檔";
    const statusCls = isDrcDone ? "good" : drcFile ? "be" : "neutral";

    const rTitle = rightCard.createDiv({ cls: "tos-card-title" });
    rTitle.createSpan({ text: uiTitle("card_drc", "🌙 今日 DRC 結算") });
    const rRight = rTitle.createDiv({ cls: "tos-row" });
    rRight.createSpan({ cls: "tos-badge neutral", text: today });
    rRight.createSpan({ cls: `tos-badge ${statusCls}`, text: statusText });

    const scoreBox = rightCard.createDiv({ cls: "tos-drc-score-box" });
    const scoreHead = scoreBox.createDiv({ cls: "tos-drc-score-head" });
    scoreHead.createSpan({ cls: "tos-drc-lbl", text: "心流狀態" });
    const scoreValPill = scoreHead.createSpan({ cls: "tos-drc-score-pill", text: `${initScore} / 10` });
    const syncScoreTone = (val) => {
      const n = Number(val) || 0;
      scoreValPill.textContent = `${n} / 10`;
      scoreValPill.className = `tos-drc-score-pill ${n >= 8 ? "is-hi" : n >= 5 ? "is-mid" : "is-lo"}`;
    };
    syncScoreTone(initScore);
    const scoreInp = scoreBox.createEl("input", { type: "range", cls: "tos-drc-range" });
    scoreInp.min = "1";
    scoreInp.max = "10";
    scoreInp.value = String(initScore);
    scoreInp.oninput = () => syncScoreTone(scoreInp.value);

    const fLesson = rightCard.createDiv({ cls: "tos-field tos-drc-field" });
    fLesson.createSpan({ cls: "tos-drc-lbl", text: "今日復盤" });
    const lessonInp = fLesson.createEl("textarea");
    lessonInp.rows = 3;
    lessonInp.value = initLesson;
    lessonInp.placeholder = "記下最滿意操作、犯錯原因或 1 句心得...";

    const fGoal = rightCard.createDiv({ cls: "tos-field tos-drc-field" });
    fGoal.createSpan({ cls: "tos-drc-lbl", text: "🎯 明日唯一目標" });
    const goalInp = fGoal.createEl("input", { type: "text" });
    goalInp.value = initGoal;
    goalInp.placeholder = "明天只修正 1 個具體過程動作...";

    const drcBtns = rightCard.createDiv({ cls: "tos-drc-actions" });
    const openDrcBtn = drcBtns.createEl("button", { cls: "tos-ghost-btn", text: "📄 原檔" });
    openDrcBtn.title = "開啟今日 DRC 原檔筆記";
    openDrcBtn.onclick = async () => {
      const file = await this.ensureTodayDrcFile();
      const leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(file);
      await this.render();
    };
    const saveDraftBtn = drcBtns.createEl("button", { cls: "tos-ghost-btn", text: "💾 暫存草稿" });
    saveDraftBtn.onclick = () => this.ensureAndSaveDrc(scoreInp.value, lessonInp.value, goalInp.value, false);
    const finishBtn = drcBtns.createEl("button", {
      cls: `tos-btn-finish${isDrcDone ? " is-done" : ""}`,
      text: isDrcDone ? "✅ 今日已完成（更新）" : "🏁 結算並標記完成",
    });
    finishBtn.onclick = () => this.ensureAndSaveDrc(scoreInp.value, lessonInp.value, goalInp.value, true);

    board.mountCard("ops_gate", checkCard);
    board.mountCard("ops_sizer", sizerCard);
    board.mountCard("ops_drc", rightCard);
    board.mountCard("ops_rx", rxCard);
    board.mountCard("ops_viol", violCard);

    // 選配：A+ Playbook 每日視覺錨定輪播卡（於設定開啟或編排模式顯示）
    const activeTheme = normalizeTheme(this.plugin?.settings?.theme);
    if (activeTheme.showPlaybookWidget) {
      const pbCard = await renderPlaybookSpotlightCard(scratch, {
        app: this.app,
        pbList: stats.pbList || [],
        todayKey: today,
        titleText: uiTitle("card_ops_playbook", "🖼️ A+ Playbook 每日視覺錨定"),
        openNotePath: (p) => this.openNotePath(p),
        createPbCard: () => this.createCard("pb"),
      });
      board.mountCard("ops_playbook", pbCard);
    }

    board.finalize();
  }

  getScopedData(wrap, stats) {
    const today = todayStr();
    const monthPrefix = today.slice(0, 7);
    const daysAgoStr = (n) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const rangeCard = wrap.createDiv({ cls: "tos-card tos-range-card" });
    const rangeBar = rangeCard.createDiv({ cls: "tos-card-title tos-range-hdr" });
    rangeBar.createSpan({ text: uiTitle("card_stats_overview", "⏱️ 戰情統計區間") });
    const rangeRight = rangeBar.createDiv({ cls: "tos-row" });
    const rangePills = rangeRight.createDiv({ cls: "tos-row" });
    for (const rg of [
      { id: "all", label: "全部紀錄" },
      { id: "month", label: "本月" },
      { id: "30d", label: "近 30 天" },
      { id: "7d", label: "近 7 天" },
    ]) {
      const b = rangePills.createEl("button", {
        cls: `tos-filter-pill ${this.statsRange === rg.id ? "active" : ""}`,
        text: rg.label,
      });
      b.onclick = (ev) => {
        ev.stopPropagation();
        this.statsRange = rg.id;
        this.render(false);
      };
    }

    const inRange = (t) => {
      if (this.statsRange === "all") return true;
      const dStr = (t.closeStr || "").slice(0, 10);
      if (!dStr) return false;
      if (this.statsRange === "month") return dStr.startsWith(monthPrefix);
      if (this.statsRange === "30d") return dStr >= daysAgoStr(30);
      if (this.statsRange === "7d") return dStr >= daysAgoStr(7);
      return true;
    };

    const closedScoped = stats.tradeDetails.filter(inRange);
    const openScoped = stats.openTrades.filter(inRange);
    return { today, closedScoped, openScoped, card: rangeCard };
  }

  renderCalendarCard(wrap, stats, today) {
    const calCard = wrap.createDiv({ cls: "tos-card tos-ledger-cal-card" });
    const calHead = calCard.createDiv({ cls: "tos-card-title" });
    calHead.createSpan({ text: `${uiTitle("card_ledger_cal", "📅 交易日曆")}（${this.calYear} 年 ${String(this.calMonth + 1).padStart(2, "0")} 月）` });
    const calNav = calHead.createDiv({ cls: "tos-row" });
    calNav.createSpan({ cls: "tos-badge neutral tos-tz-badge", text: `🕒 ${getDayCutoffBadgeText()}` });
    const prevM = calNav.createEl("button", { text: "◀" });
    prevM.onclick = () => {
      this.calMonth -= 1;
      if (this.calMonth < 0) { this.calMonth = 11; this.calYear -= 1; }
      this.render(false);
    };
    const todayM = calNav.createEl("button", { text: "今天" });
    todayM.onclick = () => {
      const [ty, tm] = todayStr().split("-").map(Number);
      this.calYear = ty || new Date().getFullYear();
      this.calMonth = (tm || 1) - 1;
      this.render(false);
    };
    const nextM = calNav.createEl("button", { text: "▶" });
    nextM.onclick = () => {
      this.calMonth += 1;
      if (this.calMonth > 11) { this.calMonth = 0; this.calYear += 1; }
      this.render(false);
    };

    const byDay = {};
    for (const t of [...stats.openTrades, ...stats.tradeDetails]) {
      const ds = (t.closeStr || "").slice(0, 10);
      if (!ds) continue;
      if (!byDay[ds]) byDay[ds] = [];
      byDay[ds].push(t);
    }
    const calGrid = calCard.createDiv({ cls: "tos-cal-grid" });
    for (const dw of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]) {
      calGrid.createDiv({ cls: "tos-cal-dow", text: dw });
    }
    const firstDow = new Date(this.calYear, this.calMonth, 1).getDay();
    const daysInMonth = new Date(this.calYear, this.calMonth + 1, 0).getDate();
    for (let i = 0; i < firstDow; i++) {
      calGrid.createDiv({ cls: "tos-cal-cell is-dim" });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${this.calYear}-${String(this.calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const dayTrades = byDay[ds] || [];
      const hasDrc = Boolean(this.app.vault.getAbstractFileByPath(`${DRC_DIR}/${ds}_DRC.md`));
      const cell = calGrid.createDiv({ cls: `tos-cal-cell${ds === today ? " is-today" : ""}` });
      const topRow = cell.createDiv({ cls: "tos-cal-top" });
      topRow.createSpan({ text: String(d) });
      if (hasDrc || dayTrades.length) {
        topRow.createSpan({ text: `${dayTrades.length ? `${dayTrades.length}單` : ""}${hasDrc ? " 🌙" : ""}` });
      }
      if (dayTrades.length) {
        const hasOpen = dayTrades.some((x) => x.isOpen);
        const closedDay = dayTrades.filter((x) => !x.isOpen);
        const dayR = closedDay.reduce((s, x) => s + x.rVal, 0);
        const dayPnl = closedDay.reduce((s, x) => s + (x.netPnl || 0), 0);
        const cls = hasOpen ? "open" : dayR > 0 ? "win" : dayR < 0 ? "loss" : dayPnl > 0 ? "win" : dayPnl < 0 ? "loss" : "be";
        const rText = `${dayR >= 0 ? "+" : ""}${dayR.toFixed(1)}R`;
        const roundedPnl = Math.round(dayPnl);
        const usdText = roundedPnl === 0 ? "$0" : `${roundedPnl > 0 ? "+" : "-"}$${Math.abs(roundedPnl)}`;
        if (hasOpen) {
          cell.createDiv({ cls: `tos-cal-pnl ${cls}`, text: "🟡 OPEN" });
        } else {
          const pnlEl = cell.createDiv({ cls: `tos-cal-pnl is-dual ${cls}` });
          pnlEl.title = `盈虧比：${rText} ｜ 盈虧：${usdText}`;
          pnlEl.createDiv({ cls: "tos-cal-pnl-r", text: rText });
          pnlEl.createDiv({ cls: "tos-cal-pnl-usd", text: usdText });
        }
      }
      cell.onclick = () => {
        const drcPath = hasDrc ? `${DRC_DIR}/${ds}_DRC.md` : "";
        if (dayTrades.length > 1 || (dayTrades.length === 1 && hasDrc)) {
          new DayDetailModal(this.app, ds, dayTrades, drcPath, this).open();
        } else if (dayTrades.length === 1) {
          this.openNotePath(dayTrades[0].file.path);
        } else if (hasDrc) {
          this.openNotePath(drcPath);
        } else if (ds === today) {
          this.ensureTodayDrcFile().then((f) => this.openNotePath(f.path));
        } else {
          new Notice(`${ds} 尚無交易或 DRC 紀錄`);
        }
      };
    }
    return calCard;
  }

  renderLedgerTab(wrap, stats) {
    const today = todayStr();
    const closedScoped = stats.tradeDetails;
    const openScoped = stats.openTrades;
    const board = this.makeBoardHost(wrap, "ledger");
    const scratch = document.createElement("div");

    // 1. 內建 5 視圖總帳本（最頂：高頻處理持倉與結算）
    const allRecords = [...openScoped, ...[...closedScoped].reverse()];
    const isWinTrade = (t) => classifyTrade(t) === "win";
    const isLossOrBad = (t) => classifyTrade(t) === "loss" || (!t.isOpen && !t.compliant);
    const isAPlus = (t) => !t.isOpen && (t.grade === "A+" || t.grade === "A");

    const recentCard = scratch.createDiv({ cls: "tos-card" });
    const rTitle = recentCard.createDiv({ cls: "tos-card-title" });
    rTitle.createSpan({ text: uiTitle("card_ledger_main", "📒 交易總帳本（點擊「✏️ 結算/編輯」免手改 YAML）") });
    const rBtns = rTitle.createDiv({ cls: "tos-row" });
    for (const dm of [
      { id: "table", label: "📋 表格模式" },
      { id: "kanban", label: "🗂️ 執行看板" },
    ]) {
      const b = rBtns.createEl("button", {
        cls: `tos-filter-pill ${this.ledgerDisplayMode === dm.id ? "active" : ""}`,
        text: dm.label,
      });
      b.onclick = () => {
        this.ledgerDisplayMode = dm.id;
        this.render(false);
      };
    }

    const ledgerBar = recentCard.createDiv({ cls: "tos-ledger-bar" });
    if (this.ledgerDisplayMode === "table") {
      const viewPillsWrap = ledgerBar.createDiv({ cls: "tos-row" });
      const views = [
        { id: "all", label: `📋 全部 (${allRecords.length})` },
        { id: "open", label: `🟡 持倉中 (${openScoped.length})` },
        { id: "win", label: `🟢 盈利 (${closedScoped.filter(isWinTrade).length})` },
        { id: "loss", label: `🔴 虧損／違紀 (${closedScoped.filter(isLossOrBad).length})` },
        { id: "aplus", label: `⭐ A+ / A (${closedScoped.filter(isAPlus).length})` },
      ];
      for (const v of views) {
        const btn = viewPillsWrap.createEl("button", {
          cls: `tos-filter-pill ${this.ledgerView === v.id ? "active" : ""}`,
          text: v.label,
        });
        btn.onclick = () => {
          this.ledgerView = v.id;
          this.render(false);
        };
      }
    } else {
      ledgerBar.createSpan({ cls: "tos-sub-title", text: "依 4 種執行狀態自動分欄（OPEN / WIN / LOSS / BE）" });
    }

    const ledgerRight = ledgerBar.createDiv({ cls: "tos-row" });
    if (this.ledgerSetupKeys && this.ledgerSetupKeys.length > 0) {
      const clearSetupBtn = ledgerRight.createEl("button", {
        cls: "tos-filter-pill active",
        text: `🎯 ${this.ledgerSetupLabel || "招式篩選"} ✕`,
        title: "點擊清除子招式篩選，顯示全部紀錄",
      });
      clearSetupBtn.onclick = () => {
        this.ledgerSetupKeys = null;
        this.ledgerSetupLabel = "";
        this.render(false);
      };
    }
    if (this.ledgerDisplayMode === "kanban") {
      const compactBtn = ledgerRight.createEl("button", {
        cls: `tos-filter-pill ${this.kanbanCompact ? "active" : ""}`,
        text: this.kanbanCompact ? "🗜️ 精簡：前三行" : "🗜️ 只顯前三行",
        title: "切換看板卡片只顯示前三行（單號／商品／盈虧與方向）",
      });
      compactBtn.onclick = () => {
        this.kanbanCompact = !this.kanbanCompact;
        this.render(false);
      };
    }
    const symbols = [
      "ALL",
      ...new Set([
        ...ACTIVE_LEDGER_SYMBOLS,
        ...allRecords.map((t) => String(t.symbol || "").trim().toUpperCase()).filter((s) => s && s !== "-"),
      ]),
    ];
    const symSel = ledgerRight.createEl("select", { cls: "tos-select" });
    for (const sym of symbols) {
      const opt = symSel.createEl("option", { value: sym, text: sym === "ALL" ? "全部商品" : sym });
      if (sym === this.ledgerSymbol) opt.selected = true;
    }
    symSel.onchange = () => {
      this.ledgerSymbol = symSel.value;
      this.render(false);
    };

    const filtered = allRecords.filter((t) => {
      if (this.ledgerSymbol !== "ALL" && t.symbol !== this.ledgerSymbol) return false;
      if (this.ledgerSetupKeys && this.ledgerSetupKeys.length > 0) {
        const s = String(t.setup || "").toLowerCase();
        if (!this.ledgerSetupKeys.some((k) => s.includes(String(k).toLowerCase()))) return false;
      }
      if (this.ledgerView === "open") return t.isOpen;
      if (this.ledgerView === "win") return isWinTrade(t);
      if (this.ledgerView === "loss") return isLossOrBad(t);
      if (this.ledgerView === "aplus") return isAPlus(t);
      return true;
    });

    const openEdit = (t) => new TradeEditModal(this.app, t, () => this.render(true)).open();

    if (this.ledgerDisplayMode === "kanban") {
      this.renderLedgerKanban(recentCard, allRecords, openEdit);
    } else if (filtered.length === 0) {
      recentCard.createDiv({
        cls: "tos-alert-box",
        text: allRecords.length === 0
          ? "尚無交易紀錄，請由「⚔️ 今日作戰」通過 7/7 閘門後「📝 帶入建交易卡」。"
          : "目前篩選條件下沒有符合的交易紀錄。",
      });
    } else {
      this.renderLedgerTable(recentCard, filtered, openEdit);
    }

    // 2. 交易日曆（預設 2/3）＋ 最近 7 天 DRC（預設 1/3）
    const calCard = this.renderCalendarCard(scratch, stats, today);

    // 右側 1/3：最近 7 天 DRC（兩行式緊湊卡：上行 日期｜心流｜R；下行滿寬目標）
    const drcCard = scratch.createDiv({ cls: "tos-card tos-ledger-drc-card" });
    const dHead = drcCard.createDiv({ cls: "tos-card-title" });
    dHead.createSpan({ text: uiTitle("card_ledger_drc", "🌙 最近 7 天 DRC") });
    if (stats.recentDrcs.length === 0) {
      drcCard.createDiv({ cls: "tos-alert-box", text: "目前尚無 DRC 紀錄。" });
    } else {
      const toNum = (v) => (v === "" || v == null || v === "-" ? NaN : Number(v));
      const scores = stats.recentDrcs.map((d) => toNum(d.mentalScore)).filter(Number.isFinite);
      const rVals = stats.recentDrcs.map((d) => toNum(d.dayR)).filter(Number.isFinite);
      const dSum = dHead.createDiv({ cls: "tos-drc-summary" });
      if (scores.length) {
        const avg = scores.reduce((s, x) => s + x, 0) / scores.length;
        dSum.createSpan({ cls: "tos-badge neutral", text: `心流 ${avg.toFixed(1)}` });
      }
      if (rVals.length) {
        const sumR = rVals.reduce((s, x) => s + x, 0);
        dSum.createSpan({ cls: `tos-badge ${sumR >= 0 ? "good" : "bad"}`, text: `${sumR >= 0 ? "+" : ""}${sumR.toFixed(2)}R` });
      }

      const dList = drcCard.createDiv({ cls: "tos-drc-list tos-drc-compact-list" });
      const WD = ["日", "一", "二", "三", "四", "五", "六"];
      for (const d of stats.recentDrcs) {
        const item = dList.createDiv({ cls: "tos-drc-card-item" });
        item.title = `${d.date}（點擊開啟 DRC）`;
        item.tabIndex = 0;
        item.onclick = () => this.openNotePath(d.file.path);
        item.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.openNotePath(d.file.path); } };

        const top = item.createDiv({ cls: "tos-drc-card-top" });
        const dt = new Date(`${d.date}T00:00:00`);
        const dateCell = top.createSpan({ cls: "tos-drc-date-inline" });
        if (Number.isNaN(dt.getTime())) {
          dateCell.setText(d.date);
        } else {
          dateCell.createSpan({ text: `${String(dt.getMonth() + 1).padStart(2, "0")}/${String(dt.getDate()).padStart(2, "0")}` });
          dateCell.createSpan({ cls: "tos-drc-wd", text: ` 週${WD[dt.getDay()]}` });
        }

        const sc = toNum(d.mentalScore);
        const scoreCell = top.createSpan({ cls: "tos-drc-score" });
        if (Number.isFinite(sc)) {
          const lv = sc >= 8 ? "hi" : sc >= 5 ? "mid" : "lo";
          scoreCell.createSpan({ cls: `tos-drc-score-num is-${lv}`, text: String(sc) });
          const bar = scoreCell.createSpan({ cls: "tos-drc-bar" });
          bar.createSpan({ cls: `is-${lv}` }).style.width = `${Math.max(0, Math.min(100, sc * 10))}%`;
        } else {
          scoreCell.createSpan({ cls: "tos-muted", text: "-" });
        }

        const rv = toNum(d.dayR);
        top.createSpan({
          cls: `tos-drc-r ${Number.isFinite(rv) ? (rv > 0 ? "is-pos" : rv < 0 ? "is-neg" : "is-zero") : "is-zero"}`,
          text: Number.isFinite(rv) ? `${rv > 0 ? "+" : ""}${rv.toFixed(2)}R` : "-",
        });

        item.createDiv({
          cls: `tos-drc-goal tos-drc-card-goal${d.goal ? "" : " is-empty"}`,
          text: d.goal ? `🎯 ${d.goal}` : "尚未設定明日過程目標",
        });
      }
    }

    board.mountCard("ledger_main", recentCard);
    board.mountCard("ledger_cal", calCard);
    board.mountCard("ledger_drc", drcCard);
    board.finalize();
  }

  renderLedgerKanban(parent, allRecords, openEdit) {
    const kGrid = parent.createDiv({ cls: "tos-kanban-grid" });
    const cols = [
      { key: "open", cls: "k-open", title: "🔵 持倉中 (OPEN)" },
      { key: "win", cls: "k-win", title: "🟢 盈利 (WIN)" },
      { key: "loss", cls: "k-loss", title: "🔴 虧損 (LOSS)" },
      { key: "be", cls: "k-be", title: "🟠 平保 (BE)" },
    ];
    const symMetaLookup = Object.fromEntries(
      [...INTEL_SYMBOL_MAP, INTEL_BTC_SPEC].map((x) => {
        const icon = x.symbol === "XAUUSD" ? "🪙" : x.symbol === "BTCUSD" ? "₿" : (x.symbol.includes("NSX") || x.symbol.includes("SPX")) ? "📈" : "💱";
        return [x.symbol, { label: x.label, icon }];
      })
    );
    for (const c of cols) {
      const items = allRecords.filter(
        (t) => (this.ledgerSymbol === "ALL" || t.symbol === this.ledgerSymbol) && classifyTrade(t) === c.key
      );
      const colEl = kGrid.createDiv({ cls: `tos-kanban-col ${c.cls}` });
      const hd = colEl.createDiv({ cls: "tos-kanban-head" });
      hd.createSpan({ text: c.title });
      hd.createSpan({ cls: "tos-kanban-count", text: String(items.length) });
      if (items.length === 0) {
        colEl.createDiv({ cls: "tos-kanban-empty", text: "無紀錄" });
        continue;
      }
      for (const t of items) {
        const isBadTrade = !t.isOpen && !t.compliant;
        const card = colEl.createDiv({ cls: "tos-kanban-item" });

        // 第 0 行：左側 單號日期 (26_12_04_004) ｜ 右側 LONG / SHORT ＋ ✏️ 結算 / 編輯按鈕
        const dtFallback = ((t.isOpen ? t.openStr : t.closeStr) || "").slice(2, 10).replace(/-/g, "_") || t.name;
        const row0Id = formatTradeId(t.name, dtFallback);
        const row0 = card.createDiv({ cls: "tos-kanban-top" });
        row0.createSpan({ cls: "tos-kanban-date-id", text: row0Id });
        const row0Right = row0.createDiv({ cls: "tos-row tos-kanban-row0-right" });
        const dirUpper = String(t.direction || "").toUpperCase();
        const isLongDir = dirUpper.includes("LONG");
        const isShortDir = dirUpper.includes("SHORT");
        row0Right.createSpan({
          cls: `tos-dir-tag ${isLongDir ? "is-long" : isShortDir ? "is-short" : ""}`,
          text: dirUpper || "-",
        });
        const editBtn = row0Right.createEl("button", { cls: "tos-kanban-edit-btn", text: "✏️", title: "結算 / 編輯" });
        editBtn.onclick = () => openEdit(t);

        // 第 1 行：先英文後中文商品名（點擊開原檔）
        const symMeta = symMetaLookup[t.symbol];
        const symTitle = symMeta
          ? `${t.symbol} ${symMeta.label.replace(/\s*\(.*?\)/, "")}`
          : t.symbol;
        const symRow = card.createDiv({ cls: "tos-kanban-sym-row" });
        const link = symRow.createSpan({ cls: "tos-mistake-link tos-kanban-sym-link", text: symTitle });
        link.onclick = () => this.openNotePath(t.file.path);

        // 第 2 行（第三行）：左側 R 倍數與淨盈虧（或 OPEN）｜ 右側 📷 缺進/出
        const resRow = card.createDiv({ cls: "tos-kanban-r tos-kanban-r-split" });
        const resLeft = resRow.createDiv({ cls: "tos-kanban-r-left" });
        if (t.isOpen) {
          resLeft.createSpan({ cls: "tos-badge open", text: "OPEN" });
        } else {
          const rCls = t.rVal > 0 ? "tos-txt-win" : t.rVal < 0 ? "tos-txt-loss" : "";
          resLeft.createSpan({ cls: rCls, text: `${t.rVal >= 0 ? "+" : ""}${t.rVal.toFixed(1)}R` });
          const roundedPnl = Math.round(t.netPnl);
          const pnlCls = roundedPnl > 0 ? "tos-txt-win" : roundedPnl < 0 ? "tos-txt-loss" : "";
          resLeft.createSpan({
            cls: `tos-kanban-pnl ${pnlCls}`.trim(),
            text: roundedPnl === 0 ? "$0" : `${roundedPnl > 0 ? "+" : "-"}$${Math.abs(roundedPnl)}`,
          });
        }
        const cache = this.app.metadataCache.getFileCache(t.file);
        const embeds = cache?.embeds || [];
        const headings = cache?.headings || [];
        const entryH = headings.find((h) => h.heading.includes("入場截圖"));
        const exitH = headings.find((h) => h.heading.includes("出場截圖"));
        const entryLine = entryH ? entryH.position.start.line : -1;
        const exitLine = exitH ? exitH.position.start.line : -1;
        const hasEntryShot = entryLine >= 0
          ? embeds.some((e) => e.position.start.line > entryLine && (exitLine < 0 || e.position.start.line < exitLine))
          : embeds.length > 0;
        const hasExitShot = exitLine >= 0
          ? embeds.some((e) => e.position.start.line > exitLine)
          : false;
        let missShotText = "";
        let missShotTitle = "";
        if (t.isOpen) {
          if (!hasEntryShot) {
            missShotText = "📷 缺進";
            missShotTitle = "尚未貼入「入場截圖」";
          }
        } else if (!hasEntryShot && !hasExitShot) {
          missShotText = "📷 缺進/出";
          missShotTitle = "尚未貼入「入場截圖」與「出場截圖」";
        } else if (!hasEntryShot) {
          missShotText = "📷 缺進";
          missShotTitle = "尚未貼入「入場截圖」（出場圖已貼）";
        } else if (!hasExitShot) {
          missShotText = "📷 缺出";
          missShotTitle = "尚未貼入「出場截圖」（入場圖已貼）";
        }
        if (missShotText) {
          resRow.createSpan({ cls: "tos-kanban-miss-shot", text: missShotText, title: missShotTitle });
        }

        if (this.kanbanCompact) continue;

        // 第 4 行：左側 價位軌跡 (進 → 出) ｜ 右側 ⏱️ 持倉時間（整行懸停皆可看 SL/TP/障礙）
        const pxRow = card.createDiv({ cls: "tos-kanban-top" });
        const priceInfo = t.isOpen
          ? `進 ${t.entryPrice || "-"} ｜ SL ${t.sl || "-"} ｜ TP ${t.tp || "-"}`
          : `進 ${t.entryPrice || "-"} → 出 ${t.exitPrice || "-"}`;
        const pxTip = `SL ${t.sl || "-"} ｜ TP ${t.tp || "-"}${t.obstacle ? ` ｜ 障礙 ${t.obstacle}` : ""}`;
        pxRow.title = pxTip;
        const pxSpan = pxRow.createSpan({ cls: "tos-kanban-px", text: priceInfo });
        pxSpan.title = pxTip;
        if (!t.isOpen && t.holdingTime && t.holdingTime !== "-") {
          const holdSpan = pxRow.createSpan({ cls: "tos-kanban-hold", text: `⏱️ ${t.holdingTime}` });
          holdSpan.title = pxTip;
        }

        // 第 5 行：風控紀律徽章（BE / -0.5R / 2K撤 / 過夜減半，純文字語意色徽章）
        if (t.be || t.halfRisk || t.cancel2k || t.overnightHalf) {
          const discRow = card.createDiv({ cls: "tos-kanban-tags tos-kanban-disc-row" });
          if (t.be) discRow.createSpan({ cls: "tos-kdisc is-be", text: "BE" });
          if (t.halfRisk) discRow.createSpan({ cls: "tos-kdisc is-half", text: "-0.5R" });
          if (t.cancel2k) discRow.createSpan({ cls: "tos-kdisc is-2k", text: "2K撤" });
          if (t.overnightHalf) discRow.createSpan({ cls: "tos-kdisc is-ov", text: "過夜減半" });
        }

        // 第 6 行：膠囊標籤（策略 · 時段 · 評級 · 手數，靠右對齊）
        const tagsRow = card.createDiv({ cls: "tos-kanban-tags tos-kanban-attr-row" });
        if (t.setup && t.setup !== "-") tagsRow.createSpan({ cls: "tos-ktag", text: t.setup });
        if (t.session && t.session !== "未填" && t.session !== "-") {
          const shortSess = t.session.replace(/盤$/, "");
          tagsRow.createSpan({ cls: "tos-ktag", text: shortSess });
        }
        if (t.grade && t.grade !== "-" && t.grade !== "未評級") {
          tagsRow.createSpan({ cls: "tos-ktag", text: t.grade });
        }
        if (t.lots) tagsRow.createSpan({ cls: "tos-ktag", text: `${t.lots}手` });

        // 第 5 行：備註（最多 2 行截斷，hover 看全文）
        if (t.notes) {
          const noteDisplay = t.notes.replace(/^(?:📌|💊)\s*/, "💉 ");
          card.createDiv({ cls: "tos-kanban-note", text: noteDisplay, title: noteDisplay });
        }

        // 底部僅於有違紀時顯示獨立紅標違紀橫幅（✏️ 已移至頂行右側）
        if (isBadTrade) {
          const foot = card.createDiv({ cls: "tos-kanban-foot" });
          const cleanErrs = Array.isArray(t.errTags) && t.errTags.length
            ? t.errTags.map((x) => x.replace(/^#?錯_?/, "").replace(/_/g, " ")).join("、")
            : "未記錄疫苗項目";
          foot.createDiv({ cls: "tos-kanban-bad-pill", text: `🚨 違紀：${cleanErrs}` });
        }
      }
    }
  }

  renderLedgerTable(parent, filtered, openEdit) {
    const tblWrap = parent.createDiv({ cls: "tos-table-wrap" });
    const rtbl = tblWrap.createEl("table", { cls: "tos-table tos-table-wide tos-ledger-tbl" });
    const rhr = rtbl.createEl("tr");
    for (const h of ["交易單", "品種", "方向", "結果", "策略", "評級", "進場 → 出場", "手數", "持倉", "R 倍數", "淨盈虧", "紀律", "操作"]) {
      rhr.createEl("th", { text: h });
    }
    const outcomeBadgeMap = {
      open: { cls: "open", text: "🟡 OPEN" },
      win: { cls: "good", text: "🟢 WIN" },
      loss: { cls: "bad", text: "🔴 LOSS" },
      be: { cls: "be", text: "🟠 BE" },
    };
    for (const t of filtered) {
      const tr = rtbl.createEl("tr");
      const shortId = formatTradeId(t.name, t.name.replace(new RegExp(`_${t.symbol}$`), ""));
      const tdName = tr.createEl("td", { cls: "tos-mistake-link", text: shortId, title: t.notes || t.name });
      tdName.onclick = () => this.openNotePath(t.file.path);
      tr.createEl("td", { text: t.symbol });
      const tdDir = tr.createEl("td");
      const dirUpper = String(t.direction || "").toUpperCase();
      const isLongDir = dirUpper.includes("LONG");
      const isShortDir = dirUpper.includes("SHORT");
      tdDir.createSpan({
        cls: `tos-dir-tag ${isLongDir ? "is-long" : isShortDir ? "is-short" : ""}`,
        text: dirUpper || "-",
      });
      const tdRes = tr.createEl("td");
      const ocInfo = outcomeBadgeMap[classifyTrade(t)];
      tdRes.createSpan({ cls: `tos-badge ${ocInfo.cls}`, text: ocInfo.text });
      tr.createEl("td", { text: t.setup });
      tr.createEl("td", { text: t.grade });
      const pxText = t.isOpen ? `${t.entryPrice || "-"} (SL ${t.sl || "-"})` : `${t.entryPrice || "-"} → ${t.exitPrice || "-"}`;
      tr.createEl("td", { text: pxText });
      tr.createEl("td", { text: String(t.lots ?? "-") });
      tr.createEl("td", { text: t.isOpen ? "⏳" : (t.holdingTime || "-") });
      const rCls = t.isOpen ? "" : t.rVal > 0 ? "tos-txt-win" : t.rVal < 0 ? "tos-txt-loss" : "";
      tr.createEl("td", { cls: rCls, text: t.isOpen ? "—" : `${t.rVal >= 0 ? "+" : ""}${t.rVal.toFixed(2)}R` });
      const pnlCls = t.isOpen ? "" : t.netPnl > 0 ? "tos-txt-win" : t.netPnl < 0 ? "tos-txt-loss" : "";
      const pnlText = t.isOpen
        ? "—"
        : t.netPnl === 0
          ? "$0.0"
          : `${t.netPnl > 0 ? "+" : "-"}$${Math.abs(t.netPnl).toFixed(1)}`;
      tr.createEl("td", { cls: pnlCls, text: pnlText });
      const flags = [
        t.be ? "BE" : "",
        t.halfRisk ? "-0.5R" : "",
        t.cancel2k ? "2K撤" : "",
        t.overnightHalf ? "過夜減半" : "",
      ].filter(Boolean).join("·");
      const discText = t.isOpen
        ? `⏳${flags ? ` ${flags}` : ""}`
        : t.compliant
          ? `✅${flags ? ` ${flags}` : ""}`
          : `🚨 違紀${flags ? ` ${flags}` : ""}`;
      tr.createEl("td", { text: discText });
      const tdAct = tr.createEl("td");
      const eb = tdAct.createEl("button", { cls: "tos-icon-btn", text: "✏️", title: "編輯 / 結算" });
      eb.onclick = () => openEdit(t);
    }
  }

  renderStatsTab(wrap, stats) {
    const sWrap = wrap.createDiv({ cls: "tos-stats-compact" });
    const board = this.makeBoardHost(sWrap, "stats");
    const scratch = document.createElement("div");
    const { closedScoped, card: overviewCard } = this.getScopedData(scratch, stats);
    const ns = calcTradeMetrics(closedScoped);
    const byGrade = groupMetrics(closedScoped, "grade").sort((a, b) => a.grade.localeCompare(b.grade));
    const bySession = groupMetrics(closedScoped, "session").sort((a, b) => b.n - a.n);
    const bySetup = groupMetrics(closedScoped, "setup").sort((a, b) => b.n - a.n);
    const bySymbol = groupMetrics(closedScoped, "symbol").sort((a, b) => b.totalR - a.totalR);

    // 1. 職業北極星 5 大指標（比照生涯五關主線：01~05 編號膠囊、主分母分層、5px 進度條、柔和微光框線）
    const kpiGrid = overviewCard.createDiv({ cls: "tos-kpi-grid tos-gate-grid tos-gate-grid-5 tos-ns-grid-5" });
    const expR = ns.n ? ns.totalR / ns.n : 0;
    const pfGoal = Number(ACTIVE_GATES.pfTarget) > 0 ? Number(ACTIVE_GATES.pfTarget) : 2.0;
    const pfGoalTxt = pfGoal.toFixed(1);
    const pctOf = (val: number, max: number) => Math.max(0, Math.min(100, (val / Math.max(0.001, max)) * 100));
    const nsCards = [
      {
        step: "01",
        cls: "c-blue",
        label: "獲利因子",
        num: ns.n ? ns.pf.toFixed(2) : "--",
        den: ` / >${pfGoalTxt}`,
        pct: ns.n ? pctOf(ns.pf, pfGoal) : 0,
        sub: ns.n ? `目標 > ${pfGoalTxt}` : `尚無平倉（目標 > ${pfGoalTxt}）`,
        good: ns.pf > pfGoal,
        badge: ns.pf > pfGoal ? "達標" : "未達標",
      },
      {
        step: "02",
        cls: "c-purple",
        label: "平均虧損 R",
        num: ns.n ? `${ns.avgLossR.toFixed(2)}R` : "--",
        den: " / ≤-0.5R",
        pct: ns.n ? (ns.avgLossR >= -0.5 ? 100 : pctOf(0.5, Math.abs(ns.avgLossR))) : 0,
        sub: ns.n ? "0721 壓損紅線 ≤ -0.5R" : "壓損控管目標 ≤ -0.5R",
        good: ns.avgLossR >= -0.5,
        badge: ns.avgLossR >= -0.5 ? "合規" : "超標",
      },
      {
        step: "03",
        cls: "c-green",
        label: "平均獲利 R",
        num: ns.n ? `+${ns.avgWinR.toFixed(2)}R` : "--",
        den: " / ≥+1.5R",
        pct: ns.n ? pctOf(ns.avgWinR, 1.5) : 0,
        sub: ns.n ? "盈虧延伸目標 +1.5R" : "目標 ≥ +1.50R",
        good: ns.avgWinR >= 1.5,
        badge: ns.avgWinR >= 1.5 ? "達標" : "待延伸",
      },
      {
        step: "04",
        cls: "c-cyan",
        label: "行為合規率",
        num: ns.n ? `${ns.compRate.toFixed(1)}%` : "--",
        den: " / 95%",
        pct: ns.n ? pctOf(ns.compRate, 95) : 0,
        sub: ns.n ? "零違紀紀律底線 95%" : "紀律合規目標 ≥ 95%",
        good: ns.compRate >= 95,
        badge: ns.compRate >= 95 ? "極佳" : "警戒",
      },
      {
        step: "05",
        cls: "c-amber",
        label: "累計淨盈虧",
        num: `${ns.totalR >= 0 ? "+" : ""}${ns.totalR.toFixed(2)}R`,
        den: ` ($${ns.netPnl.toFixed(0)})`,
        pct: ns.n ? Math.min(100, ns.winRate) : 0,
        sub: ns.n ? `勝率 ${ns.winRate.toFixed(0)}% · 期望 ${expR >= 0 ? "+" : ""}${expR.toFixed(2)}R/單` : "0 筆結算（待開單）",
        good: ns.totalR >= 0,
        badge: `${ns.n} 單`,
      },
    ];
    for (const c of nsCards) {
      const box = kpiGrid.createDiv({ cls: `tos-kpi tos-kpi-accent ${c.cls}${ns.n > 0 && c.good ? " is-complete" : ""}` });
      const top = box.createDiv({ cls: "tos-kpi-top" });
      const nameWrap = top.createDiv({ cls: "tos-gate-name-wrap" });
      nameWrap.createSpan({ cls: "tos-gate-step", text: c.step });
      nameWrap.createSpan({ cls: "tos-gate-name", text: c.label });
      if (ns.n > 0) {
        top.createSpan({ cls: `tos-badge ${c.good ? "good" : "bad"}`, text: c.badge });
      }
      const valEl = box.createDiv({ cls: "tos-kpi-val tos-gate-val" });
      valEl.createSpan({ cls: "tos-kpi-num", text: c.num });
      valEl.createSpan({ cls: "tos-kpi-den", text: c.den });
      const track = box.createDiv({ cls: "tos-bar-track" });
      track.createDiv({ cls: "tos-bar-fill" }).style.width = `${c.pct}%`;
      box.createDiv({ cls: "tos-kpi-sub", text: c.sub });
    }

    // 1.5 權益曲線 ＋ 盈虧分佈環圖（預設 2/3 + 1/3）
    const curveCard = this.renderEquityCurve(scratch, closedScoped);
    const donutCard = this.renderDonutChart(scratch, closedScoped, ns.winRate);

    // 2. 戰場與品質雙卡（預設 1/2 + 1/2）
    // 左卡：Setup 策略 <-> 各品種
    const leftCard = scratch.createDiv({ cls: "tos-card" });
    const leftHead = leftCard.createDiv({ cls: "tos-card-title" });
    leftHead.createSpan({
      text: this.statsLeftTab === "setup"
        ? uiTitle("card_stats_setup", "🧭 策略表現")
        : uiTitle("card_stats_symbol", "💹 各品種表現（依累計 R）"),
    });
    const leftTabs = leftHead.createDiv({ cls: "tos-row" });
    for (const tb of [
      { id: "setup", label: "🧭 策略" },
      { id: "symbol", label: "💹 品種" },
    ]) {
      const b = leftTabs.createEl("button", {
        cls: `tos-filter-pill ${this.statsLeftTab === tb.id ? "active" : ""}`,
        text: tb.label,
      });
      b.onclick = () => {
        this.statsLeftTab = tb.id;
        this.render(false);
      };
    }

    const rColorCls = (v) => (v > 0 ? "tos-txt-win" : v < 0 ? "tos-txt-loss" : "");
    if (this.statsLeftTab === "setup") {
      this.renderMetricsTable(
        leftCard,
        ["策略", "筆數", "勝率", "PF", "累計 R"],
        bySetup.map((s) => [
          s.setup,
          String(s.n),
          `${s.winRate.toFixed(0)}%`,
          s.pf.toFixed(2),
          { text: `${s.totalR >= 0 ? "+" : ""}${s.totalR.toFixed(2)}R`, cls: rColorCls(s.totalR) },
        ]),
        "目前區間尚無已平倉策略統計。"
      );
    } else {
      this.renderMetricsTable(
        leftCard,
        ["商品 Symbol", "筆數", "勝率", "PF", "累計 R", "淨盈虧"],
        bySymbol.map((sy) => [
          sy.symbol,
          String(sy.n),
          `${sy.winRate.toFixed(0)}%`,
          sy.pf.toFixed(2),
          { text: `${sy.totalR >= 0 ? "+" : ""}${sy.totalR.toFixed(2)}R`, cls: rColorCls(sy.totalR) },
          { text: `$${sy.netPnl.toFixed(1)}`, cls: rColorCls(sy.netPnl) },
        ]),
        "目前區間尚無已平倉品種統計。"
      );
    }

    // 右卡：A～E 評級 <-> 交易時段 <-> 25 筆切片
    const rightCard = scratch.createDiv({ cls: "tos-card" });
    const rightHead = rightCard.createDiv({ cls: "tos-card-title" });
    const rightTitleMap = {
      grade: uiTitle("card_stats_grade", "🎯 A～E 品質照妖鏡"),
      session: uiTitle("card_stats_session", "🕒 交易時段表現（亞／倫／美）"),
      slice: uiTitle("card_stats_slice", "🧪 每 25 筆外科切片體檢"),
    };
    rightHead.createSpan({ text: rightTitleMap[this.statsRightTab] || rightTitleMap.grade });
    const rightTabs = rightHead.createDiv({ cls: "tos-row" });
    for (const tb of [
      { id: "grade", label: "🎯 評級" },
      { id: "session", label: "🕒 時段" },
      { id: "slice", label: "🧪 切片" },
    ]) {
      const b = rightTabs.createEl("button", {
        cls: `tos-filter-pill ${this.statsRightTab === tb.id ? "active" : ""}`,
        text: tb.label,
      });
      b.onclick = () => {
        this.statsRightTab = tb.id;
        this.render(false);
      };
    }

    if (this.statsRightTab === "grade") {
      this.renderMetricsTable(
        rightCard,
        ["評級", "筆數", "勝率", "累計 R", "淨盈虧"],
        byGrade.map((g) => [
          g.grade,
          String(g.n),
          `${g.winRate.toFixed(0)}%`,
          { text: `${g.totalR >= 0 ? "+" : ""}${g.totalR.toFixed(2)}R`, cls: rColorCls(g.totalR) },
          { text: `$${g.netPnl.toFixed(0)}`, cls: rColorCls(g.netPnl) },
        ]),
        "目前區間尚無已平倉模擬／實盤交易紀錄。"
      );
    } else if (this.statsRightTab === "session") {
      this.renderMetricsTable(
        rightCard,
        ["時段", "筆數", "勝率", "累計 R"],
        bySession.map((s) => [
          s.session,
          String(s.n),
          `${s.winRate.toFixed(0)}%`,
          { text: `${s.totalR >= 0 ? "+" : ""}${s.totalR.toFixed(2)}R`, cls: rColorCls(s.totalR) },
        ]),
        "目前區間尚無已平倉時段統計。"
      );
    } else {
      this.renderMetricsTable(
        rightCard,
        ["區間", "筆數", "PF", "均虧R", "累計R", "合規"],
        stats.slices25.map((s) => [
          s.label,
          String(s.n),
          s.n ? s.pf.toFixed(2) : "-",
          s.n ? `${s.avgLossR.toFixed(2)}R` : "-",
          {
            text: s.n ? `${s.totalR >= 0 ? "+" : ""}${s.totalR.toFixed(2)}R` : "-",
            cls: s.n ? rColorCls(s.totalR) : "",
          },
          s.n ? `${s.compRate.toFixed(0)}%` : "-",
        ]),
        ""
      );
    }

    board.mountCard("stats_overview", overviewCard);
    board.mountCard("stats_curve", curveCard);
    board.mountCard("stats_donut", donutCard);
    board.mountCard("stats_left", leftCard);
    board.mountCard("stats_right", rightCard);
    board.finalize();
  }

  renderEquityCurve(parent, closedScoped) {
    const curveCard = parent.createDiv({ cls: "tos-card" });
    const curveHead = curveCard.createDiv({ cls: "tos-card-title" });
    curveHead.createSpan({ text: uiTitle("card_stats_curve", "📈 累計 R 淨值曲線（Equity Curve）") });
    if (closedScoped.length === 0) {
      curveCard.createDiv({ cls: "tos-alert-box", text: "目前區間尚無已平倉單，結算後將自動繪製累計 R 曲線。" });
      return curveCard;
    }
    let acc = 0;
    const pts = [0];
    for (const t of closedScoped) {
      acc += t.rVal;
      pts.push(acc);
    }
    const minV = Math.min(0, ...pts);
    const maxV = Math.max(0, ...pts);
    const span = Math.max(1, maxV - minV);
    const W = 720;
    const H = 130;
    const padX = 12;
    const padY = 14;
    const xOf = (i) => padX + (i / (pts.length - 1)) * (W - padX * 2);
    const yOf = (v) => H - padY - ((v - minV) / span) * (H - padY * 2);
    const yZero = yOf(0);
    const polyPts = pts.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const areaPts = `${xOf(0).toFixed(1)},${yZero.toFixed(1)} ${polyPts} ${xOf(pts.length - 1).toFixed(1)},${yZero.toFixed(1)}`;
    const lastVal = pts[pts.length - 1];
    const strokeCol = lastVal >= 0 ? "var(--tos-accent-green)" : "var(--tos-red)";

    curveHead.createSpan({
      cls: `tos-badge ${lastVal >= 0 ? "good" : "bad"}`,
      text: `目前 ${lastVal >= 0 ? "+" : ""}${lastVal.toFixed(2)}R ｜ Peak +${maxV.toFixed(2)}R`,
    });
    const svgBox = curveCard.createDiv({ cls: "tos-svg-chart" });
    svgBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="tosCurveGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${strokeCol}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="${strokeCol}" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${yZero.toFixed(1)}" x2="${W - padX}" y2="${yZero.toFixed(1)}" stroke="currentColor" stroke-opacity="0.22" stroke-dasharray="4 4"/>
      <polygon points="${areaPts}" fill="url(#tosCurveGrad)"/>
      <polyline points="${polyPts}" fill="none" stroke="${strokeCol}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${xOf(pts.length - 1).toFixed(1)}" cy="${yOf(lastVal).toFixed(1)}" r="4" fill="${strokeCol}"/>
    </svg>`;
    return curveCard;
  }

  renderDonutChart(parent, closedScoped, winRate) {
    const donutCard = parent.createDiv({ cls: "tos-card" });
    donutCard.createDiv({ cls: "tos-card-title", text: uiTitle("card_stats_donut", "🍩 盈虧分佈（WIN / LOSS / BE）") });
    const winN = closedScoped.filter((t) => classifyTrade(t) === "win").length;
    const lossN = closedScoped.filter((t) => classifyTrade(t) === "loss").length;
    const beN = closedScoped.filter((t) => classifyTrade(t) === "be").length;
    const totN = closedScoped.length;
    if (totN === 0) {
      donutCard.createDiv({ cls: "tos-alert-box", text: "尚無已平倉資料。" });
      return donutCard;
    }
    const C = 2 * Math.PI * 38;
    const wLen = (winN / totN) * C;
    const lLen = (lossN / totN) * C;
    const bLen = (beN / totN) * C;
    const donutWrap = donutCard.createDiv({ cls: "tos-donut-wrap" });
    donutWrap.innerHTML = `
      <svg width="112" height="112" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="38" fill="none" stroke="var(--background-modifier-border)" stroke-width="12"/>
        <circle cx="50" cy="50" r="38" fill="none" stroke="var(--tos-accent-green)" stroke-width="12" stroke-dasharray="${wLen.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/>
        <circle cx="50" cy="50" r="38" fill="none" stroke="var(--tos-red)" stroke-width="12" stroke-dasharray="${lLen.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-wLen).toFixed(1)}" transform="rotate(-90 50 50)"/>
        <circle cx="50" cy="50" r="38" fill="none" stroke="var(--tos-amber-strong)" stroke-width="12" stroke-dasharray="${bLen.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-(wLen + lLen)).toFixed(1)}" transform="rotate(-90 50 50)"/>
        <text x="50" y="54" text-anchor="middle" fill="var(--text-normal)" font-size="13" font-weight="800">${winRate.toFixed(0)}%</text>
      </svg>
      <div class="tos-donut-legend">
        <div><span class="tos-dot tos-dot--win"></span>盈利 WIN：<strong>${winN}</strong></div>
        <div><span class="tos-dot tos-dot--loss"></span>虧損 LOSS：<strong>${lossN}</strong></div>
        <div><span class="tos-dot tos-dot--be"></span>平保 BE：<strong>${beN}</strong></div>
      </div>
    `;
    return donutCard;
  }

  renderMetricsTable(parent, headers, rows, emptyMsg) {
    if (rows.length === 0 && emptyMsg) {
      parent.createDiv({ cls: "tos-alert-box", text: emptyMsg });
      return;
    }
    const tbl = parent.createEl("table", { cls: "tos-table" });
    const hr = tbl.createEl("tr");
    for (const h of headers) hr.createEl("th", { text: h });
    for (const row of rows) {
      const tr = tbl.createEl("tr");
      for (const cell of row) {
        if (typeof cell === "object" && cell !== null) {
          tr.createEl("td", { cls: cell.cls || "", text: cell.text });
        } else {
          tr.createEl("td", { text: String(cell) });
        }
      }
    }
  }

  renderStrategyTab(wrap, stats) {
    const view = wrap.createDiv({ cls: "tos-strat-view" });
    const appendRich = (parent, text) => {
      const rx = /(\*{2}[^*]+\*{2}|\{(?:red|green|amber|white):[^}]+\}|\n)/g;
      let last = 0;
      let m;
      while ((m = rx.exec(text)) !== null) {
        if (m.index > last) parent.appendText(text.slice(last, m.index));
        const tok = m[0];
        if (tok === "\n") {
          parent.createEl("br");
        } else if (tok.startsWith("**")) {
          parent.createEl("strong", { text: tok.slice(2, -2) });
        } else if (tok.startsWith("{red:")) {
          parent.createSpan({ cls: "c-red", text: tok.slice(5, -1) });
        } else if (tok.startsWith("{green:")) {
          parent.createSpan({ cls: "c-green", text: tok.slice(7, -1) });
        } else if (tok.startsWith("{amber:")) {
          parent.createSpan({ cls: "c-amber", text: tok.slice(7, -1) });
        } else if (tok.startsWith("{white:")) {
          parent.createSpan({ cls: "c-white", text: tok.slice(7, -1) });
        }
        last = rx.lastIndex;
      }
      if (last < text.length) parent.appendText(text.slice(last));
    };

    const trades = stats.tradeDetails || [];
    const matchSetup = (setup, keys) => {
      const s = String(setup || "");
      return keys.some((k) => s.includes(k));
    };
    const fmtKpi = (keys, extraFilter) => {
      const arr = trades.filter((t) => matchSetup(t.setup, keys) && (!extraFilter || extraFilter(t)));
      if (!arr.length) return { n: 0, wr: "-", pf: "-", r: "0.00R", rVal: 0 };
      const m = calcTradeMetrics(arr);
      return {
        n: m.n,
        wr: `${m.winRate.toFixed(1)}%`,
        pf: Number.isFinite(m.pf) ? m.pf.toFixed(2) : "∞",
        r: `${m.totalR >= 0 ? "+" : ""}${m.totalR.toFixed(1)}R`,
        rVal: m.totalR,
      };
    };

    const STRATEGIES = ACTIVE_STRATEGIES;
    const cur = STRATEGIES.find((x) => x.id === this.activeStrategyId) || STRATEGIES[0];
    if (!this.strategyChecks[cur.id]) this.strategyChecks[cur.id] = {};
    const board = this.makeBoardHost(view, "strategy");
    const scratch = document.createElement("div");

    // 1. 頂部三軌策略切換卡（外框包覆可收闔標題、三張策略卡與下方對應之原課鐵律橫幅；收闔時右側顯示當前策略）
    const topCard = scratch.createDiv({ cls: "tos-card tos-strat-top-card" });
    const topHdr = topCard.createDiv({ cls: "tos-card-title" });
    topHdr.createSpan({ text: uiTitle("card_strat_selector", "📐 三軌策略切換、原課鐵律") });
    topHdr.createSpan({ cls: `tos-strat-collapsed-pill is-${cur.id}`, text: cur.title });
    const cov = countCoveredDiagrams(this.app);
    const topToolbar = topHdr.createDiv({ cls: "tos-strat-toolbar" });
    topToolbar.onclick = (ev) => ev.stopPropagation();
    const stagePills = topToolbar.createDiv({ cls: "tos-strat-stage-pills" });
    const STAGES = [
      { id: "all", label: "全部" },
      { id: "pre", label: "盤前掃盤" },
      { id: "entry", label: "進場執行" },
      { id: "manage", label: "持倉管理" },
    ];
    for (const sg of STAGES) {
      const sb = stagePills.createEl("button", {
        cls: `tos-filter-pill ${this.stratStageFilter === sg.id ? "active" : ""}`,
        text: sg.label,
      });
      sb.onclick = (ev) => {
        ev.stopPropagation();
        this.stratStageFilter = sg.id;
        this.render(false);
      };
    }
    const replayBtn = topToolbar.createEl("button", {
      cls: "tos-filter-pill tos-replay-launch-btn",
      text: "🧭 實戰拆解",
      title: "開啟「動能回流完整案例逐步拆解 Stepper」（對應 A+ PB 模板）",
    });
    replayBtn.onclick = (ev) => {
      ev.stopPropagation();
      new StrategyReplayModal(this.app, {
        onCreatePb: () => this.createCard("pb"),
        onOpenNote: (p: string) => this.openNote(p),
      }).open();
    };
    topToolbar.createSpan({
      cls: "tos-diag-cov-pill",
      text: `🖼 圖庫 ${cov.covered}/${cov.total}`,
      title: "已放入 02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解/ 覆蓋的自訂圖檔數量",
    });
    const bar = topCard.createDiv({ cls: "tos-strat-bar" });
    for (const st of STRATEGIES) {
      const kpi = fmtKpi(st.keys);
      const chip = bar.createDiv({
        cls: `tos-strat-chip is-${st.id}${this.activeStrategyId === st.id ? " active" : ""}`,
      });
      chip.onclick = () => {
        this.activeStrategyId = st.id;
        this.render(false);
      };
      const top = chip.createDiv({ cls: "tos-strat-chip-top" });
      top.createDiv({ cls: "tos-strat-chip-title", text: st.title });
      top.createSpan({ cls: `tos-tag-pill ${st.pillCls}`, text: st.pill });
      const subEl = chip.createDiv({ cls: "tos-strat-chip-sub", text: st.sub });
      subEl.title = st.sub || "";

      const kpiRow = chip.createDiv({ cls: "tos-strat-kpi-row" });
      const s1 = kpiRow.createSpan(); s1.appendText("樣本 "); s1.createEl("b", { text: String(kpi.n) }); s1.appendText(" 筆");
      const s2 = kpiRow.createSpan(); s2.appendText("勝率 "); s2.createEl("b", { text: kpi.wr });
      const s3 = kpiRow.createSpan(); s3.appendText("PF "); s3.createEl("b", { text: kpi.pf });
      const s4 = kpiRow.createSpan(); s4.appendText("累計 "); s4.createEl("b", { cls: kpi.rVal > 0 ? "pos" : kpi.rVal < 0 ? "neg" : "", text: kpi.r });
    }

    // 2. 依三大策略切換紅、黃、藍鐵律橫幅（置於同一頂部策略卡內）
    const ruleToneCls = cur.id === "squeeze" ? "is-amber" : cur.id === "v7" ? "is-blue" : "is-red";
    const ruleBanner = topCard.createDiv({ cls: `tos-red-rule-banner tos-rule-banner-row ${ruleToneCls}` });
    ruleBanner.createSpan({ text: cur.rule });

    // 3. 左面板：看盤結構與進場硬標準
    const leftPanel = scratch.createDiv({ cls: "tos-card tos-panel" });
    leftPanel.createDiv({ cls: "tos-panel-hdr", text: uiTitle("card_strat_left", "📺 看盤結構、原課硬標準") });

    const DIAG_ALIAS = {
      標準四分屏: "rev_tf_4",
      新第一招: "rev_sub_1", 新第二招: "rev_sub_2", 新第三招: "rev_sub_3", 原第三招: "rev_sub_ban",
      進場扳機: "rev_tl_entry", "動態壓損（-0.5R）": "rev_tl_be", "風險砍半至 -0.5R": "rev_tl_be", "三階移動鎖利": "rev_tl_trail", "平價保護與 1H EMA50 移損": "rev_tl_trail", "8 小時時間止損": "rev_tl_time_exit", "8 小時無動能離場": "rev_tl_time_exit",
      "5M 起步": "sq_tf_5m", "15M 起步": "sq_tf_15m",
      "① 內縮直破昨高低": "sq_sub_1", "② 外側二次壓縮": "sq_sub_2", "③ 假破回內反轉": "sq_sub_3", 逆大框短打: "sq_sub_4", 純內部震盪: "sq_sub_ban",
      "4 倍手數與 0721 掛單": "sq_tl_limit", "+1.2R 零風險點": "sq_tl_be", "4R 斐波分段鎖利": "sq_tl_4r", "不過夜與停盤紅線": "sq_tl_rule",
      標準雙時框: "v7_tf_std", 日內等價: "v7_tf_intra",
      六大微觀形態: "v7_sub_1", 大實體真破位: "v7_sub_2", "1H 經典 K 簡化": "v7_sub_3", 高階EMA加倉: "v7_sub_4", "高階 EMA 加倉": "v7_sub_4", "中軸 / 單看 PDH": "v7_sub_ban",
      "反推入場＆止損留白": "v7_tl_rr", "動態保本與分批": "v7_tl_be", "職業 EMA 加倉分支": "v7_tl_add", "百筆小真倉試煉": "v7_tl_100",
    };
    const withDiag = (item) => {
      if (item.diagramKey || item.key) return item;
      const nm = String(item.name || item.head || item.lbl || "").trim();
      const hit = DIAG_ALIAS[nm];
      return hit ? { ...item, diagramKey: hit } : item;
    };

    let activeLeftCard = null;
    let activeLeftDrawer = null;
    let activeLeftCaret = null;
    const toggleLeftDiag = (holder, caretEl, item) => {
      const isSame = activeLeftCard === holder;
      if (activeLeftDrawer) { activeLeftDrawer.remove(); activeLeftDrawer = null; }
      if (activeLeftCard) activeLeftCard.classList.remove("is-diag-open");
      if (activeLeftCaret) activeLeftCaret.textContent = "▸";
      if (isSame) {
        activeLeftCard = null;
        activeLeftCaret = null;
        return;
      }
      activeLeftCard = holder;
      activeLeftCaret = caretEl;
      holder.classList.add("is-diag-open");
      if (caretEl) caretEl.textContent = "▾";
      activeLeftDrawer = renderDiagramDrawer(
        holder,
        this.app,
        item,
        (p) => this.openNotePath(p),
        () => toggleLeftDiag(holder, caretEl, item)
      );
    };

    const sf = this.stratStageFilter || "all";
    const showTf = sf === "all" || sf === "pre";
    const showChecks = sf === "all" || sf === "entry";
    const showSpecs = sf === "all" || sf === "pre";
    const showSubs = sf === "all" || sf === "entry";
    const showTl = sf === "all" || sf === "manage";
    const showLinks = sf === "all" || sf === "manage";

    // 時框階梯（等寬步驟卡，徹底消除折行斷裂）
    const tfSec = leftPanel.createDiv({ cls: "tos-strat-block" });
    if (!showTf) tfSec.style.display = "none";
    tfSec.createDiv({ cls: "tos-sec-title", text: uiTitle("sec_strat_tf", "時框階梯") });
    const ladder = tfSec.createDiv({ cls: "tos-tf-ladder" });
    for (const rawL of cur.ladders) {
      const l = withDiag(rawL);
      const hasDiag = Boolean(resolveDiagramSpec(l));
      const grp = ladder.createDiv({ cls: `tos-tf-group${hasDiag ? " is-diag-item" : ""}` });
      let tfCaret = null;
      if (l.lbl) {
        const lblEl = grp.createDiv({ cls: "tos-tf-lbl-top" });
        lblEl.createSpan({ text: l.lbl });
        if (hasDiag) tfCaret = lblEl.createSpan({ cls: "tos-diag-caret", text: "▸" });
      }
      const steps = Array.isArray(l.steps) ? l.steps : [];
      const stepsGrid = grp.createDiv({ cls: "tos-tf-steps-grid" });
      stepsGrid.style.setProperty("--tos-tf-cols", String(Math.max(1, steps.length)));
      steps.forEach(([k, v], i) => {
        const card = stepsGrid.createDiv({ cls: `tos-tf-card${i > 0 ? " has-arrow" : ""}` });
        card.createDiv({ cls: "tos-tf-k", text: k || "" });
        card.createDiv({ cls: "tos-tf-v", text: v || "" });
      });
      if (hasDiag) {
        grp.onclick = () => toggleLeftDiag(grp, tfCaret, l);
      }
    }

    // 進場硬標準與否決紅線（左色條分級微卡片 ＋ 主旨／細則雙行分層）
    const chkSec = leftPanel.createDiv({ cls: "tos-strat-block" });
    if (!showChecks) chkSec.style.display = "none";
    const chkTitle = chkSec.createDiv({ cls: "tos-sec-title tos-sec-title-split" });
    chkTitle.createSpan({ text: uiTitle("sec_strat_checks", "進場硬標準、否決紅線（連動今日作戰）") });
    const goGateLink = chkTitle.createEl("button", { cls: "tos-ghost-btn tos-sec-act-btn", text: "⚔️ 去今日作戰檢核 →" });
    goGateLink.onclick = () => {
      this.activeStrategyId = cur.id;
      this.activeTab = "ops";
      this.render(false);
    };
    const chkList = chkSec.createDiv({ cls: "tos-rule-card-list" });
    for (const rawC of cur.checks) {
      const c = withDiag(rawC);
      const hasDiag = Boolean(resolveDiagramSpec(c));
      const tone = c.cls === "veto" ? "is-veto" : c.cls === "bonus" ? "is-bonus" : "is-std";
      const card = chkList.createDiv({ cls: `tos-rule-card ${tone}${hasDiag ? " is-diag-item" : ""}` });
      const head = card.createDiv({ cls: "tos-rule-card-head" });
      if (c.tag) head.createSpan({ cls: `tos-dot-tag${c.cls ? " " + c.cls : ""}`, text: c.tag });
      const cleanTitle = String(c.title || "").replace(/[？?]+$/, "").trim();
      let caretEl = null;
      if (cleanTitle) {
        head.createSpan({ cls: "tos-rule-card-title", text: cleanTitle });
        if (hasDiag) caretEl = head.createSpan({ cls: "tos-diag-caret", text: "▸" });
        const parts = String(c.txt || "")
          .split(/\r?\n|；/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (parts.length > 1) {
          const ul = card.createDiv({ cls: "tos-tl-bullets tos-rule-bullets" });
          for (const p of parts) {
            const line = ul.createDiv({ cls: "tos-tl-bullet" });
            line.createSpan({ cls: "tos-tl-dot", text: "·" });
            const span = line.createSpan({ cls: "tos-tl-btxt" });
            appendRich(span, p);
            highlightPlainTextNodes(span);
          }
        } else {
          const bodyEl = card.createDiv({ cls: "tos-rule-card-body" });
          appendRich(bodyEl, c.txt || "");
          highlightPlainTextNodes(bodyEl);
        }
      } else {
        const bodyEl = head.createSpan({ cls: "tos-chk-txt" });
        appendRich(bodyEl, c.txt || "");
        if (hasDiag) caretEl = head.createSpan({ cls: "tos-diag-caret", text: "▸" });
      }
      if (hasDiag) {
        card.onclick = () => toggleLeftDiag(card, caretEl, c);
      }
    }

    // 指標與介面規格（一次性盤面配置放底部備查，膠囊鍵名＋柔和底線）
    const specSec = leftPanel.createDiv({ cls: "tos-strat-block" });
    if (!showSpecs) specSec.style.display = "none";
    specSec.createDiv({ cls: "tos-sec-title", text: uiTitle("sec_strat_specs", "指標、介面規格") });
    const specList = specSec.createDiv({ cls: "tos-spec-list" });
    for (const sp of cur.specs) {
      const item = specList.createDiv({ cls: "tos-spec-item" });
      item.createSpan({ cls: "tos-spec-k", text: sp.k });
      const vEl = item.createSpan({ cls: "tos-spec-v" });
      appendRich(vEl, sp.v);
    }

    // 右面板：子招式戰績與持倉時間軸
    const rightPanel = scratch.createDiv({ cls: "tos-card tos-panel" });
    rightPanel.createDiv({ cls: "tos-panel-hdr", text: uiTitle("card_strat_right", "🎯 子招式戰績、持倉時間軸") });

    const tblSec = rightPanel.createDiv({ cls: "tos-strat-block" });
    if (!showSubs) tblSec.style.display = "none";
    tblSec.createDiv({ cls: "tos-sec-title", text: uiTitle("sec_strat_subs", "子招式實績（自動連動帳本）") });

    let activeRightHolder = null;
    let activeRightDrawer = null;
    let activeRightCaret = null;
    const closeRightDiag = () => {
      if (activeRightDrawer) { activeRightDrawer.remove(); activeRightDrawer = null; }
      if (activeRightHolder) activeRightHolder.classList.remove("is-diag-open");
      if (activeRightCaret) activeRightCaret.textContent = "▸";
      activeRightHolder = null;
      activeRightCaret = null;
    };

    const subList = tblSec.createDiv({ cls: "tos-sub-list" });
    for (const rawSub of cur.subSetups) {
      const sub = withDiag(rawSub);
      const hasDiag = Boolean(resolveDiagramSpec(sub));
      const card = subList.createDiv({
        cls: `tos-sub-card${sub.ban ? " is-ban" : ""}${hasDiag ? " is-diag-item" : ""}`,
      });
      const head = card.createDiv({ cls: "tos-sub-head" });
      const titleWrap = head.createDiv({ cls: "tos-sub-title-wrap" });
      titleWrap.createSpan({ cls: "tos-sub-name", text: sub.name });
      const subCaret = hasDiag ? titleWrap.createSpan({ cls: "tos-diag-caret", text: "▸" }) : null;

      const kpiWrap = head.createDiv({ cls: "tos-sub-kpi" });
      if (sub.ban) {
        kpiWrap.createSpan({ cls: "tos-kpi-pill is-ban", text: `🚫 ${sub.staticKpi || "禁止"}` });
      } else if (sub.staticKpi) {
        kpiWrap.createSpan({ cls: "tos-kpi-pill is-flat", text: sub.staticKpi });
      } else {
        const sk = fmtKpi(sub.keys, sub.filterFn);
        if (sk.n === 0) {
          kpiWrap.createSpan({ cls: "tos-kpi-pill is-zero", text: "0 筆" });
        } else {
          const toneCls = sk.rVal > 0 ? "is-win" : sk.rVal < 0 ? "is-loss" : "is-flat";
          const kpiPill = kpiWrap.createSpan({
            cls: `tos-kpi-pill is-clickable ${toneCls}`,
            text: `${sk.n}單 · ${sk.wr} · ${sk.r}`,
          });
          kpiPill.title = "點擊前往戰情總帳複盤此招式紀錄 ↗";
          kpiPill.onclick = (ev) => {
            ev.stopPropagation();
            this.ledgerSetupKeys = Array.isArray(sub.keys) && sub.keys.length > 0 ? sub.keys : [sub.name];
            this.ledgerSetupLabel = sub.name;
            this.ledgerDisplayMode = "table";
            this.activeTab = "ledger";
            this.render(false);
          };
        }
      }

      const bodyEl = card.createDiv({ cls: "tos-sub-body" });
      appendRich(bodyEl, sub.desc);
      highlightPlainTextNodes(bodyEl);

      if (hasDiag) {
        card.onclick = () => {
          const isSame = activeRightHolder === card;
          closeRightDiag();
          if (isSame) return;
          activeRightHolder = card;
          activeRightCaret = subCaret;
          card.classList.add("is-diag-open");
          if (subCaret) subCaret.textContent = "▾";
          activeRightDrawer = renderDiagramDrawer(card, this.app, sub, (p) => this.openNotePath(p), closeRightDiag);
        };
      }
    }

    // 持倉管理時間軸（數字圓章 ＋ 微底步驟卡 ＋ 分號自動條列短行）
    const tlSec = rightPanel.createDiv({ cls: "tos-strat-block" });
    if (!showTl) tlSec.style.display = "none";
    tlSec.createDiv({ cls: "tos-sec-title", text: uiTitle("sec_strat_tl", "進場、持倉管理時間軸") });
    const timeline = tlSec.createDiv({ cls: "tos-timeline tos-tl-cards" });
    cur.timeline.forEach((rawT, idx) => {
      const t = withDiag(rawT);
      const hasDiag = Boolean(resolveDiagramSpec(t));
      const item = timeline.createDiv({ cls: `tos-tl-card${t.cls ? " " + t.cls : ""}${hasDiag ? " is-diag-item" : ""}` });
      const headRow = item.createDiv({ cls: "tos-tl-card-head" });
      headRow.createSpan({ cls: "tos-tl-num", text: String(idx + 1) });
      headRow.createSpan({ cls: "tos-tl-head", text: t.head });
      const tlCaret = hasDiag ? headRow.createSpan({ cls: "tos-diag-caret", text: "▸" }) : null;
      const parts = String(t.desc || "")
        .split(/\r?\n|；/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length > 1) {
        const ul = item.createDiv({ cls: "tos-tl-bullets" });
        for (const p of parts) {
          const line = ul.createDiv({ cls: "tos-tl-bullet" });
          line.createSpan({ cls: "tos-tl-dot", text: "·" });
          const span = line.createSpan({ cls: "tos-tl-btxt" });
          appendRich(span, p);
          highlightPlainTextNodes(span);
        }
      } else {
        const descEl = item.createDiv({ cls: "tos-tl-desc" });
        appendRich(descEl, t.desc || "");
        highlightPlainTextNodes(descEl);
      }
      if (hasDiag) {
        item.onclick = () => {
          const isSame = activeRightHolder === item;
          closeRightDiag();
          if (isSame) return;
          activeRightHolder = item;
          activeRightCaret = tlCaret;
          item.classList.add("is-diag-open");
          if (tlCaret) tlCaret.textContent = "▾";
          activeRightDrawer = renderDiagramDrawer(item, this.app, t, (p) => this.openNotePath(p), closeRightDiag);
        };
      }
    });

    const linkBar = rightPanel.createDiv({ cls: "tos-link-bar" });
    if (!showLinks) linkBar.style.display = "none";
    for (const lk of cur.links) {
      const b = linkBar.createEl("button", { cls: "tos-ghost-btn", text: lk.label });
      b.onclick = () => this.openNotePath(lk.path);
    }

    const hasLeftCard = showTf || showChecks || showSpecs;
    const hasRightCard = showSubs || showTl || showLinks;
    board.mountCard("strat_selector", topCard);
    if (hasLeftCard) board.mountCard("strat_left", leftPanel);
    if (hasRightCard) board.mountCard("strat_right", rightPanel);
    board.finalize();

    // 單卡階段篩選（盤前掃盤／持倉管理）優先橫向填滿全寬，不影響編排模式與持久化設定
    const activeSinglePanel =
      hasLeftCard && !hasRightCard ? leftPanel : !hasLeftCard && hasRightCard ? rightPanel : null;
    if (!this.arrangeMode && activeSinglePanel) {
      const slot = activeSinglePanel.closest(".tos-board-slot") as HTMLElement | null;
      if (slot) {
        slot.classList.remove("tos-span-2", "tos-span-3", "tos-span-4", "tos-span-6");
        slot.classList.add("tos-span-6");
      }
      activeSinglePanel.classList.add("is-stage-full");
      if (sf === "pre" && activeSinglePanel === leftPanel) {
        activeSinglePanel.classList.add("is-stage-pre-split");
      }
    }
  }
  renderMapTab(wrap, stats) {
    const board = this.makeBoardHost(wrap, "map");
    const scratch = document.createElement("div");

    // 1. 頂部 5 條進度：📚 現代必修課 ＋ Gate 1～4（五關晉級主線 ＋ 同框底部焦點下一堂推進條）
    const pfNow = stats.northStar.pf;
    const g = ACTIVE_GATES;
    const openCount = Array.isArray(stats.openTrades) ? stats.openTrades.length : 0;
    const totalTradeCount = stats.tradeCount + openCount;
    const g3Ok = stats.tradeCount >= g.tradeGoal && pfNow > g.pfTarget;
    const courseTotal = Math.max(0, Number(stats.coursesTotal) || 0);
    const courseOk = courseTotal > 0 && stats.coursesDone >= courseTotal;
    const gateBars = [
      {
        step: "01",
        key: "course",
        name: uiTitle("card_map_course", "📚 現代必修課"),
        cur: stats.coursesDone,
        goal: Math.max(1, courseTotal),
        unit: "堂",
        ok: courseOk,
        need: courseTotal ? `還差 ${Math.max(0, courseTotal - stats.coursesDone)} 堂完課` : "尚無課程",
        run: () => (stats.nextLesson ? this.openNotePath(stats.nextLesson.path) : this.openNotePath(HOME_MOC_PATH)),
      },
      { step: "02", key: "hw", name: "裸 K 畫圖", cur: stats.hwCount, goal: g.hwGoal, unit: "張", ok: stats.hwCount >= g.hwGoal, need: `目標累積 ${g.hwGoal} 張 HW`, run: () => this.createCard("hw") },
      { step: "03", key: "pb", name: "A+ 圖庫", cur: stats.pbCount, goal: g.pbGoal, unit: "張", ok: stats.pbCount >= g.pbGoal, need: `目標累積 ${g.pbGoal} 張 PB`, run: () => this.createCard("pb") },
      {
        step: "04",
        key: "trade",
        name: "百單模擬",
        cur: totalTradeCount,
        goal: g.tradeGoal,
        unit: "筆",
        ok: g3Ok,
        need: openCount > 0
          ? `已結算 ${stats.tradeCount} · 持倉 ${openCount}｜PF > ${g.pfTarget}（現 ${pfNow.toFixed(2)}）`
          : `${g.tradeGoal} 筆結算＋PF > ${g.pfTarget}（現 ${pfNow.toFixed(2)}）`,
        run: () => this.createCard("trade"),
      },
      { step: "05", key: "live", name: "微型真倉", cur: g3Ok ? 1 : 0, goal: 1, unit: "關", ok: false, need: "微型真倉實測 +15R", run: () => this.openNotePath("01_我的交易憲法與SOP/3_頂級交易員養成SOP.md") },
    ];
    const gateBlock = scratch.createDiv({ cls: "tos-card tos-gate-block" });
    const passedCount = gateBars.filter((x) => x.ok).length;
    const gateHdr = gateBlock.createDiv({ cls: "tos-card-title" });
    gateHdr.createSpan({ text: uiTitle("card_map_gates", "🏁 生涯五關晉級主線") });
    gateHdr.createSpan({
      cls: `tos-badge ${passedCount === gateBars.length ? "good" : "neutral"}`,
      text: `已通關 ${passedCount} / ${gateBars.length} 關`,
    });

    const gateGrid = gateBlock.createDiv({ cls: "tos-kpi-grid tos-gate-grid tos-gate-grid-5" });
    for (const gb of gateBars) {
      const isFull = gb.ok;
      const pct = Math.min(100, (gb.cur / gb.goal) * 100);
      const card = gateGrid.createDiv({ cls: `tos-kpi tos-kpi-${gb.key}${isFull ? " is-complete" : ""}` });
      const top = card.createDiv({ cls: "tos-kpi-top" });
      const nameWrap = top.createDiv({ cls: "tos-gate-name-wrap" });
      nameWrap.createSpan({ cls: "tos-gate-step", text: gb.step });
      nameWrap.createSpan({ cls: "tos-gate-name", text: gb.name });
      top.createSpan({ cls: "tos-kpi-pct", text: isFull ? "✅" : `${Math.round(pct)}%` });

      const valEl = card.createDiv({ cls: "tos-kpi-val tos-gate-val" });
      valEl.createSpan({ cls: "tos-kpi-num", text: String(gb.cur) });
      valEl.createSpan({ cls: "tos-kpi-den", text: ` / ${gb.goal} ${gb.unit}` });

      const track = card.createDiv({ cls: "tos-bar-track" });
      track.createDiv({ cls: "tos-bar-fill" }).style.width = `${pct}%`;
      card.createDiv({
        cls: "tos-kpi-sub",
        text: isFull ? "已通關" : gb.need,
      });
      card.title = `${gb.step} ${gb.name}：${gb.cur} / ${gb.goal} ${gb.unit}\n${isFull ? "已通關" : gb.need}\n（點擊前往）`;
      card.onclick = () => gb.run();
      card.tabIndex = 0;
      card.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); gb.run(); } };
    }

    // 同框底部焦點「下一堂推進條」
    const nextStrip = gateBlock.createDiv({ cls: "tos-next-lesson-strip" });
    if (stats.nextLesson) {
      const info = nextStrip.createDiv({ cls: "tos-next-lesson-info" });
      info.createSpan({ cls: "tos-next-badge", text: "NEXT" });
      info.createSpan({ cls: "tos-lesson-series", text: stats.nextSeries });
      const clean = stats.nextLesson.basename.replace(/（整理）$/, "").replace(/_/g, " ");
      info.createSpan({ cls: "tos-next-lesson-name", text: clean, title: stats.nextLesson.basename });
      const acts = nextStrip.createDiv({ cls: "tos-row tos-next-lesson-acts" });
      const openBtn = acts.createEl("button", { cls: "tos-ghost-btn", text: "📖 打開課程" });
      openBtn.onclick = () => this.openNotePath(stats.nextLesson.path);
      const doneBtn = acts.createEl("button", { cls: "tos-btn-lesson", text: "✅ 標記完課" });
      doneBtn.onclick = () => this.markLessonWatched(stats.nextLesson);
    } else {
      nextStrip.createSpan({ cls: "tos-next-lesson-done", text: "🎉 Allen 現代主線必修課程已全部完課！" });
    }

    // 4. HW／PB 資料庫（單行緊湊工具列 ＋ 標題右側快速建卡 ＋ 語意膠囊易讀性升級）
    const formatTrainId = (name) => {
      const raw = String(name || "").trim();
      const tail = raw.match(/(?:_|-)(\d{3})(?:_|$)/);
      if (tail) return `#${tail[1]}`;
      const parts = raw.split("_").filter(Boolean);
      if (parts.length > 1) return parts[parts.length - 1];
      return raw.length > 12 ? `${raw.slice(0, 12)}…` : (raw || "-");
    };
    const formatShortDate = (d) => {
      const s = String(d || "").trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(2) : (s || "-");
    };

    const renderTrainDb = (parent, title, kind, list, cols) => {
      const card = parent.createDiv({ cls: "tos-card tos-db-card" });
      const head = card.createDiv({ cls: "tos-card-title" });
      head.createSpan({ text: title });
      const real = list.filter((x) => !x.isExample);
      const headRight = head.createDiv({ cls: "tos-row" });
      const countBadge = headRight.createSpan({ cls: "tos-badge neutral", text: `${real.length} 筆` });
      const addMini = headRight.createEl("button", { cls: "tos-ext-btn tos-card-hdr-btn", text: "＋ 新增" });
      addMini.onclick = (ev) => {
        ev.stopPropagation();
        this.createCard(kind);
      };

      const toolbar = card.createDiv({ cls: "tos-db-toolbar tos-db-toolbar-inline" });
      const search = toolbar.createEl("input", { type: "search", cls: "tos-db-search", placeholder: "🔍 搜尋檔名／商品／關鍵字" });
      const syms = ["ALL", ...new Set(real.map((x) => String(x.symbol || "").trim()).filter((v) => v && v !== "-"))];
      const symSel = toolbar.createEl("select", { cls: "tos-select" });
      for (const sym of syms) symSel.createEl("option", { value: sym, text: sym === "ALL" ? "全部商品" : sym });
      const sortSel = toolbar.createEl("select", { cls: "tos-select" });
      for (const so of [
        { id: "date-desc", label: "日期 新→舊" },
        { id: "date-asc", label: "日期 舊→新" },
        { id: "name", label: "名稱" },
      ]) sortSel.createEl("option", { value: so.id, text: so.label });

      if (!real.length) {
        const emptyBox = card.createDiv({ cls: "tos-db-empty" });
        emptyBox.createSpan({ text: "尚無紀錄，建立第一張卡片即可開始累積資料庫。" });
        const emptyBtn = emptyBox.createEl("button", { cls: "tos-btn-lesson", text: `＋ 建立首張 ${kind.toUpperCase()}` });
        emptyBtn.onclick = () => this.createCard(kind);
        return card;
      }

      const wrapEl = card.createDiv({ cls: "tos-db-wrap" });
      const tbl = wrapEl.createEl("table", { cls: "tos-table tos-db-table" });
      const thead = tbl.createEl("thead");
      const hr = thead.createEl("tr");
      for (const c of cols) hr.createEl("th", { text: c.label });

      const tbody = tbl.createEl("tbody");
      const rows = [];
      for (const it of real) {
        const tr = tbody.createEl("tr", { cls: "tos-link-row" });
        tr.dataset.symbol = String(it.symbol || "-");
        tr.dataset.date = String(it.date || "");
        tr.dataset.name = String(it.name || "");
        tr.dataset.search = [it.name, it.symbol, it.timeframe, it.concept, it.strategy, it.direction, it.session, it.date]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        tr.onclick = () => this.openNotePath(it.file.path);
        for (const c of cols) {
          const td = tr.createEl("td");
          if (c.cls) td.className = c.cls;
          if (typeof c.render === "function") {
            c.render(td, it);
          } else {
            td.textContent = String(c.get(it) || "-");
          }
        }
        rows.push(tr);
      }

      const apply = () => {
        const q = search.value.trim().toLowerCase();
        const sym = symSel.value;
        let shown = 0;
        for (const tr of rows) {
          const ok = (!q || tr.dataset.search.includes(q)) && (sym === "ALL" || tr.dataset.symbol === sym);
          tr.style.display = ok ? "" : "none";
          if (ok) shown += 1;
        }
        countBadge.textContent = shown === rows.length ? `${rows.length} 筆` : `${shown} / ${rows.length} 筆`;
      };
      const sortRows = () => {
        const mode = sortSel.value;
        const sorted = [...rows].sort((a, b) => {
          if (mode === "date-asc") return a.dataset.date.localeCompare(b.dataset.date);
          if (mode === "name") return a.dataset.name.localeCompare(b.dataset.name, "zh-Hant", { numeric: true });
          return b.dataset.date.localeCompare(a.dataset.date);
        });
        for (const tr of sorted) tbody.appendChild(tr);
        apply();
      };
      search.oninput = apply;
      symSel.onchange = apply;
      sortSel.onchange = sortRows;
      return card;
    };

    const renderTextEllipsis = (td, val) => {
      const s = String(val || "").trim();
      if (!s || s === "-") {
        td.textContent = "-";
        return;
      }
      td.createSpan({ cls: "tos-db-ellipsis", text: s, title: s });
    };

    const hwCard = renderTrainDb(scratch, `${uiTitle("card_map_hw", "✍️ 畫圖作業 HW")}（${stats.hwCount} / ${ACTIVE_GATES.hwGoal}）`, "hw", stats.hwList || [], [
      {
        label: "編號",
        cls: "tos-nowrap",
        render: (td, x) => td.createSpan({ cls: "tos-db-id", text: formatTrainId(x.name), title: x.name }),
      },
      { label: "日期", cls: "tos-nowrap tos-db-date", get: (x) => formatShortDate(x.date) },
      {
        label: "商品",
        cls: "tos-nowrap",
        render: (td, x) => td.createSpan({ cls: "tos-db-sym", text: x.symbol || "-" }),
      },
      {
        label: "時框",
        cls: "tos-nowrap",
        render: (td, x) => (x.timeframe ? td.createSpan({ cls: "tos-ktag tos-db-tf", text: x.timeframe }) : (td.textContent = "-")),
      },
      { label: "概念", cls: "tos-db-wide-col", render: (td, x) => renderTextEllipsis(td, x.concept) },
    ]);
    const pbCard = renderTrainDb(scratch, `${uiTitle("card_map_pb", "🎯 A+ 圖庫 PB")}（${stats.pbCount} / ${ACTIVE_GATES.pbGoal}）`, "pb", stats.pbList || [], [
      {
        label: "編號",
        cls: "tos-nowrap",
        render: (td, x) => td.createSpan({ cls: "tos-db-id", text: formatTrainId(x.name), title: x.name }),
      },
      { label: "日期", cls: "tos-nowrap tos-db-date", get: (x) => formatShortDate(x.date) },
      {
        label: "商品",
        cls: "tos-nowrap",
        render: (td, x) => td.createSpan({ cls: "tos-db-sym", text: x.symbol || "-" }),
      },
      {
        label: "方向",
        cls: "tos-nowrap",
        render: (td, x) => {
          const d = String(x.direction || "").toUpperCase();
          if (!d || d === "-") {
            td.textContent = "-";
            return;
          }
          const isLong = d.includes("LONG");
          const isShort = d.includes("SHORT");
          td.createSpan({ cls: `tos-dir-tag ${isLong ? "is-long" : isShort ? "is-short" : ""}`, text: d });
        },
      },
      { label: "策略", cls: "tos-db-wide-col", render: (td, x) => renderTextEllipsis(td, x.strategy) },
      {
        label: "RR",
        cls: "tos-nowrap",
        render: (td, x) => {
          const n = Number(x.rr || 0);
          if (!n) {
            td.textContent = "-";
            return;
          }
          const rrCls = n >= 3 ? "is-high" : n >= 2 ? "is-mid" : "";
          td.createSpan({ cls: `tos-db-rr ${rrCls}`.trim(), text: `1:${n.toFixed(1)}` });
        },
      },
    ]);

    // 5. Allen 主線課程進度（補上百分比高亮膠囊）
    const serCard = scratch.createDiv({ cls: "tos-card tos-map-series" });
    serCard.createDiv({ cls: "tos-card-title", text: uiTitle("card_map_series", "📚 Allen 主線課程進度（點擊開啟 MOC）") });
    const serGrid = serCard.createDiv({ cls: "tos-series-grid" });
    for (const s of stats.seriesStats) {
      const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
      const isFull = s.total > 0 && pct >= 100;
      const row = serGrid.createDiv({ cls: `tos-series-row tos-link-row${isFull ? " is-complete" : ""}` });
      row.onclick = () => this.openNotePath(s.moc);
      row.tabIndex = 0;
      row.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.openNotePath(s.moc); } };
      const head = row.createDiv({ cls: "tos-series-head" });
      head.createSpan({ cls: "tos-series-name", text: s.label });
      const metaRight = head.createDiv({ cls: "tos-series-meta" });
      metaRight.createSpan({ cls: "tos-series-pct", text: `${s.done}/${s.total}` });
      metaRight.createSpan({ cls: `tos-series-rate${isFull ? " is-full" : ""}`, text: isFull ? "✅" : `${pct}%` });
      const track = row.createDiv({ cls: "tos-bar-track" });
      track.createDiv({ cls: "tos-bar-fill" }).style.width = `${pct}%`;
    }

    // 6. 系統入口（2 欄精緻捷徑磚）
    const linkCard = scratch.createDiv({ cls: "tos-card tos-map-links" });
    linkCard.createDiv({ cls: "tos-card-title", text: uiTitle("card_map_links", "🧭 系統入口") });
    const linksBox = linkCard.createDiv({ cls: "tos-map-link-tiles" });
    for (const lk of ACTIVE_LINKS) {
      const tile = linksBox.createEl("button", { cls: "tos-map-link-tile" });
      const raw = String(lk.label || "").trim();
      const spIdx = raw.indexOf(" ");
      const icon = spIdx > 0 && spIdx <= 4 ? raw.slice(0, spIdx) : "📄";
      const labelTxt = spIdx > 0 && spIdx <= 4 ? raw.slice(spIdx + 1).trim() : raw;
      tile.createSpan({ cls: "tos-map-tile-ico", text: icon });
      tile.createSpan({ cls: "tos-map-tile-txt", text: labelTxt });
      tile.createSpan({ cls: "tos-map-tile-arr", text: "↗" });
      tile.onclick = () => this.openNotePath(lk.path);
    }

    board.mountCard("map_gates", gateBlock);
    board.mountCard("map_series", serCard);
    board.mountCard("map_links", linkCard);
    board.mountCard("map_hw", hwCard);
    board.mountCard("map_pb", pbCard);
    board.finalize();
  }

  async loadConfig() {
    const f = this.app.vault.getAbstractFileByPath(CONFIG_PATH);
    if (!(f instanceof TFile)) {
      try {
        await this.app.vault.create(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2));
      } catch (e) {
        /* 檔案建立失敗時仍用預設值 */
      }
      applyConfig(DEFAULT_CONFIG);
      return;
    }
    try {
      const raw = await this.app.vault.read(f);
      applyConfig(JSON.parse(raw));
    } catch (e) {
      new Notice("Trading OS 設定檔 JSON 格式有誤，暫用預設值");
      applyConfig(DEFAULT_CONFIG);
    }
  }

  async render(forceRescan = true) {
    await this.loadConfig();
    const isTabChanged = this._prevTab !== this.activeTab;
    this._prevTab = this.activeTab;
    const root = this.contentEl;
    const prevScroll = root.scrollTop;
    const prevParentScroll = root.parentElement ? root.parentElement.scrollTop : 0;
    root.empty();
    if (isTabChanged) {
      root.scrollTop = 0;
      if (root.parentElement) root.parentElement.scrollTop = 0;
    }
    const wrap = root.createDiv({ cls: "tos-wrap" });
    const activeTheme = applyThemeToContainer(wrap, this.plugin?.settings?.theme);
    if (forceRescan || !this.cachedStats) {
      this.cachedStats = this.collectVaultStats();
    }
    const stats = this.cachedStats;

    // 1. 戰情標題列（不吸頂）＋ 分頁導覽列（唯一吸頂）
    const header = wrap.createDiv({ cls: "tos-header tos-header-top" });
    const titleRow = header.createDiv({ cls: "tos-title-row" });
    const h2 = titleRow.createEl("h2", {
      cls: this.arrangeMode ? "tos-inline-editable" : "",
      text: uiTitle("appTitle", "⚔️ Trading OS 操控工作台"),
    });
    if (this.arrangeMode) {
      h2.title = "點擊原地修改工作台主標題";
      h2.onclick = () => this.startInlineTitleEdit(h2, "appTitle", "⚔️ Trading OS 操控工作台");
    }
    titleRow.createSpan({
      cls: `tos-pill ${stats.breakerLevel}`,
      text: stats.breakerText,
    });

    const clockWrap = header.createDiv({ cls: "tos-clock" });
    this.clockEl = clockWrap.createSpan({ text: "🕒 --:--:--" });
    this.kzEl = clockWrap.createSpan({ cls: "tos-pill", text: "Killzone" });
    this.updateClockDom();

    // 2. 分頁導覽列（吸頂）＋ 極簡 3 顆全域按鈕（皮膚／新增模組／內容編輯全數融入 🎛️ 編排工作室）
    const stickyBar = wrap.createDiv({ cls: "tos-sticky-bar" });
    const tabsBar = stickyBar.createDiv({ cls: "tos-tabs" });
    const tabsLeft = tabsBar.createDiv({ cls: "tos-tabs-left" });
    const tabDefs = [
      { id: "ops", key: "tab_ops", fallback: "⚔️ 今日作戰", zone: "live" },
      { id: "intel", key: "tab_intel", fallback: "📡 每日資訊", zone: "live" },
      { id: "strategy", key: "tab_strategy", fallback: "📐 策略聖經", zone: "review" },
      { id: "ledger", key: "tab_ledger", fallback: "📒 戰情總帳", zone: "review" },
      { id: "stats", key: "tab_stats", fallback: "📊 百單體檢", zone: "review" },
      { id: "map", key: "tab_map", fallback: "🎯 生涯地圖", zone: "learn" },
    ];
    for (const td of tabDefs) {
      const labelTxt = uiTitle(td.key, td.fallback);
      const tbtn = tabsLeft.createEl("button", {
        cls: `tos-tab tos-zone-${td.zone || "review"}${this.activeTab === td.id ? " active" : ""}${this.arrangeMode ? " tos-inline-editable-tab" : ""}`,
        text: labelTxt,
      });
      if (this.arrangeMode && this.activeTab === td.id) {
        tbtn.title = "再次點擊原地修改此分頁名稱";
      }
      tbtn.onclick = () => {
        if (this.arrangeMode && this.activeTab === td.id) {
          this.startInlineTitleEdit(tbtn, td.key, td.fallback);
          return;
        }
        this.activeTab = td.id;
        this.render(false);
      };
    }

    const tabsRight = tabsBar.createDiv({ cls: "tos-tabs-right" });
    const openTrades = Array.isArray(stats?.openTrades) ? stats.openTrades : [];
    if (openTrades.length > 0) {
      const tipsByStrat = {
        reversion: "「動能回流」浮盈推 BE · 留意 8h 時間止損",
        squeeze: "「動能壓縮」達 1R / 結構位推 BE · 禁隨意加倉",
        v7: "「v7.0 流動性」保護位推 BE · 禁中途改遠止損",
      };
      const getTradeProtectTip = (setup) => {
        const s = String(setup || "");
        const matched = ACTIVE_STRATEGIES.find(
          (st) => Array.isArray(st.keys) && st.keys.some((k) => s.includes(k))
        );
        return (matched && tipsByStrat[matched.id]) || "依進場計畫推 BE · 嚴守結構止損";
      };
      const detail = openTrades.map((t) => `${t.symbol} ${t.direction}`).join("、");
      const posBtn = tabsRight.createEl("button", {
        cls: "tos-top-pos-pill",
        text: openTrades.length === 1 ? `📌 持倉 ${openTrades[0].symbol}` : `📌 持倉 ${openTrades.length} 單`,
      });
      posBtn.title = openTrades.length === 1
        ? `${detail}｜${getTradeProtectTip(openTrades[0].setup)}（點擊開啟交易單）`
        : `${detail}（點擊檢視各單策略保護與 BE 狀態）`;
      posBtn.onclick = () => {
        if (openTrades.length === 1) {
          this.openNotePath(openTrades[0].file.path);
        } else {
          const items = openTrades.map((t) => ({
            name: `${t.symbol} ${t.direction}${t.setup && t.setup !== "-" ? ` · ${t.setup}` : ""}`,
            date: t.closeStr || "",
            badge: t.be ? { text: "✅ 已設 BE", cls: "good" } : { text: "⏳ 未設 BE", cls: "warn" },
            hint: `🛡️ ${getTradeProtectTip(t.setup)}`,
            file: t.file,
          }));
          new CardListModal(
            this.app,
            "📌 持倉中交易單",
            items,
            this,
            "點擊任一持倉單即可開啟筆記平倉／更新平價保護（BE）"
          ).open();
        }
      };
    }
    const arrangeBtn = tabsRight.createEl("button", {
      cls: `tos-ext-btn${this.arrangeMode ? " is-active-tool" : ""}`,
      text: this.arrangeMode ? "✅ 完成編排" : "🎛️ 編排",
      title: "進入所見即所得編輯工作室（新增模組、換皮膚色票、原地改名、單卡改內容、拖曳排序）",
    });
    arrangeBtn.onclick = () => {
      this.arrangeMode = !this.arrangeMode;
      this.render(false);
    };
    const btnRefresh = tabsRight.createEl("button", { cls: "tos-ext-btn tos-refresh-btn", text: "🔄 刷新" });
    btnRefresh.onclick = async () => {
      if (this.activeTab === "intel") {
        btnRefresh.disabled = true;
        btnRefresh.textContent = "⏳ 同步中";
        await this.ensureIntelData(true);
      }
      this.render();
    };
    const btnGitSync = tabsRight.createEl("button", {
      cls: "tos-ext-btn tos-git-sync-btn",
      text: "☁️ 備份",
      title: "一鍵將 Trading Vault 與外掛專案 Commit 並 Push 至 GitHub Private 私人倉庫",
    });
    btnGitSync.onclick = async () => {
      const req = (window as any)?.require;
      const cp = req ? req("child_process") : null;
      const fsMod = req ? req("fs") : null;
      if (!cp || !fsMod) {
        new Notice("⚠️ 一鍵 Git 備份僅支援 Obsidian 桌面端", 4000);
        return;
      }
      const execGit = (args: string[], cwd: string) =>
        new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
          cp.execFile("git", args, { cwd, windowsHide: true }, (err: any, stdout: string, stderr: string) => {
            resolve({ code: err ? err.code || 1 : 0, stdout: String(stdout || "").trim(), stderr: String(stderr || "").trim() });
          });
        });
      const syncRepo = async (label: string, repoPath: string) => {
        if (!repoPath || !fsMod.existsSync(`${repoPath}\\.git`) && !fsMod.existsSync(`${repoPath}/.git`)) {
          return `${label}: 略過`;
        }
        const st = await execGit(["status", "--porcelain"], repoPath);
        if (st.code !== 0) return `${label}: 檢查失敗`;
        let committed = false;
        if (st.stdout) {
          const addRes = await execGit(["add", "-A"], repoPath);
          if (addRes.code !== 0) return `${label}: 暫存失敗`;
          const now = new Date();
          const pad = (n: number) => String(n).padStart(2, "0");
          const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
          const cm = await execGit(["commit", "-m", `chore(sync): auto backup ${ts}`], repoPath);
          if (cm.code !== 0) return `${label}: Commit 失敗`;
          committed = true;
        }
        const ahead = await execGit(["rev-list", "--count", "@{u}..HEAD"], repoPath);
        const needPush = committed || (ahead.code === 0 && Number(ahead.stdout) > 0);
        if (!needPush) return `${label}: 已最新`;
        const ps = await execGit(["push", "origin", "main"], repoPath);
        if (ps.code !== 0) return `${label}: 推送失敗 (${ps.stderr.split("\n")[0] || "error"})`;
        return `${label}: 已同步`;
      };

      btnGitSync.disabled = true;
      btnGitSync.textContent = "⏳ 備份中";
      try {
        const vaultBase = (this.app?.vault?.adapter as any)?.basePath || "C:\\Trading Vault";
        const wbBase = "c:\\Users\\eric\\.gemini\\test\\trading-os-workbench";
        const r1 = await syncRepo("Vault", vaultBase);
        const r2 = await syncRepo("外掛", wbBase);
        new Notice(`☁️ GitHub Private 備份結果：${r1} ｜ ${r2}`, 6000);
      } catch (e: any) {
        new Notice(`❌ 備份發生異常：${e?.message || e}`, 5000);
      } finally {
        btnGitSync.disabled = false;
        btnGitSync.textContent = "☁️ 備份";
      }
    };
    const navItems = [
      { label: "🎯 圖書館總目錄 ↗", path: HOME_MOC_PATH },
    ];
    for (const item of navItems) {
      const b = tabsRight.createEl("button", { cls: "tos-ext-btn", text: item.label });
      b.onclick = () => this.openNotePath(item.path);
    }

    // 2.5 Hearth 風格鍵盤優先快搜與 `>` 指令列（可於設定頁開關）
    if (activeTheme.showCommandBar) {
      renderCommandBar(wrap, {
        app: this.app,
        getActions: () => this.getCommandActions(),
        openNotePath: (p) => this.openNotePath(p),
      });
    }

    // 3. 依 activeTab 動態渲染內容
    if (this.activeTab === "ops") await this.renderOpsTab(wrap, stats);
    else if (this.activeTab === "intel") await this.renderIntelTab(wrap, stats);
    else if (this.activeTab === "ledger") this.renderLedgerTab(wrap, stats);
    else if (this.activeTab === "stats") this.renderStatsTab(wrap, stats);
    else if (this.activeTab === "strategy") this.renderStrategyTab(wrap, stats);
    else if (this.activeTab === "map") this.renderMapTab(wrap, stats);

    if (isTabChanged) {
      root.scrollTop = 0;
      if (root.parentElement) root.parentElement.scrollTop = 0;
    } else {
      root.scrollTop = prevScroll;
      if (root.parentElement) root.parentElement.scrollTop = prevParentScroll;
    }
  }
}


class ContentEditorModal extends UnifiedEditorModal {
  constructor(app, view, opts = {}) {
    super(
      app,
      view,
      {
        defaultConfig: DEFAULT_CONFIG,
        defaultSymbols: DEFAULT_SIZER_SYMBOLS,
        getConfigPath: () => CONFIG_PATH,
        applyConfig,
      },
      Object.assign({ mode: "global", initialNav: view?.activeTab || "global" }, opts || {})
    );
  }
}

export function syncVaultPaths(paths: any) {
  const p = Object.assign({}, DEFAULT_PATHS, paths || {});
  HW_DIR = p.hwDir || DEFAULT_PATHS.hwDir;
  PB_DIR = p.pbDir || DEFAULT_PATHS.pbDir;
  TRADE_DIR = p.tradeDir || DEFAULT_PATHS.tradeDir;
  DRC_DIR = p.drcDir || DEFAULT_PATHS.drcDir;
  TEMPLATE_DIR = p.templateDir || DEFAULT_PATHS.templateDir;
  CONFIG_PATH = p.configPath || DEFAULT_PATHS.configPath;
  HOME_MOC_PATH = p.homeMocPath || DEFAULT_PATHS.homeMocPath;
  VACCINE_NOTE_PATH = p.vaccineNotePath || DEFAULT_PATHS.vaccineNotePath;
}

export function getActiveDayCutoffMode() {
  return ACTIVE_DAY_CUTOFF_MODE;
}

export async function updateDayCutoffInConfig(app: any, mode: string) {
  const f = app.vault.getAbstractFileByPath(CONFIG_PATH);
  let cur: any = Object.assign({}, DEFAULT_CONFIG);
  if (f instanceof TFile) {
    try {
      cur = Object.assign({}, DEFAULT_CONFIG, JSON.parse(await app.vault.read(f)));
    } catch (_) { }
  }
  cur.dayCutoffMode = mode === "taipei" ? "taipei" : "ny17";
  const txt = JSON.stringify(cur, null, 2);
  if (f instanceof TFile) await app.vault.modify(f, txt);
  else {
    const dir = CONFIG_PATH.includes("/") ? CONFIG_PATH.slice(0, CONFIG_PATH.lastIndexOf("/")) : "";
    if (dir && !app.vault.getAbstractFileByPath(dir)) {
      try { await app.vault.createFolder(dir); } catch (_) { }
    }
    await app.vault.create(CONFIG_PATH, txt);
  }
  applyConfig(cur);
}

export {
  VIEW_TYPE_TOS,
  DEFAULT_SETTINGS,
  DEFAULT_CONFIG,
  TradingOSView,
  ContentEditorModal,
};

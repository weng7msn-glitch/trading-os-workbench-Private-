import type {
  CardLayoutPref,
  CardWidthSpan,
  CustomModuleDef,
  FocusedEditorSection,
  TabCardLayouts,
} from "./types";

export interface CardRegistryItem {
  id: string;
  label: string;
  titleKey?: string;
  defaultSpan: CardWidthSpan;
  editorSection: FocusedEditorSection;
  sourceHint?: string;
  isCustom?: boolean;
  customDef?: CustomModuleDef;
}

export const TAB_CARD_REGISTRY: Record<string, CardRegistryItem[]> = {
  ops: [
    { id: "ops_gate", label: "🚦 盤中開倉閘門", titleKey: "card_gate", defaultSpan: "1/3", editorSection: "ops_gate" },
    { id: "ops_sizer", label: "🧮 手數試算", titleKey: "card_sizer", defaultSpan: "1/3", editorSection: "ops_sizer" },
    {
      id: "ops_drc",
      label: "🌙 今日 DRC 結算",
      titleKey: "card_drc",
      defaultSpan: "1/3",
      editorSection: "display_only",
      sourceHint: "自動對應今日 DRC 筆記（日期跟隨「🕒 紐約基準時區與 Killzones」所設之交易日換日基準）。",
    },
    { id: "ops_rx", label: "💊 疫苗處方", titleKey: "card_ops_rx", defaultSpan: "2/3", editorSection: "ops_vaccines" },
    {
      id: "ops_viol",
      label: "🚨 近期違紀次數",
      titleKey: "card_ops_viol",
      defaultSpan: "1/3",
      editorSection: "display_only",
      sourceHint: "自動掃描交易單中的違紀標記與次數統計；如需增刪監控之 #錯_ 標籤，請於「💊 疫苗處方」卡片編輯。",
    },
    {
      id: "ops_playbook",
      label: "🖼️ A+ 每日視覺錨定",
      titleKey: "card_ops_playbook",
      defaultSpan: "full",
      editorSection: "ops_playbook",
      sourceHint: "自動掃描 A+ 圖庫 (PB) 資料夾內筆記截圖每日輪播（路徑可於安裝精靈或設定分頁修改）。",
    },
  ],
  intel: [
    {
      id: "intel_ctrl",
      label: "📡 Allen 每日即時作戰資訊",
      titleKey: "card_intel_ctrl",
      defaultSpan: "1/2",
      editorSection: "display_only",
      sourceHint: "即時顯示同步時間、一鍵複製盤前簡報與當週作戰提醒（無須額外填寫欄位）。",
    },
    {
      id: "intel_tz",
      label: "🕒 紐約基準時區、Killzones",
      titleKey: "card_intel_tz",
      defaultSpan: "1/2",
      editorSection: "intel_tz",
      sourceHint: "Killzones 依紐約官方夏／冬令自動計算；下方換日基準同步顯示於本卡徽章並聯動今日 DRC 與交易日曆。",
    },
    {
      id: "intel_cal",
      label: "📅 核心數據避雷日曆",
      titleKey: "card_intel_cal",
      defaultSpan: "full",
      editorSection: "display_only",
      sourceHint: "即時同步 TradingView 經濟日曆（含公布值）與 ForexFactory 備援源，自動過濾 USD/EUR/GBP/JPY。",
    },
    {
      id: "intel_mkt",
      label: "📊 6 大品種結構位",
      titleKey: "card_intel_mkt",
      defaultSpan: "full",
      editorSection: "display_only",
      sourceHint: "即時掃描 XAUUSD / NSXUSD / SPXUSD / EURUSD / GBPUSD / USDJPY 之 PDH/PDL、亞盤與週高低結構位。",
    },
  ],
  strategy: [
    { id: "strat_selector", label: "📐 三軌策略切換、原課鐵律", titleKey: "card_strat_selector", defaultSpan: "full", editorSection: "strat_selector" },
    { id: "strat_left", label: "📺 看盤結構、原課硬標準", titleKey: "card_strat_left", defaultSpan: "1/2", editorSection: "strat_left" },
    { id: "strat_right", label: "🎯 子招式戰績、持倉時間軸", titleKey: "card_strat_right", defaultSpan: "1/2", editorSection: "strat_right" },
  ],
  ledger: [
    {
      id: "ledger_main",
      label: "📒 交易總帳本",
      titleKey: "card_ledger_main",
      defaultSpan: "full",
      editorSection: "ledger_symbols",
      sourceHint: "自動彙整交易日誌資料夾內之持倉與已平倉單；下方可自訂「全部商品」下拉篩選的預設商品清單。",
    },
    { id: "ledger_cal", label: "📅 交易日曆", titleKey: "card_ledger_cal", defaultSpan: "2/3", editorSection: "ledger_tz" },
    {
      id: "ledger_drc",
      label: "🌙 最近 7 天 DRC",
      titleKey: "card_ledger_drc",
      defaultSpan: "1/3",
      editorSection: "display_only",
      sourceHint: "自動讀取 DRC 資料夾中最新 7 份每日成績單的心流評分與明日唯一目標。",
    },
  ],
  stats: [
    {
      id: "stats_overview",
      label: "⏱️ 戰情統計、北極星 KPI",
      titleKey: "card_stats_overview",
      defaultSpan: "full",
      editorSection: "stats_overview",
    },
    {
      id: "stats_curve",
      label: "📈 累計 R 淨值曲線",
      titleKey: "card_stats_curve",
      defaultSpan: "2/3",
      editorSection: "display_only",
      sourceHint: "依所選統計區間內之已平倉交易單自動繪製累計 R 淨值走勢。",
    },
    {
      id: "stats_donut",
      label: "🍩 盈虧分佈環圖",
      titleKey: "card_stats_donut",
      defaultSpan: "1/3",
      editorSection: "display_only",
      sourceHint: "依已平倉交易單自動統計 WIN / LOSS / BE 筆數與勝率比例。",
    },
    { id: "stats_left", label: "🧭 策略／品種表現", defaultSpan: "1/2", editorSection: "stats_left" },
    { id: "stats_right", label: "🎯 評級／時段／切片", defaultSpan: "1/2", editorSection: "stats_right" },
  ],
  map: [
    { id: "map_gates", label: "🏁 生涯五關進度（必修課＋Gate 1～4）", defaultSpan: "full", editorSection: "map_gates" },
    { id: "map_series", label: "📚 Allen 主線課程進度", titleKey: "card_map_series", defaultSpan: "2/3", editorSection: "map_series" },
    { id: "map_links", label: "🧭 系統入口、捷徑", titleKey: "card_map_links", defaultSpan: "1/3", editorSection: "map_links" },
    { id: "map_hw", label: "✍️ 畫圖作業 HW 資料庫", titleKey: "card_map_hw", defaultSpan: "1/2", editorSection: "map_hw" },
    { id: "map_pb", label: "🎯 A+ 圖庫 PB 資料庫", titleKey: "card_map_pb", defaultSpan: "1/2", editorSection: "map_pb" },
  ],
};

export const SPAN_TO_COLS: Record<CardWidthSpan, number> = {
  auto: 4,
  "1/3": 2,
  "1/2": 3,
  "2/3": 4,
  full: 6,
};

function getCombinedRegistry(tabId: string, customModules?: CustomModuleDef[]): CardRegistryItem[] {
  const base = TAB_CARD_REGISTRY[tabId] || [];
  const extras: CardRegistryItem[] = (customModules || [])
    .filter((m) => m && m.tabId === tabId)
    .map((m) => ({
      id: m.id,
      label: m.title || "自訂模組",
      defaultSpan: (m.span && m.span !== "auto" ? m.span : "1/2") as CardWidthSpan,
      editorSection: "display_only" as FocusedEditorSection,
      isCustom: true,
      customDef: m,
    }));
  return [...base, ...extras];
}

export function resolveTabLayout(
  tabId: string,
  saved?: TabCardLayouts,
  customModules?: CustomModuleDef[]
): Array<CardRegistryItem & { hidden: boolean; span: CardWidthSpan; order: number }> {
  const combined = getCombinedRegistry(tabId, customModules);
  const savedList = Array.isArray(saved?.[tabId]) ? saved![tabId] : [];
  const prefMap = new Map<string, CardLayoutPref>();
  savedList.forEach((p, idx) => {
    if (p && p.id) prefMap.set(p.id, { ...p, order: typeof p.order === "number" ? p.order : idx });
  });

  return combined
    .map((item, idx) => {
      const pref = prefMap.get(item.id);
      return {
        ...item,
        hidden: Boolean(pref?.hidden),
        span: (pref?.span && pref.span !== "auto" ? pref.span : item.defaultSpan) as CardWidthSpan,
        order: typeof pref?.order === "number" ? pref.order : idx,
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function reorderCardInLayout(
  tabId: string,
  fromId: string,
  toId: string,
  saved?: TabCardLayouts,
  customModules?: CustomModuleDef[]
): CardLayoutPref[] {
  const list = resolveTabLayout(tabId, saved, customModules);
  const fromIdx = list.findIndex((x) => x.id === fromId);
  const toIdx = list.findIndex((x) => x.id === toId);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) {
    return list.map((x, i) => ({ id: x.id, hidden: x.hidden, span: x.span, order: i }));
  }
  const [moved] = list.splice(fromIdx, 1);
  list.splice(toIdx, 0, moved);
  return list.map((x, i) => ({ id: x.id, hidden: x.hidden, span: x.span, order: i }));
}

export function updateCardPrefInLayout(
  tabId: string,
  cardId: string,
  patch: Partial<CardLayoutPref>,
  saved?: TabCardLayouts,
  customModules?: CustomModuleDef[]
): CardLayoutPref[] {
  const list = resolveTabLayout(tabId, saved, customModules);
  return list.map((x, i) => {
    if (x.id !== cardId) return { id: x.id, hidden: x.hidden, span: x.span, order: i };
    return {
      id: x.id,
      hidden: patch.hidden !== undefined ? Boolean(patch.hidden) : x.hidden,
      span: patch.span || x.span,
      order: i,
    };
  });
}

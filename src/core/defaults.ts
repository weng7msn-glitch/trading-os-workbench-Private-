import type { PluginSettings, SizerSymbolSpec, ThemeConfig, VaultPathsConfig } from "./types";

export const DEFAULT_PATHS: VaultPathsConfig = {
  hwDir: "02_實戰練功與交易帳本/3_看圖作業_HW",
  pbDir: "02_實戰練功與交易帳本/4_A+圖庫_PB",
  tradeDir: "02_實戰練功與交易帳本/1_單筆交易日誌",
  drcDir: "02_實戰練功與交易帳本/2_每日成績單_DRC",
  templateDir: "02_實戰練功與交易帳本/模板",
  configPath: "System/trading-os-config.json",
  homeMocPath: "01_我的交易憲法與SOP/0_交易員總控台.md",
  vaccineNotePath: "01_我的交易憲法與SOP/2_虧損疫苗庫(錯題本).md",
};

export const DEFAULT_THEME: ThemeConfig = {
  style: "classic",
  accent: "emerald",
  density: "comfortable",
  radius: 12,
  showCommandBar: true,
  showPlaybookWidget: false,
};

export const DEFAULT_PLUGIN_SETTINGS: PluginSettings = {
  symbol: "XAUUSD",
  balance: 10000,
  riskPct: 1.0,
  slPips: 20,
  pipVal: 10,
  openOnStartup: false,
  replaceNewTab: false,
  wizardCompleted: true,
  theme: { ...DEFAULT_THEME },
  paths: { ...DEFAULT_PATHS },
};

export const DEFAULT_SIZER_SYMBOLS: SizerSymbolSpec[] = [
  { symbol: "XAUUSD", label: "黃金", pipVal: 10, unitHint: "0.1$=1pip" },
  { symbol: "NSXUSD", label: "納指100", pipVal: 1, unitHint: "1點=$1" },
  { symbol: "SPXUSD", label: "標普500", pipVal: 1, unitHint: "1點=$1" },
  { symbol: "EURUSD", label: "歐美", pipVal: 10, unitHint: "0.0001=1pip" },
  { symbol: "GBPUSD", label: "鎊美", pipVal: 10, unitHint: "0.0001=1pip" },
  { symbol: "USDJPY", label: "美日", pipVal: 6.5, unitHint: "0.01=1pip" },
];

export type DayCutoffMode = "ny17" | "taipei";
export type ThemeStyle = "classic" | "m3";
export type AccentTone = "emerald" | "cyan" | "amber" | "violet";
export type DensityMode = "compact" | "comfortable" | "spacious";
export type CardWidthSpan = "auto" | "1/3" | "1/2" | "2/3" | "full";

export type CustomModuleKind =
  | "heatmap"
  | "mini_kpi"
  | "playbook"
  | "timer"
  | "watchlist"
  | "memo"
  | "checklist"
  | "links"
  | "note_embed";

export type FocusedEditorSection =
  | "all"
  | "ops_gate"
  | "ops_sizer"
  | "ops_vaccines"
  | "ops_playbook"
  | "intel_tz"
  | "display_only"
  | "strat_selector"
  | "strat_rule"
  | "strat_left"
  | "strat_right"
  | "ledger_tz"
  | "ledger_symbols"
  | "stats_overview"
  | "stats_left"
  | "stats_right"
  | "map_gates"
  | "map_series"
  | "map_links"
  | "map_hw"
  | "map_pb";

export interface CustomModuleDef {
  id: string;
  tabId: string;
  kind: CustomModuleKind;
  title: string;
  span?: CardWidthSpan;
  // memo / note_embed / checklist / links / timer 資料欄位
  content?: string;
  items?: string[];
  links?: Array<{ label: string; target: string; isUrl?: boolean }>;
  notePath?: string;
  timerMinutes?: number;
}

export interface VaultPathsConfig {
  hwDir: string;
  pbDir: string;
  tradeDir: string;
  drcDir: string;
  templateDir: string;
  configPath: string;
  homeMocPath: string;
  vaccineNotePath: string;
}

export interface ThemeConfig {
  style: ThemeStyle;
  accent: AccentTone;
  density: DensityMode;
  radius: number;
  showCommandBar: boolean;
  showPlaybookWidget: boolean;
}

export interface CardLayoutPref {
  id: string;
  hidden?: boolean;
  span?: CardWidthSpan;
  order?: number;
}

export type TabCardLayouts = Record<string, CardLayoutPref[]>;

export interface SizerSymbolSpec {
  symbol: string;
  label: string;
  pipVal: number;
  unitHint: string;
}

export interface ConstitutionItem {
  key: string;
  title: string;
  desc: string;
}

export interface VaccineItem {
  tag: string;
  def: string;
  rx: string;
}

export interface SeriesItem {
  prefix: string;
  label: string;
  moc: string;
}

export interface LinkItem {
  label: string;
  path: string;
}

export interface StrategyCheckItem {
  key?: string;
  tag: string;
  cls: string;
  title?: string;
  txt: string;
}

export interface StrategySubSetup {
  name: string;
  desc: string;
  keys: string[];
  ban?: boolean;
  staticKpi?: string;
  filterFn?: (t: any) => boolean;
}

export interface StrategyTimelineItem {
  cls: string;
  head: string;
  desc: string;
}

export interface StrategySpecItem {
  k: string;
  v: string;
}

export interface StrategyLadderItem {
  lbl: string;
  steps: [string, string][];
}

export interface StrategyConfig {
  id: string;
  title: string;
  sub: string;
  pill: string;
  pillCls: string;
  keys: string[];
  defaultSetup?: string;
  rule: string;
  ladders: StrategyLadderItem[];
  specs: StrategySpecItem[];
  checks: StrategyCheckItem[];
  subSetups: StrategySubSetup[];
  timeline: StrategyTimelineItem[];
  links: LinkItem[];
}

export interface GatesConfig {
  hwGoal: number;
  pbGoal: number;
  tradeGoal: number;
  pfTarget: number;
}

export interface TradingOSConfig {
  _說明?: string;
  constitution: ConstitutionItem[];
  filters?: any[];
  vaccines: VaccineItem[];
  gates: GatesConfig;
  series: SeriesItem[];
  links: LinkItem[];
  strategies: StrategyConfig[];
  dayCutoffMode: DayCutoffMode;
  symbols: SizerSymbolSpec[];
  uiTitles: Record<string, string>;
  cardLayouts?: TabCardLayouts;
  customModules?: CustomModuleDef[];
}

export interface PluginSettings {
  symbol: string;
  balance: number;
  riskPct: number;
  slPips: number;
  pipVal: number;
  openOnStartup: boolean;
  replaceNewTab: boolean;
  wizardCompleted: boolean;
  theme: ThemeConfig;
  paths: VaultPathsConfig;
  calCacheAt?: number;
  calCacheData?: any[];
}

export interface TradeMetrics {
  n: number;
  winRate: number;
  avgLossR: number;
  avgWinR: number;
  pf: number;
  totalR: number;
  netPnl: number;
  compRate: number;
}

import { Modal, Notice, TFile } from "obsidian";
import type {
  AccentTone,
  CardWidthSpan,
  CustomModuleDef,
  DensityMode,
  FocusedEditorSection,
  TabCardLayouts,
  ThemeConfig,
  ThemeStyle,
} from "../core/types";
import { TAB_CARD_REGISTRY, resolveTabLayout, updateCardPrefInLayout } from "../core/layout";
import { normalizeTheme } from "../view/theme-engine";
import { CustomModuleEditorModal } from "./module-picker";

export interface UnifiedEditorOpts {
  mode: "card" | "global";
  initialNav?: string;
  // 單卡模式資訊
  tabId?: string;
  cardId?: string;
  cardLabel?: string;
  titleKey?: string;
  currentSpan?: CardWidthSpan;
  currentHidden?: boolean;
  editorSection?: FocusedEditorSection;
  sourceHint?: string;
  activeStrategyId?: string;
}

export interface UnifiedEditorEnv {
  defaultConfig: any;
  defaultSymbols: any[];
  getConfigPath: () => string;
  applyConfig: (cfg: any) => void;
}

const LONG_FIELDS = new Set(["def", "rx", "desc", "txt", "v", "rule", "text"]);
const WIDE_FIELDS = new Set(["def", "rx", "desc", "txt", "v"]);

const NAV_ITEMS = [
  { id: "global", label: "🌐 全域與外觀" },
  { id: "ops", label: "⚔️ 今日作戰" },
  { id: "intel", label: "📡 每日資訊" },
  { id: "strategy", label: "📐 策略聖經" },
  { id: "ledger", label: "📒 戰情總帳" },
  { id: "stats", label: "📊 百單體檢" },
  { id: "map", label: "🎯 生涯地圖" },
  { id: "modules", label: "🧩 模組與備份" },
];

const TAB_NAMES: Record<string, string> = {
  ops: "⚔️ 今日作戰",
  intel: "📡 每日資訊",
  strategy: "📐 策略聖經",
  ledger: "📒 戰情總帳",
  stats: "📊 百單體檢",
  map: "🎯 生涯地圖",
};

const TITLE_PH: Record<string, string> = {
  appTitle: "⚔️ Trading OS 操控工作台",
  tab_ops: "⚔️ 今日作戰",
  tab_intel: "📡 每日資訊",
  tab_strategy: "📐 策略聖經",
  tab_ledger: "📒 戰情總帳",
  tab_stats: "📊 百單體檢",
  tab_map: "🎯 生涯地圖",
  card_gate: "🚦 盤中開倉閘門",
  card_sizer: "🧮 手數試算",
  card_drc: "🌙 今日 DRC 結算",
  card_ops_rx: "💉 疫苗處方（行為定義 × 處方）",
  card_ops_viol: "🚨 近期違紀、犯錯次數",
  card_ops_playbook: "🖼️ A+ Playbook 每日視覺錨定",
  card_intel_ctrl: "📡 Allen 每日即時作戰資訊",
  card_intel_tz: "🕒 紐約基準時區、Killzones",
  card_intel_cal: "📅 本週核心數據避雷日曆（USD / EUR / GBP / JPY）",
  card_intel_mkt: "📊 6 大品種結構位掃描",
  card_strat_selector: "📐 三軌策略切換、原課鐵律",
  card_strat_left: "📺 看盤結構、原課硬標準",
  card_strat_right: "🎯 子招式戰績、持倉時間軸",
  sec_strat_tf: "時框階梯",
  sec_strat_checks: "進場硬標準、否決紅線（連動今日作戰）",
  sec_strat_specs: "指標、介面規格",
  sec_strat_subs: "子招式實績（自動連動帳本）",
  sec_strat_tl: "進場、持倉管理時間軸",
  card_ledger_main: "📒 交易總帳本（點擊「✏️ 結算/編輯」免手改 YAML）",
  card_ledger_cal: "📅 交易日曆",
  card_ledger_drc: "🌙 最近 7 天 DRC",
  card_stats_overview: "⏱️ 戰情統計區間",
  card_stats_curve: "📈 累計 R 淨值曲線（Equity Curve）",
  card_stats_donut: "🍩 盈虧分佈（WIN / LOSS / BE）",
  card_stats_setup: "🧭 策略表現",
  card_stats_symbol: "💹 各品種表現（依累計 R）",
  card_stats_grade: "🎯 A～E 品質照妖鏡",
  card_stats_session: "🕒 交易時段表現（亞／倫／美）",
  card_stats_slice: "🧪 每 25 筆外科切片體檢",
  card_map_course: "📚 現代必修課",
  card_map_hw: "✍️ 畫圖作業 HW",
  card_map_pb: "🎯 A+ 圖庫 PB",
  card_map_series: "📚 Allen 主線課程進度（點擊開啟 MOC）",
  card_map_links: "🧭 系統入口",
};

/**
 * 統一編輯器（單卡專注模式 ＋ 雙欄分頁導覽全域設定中心）
 * - 單卡模式與全域模式 100% 同源讀寫同一份設定，隨時無縫切換不遺失草稿。
 * - 全域模式嚴格依工作台 6 分頁順序排列，以左側導覽＋右側寬敞表單取代舊式多層折疊。
 */
export class UnifiedEditorModal extends Modal {
  view: any;
  env: UnifiedEditorEnv;
  opts: UnifiedEditorOpts;
  mode: "card" | "global";
  activeNav: string;
  activeStrategyId: string;

  data: any = null;
  dayCutoffMode: "ny17" | "taipei" = "ny17";
  gates: { hwGoal: number; pbGoal: number; tradeGoal: number; pfTarget: number } = {
    hwGoal: 20,
    pbGoal: 25,
    tradeGoal: 100,
    pfTarget: 2.0,
  };
  cardLayouts: TabCardLayouts = {};
  customModules: CustomModuleDef[] = [];
  themeDraft: ThemeConfig;

  // 單卡模式中的卡片外觀草稿
  cardSpanDraft: CardWidthSpan = "1/2";
  cardHiddenDraft = false;

  dirty = false;
  savedOnce = false;
  dirtyEl: HTMLElement | null = null;
  saveBtn: HTMLButtonElement | null = null;
  file: any = null;
  _onKeydown: ((ev: KeyboardEvent) => void) | null = null;

  constructor(app: any, view: any, env: UnifiedEditorEnv, opts: UnifiedEditorOpts) {
    super(app);
    this.view = view;
    this.env = env;
    this.opts = opts;
    this.mode = opts.mode || "global";
    this.activeNav = opts.initialNav || opts.tabId || "global";
    if (!NAV_ITEMS.some((n) => n.id === this.activeNav)) this.activeNav = "global";
    this.activeStrategyId = opts.activeStrategyId || view?.activeStrategyId || "reversion";
    this.themeDraft = normalizeTheme(view?.plugin?.settings?.theme);
    this.cardSpanDraft = opts.currentSpan || "1/2";
    this.cardHiddenDraft = Boolean(opts.currentHidden);
  }

  markDirty() {
    this.savedOnce = false;
    if (!this.dirty) {
      this.dirty = true;
      if (this.dirtyEl) this.dirtyEl.textContent = "● 未儲存";
      if (this.saveBtn) this.saveBtn.textContent = "💾 儲存變更";
    }
  }

  loadDataFromConfig(cfg: any) {
    const clone = (v: any) => JSON.parse(JSON.stringify(v));
    const def = this.env.defaultConfig;
    this.data = {
      constitution: clone(cfg.constitution || def.constitution),
      vaccines: clone(cfg.vaccines || def.vaccines),
      series: clone(cfg.series || def.series),
      links: clone(cfg.links || def.links),
      strategies: clone(cfg.strategies || def.strategies),
      symbols: clone(cfg.symbols || this.env.defaultSymbols),
      ledgerSymbols: (
        Array.isArray(cfg.ledgerSymbols)
          ? cfg.ledgerSymbols
          : Array.isArray(def.ledgerSymbols)
            ? def.ledgerSymbols
            : (this.env.defaultSymbols || []).map((x: any) => x.symbol)
      )
        .map((x: any) => ({ symbol: String(x || "").trim().toUpperCase() }))
        .filter((x: any) => x.symbol),
      killzones: clone(Array.isArray(cfg.killzones) && cfg.killzones.length ? cfg.killzones : (def.killzones || [])),
      uiTitles: clone(cfg.uiTitles && typeof cfg.uiTitles === "object" ? cfg.uiTitles : {}),
    };
    this.dayCutoffMode = cfg.dayCutoffMode === "taipei" ? "taipei" : "ny17";
    this.gates = Object.assign({ hwGoal: 20, pbGoal: 25, tradeGoal: 100, pfTarget: 2.0 }, cfg.gates || {});
    this.cardLayouts = clone(cfg.cardLayouts && typeof cfg.cardLayouts === "object" ? cfg.cardLayouts : {});
    this.customModules = clone(Array.isArray(cfg.customModules) ? cfg.customModules : []);
  }

  onClose() {
    if (this._onKeydown) {
      window.removeEventListener("keydown", this._onKeydown, true);
      this._onKeydown = null;
    }
    if (this.dirty && !this.savedOnce) new Notice("⚠️ 關閉未儲存，修改已放棄");
  }

  async onOpen() {
    const cfgPath = this.env.getConfigPath();
    this.file = this.app.vault.getAbstractFileByPath(cfgPath);
    let cfg = this.env.defaultConfig;
    if (this.file instanceof TFile) {
      try {
        cfg = Object.assign({}, this.env.defaultConfig, JSON.parse(await this.app.vault.read(this.file)));
      } catch {
        new Notice("設定檔格式有誤，先載入預設值");
      }
    }
    this.loadDataFromConfig(cfg);
    this.renderModal();

    this._onKeydown = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s") {
        ev.preventDefault();
        if (this.saveBtn) this.saveBtn.click();
      }
    };
    window.addEventListener("keydown", this._onKeydown, true);
  }

  async saveAll(): Promise<boolean> {
    const cleanTitles: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.data.uiTitles || {})) {
      const trimmed = String(v || "").trim();
      if (trimmed) cleanTitles[k] = trimmed;
    }

    // 單卡模式時同步寫入此卡的寬度與顯隱到 cardLayouts
    let nextLayouts: TabCardLayouts = JSON.parse(JSON.stringify(this.cardLayouts || {}));
    if (this.mode === "card" && this.opts.tabId && this.opts.cardId) {
      const updated = updateCardPrefInLayout(
        this.opts.tabId,
        this.opts.cardId,
        { span: this.cardSpanDraft, hidden: this.cardHiddenDraft },
        nextLayouts,
        this.customModules
      );
      nextLayouts = { ...nextLayouts, [this.opts.tabId]: updated };
      this.cardLayouts = nextLayouts;
    }

    const out = {
      _說明: "改這個檔案就能改工作台內容。存檔後立即生效。",
      constitution: this.data.constitution.map((x: any, i: number) => ({
        key: x.key || `g${i + 1}`,
        title: x.title || "",
        desc: x.desc || "",
      })),
      filters: [],
      vaccines: this.data.vaccines.map((x: any) => ({ tag: x.tag || "", def: x.def || "", rx: x.rx || "" })),
      gates: {
        hwGoal: Number(this.gates.hwGoal) || 20,
        pbGoal: Number(this.gates.pbGoal) || 25,
        tradeGoal: Number(this.gates.tradeGoal) || 100,
        pfTarget: Number(this.gates.pfTarget) || 2.0,
      },
      series: this.data.series.map((x: any) => ({ prefix: x.prefix || "", label: x.label || "", moc: x.moc || "" })),
      links: this.data.links.map((x: any) => ({ label: x.label || "", path: x.path || "" })),
      strategies: this.data.strategies,
      killzones: (Array.isArray(this.data.killzones) ? this.data.killzones : [])
        .map((x: any) => ({
          name: String(x.name || "").trim() || "🕒 Killzone",
          nyStart: String(x.nyStart || "").trim(),
          nyEnd: String(x.nyEnd || "").trim(),
        }))
        .filter((x: any) => x.nyStart && x.nyEnd),
      dayCutoffMode: this.dayCutoffMode === "taipei" ? "taipei" : "ny17",
      symbols: this.data.symbols
        .map((x: any) => ({
          symbol: String(x.symbol || "").trim().toUpperCase(),
          label: String(x.label || "").trim(),
          pipVal: Number(x.pipVal) || 10,
          unitHint: String(x.unitHint || "").trim(),
        }))
        .filter((x: any) => x.symbol),
      ledgerSymbols: (Array.isArray(this.data.ledgerSymbols) ? this.data.ledgerSymbols : [])
        .map((x: any) => String(typeof x === "string" ? x : x?.symbol || "").trim().toUpperCase())
        .filter(Boolean),
      uiTitles: cleanTitles,
      cardLayouts: nextLayouts,
      customModules: this.customModules,
    };

    try {
      const text = JSON.stringify(out, null, 2);
      const cfgPath = this.env.getConfigPath();
      if (this.file instanceof TFile) await this.app.vault.modify(this.file, text);
      else this.file = await this.app.vault.create(cfgPath, text);
      this.env.applyConfig(out);

      // 同步寫入外觀主題設定
      if (this.view?.plugin?.saveSettings) {
        await this.view.plugin.saveSettings({
          ...this.view.plugin.settings,
          theme: normalizeTheme(this.themeDraft),
        });
      }

      this.savedOnce = true;
      this.dirty = false;
      if (this.dirtyEl) this.dirtyEl.textContent = "已儲存";
      if (this.saveBtn) this.saveBtn.textContent = "💾 儲存";
      new Notice("✅ 設定與工作台內容已同步更新");
      this.view.render(true);
      return true;
    } catch (e: any) {
      new Notice(`儲存失敗：${e?.message || e}`);
      return false;
    }
  }

  renderModal() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.className = `modal-content tos-editor${this.mode === "global" ? " tos-editor-global" : " tos-editor-card"}`;
    if (this.modalEl) {
      this.modalEl.classList.toggle("tos-modal-wide", this.mode === "global");
    }

    // 頂部標題列
    const headBar = contentEl.createDiv({ cls: "tos-editor-headbar" });
    headBar.createEl("h3", {
      text:
        this.mode === "card"
          ? `✏️ 編輯卡片｜${this.opts.cardLabel || this.opts.cardId}`
          : "🔧 Trading OS 全域設定中心",
    });
    const headActs = headBar.createDiv({ cls: "tos-row" });

    if (this.mode === "card") {
      const goGlobal = headActs.createEl("button", { cls: "tos-ext-btn", text: "🔧 開啟全域設定中心" });
      goGlobal.onclick = () => {
        // 先把單卡草稿的寬度／顯隱同步進記憶體 cardLayouts，切去全域設定中心零遺失
        if (this.opts.tabId && this.opts.cardId) {
          this.cardLayouts = {
            ...this.cardLayouts,
            [this.opts.tabId]: updateCardPrefInLayout(
              this.opts.tabId,
              this.opts.cardId,
              { span: this.cardSpanDraft, hidden: this.cardHiddenDraft },
              this.cardLayouts,
              this.customModules
            ),
          };
        }
        this.mode = "global";
        this.activeNav = this.opts.tabId && NAV_ITEMS.some((n) => n.id === this.opts.tabId) ? this.opts.tabId : "global";
        this.renderModal();
      };
    } else {
      const expAllBtn = headActs.createEl("button", { cls: "tos-ext-btn", text: "▾ 全部展開" });
      expAllBtn.onclick = () => {
        contentEl.querySelectorAll(".tos-ed-main details").forEach((d) => {
          (d as HTMLDetailsElement).open = true;
        });
        requestAnimationFrame(() => {
          contentEl.querySelectorAll(".tos-ed-main textarea").forEach((ta) => this.grow(ta as HTMLTextAreaElement));
        });
      };
      const colAllBtn = headActs.createEl("button", { cls: "tos-ext-btn", text: "▸ 全部收闔" });
      colAllBtn.onclick = () => {
        contentEl.querySelectorAll(".tos-ed-main details").forEach((d) => {
          (d as HTMLDetailsElement).open = false;
        });
      };
      if (this.view?.plugin?.openSetupWizard) {
        const wizBtn = headActs.createEl("button", { cls: "tos-ext-btn", text: "🚀 安裝與分享精靈" });
        wizBtn.onclick = () => {
          this.close();
          this.view.plugin.openSetupWizard();
        };
      }
    }

    // 主內容區
    if (this.mode === "card") {
      const body = contentEl.createDiv({ cls: "tos-editor-body" });
      this.renderCardFocusedBody(body);
    } else {
      const shell = contentEl.createDiv({ cls: "tos-ed-shell" });
      const nav = shell.createDiv({ cls: "tos-ed-nav" });
      const main = shell.createDiv({ cls: "tos-ed-main" });

      for (const item of NAV_ITEMS) {
        const nb = nav.createEl("button", {
          cls: `tos-ed-nav-btn${this.activeNav === item.id ? " is-active" : ""}`,
          text: item.label,
        });
        nb.onclick = () => {
          this.activeNav = item.id;
          this.renderModal();
        };
      }

      this.renderGlobalSection(main, this.activeNav);
    }

    // 底部操作列
    const foot = contentEl.createDiv({ cls: "tos-editor-foot tos-editor-foot-split" });
    const footLeft = foot.createDiv({ cls: "tos-row" });
    if (this.mode === "card" && this.opts.tabId) {
      const resetTab = footLeft.createEl("button", { cls: "tos-ext-btn", text: "↺ 重設本頁佈局" });
      resetTab.onclick = () => {
        const next = { ...this.cardLayouts };
        delete next[this.opts.tabId!];
        this.cardLayouts = next;
        const reg = (TAB_CARD_REGISTRY[this.opts.tabId!] || []).find((c) => c.id === this.opts.cardId);
        if (reg) {
          this.cardSpanDraft = reg.defaultSpan;
          this.cardHiddenDraft = false;
        }
        this.markDirty();
        this.renderModal();
        new Notice("已重設本頁佈局（按儲存生效）");
      };
    } else {
      const openJsonBtn = footLeft.createEl("button", { cls: "tos-ext-btn", text: "📄 開啟 JSON 原檔" });
      openJsonBtn.onclick = () => {
        this.view.openNotePath(this.env.getConfigPath());
        this.close();
      };
    }

    const footRight = foot.createDiv({ cls: "tos-row" });
    this.dirtyEl = footRight.createSpan({ cls: "tos-editor-dirty", text: this.dirty ? "● 未儲存" : "" });
    const saveBtn = footRight.createEl("button", { cls: "mod-cta", text: this.dirty ? "💾 儲存變更" : "💾 儲存" });
    this.saveBtn = saveBtn;
    saveBtn.onclick = () => this.saveAll();

    const closeBtn = footRight.createEl("button", { text: "關閉" });
    closeBtn.onclick = () => {
      if (this.dirty && !this.savedOnce && closeBtn.dataset.armed !== "1") {
        closeBtn.dataset.armed = "1";
        closeBtn.textContent = "⚠️ 確認放棄修改?";
        closeBtn.classList.add("is-armed");
        window.setTimeout(() => {
          if (closeBtn.isConnected) {
            closeBtn.dataset.armed = "";
            closeBtn.textContent = "關閉";
            closeBtn.classList.remove("is-armed");
          }
        }, 3000);
        return;
      }
      this.close();
    };

    contentEl.addEventListener("input", () => this.markDirty());
    contentEl.addEventListener("change", () => this.markDirty());

    requestAnimationFrame(() => {
      contentEl.querySelectorAll("textarea").forEach((ta) => this.grow(ta as HTMLTextAreaElement));
    });
  }

  /* ========================================================================
     A. 單卡專注模式（上半部：卡片標題/寬度/顯隱；下半部：100% 真實對應內容）
     ======================================================================== */
  renderCardFocusedBody(body: HTMLElement) {
    // 1. 卡片顯示與版面區塊（每卡皆有）
    const dispCard = body.createDiv({ cls: "tos-ed-group" });
    dispCard.createDiv({ cls: "tos-ed-group-title", text: "🏷️ 卡片顯示與版面" });

    if (this.opts.titleKey) {
      this.textField(
        dispCard,
        "自訂卡片標題",
        this.data.uiTitles,
        this.opts.titleKey,
        TITLE_PH[this.opts.titleKey] || this.opts.cardLabel || ""
      );
    }

    const spanRow = dispCard.createDiv({ cls: "tos-editor-row" });
    spanRow.createSpan({ cls: "tos-editor-label", text: "桌面寬度" });
    const pills = spanRow.createDiv({ cls: "tos-row tos-span-pills" });
    const spanBtns: Array<{ v: CardWidthSpan; el: HTMLButtonElement }> = [];
    const syncSpan = () => {
      for (const b of spanBtns) b.el.classList.toggle("active", b.v === this.cardSpanDraft);
    };
    for (const [v, t] of [
      ["1/3", "1/3 寬"],
      ["1/2", "1/2 寬"],
      ["2/3", "2/3 寬"],
      ["full", "全寬"],
    ] as const) {
      const b = pills.createEl("button", { cls: "tos-filter-pill", text: t });
      b.onclick = (ev) => {
        ev.preventDefault();
        this.cardSpanDraft = v;
        syncSpan();
        this.markDirty();
      };
      spanBtns.push({ v, el: b });
    }
    syncSpan();

    const hidLbl = dispCard.createEl("label", { cls: "tos-check tos-card-cfg-hide" });
    const hidCb = hidLbl.createEl("input", { type: "checkbox" });
    hidCb.checked = this.cardHiddenDraft;
    hidCb.onchange = () => {
      this.cardHiddenDraft = hidCb.checked;
      this.markDirty();
    };
    hidLbl.createSpan({ text: "暫時隱藏此卡片（可於編排工作室隨時一鍵恢復）" });

    // 2. 本卡 100% 真實專屬內容區
    const sec = this.opts.editorSection || "display_only";
    const curStrat = this.getActiveStrategy();

    if (sec === "ops_gate") {
      this.buildList(
        body,
        "🚦 通用紀律（3 題跨策略必檢）",
        ["title", "desc"],
        this.data.constitution,
        { title: "題目", desc: "說明（滑過顯示）" },
        () => ({ key: "g" + Date.now().toString(36), title: "", desc: "" }),
        {},
        true
      );
      if (curStrat) {
        this.renderStrategyChecksList(body, curStrat, `📐 現行策略專屬題（${curStrat.title}）`, true);
      }
    } else if (sec === "ops_sizer") {
      this.renderSizerGuideBox(body, true);
      this.renderSymbolsList(body, true);
    } else if (sec === "intel_tz" || sec === "ledger_tz") {
      this.renderTimezoneBox(
        body,
        sec === "intel_tz"
          ? "下方換日基準將即時顯示於本卡右上角徽章，並同步套用至今日 DRC 結算與交易日曆（Killzones 依紐約官方夏／冬令自動推算）："
          : "下方換日基準直接決定「交易日曆」頂部時區徽章與今日高光格："
      );
      if (sec === "intel_tz") {
        this.renderKillzonesList(body, true);
      }
    } else if (sec === "ledger_symbols") {
      this.renderLedgerSymbolsList(body, true);
    } else if (sec === "ops_vaccines") {
      if (this.opts.sourceHint) {
        const info = body.createDiv({ cls: "tos-ed-info-box" });
        info.createSpan({ text: `ℹ️ ${this.opts.sourceHint}` });
      }
      this.renderVaccinesList(body, true);
    } else if (sec === "ops_playbook") {
      const info = body.createDiv({ cls: "tos-ed-info-box" });
      info.createSpan({ text: this.opts.sourceHint || "此卡片自動掃描 A+ 圖庫 (PB) 筆記截圖。" });
      if (this.view?.plugin?.openSetupWizard) {
        const b = info.createEl("button", { cls: "tos-ext-btn", text: "📁 調整 PB 資料夾路徑" });
        b.onclick = () => {
          this.close();
          this.view.plugin.openSetupWizard();
        };
      }
    } else if (sec === "strat_selector") {
      const box = body.createDiv({ cls: "tos-ed-group" });
      box.createDiv({ cls: "tos-ed-group-title", text: "📐 三軌策略切換卡（標題、角標與帳本配對關鍵字）" });
      for (const st of this.data.strategies) {
        const sub = box.createDiv({ cls: "tos-ed-subcard" });
        sub.createDiv({ cls: "tos-ed-subcard-title", text: st.title || st.id });
        this.textField(sub, "策略標題", st, "title");
        this.textField(sub, "副標摘要", st, "sub");
        this.textField(sub, "右上角標", st, "pill");
        const keyRow = sub.createDiv({ cls: "tos-editor-row" });
        keyRow.createSpan({ cls: "tos-editor-label", text: "帳本配對關鍵字" });
        const keyInp = keyRow.createDiv({ cls: "tos-editor-field" }).createEl("input", {
          type: "text",
          value: Array.isArray(st.keys) ? st.keys.join(", ") : "",
          placeholder: "逗號分隔（決定本卡樣本／勝率／PF 統計）",
        });
        keyInp.oninput = () => {
          st.keys = keyInp.value
            .split(/[,，、]/)
            .map((s) => s.trim())
            .filter(Boolean);
          this.markDirty();
        };
        this.textField(sub, "預設建卡 Setup", st, "defaultSetup", "例：動能回流 1");
        this.textField(sub, "原課鐵律", st, "rule");
      }
    } else if (sec === "strat_rule" && curStrat) {
      const box = body.createDiv({ cls: "tos-ed-group" });
      box.createDiv({ cls: "tos-ed-group-title", text: `⛔ 現行策略鐵律橫幅｜${curStrat.title}` });
      this.textField(box, "原課鐵律文字", curStrat, "rule");
    } else if (sec === "strat_left" && curStrat) {
      const subBox = body.createDiv({ cls: "tos-ed-group" });
      subBox.createDiv({ cls: "tos-ed-group-title", text: "🏷️ 左卡子區塊標題" });
      this.textField(subBox, "時框階梯標題", this.data.uiTitles, "sec_strat_tf", TITLE_PH.sec_strat_tf);
      this.textField(subBox, "硬標準標題", this.data.uiTitles, "sec_strat_checks", TITLE_PH.sec_strat_checks);
      this.textField(subBox, "指標規格標題", this.data.uiTitles, "sec_strat_specs", TITLE_PH.sec_strat_specs);
      this.renderStrategyLadders(body, curStrat);
      this.renderStrategyChecksList(body, curStrat, "進場硬標準、否決紅線（連動今日作戰）", true);
      this.buildList(
        body,
        "指標與介面規格",
        ["k", "v"],
        curStrat.specs || (curStrat.specs = []),
        { k: "名稱", v: "內容" },
        () => ({ k: "", v: "" }),
        {},
        true
      );
    } else if (sec === "strat_right" && curStrat) {
      const subBox = body.createDiv({ cls: "tos-ed-group" });
      subBox.createDiv({ cls: "tos-ed-group-title", text: "🏷️ 右卡子區塊標題" });
      this.textField(subBox, "子招式標題", this.data.uiTitles, "sec_strat_subs", TITLE_PH.sec_strat_subs);
      this.textField(subBox, "持倉時間軸標題", this.data.uiTitles, "sec_strat_tl", TITLE_PH.sec_strat_tl);
      this.renderStrategySubSetups(body, curStrat, true);
      this.renderStrategyTimeline(body, curStrat, true);
      this.buildList(
        body,
        "原課連結",
        ["label", "path"],
        curStrat.links || (curStrat.links = []),
        { label: "按鈕", path: "路徑" },
        () => ({ label: "", path: "" }),
        {},
        true
      );
    } else if (sec === "stats_overview") {
      this.renderGatesBox(body, ["pfTarget"], "北極星獲利因子 (PF) 達標燈號門檻：");
    } else if (sec === "stats_left") {
      const box = body.createDiv({ cls: "tos-ed-group" });
      box.createDiv({ cls: "tos-ed-group-title", text: "🧭 左卡子分頁標題（策略表現 / 各品種表現）" });
      this.textField(box, "策略表現標題", this.data.uiTitles, "card_stats_setup", TITLE_PH.card_stats_setup);
      this.textField(box, "各品種表現標題", this.data.uiTitles, "card_stats_symbol", TITLE_PH.card_stats_symbol);
    } else if (sec === "stats_right") {
      const box = body.createDiv({ cls: "tos-ed-group" });
      box.createDiv({ cls: "tos-ed-group-title", text: "🎯 右卡子分頁標題（評級 / 時段 / 25 筆切片）" });
      this.textField(box, "A～E 評級標題", this.data.uiTitles, "card_stats_grade", TITLE_PH.card_stats_grade);
      this.textField(box, "交易時段標題", this.data.uiTitles, "card_stats_session", TITLE_PH.card_stats_session);
      this.textField(box, "25 筆切片標題", this.data.uiTitles, "card_stats_slice", TITLE_PH.card_stats_slice);
    } else if (sec === "map_gates") {
      this.renderGatesBox(body, ["hwGoal", "pbGoal", "tradeGoal", "pfTarget"]);
    } else if (sec === "map_hw") {
      this.renderGatesBox(body, ["hwGoal"], "調整畫圖作業 HW 通關目標張數：");
    } else if (sec === "map_pb") {
      this.renderGatesBox(body, ["pbGoal"], "調整 A+ 圖庫 PB 通關目標張數：");
    } else if (sec === "map_series") {
      this.renderSeriesList(body, true);
    } else if (sec === "map_links") {
      this.renderLinksList(body, true);
    } else {
      const info = body.createDiv({ cls: "tos-ed-info-box" });
      info.createSpan({
        text: `ℹ️ ${this.opts.sourceHint || "此卡片內容由系統即時掃描 Vault 或外部行情自動生成，可於上方自由調整標題、寬度與顯隱。"}`,
      });
    }
  }

  /* ========================================================================
     B. 雙欄全域設定中心（嚴格依工作台 6 分頁順序，右側寬敞直接展開）
     ======================================================================== */
  renderGlobalSection(main: HTMLElement, navId: string) {
    if (navId === "global") {
      // 1. 外觀皮膚與全色系即時預覽
      const themeGrp = this.openGroup(main, "🎨 外觀皮膚與四色系同步", true);
      const themeBox = themeGrp.body;

      const skRow = themeBox.createDiv({ cls: "tos-editor-row" });
      skRow.createSpan({ cls: "tos-editor-label", text: "視覺皮膚" });
      const skPills = skRow.createDiv({ cls: "tos-row" });
      for (const sk of [
        { id: "classic" as ThemeStyle, label: "⚔️ 經典戰術" },
        { id: "m3" as ThemeStyle, label: "🌌 柔和星空（全色系聯動）" },
      ]) {
        const b = skPills.createEl("button", {
          cls: `tos-studio-pill${this.themeDraft.style === sk.id ? " is-on" : ""}`,
          text: sk.label,
        });
        b.onclick = () => {
          this.themeDraft.style = sk.id;
          this.markDirty();
          this.renderModal();
        };
      }

      const acRow = themeBox.createDiv({ cls: "tos-editor-row" });
      acRow.createSpan({ cls: "tos-editor-label", text: "主色系" });
      const acPills = acRow.createDiv({ cls: "tos-row" });
      for (const ac of [
        { id: "emerald" as AccentTone, hex: "#10b981", label: "🟢 翠綠星系" },
        { id: "cyan" as AccentTone, hex: "#38bdf8", label: "🔵 冰藍星系" },
        { id: "amber" as AccentTone, hex: "#f59e0b", label: "🟡 琥珀星系" },
        { id: "violet" as AccentTone, hex: "#8b5cf6", label: "🟣 星雲紫系" },
      ]) {
        const b = acPills.createEl("button", {
          cls: `tos-studio-pill${this.themeDraft.accent === ac.id ? " is-on" : ""}`,
          text: ac.label,
        });
        b.onclick = () => {
          this.themeDraft.accent = ac.id;
          this.markDirty();
          this.renderModal();
        };
      }

      const dnRow = themeBox.createDiv({ cls: "tos-editor-row" });
      dnRow.createSpan({ cls: "tos-editor-label", text: "版面密度" });
      const dnPills = dnRow.createDiv({ cls: "tos-row" });
      for (const dn of [
        { id: "compact" as DensityMode, label: "緊湊" },
        { id: "comfortable" as DensityMode, label: "標準" },
        { id: "spacious" as DensityMode, label: "寬敞" },
      ]) {
        const b = dnPills.createEl("button", {
          cls: `tos-studio-pill${this.themeDraft.density === dn.id ? " is-on" : ""}`,
          text: dn.label,
        });
        b.onclick = () => {
          this.themeDraft.density = dn.id;
          this.markDirty();
          this.renderModal();
        };
      }

      const cmdLbl = themeBox.createEl("label", { cls: "tos-check" });
      const cmdCb = cmdLbl.createEl("input", { type: "checkbox" });
      cmdCb.checked = this.themeDraft.showCommandBar !== false;
      cmdCb.onchange = () => {
        this.themeDraft.showCommandBar = cmdCb.checked;
        this.markDirty();
      };
      cmdLbl.createSpan({ text: "⚡ 顯示頂部全域快搜與 `>` 指令列" });

      // 2. 基準時區
      this.renderTimezoneBox(main, undefined, true);

      // 3. 工作台主標題與 6 大分頁名稱
      const titleGrp = this.openGroup(main, "🏷️ 工作台主標題與 6 大分頁名稱", false);
      const clr = titleGrp.sum.createEl("button", { cls: "tos-ext-btn", text: "↺ 清空全部覆寫" });
      clr.onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.data.uiTitles = {};
        this.markDirty();
        this.renderModal();
        new Notice("已清空所有自訂標題（按儲存生效）");
      };
      for (const [k, lbl] of [
        ["appTitle", "工作台主標題"],
        ["tab_ops", "分頁 1：今日作戰"],
        ["tab_intel", "分頁 2：每日資訊"],
        ["tab_strategy", "分頁 3：策略聖經"],
        ["tab_ledger", "分頁 4：戰情總帳"],
        ["tab_stats", "分頁 5：百單體檢"],
        ["tab_map", "分頁 6：生涯地圖"],
      ] as const) {
        this.textField(titleGrp.body, lbl, this.data.uiTitles, k, TITLE_PH[k]);
      }
      return;
    }

    if (navId === "ops") {
      this.renderTabCardsOverview(main, "ops", false);
      this.buildList(
        main,
        "🚦 盤中通用紀律（跨策略）",
        ["title", "desc"],
        this.data.constitution,
        { title: "題目", desc: "說明（滑過顯示）" },
        () => ({ key: "g" + Date.now().toString(36), title: "", desc: "" }),
        {},
        true
      );
      this.renderSizerGuideBox(main, false);
      this.renderSymbolsList(main, false);
      this.renderVaccinesList(main, false);
      return;
    }

    if (navId === "intel") {
      this.renderTabCardsOverview(main, "intel", true);
      this.renderTimezoneBox(main, "同步顯示於「🕒 紐約基準時區與 Killzones」卡片徽章，並聯動今日 DRC 與交易日曆：", true);
      this.renderKillzonesList(main, true);
      return;
    }

    if (navId === "strategy") {
      this.renderTabCardsOverview(main, "strategy", false);
      // 頂部 3 顆策略切換膠囊（徹底取代原本巢狀折疊）
      const tabs = main.createDiv({ cls: "tos-ed-strat-tabs" });
      for (const st of this.data.strategies) {
        const b = tabs.createEl("button", {
          cls: `tos-studio-pill${this.activeStrategyId === st.id ? " is-on" : ""}`,
          text: st.title || st.id,
        });
        b.onclick = () => {
          this.activeStrategyId = st.id;
          this.renderModal();
        };
      }
      const st = this.getActiveStrategy();
      if (st) {
        const metaGrp = this.openGroup(main, `📐 基本設定與原課鐵律｜${st.title}`, true);
        const metaBox = metaGrp.body;
        this.textField(metaBox, "策略標題", st, "title");
        this.textField(metaBox, "副標", st, "sub");
        this.textField(metaBox, "角標", st, "pill");
        this.textField(metaBox, "預設建卡 Setup", st, "defaultSetup", "例：動能回流 1");
        this.textField(metaBox, "原課鐵律", st, "rule");

        this.renderStrategyLadders(main, st, false);
        this.renderStrategyChecksList(main, st, "進場硬標準、否決紅線（連動今日作戰）", false);
        this.buildList(
          main,
          "指標與介面規格",
          ["k", "v"],
          st.specs || (st.specs = []),
          { k: "名稱", v: "內容" },
          () => ({ k: "", v: "" }),
          {},
          false
        );
        this.renderStrategySubSetups(main, st, false);
        this.renderStrategyTimeline(main, st, false);
        this.buildList(
          main,
          "原課連結",
          ["label", "path"],
          st.links || (st.links = []),
          { label: "按鈕", path: "路徑" },
          () => ({ label: "", path: "" }),
          {},
          false
        );
      }
      return;
    }

    if (navId === "ledger") {
      this.renderTabCardsOverview(main, "ledger", true);
      this.renderLedgerSymbolsList(main, true);
      this.renderTimezoneBox(main, "交易日曆（📅 交易日曆）與今日 DRC 結算共用此換日基準：", true);
      return;
    }

    if (navId === "stats") {
      this.renderTabCardsOverview(main, "stats", true);
      this.renderGatesBox(main, ["pfTarget"], "北極星獲利因子 (PF) 達標燈號門檻：", true);
      const subGrp = this.openGroup(main, "🏷️ 百單體檢子分頁標題", false);
      for (const [k, lbl] of [
        ["card_stats_setup", "左卡：策略表現"],
        ["card_stats_symbol", "左卡：各品種表現"],
        ["card_stats_grade", "右卡：A～E 評級"],
        ["card_stats_session", "右卡：交易時段"],
        ["card_stats_slice", "右卡：25 筆切片"],
      ] as const) {
        this.textField(subGrp.body, lbl, this.data.uiTitles, k, TITLE_PH[k]);
      }
      return;
    }

    if (navId === "map") {
      this.renderTabCardsOverview(main, "map", false);
      this.renderGatesBox(main, ["hwGoal", "pbGoal", "tradeGoal", "pfTarget"], undefined, true);
      this.renderSeriesList(main, false);
      this.renderLinksList(main, false);
      return;
    }

    if (navId === "modules") {
      // 已新增之自訂與強化模組清單（可直接在全域設定中心編輯或移除）
      const modGrp = this.openGroup(main, `🧩 全工作台自訂與強化模組（${this.customModules.length}）`, true);
      const modBox = modGrp.body;
      if (!this.customModules.length) {
        modBox.createDiv({ cls: "tos-muted", text: "目前尚未新增自訂模組——在工作台點擊「🎛️ 編排 → ＋ 新增模組」即可自由組裝。" });
      } else {
        for (const mod of this.customModules) {
          const row = modBox.createDiv({ cls: "tos-ed-mod-row" });
          const left = row.createDiv({ cls: "tos-ed-mod-info" });
          left.createSpan({ cls: "tos-badge neutral", text: TAB_NAMES[mod.tabId] || mod.tabId });
          left.createSpan({ cls: "tos-ed-mod-name", text: mod.title || mod.id });
          left.createSpan({ cls: "tos-muted", text: `(${mod.kind} · ${mod.span || "1/2"})` });
          const acts = row.createDiv({ cls: "tos-row" });
          const editB = acts.createEl("button", { cls: "tos-ext-btn", text: "✏️ 編輯" });
          editB.onclick = () => {
            new CustomModuleEditorModal(this.app, mod, async (updated) => {
              const idx = this.customModules.findIndex((m) => m.id === updated.id);
              if (idx >= 0) this.customModules[idx] = updated;
              this.markDirty();
              this.renderModal();
            }).open();
          };
          const delB = acts.createEl("button", { cls: "tos-ext-btn tos-btn-danger-ghost", text: "🗑️ 移除" });
          delB.onclick = () => {
            this.customModules = this.customModules.filter((m) => m.id !== mod.id);
            this.markDirty();
            this.renderModal();
          };
        }
      }

      // 6 分頁佈局重設
      const layGrp = this.openGroup(main, "📐 各分頁卡片佈局一鍵重設", true);
      const layRow = layGrp.body.createDiv({ cls: "tos-row tos-ed-reset-grid" });
      for (const [tId, tName] of Object.entries(TAB_NAMES)) {
        const b = layRow.createEl("button", { cls: "tos-ext-btn", text: `↺ 重設 ${tName}` });
        b.onclick = () => {
          const next = { ...this.cardLayouts };
          delete next[tId];
          this.cardLayouts = next;
          this.markDirty();
          new Notice(`已重設「${tName}」佈局（按儲存生效）`);
        };
      }

      // 還原原課出廠預設
      const bkGrp = this.openGroup(main, "🛡️ 備份與還原", true);
      const bkRow = bkGrp.body.createDiv({ cls: "tos-row" });
      const resetDefaultBtn = bkRow.createEl("button", { cls: "tos-ext-btn tos-btn-danger-ghost", text: "↺ 還原原課出廠預設" });
      resetDefaultBtn.onclick = () => {
        if (resetDefaultBtn.dataset.armed === "1") {
          this.loadDataFromConfig(this.env.defaultConfig);
          this.markDirty();
          this.renderModal();
          new Notice("↺ 已載入出廠預設（確認無誤請按「儲存變更」）");
        } else {
          resetDefaultBtn.dataset.armed = "1";
          resetDefaultBtn.textContent = "⚠️ 再次點擊確認還原?";
          resetDefaultBtn.classList.add("is-armed");
          window.setTimeout(() => {
            if (resetDefaultBtn.isConnected) {
              resetDefaultBtn.dataset.armed = "";
              resetDefaultBtn.textContent = "↺ 還原原課出廠預設";
              resetDefaultBtn.classList.remove("is-armed");
            }
          }, 3000);
        }
      };
    }
  }

  /* ========================================================================
     共用精簡區塊渲染 Helper（單卡與全域共用，100% 同源）
     ======================================================================== */
  getActiveStrategy() {
    return this.data.strategies.find((s: any) => s.id === this.activeStrategyId) || this.data.strategies[0];
  }

  openGroup(parent: HTMLElement, title: string, openDefault = true) {
    const el = parent.createEl("details", { cls: "tos-ed-group" });
    if (openDefault) el.open = true;
    this.bindAutoGrow(el);
    const sum = el.createEl("summary", { cls: "tos-ed-group-sum" });
    sum.createSpan({ cls: "tos-ed-group-title", text: title });
    const body = el.createDiv({ cls: "tos-ed-group-body" });
    return { el, sum, body };
  }

  renderTabCardsOverview(parent: HTMLElement, tabId: string, openDefault = true) {
    const items = resolveTabLayout(tabId, this.cardLayouts, this.customModules);
    const grp = this.openGroup(parent, `🧩 本頁卡片標題、寬度與顯隱（依目前順序，共 ${items.length} 張）`, openDefault);
    const box = grp.body;
    for (const it of items) {
      const row = box.createDiv({ cls: "tos-ed-card-bar" });
      const left = row.createDiv({ cls: "tos-ed-card-bar-left" });
      if (it.titleKey) {
        const inp = left.createEl("input", {
          type: "text",
          cls: "tos-ed-card-title-inp",
          value: this.data.uiTitles[it.titleKey] || "",
          placeholder: TITLE_PH[it.titleKey] || it.label,
        });
        inp.oninput = () => {
          this.data.uiTitles[it.titleKey!] = inp.value;
          this.markDirty();
        };
      } else {
        left.createSpan({ cls: "tos-ed-card-static-lbl", text: it.label });
      }
      const right = row.createDiv({ cls: "tos-row" });
      const spanSel = right.createEl("select", { cls: "tos-select tos-ed-mini-sel" });
      for (const [v, t] of [
        ["1/3", "1/3 寬"],
        ["1/2", "1/2 寬"],
        ["2/3", "2/3 寬"],
        ["full", "全寬"],
      ] as const) {
        const o = spanSel.createEl("option", { value: v, text: t });
        if (it.span === v) o.selected = true;
      }
      spanSel.onchange = () => {
        this.cardLayouts = {
          ...this.cardLayouts,
          [tabId]: updateCardPrefInLayout(tabId, it.id, { span: spanSel.value as CardWidthSpan }, this.cardLayouts, this.customModules),
        };
        if (it.isCustom) {
          const cm = this.customModules.find((m) => m.id === it.id);
          if (cm) cm.span = spanSel.value as CardWidthSpan;
        }
        this.markDirty();
      };

      const visBtn = right.createEl("button", {
        cls: `tos-studio-pill${it.hidden ? "" : " is-on"}`,
        text: it.hidden ? "🙈 已隱藏" : "👁️ 顯示",
      });
      visBtn.onclick = () => {
        this.cardLayouts = {
          ...this.cardLayouts,
          [tabId]: updateCardPrefInLayout(tabId, it.id, { hidden: !it.hidden }, this.cardLayouts, this.customModules),
        };
        this.markDirty();
        this.renderModal();
      };
    }
  }

  renderTimezoneBox(parent: HTMLElement, hintText?: string, openDefault = true) {
    const grp = this.openGroup(parent, "🕒 交易日基準時區（對齊日曆／DRC／日熔斷）", openDefault);
    const box = grp.body;
    if (hintText) box.createDiv({ cls: "tos-muted", text: hintText });
    const row = box.createDiv({ cls: "tos-editor-row" });
    row.createSpan({ cls: "tos-editor-label", text: "換日基準" });
    const sel = row.createDiv({ cls: "tos-editor-field" }).createEl("select", { cls: "tos-select" });
    for (const optDef of [
      { v: "ny17", t: "紐約交易日（NY 17:00 換日｜推薦，對齊 TV / FX365 日線）" },
      { v: "taipei", t: "台北自然日（00:00 換日｜GMT+8 本地時間）" },
    ]) {
      const o = sel.createEl("option", { value: optDef.v, text: optDef.t });
      if (this.dayCutoffMode === optDef.v) o.selected = true;
    }
    sel.onchange = () => {
      this.dayCutoffMode = sel.value === "taipei" ? "taipei" : "ny17";
      this.markDirty();
    };
  }

  renderGatesBox(
    parent: HTMLElement,
    keys: Array<"hwGoal" | "pbGoal" | "tradeGoal" | "pfTarget">,
    hintText?: string,
    openDefault = true
  ) {
    const grp = this.openGroup(parent, "🏁 Gate 目標數字", openDefault);
    const box = grp.body;
    if (hintText) box.createDiv({ cls: "tos-ed-sizer-hint", text: hintText });
    const grid = box.createDiv({ cls: "tos-ed-gates-grid" });
    const defs: Record<string, string> = {
      hwGoal: "✍️ HW 張數目標",
      pbGoal: "🎯 PB 張數目標",
      tradeGoal: "📝 模擬單筆數",
      pfTarget: "⭐ PF 達標門檻",
    };
    for (const key of keys) {
      const cell = grid.createDiv({ cls: "tos-editor-cell tos-ed-gate-cell" });
      cell.createSpan({ text: defs[key] });
      const inp = cell.createEl("input", { type: "number", value: String(this.gates[key] ?? "") });
      inp.step = "any";
      inp.oninput = () => {
        this.gates[key] = Number(inp.value) || 0;
        this.markDirty();
      };
    }
  }

  renderSizerGuideBox(parent: HTMLElement, openDefault: boolean) {
    const activeId = this.activeStrategyId || this.view?.activeStrategyId || "reversion";
    const st = (this.data.strategies || []).find((x: any) => x.id === activeId) || (this.data.strategies || [])[0];
    if (!st) return;

    const defaultsByStrat: Record<string, any> = {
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
    const base = defaultsByStrat[st.id] || defaultsByStrat.reversion;
    if (!st.sizerGuide || typeof st.sizerGuide !== "object") {
      st.sizerGuide = { ...base };
    }
    const g = st.sizerGuide;
    const grp = this.openGroup(parent, `🎯 管理點位與鐵律文字（${st.title}）`, openDefault);
    const box = grp.body;
    if ((this.data.strategies || []).length > 1) {
      const sw = box.createDiv({ cls: "tos-ed-strat-tabs" });
      for (const s of this.data.strategies) {
        const b = sw.createEl("button", {
          cls: `tos-studio-pill${st.id === s.id ? " is-on" : ""}`,
          text: s.title || s.id,
        });
        b.onclick = () => {
          this.activeStrategyId = s.id;
          this.renderModal();
        };
      }
    }
    box.createDiv({
      cls: "tos-ed-sizer-hint",
      text: "💡 說明模板支援 {usd} 自動代入即時試算美金（例如：最多只虧 {usd}、全平賺 {usd}）。",
    });

    const addField = (host: HTMLElement, label: string, key: string, isNum = false) => {
      const cell = host.createDiv({ cls: "tos-editor-cell" });
      cell.createSpan({ text: label });
      const inp = cell.createEl("input", {
        type: isNum ? "number" : "text",
        value: String(g[key] ?? base[key] ?? ""),
      });
      if (isNum) inp.step = "any";
      inp.oninput = () => {
        g[key] = isNum ? (Number(inp.value) || 0) : inp.value;
        this.markDirty();
      };
    };

    const cols = box.createDiv({ cls: "tos-ed-sizer-cols" });

    const leftBox = cols.createDiv({ cls: "tos-ed-sizer-box is-risk" });
    leftBox.createDiv({ cls: "tos-ed-sizer-box-hdr", text: "🛡️ 左格：風控／減半點位" });
    addField(leftBox, "左格標題", "leftLabel");
    const leftNumRow = leftBox.createDiv({ cls: "tos-ed-sizer-num-row" });
    addField(leftNumRow, "觸發倍率 (R)", "leftR", true);
    addField(leftNumRow, "美金係數 (例 -0.5 / 0.3)", "leftRiskMult", true);
    addField(leftBox, "左格說明模板", "leftDesc");

    const rightBox = cols.createDiv({ cls: "tos-ed-sizer-box is-target" });
    rightBox.createDiv({ cls: "tos-ed-sizer-box-hdr", text: "🎯 右格：止盈／目標點位" });
    addField(rightBox, "右格標題", "rightLabel");
    addField(rightBox, "目標倍率 (R)", "rightR", true);
    addField(rightBox, "右格說明模板", "rightDesc");

    const ruleBox = box.createDiv({ cls: "tos-ed-sizer-box is-rule" });
    ruleBox.createDiv({ cls: "tos-ed-sizer-box-hdr", text: "📌 底部執行鐵律文字" });
    const noteCell = ruleBox.createDiv({ cls: "tos-editor-cell" });
    const noteInp = noteCell.createEl("input", { type: "text", value: String(g.ruleNote ?? base.ruleNote ?? "") });
    noteInp.oninput = () => {
      g.ruleNote = noteInp.value;
      this.markDirty();
    };
  }

  renderSymbolsList(parent: HTMLElement, openDefault: boolean) {
    this.buildList(
      parent,
      "🧮 手數試算預設商品（六大主力）",
      ["symbol", "label", "pipVal", "unitHint"],
      this.data.symbols,
      { symbol: "代號", label: "短稱", pipVal: "預設點值($)", unitHint: "點值說明" },
      () => ({ symbol: "", label: "", pipVal: 10, unitHint: "" }),
      { pipVal: { type: "number" } },
      openDefault
    );
  }

  renderKillzonesList(parent: HTMLElement, openDefault: boolean) {
    this.buildList(
      parent,
      "⏱️ Killzones 交易時段（紐約時間 HH:MM，自動換算台北夏／冬令）",
      ["name", "nyStart", "nyEnd"],
      this.data.killzones,
      { name: "時段名稱", nyStart: "紐約開始 (HH:MM)", nyEnd: "紐約結束 (HH:MM)" },
      () => ({ name: "🕒 自訂 Killzone", nyStart: "08:00", nyEnd: "12:00" }),
      {},
      openDefault
    );
  }

  renderLedgerSymbolsList(parent: HTMLElement, openDefault: boolean) {
    this.buildList(
      parent,
      "📒 交易總帳本「全部商品」預設篩選清單（帳本已有紀錄之商品亦會自動列入）",
      ["symbol"],
      this.data.ledgerSymbols,
      { symbol: "商品代號" },
      () => ({ symbol: "" }),
      {},
      openDefault
    );
  }

  renderVaccinesList(parent: HTMLElement, openDefault: boolean) {
    this.buildList(
      parent,
      "💉 虧損疫苗標籤與處方",
      ["tag", "def", "rx"],
      this.data.vaccines,
      { tag: "#錯_標籤", def: "行為定義", rx: "疫苗處方" },
      () => ({ tag: "#錯_", def: "", rx: "" }),
      {},
      openDefault
    );
  }

  renderSeriesList(parent: HTMLElement, openDefault: boolean) {
    this.buildList(
      parent,
      "📚 主線課程系列",
      ["label", "prefix", "moc"],
      this.data.series,
      { label: "系列名稱", prefix: "資料夾前綴", moc: "MOC 路徑" },
      () => ({ label: "", prefix: "", moc: "" }),
      {},
      openDefault
    );
  }

  renderLinksList(parent: HTMLElement, openDefault: boolean) {
    this.buildList(
      parent,
      "🧭 系統入口快捷按鈕",
      ["label", "path"],
      this.data.links,
      { label: "按鈕文字", path: "檔案路徑" },
      () => ({ label: "", path: "" }),
      {},
      openDefault
    );
  }

  renderStrategyLadders(parent: HTMLElement, st: any, openDefault = true) {
    st.ladders = Array.isArray(st.ladders) ? st.ladders : [];
    const sec = this.openSection(parent, `時框階梯（${st.ladders.length}）`, "", openDefault);
    const addBtn = sec.sum.createEl("button", { cls: "tos-ext-btn", text: "＋ 新增階梯" });
    const rows = sec.body.createDiv({ cls: "tos-editor-rows" });
    const renderRows = () => {
      rows.empty();
      sec.label.textContent = `時框階梯（${st.ladders.length}）`;
      st.ladders.forEach((lad: any, idx: number) => {
        const row = rows.createDiv({ cls: "tos-editor-row is-card-row" });

        const bar = row.createDiv({ cls: "tos-ed-card-bar" });
        const barTitle = bar.createDiv({ cls: "tos-ed-card-bar-title" });
        barTitle.createSpan({ cls: "tos-ed-card-idx", text: `#${idx + 1}` });
        const summarySpan = barTitle.createSpan({
          cls: "tos-ed-card-summary",
          text: lad.lbl || "未命名階梯",
        });

        const actionsEl = bar.createDiv({ cls: "tos-ed-card-actions" });
        const move = (dir: number) => (ev: MouseEvent) => {
          ev.preventDefault();
          ev.stopPropagation();
          const j = idx + dir;
          if (j < 0 || j >= st.ladders.length) return;
          [st.ladders[idx], st.ladders[j]] = [st.ladders[j], st.ladders[idx]];
          this.markDirty();
          renderRows();
        };
        const upBtn = actionsEl.createEl("button", { cls: "tos-editor-move", text: "↑" });
        upBtn.title = "上移";
        upBtn.onclick = move(-1);
        const downBtn = actionsEl.createEl("button", { cls: "tos-editor-move", text: "↓" });
        downBtn.title = "下移";
        downBtn.onclick = move(1);
        const del = actionsEl.createEl("button", { cls: "tos-editor-del", text: "✕" });
        del.title = "刪除這列";
        del.onclick = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          st.ladders.splice(idx, 1);
          this.markDirty();
          renderRows();
        };

        const fieldsWrap = row.createDiv({ cls: "tos-ed-card-top-fields" });
        const lblCell = fieldsWrap.createDiv({ cls: "tos-editor-field tos-f-lad-lbl" });
        lblCell.createEl("small", { cls: "tos-editor-field-label", text: "階梯名稱" });
        const lblInp = lblCell.createEl("input", { type: "text", value: lad.lbl || "", placeholder: "階梯名稱" });
        lblInp.oninput = () => {
          lad.lbl = lblInp.value;
          summarySpan.textContent = lad.lbl || "未命名階梯";
          this.markDirty();
        };

        const stepCell = fieldsWrap.createDiv({ cls: "tos-editor-field tos-f-lad-steps" });
        stepCell.createEl("small", { cls: "tos-editor-field-label", text: "時框節點（→ 分隔）" });
        const stepInp = stepCell.createEl("input", {
          type: "text",
          value: (lad.steps || []).map((x: any) => x.join(":")).join(" → "),
          placeholder: "1D:定勢 → 4H:定三招 → 1H:慢回踩 → 5M:進場",
        });
        stepInp.oninput = () => {
          lad.steps = stepInp.value
            .split("→")
            .map((x) => x.trim())
            .filter(Boolean)
            .map((x) => {
              const i = x.indexOf(":");
              return i >= 0 ? [x.slice(0, i).trim(), x.slice(i + 1).trim()] : [x, ""];
            });
          this.markDirty();
        };
      });
    };
    addBtn.onclick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      st.ladders.push({ lbl: "新階梯", steps: [["1D", "定勢"], ["1H", "結構"], ["5M", "進場"]] });
      sec.el.open = true;
      this.markDirty();
      renderRows();
    };
    renderRows();
  }

  renderStrategyChecksList(parent: HTMLElement, st: any, title: string, openDefault: boolean) {
    this.buildList(
      parent,
      title,
      ["tag", "cls", "title", "txt", "caption", "image"],
      st.checks || (st.checks = []),
      { tag: "標籤", cls: "層級色調", title: "今日作戰精簡問句", txt: "聖經原課說明", caption: "自訂圖說(選填)", image: "Vault截圖路徑(選填)" },
      () => ({ key: "ck_" + Date.now().toString(36), tag: "規則", title: "", txt: "", cls: "" }),
      {
        cls: {
          type: "select",
          options: [
            { v: "", t: "一般（青藍）" },
            { v: "veto", t: "否決紅線（紅）" },
            { v: "bonus", t: "加分／0721（綠）" },
          ],
        },
      },
      openDefault
    );
  }

  renderStrategySubSetups(parent: HTMLElement, st: any, openDefault: boolean) {
    this.buildList(
      parent,
      "子招式（連動帳本戰績）",
      ["name", "keys", "ban", "desc", "caption", "image"],
      st.subSetups || (st.subSetups = []),
      { name: "招式名稱", keys: "帳本配對關鍵字(逗號分)", ban: "禁做", desc: "結構重點說明", caption: "自訂圖說(選填)", image: "Vault截圖路徑(選填)" },
      () => ({ name: "", desc: "", keys: [], ban: false }),
      { keys: { type: "csv" }, ban: { type: "checkbox" } },
      openDefault
    );
  }

  renderStrategyTimeline(parent: HTMLElement, st: any, openDefault: boolean) {
    this.buildList(
      parent,
      "持倉時間軸",
      ["head", "cls", "desc", "caption", "image"],
      st.timeline || (st.timeline = []),
      { head: "節點", cls: "階段色調", desc: "說明（分號 ； 自動分段）", caption: "自訂圖說(選填)", image: "Vault截圖路徑(選填)" },
      () => ({ head: "", desc: "", cls: "" }),
      {
        cls: {
          type: "select",
          options: [
            { v: "", t: "進場（青藍）" },
            { v: "guard", t: "防守鎖利（琥珀）" },
            { v: "exit", t: "紅線離場（紅）" },
          ],
        },
      },
      openDefault
    );
  }

  /* ========================================================================
     基礎表單元件
     ======================================================================== */
  bindAutoGrow(detailsEl: HTMLDetailsElement) {
    detailsEl.addEventListener("toggle", () => {
      if (detailsEl.open) {
        requestAnimationFrame(() => {
          detailsEl.querySelectorAll("textarea").forEach((ta) => this.grow(ta as HTMLTextAreaElement));
        });
      }
    });
  }

  grow(ta: HTMLTextAreaElement) {
    if (!ta || !ta.isConnected || ta.offsetParent === null) return;
    const MAX = Math.min(84, Math.max(54, window.innerHeight * 0.11));
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, MAX)}px`;
    const capped = ta.scrollHeight > MAX + 2;
    ta.style.overflowY = capped ? "auto" : "hidden";
    ta.classList.toggle("tos-ta-capped", capped);
  }

  openSection(parent: HTMLElement, title: string, extraCls = "", openDefault = false) {
    const el = parent.createEl("details", { cls: `tos-editor-section${extraCls}` });
    if (openDefault) el.open = true;
    this.bindAutoGrow(el);
    const sum = el.createEl("summary", { cls: "tos-editor-head" });
    const label = sum.createSpan({ text: title });
    const secBody = el.createDiv({ cls: "tos-editor-sec-body" });
    return { el, sum, label, body: secBody };
  }

  textField(parent: HTMLElement, label: string, obj: any, key: string, placeholder = "", onChange?: (v: string) => void) {
    const row = parent.createDiv({ cls: "tos-editor-row" });
    row.createSpan({ cls: "tos-editor-label", text: label });
    const cell = row.createDiv({ cls: "tos-editor-field" });
    if (LONG_FIELDS.has(key)) {
      const ta = cell.createEl("textarea");
      ta.rows = 1;
      ta.value = obj[key] ?? "";
      ta.placeholder = placeholder || label;
      ta.oninput = () => {
        obj[key] = ta.value;
        this.grow(ta);
        if (onChange) onChange(ta.value);
      };
      setTimeout(() => this.grow(ta), 0);
      return;
    }
    const inp = cell.createEl("input", {
      type: "text",
      value: obj[key] ?? "",
      placeholder: placeholder || label,
    });
    inp.oninput = () => {
      obj[key] = inp.value;
      if (onChange) onChange(inp.value);
    };
  }

  buildList(
    parent: HTMLElement,
    title: string,
    fields: string[],
    arr: any[],
    labels: Record<string, string>,
    makeNew: () => any,
    fieldTypes: Record<string, any> = {},
    openDefault = false
  ) {
    const isCardList = fields.length >= 5 || (fields.length >= 4 && fields.some((f) => LONG_FIELDS.has(f)));
    const cls = !isCardList && fields.some((f) => WIDE_FIELDS.has(f)) ? " tos-list-wide" : "";
    const { el, sum, label, body } = this.openSection(parent, `${title}（${arr.length}）`, cls, openDefault);
    const rows = body.createDiv({ cls: "tos-editor-rows" });
    const renderCell = (container: HTMLElement, obj: any, f: string) => {
      const ft = fieldTypes[f] || {};
      const cell = container.createDiv({ cls: `tos-editor-field tos-f-${f}` });
      cell.createEl("small", { cls: "tos-editor-field-label", text: labels[f] || f });
      if (ft.type === "select") {
        const sel = cell.createEl("select", { cls: "tos-select" });
        for (const op of ft.options || []) {
          const o = sel.createEl("option", { value: op.v, text: op.t });
          if ((obj[f] || "") === op.v) o.selected = true;
        }
        sel.onchange = () => {
          obj[f] = sel.value;
        };
      } else if (ft.type === "checkbox") {
        const wrapCb = cell.createEl("label", { cls: "tos-ed-cb-wrap" });
        const cb = wrapCb.createEl("input", { type: "checkbox" });
        cb.checked = Boolean(obj[f]);
        cb.onchange = () => {
          obj[f] = cb.checked;
          if (cb.checked && !obj.staticKpi) obj.staticKpi = "嚴格禁止";
          if (!cb.checked && obj.staticKpi === "嚴格禁止") delete obj.staticKpi;
        };
        wrapCb.createSpan({ text: "禁" });
      } else if (ft.type === "csv") {
        const inp = cell.createEl("input", {
          type: "text",
          value: Array.isArray(obj[f]) ? obj[f].join(", ") : (obj[f] ?? ""),
          placeholder: labels[f] || f,
        });
        inp.oninput = () => {
          obj[f] = inp.value
            .split(/[,，、]/)
            .map((s) => s.trim())
            .filter(Boolean);
        };
      } else if (ft.type === "number") {
        const inp = cell.createEl("input", {
          type: "number",
          value: obj[f] ?? "",
          placeholder: labels[f] || f,
        });
        inp.step = "any";
        inp.oninput = () => {
          obj[f] = Number(inp.value) || 0;
        };
      } else if (LONG_FIELDS.has(f)) {
        const ta = cell.createEl("textarea");
        ta.rows = isCardList ? 2 : 1;
        ta.value = obj[f] ?? "";
        ta.placeholder = labels[f] || f;
        ta.oninput = () => {
          obj[f] = ta.value;
          this.grow(ta);
        };
        setTimeout(() => this.grow(ta), 0);
      } else {
        const inp = cell.createEl("input", {
          type: "text",
          value: obj[f] ?? "",
          placeholder: labels[f] || f,
        });
        inp.oninput = () => {
          obj[f] = inp.value;
        };
      }
    };
    const renderRows = () => {
      rows.empty();
      arr.forEach((obj, idx) => {
        const row = rows.createDiv({ cls: isCardList ? "tos-editor-row is-card-row" : "tos-editor-row" });
        const move = (dir: number) => (ev: MouseEvent) => {
          ev.preventDefault();
          ev.stopPropagation();
          const j = idx + dir;
          if (j < 0 || j >= arr.length) return;
          [arr[idx], arr[j]] = [arr[j], arr[idx]];
          this.markDirty();
          renderRows();
        };
        const appendActions = (target: HTMLElement) => {
          const upBtn = target.createEl("button", { cls: "tos-editor-move", text: "↑" });
          upBtn.title = "上移";
          upBtn.onclick = move(-1);
          const downBtn = target.createEl("button", { cls: "tos-editor-move", text: "↓" });
          downBtn.title = "下移";
          downBtn.onclick = move(1);
          const del = target.createEl("button", { cls: "tos-editor-del", text: "✕" });
          del.title = "刪除這列";
          del.onclick = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (del.dataset.armed === "1") {
              arr.splice(idx, 1);
              this.markDirty();
              renderRows();
              label.textContent = `${title}（${arr.length}）`;
            } else {
              del.dataset.armed = "1";
              del.textContent = "確認?";
              del.classList.add("is-armed");
              window.setTimeout(() => {
                if (del.isConnected) {
                  del.dataset.armed = "";
                  del.textContent = "✕";
                  del.classList.remove("is-armed");
                }
              }, 2500);
            }
          };
        };

        if (isCardList) {
          const isBanRow = obj.cls === "veto" || obj.cls === "exit" || obj.cls === "is-ban" || obj.ban === true;
          const isGuardRow = obj.cls === "guard";
          const isBonusRow = obj.cls === "bonus";
          if (isBanRow) row.addClass("is-ban-card");
          else if (isGuardRow) row.addClass("is-guard-card");
          else if (isBonusRow) row.addClass("is-bonus-card");

          const bar = row.createDiv({ cls: "tos-ed-card-bar" });
          const barTitle = bar.createDiv({ cls: "tos-ed-card-bar-title" });
          barTitle.createSpan({ cls: "tos-ed-card-idx", text: `#${idx + 1}` });
          const summaryTxt = [obj.tag || obj.head || obj.name, obj.title].filter(Boolean).join(" · ");
          if (summaryTxt) {
            barTitle.createSpan({ cls: "tos-ed-card-summary", text: summaryTxt });
          }
          const actionsEl = bar.createDiv({ cls: "tos-ed-card-actions" });
          appendActions(actionsEl);

          const mediaFields = fields.filter((f) => f === "caption" || f === "image");
          const longFields = fields.filter((f) => LONG_FIELDS.has(f));
          const topFields = fields.filter((f) => !LONG_FIELDS.has(f) && f !== "caption" && f !== "image");

          if (topFields.length > 0) {
            const topFieldsEl = row.createDiv({ cls: "tos-ed-card-top-fields" });
            for (const f of topFields) renderCell(topFieldsEl, obj, f);
          }

          for (const f of longFields) {
            const fullWrap = row.createDiv({ cls: "tos-ed-card-full" });
            renderCell(fullWrap, obj, f);
          }

          if (mediaFields.length > 0) {
            const mediaWrap = row.createDiv({
              cls: mediaFields.length > 1 ? "tos-ed-card-pair tos-ed-card-media" : "tos-ed-card-full tos-ed-card-media",
            });
            for (const f of mediaFields) renderCell(mediaWrap, obj, f);
          }
        } else {
          for (const f of fields) renderCell(row, obj, f);
          appendActions(row);
        }
      });
    };
    const addBtn = sum.createEl("button", { cls: "tos-ext-btn", text: "＋ 新增" });
    addBtn.onclick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      arr.push(makeNew());
      this.markDirty();
      el.open = true;
      renderRows();
      label.textContent = `${title}（${arr.length}）`;
      const last = rows.lastElementChild;
      if (last) {
        last.scrollIntoView({ block: "center" });
        const f = last.querySelector("input, textarea, select") as HTMLElement | null;
        if (f) f.focus();
      }
    };
    renderRows();
  }
}

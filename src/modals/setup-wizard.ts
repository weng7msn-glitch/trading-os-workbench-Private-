import { Modal, Notice } from "obsidian";
import type { AccentTone, DayCutoffMode, ThemeStyle, VaultPathsConfig } from "../core/types";
import { DEFAULT_PATHS, DEFAULT_THEME } from "../core/defaults";

export interface SetupWizardDeps {
  app: any;
  currentPaths: VaultPathsConfig;
  currentTheme: { style: ThemeStyle; accent: AccentTone; showCommandBar: boolean; showPlaybookWidget: boolean };
  currentCutoff: DayCutoffMode;
  onApply: (res: {
    paths: VaultPathsConfig;
    themePatch: { style: ThemeStyle; accent: AccentTone; showCommandBar: boolean; showPlaybookWidget: boolean };
    dayCutoffMode: DayCutoffMode;
    createMissingDirs: boolean;
  }) => Promise<void>;
}

/**
 * 借鏡 Hearth Setup Wizard：3 步驟首次安裝與分享精靈
 * 讓未來打包分享給任何同門時，30 秒完成 Vault 路徑對齊、時區與外觀皮膚選擇。
 */
export class SetupWizardModal extends Modal {
  deps: SetupWizardDeps;
  step = 1;
  paths: VaultPathsConfig;
  style: ThemeStyle;
  accent: AccentTone;
  showCommandBar: boolean;
  showPlaybookWidget: boolean;
  dayCutoffMode: DayCutoffMode;
  createMissingDirs = true;

  constructor(deps: SetupWizardDeps) {
    super(deps.app);
    this.deps = deps;
    this.paths = Object.assign({}, DEFAULT_PATHS, deps.currentPaths || {});
    this.style = deps.currentTheme?.style || DEFAULT_THEME.style;
    this.accent = deps.currentTheme?.accent || DEFAULT_THEME.accent;
    this.showCommandBar = deps.currentTheme?.showCommandBar ?? true;
    this.showPlaybookWidget = deps.currentTheme?.showPlaybookWidget ?? false;
    this.dayCutoffMode = deps.currentCutoff || "ny17";
  }

  onOpen() {
    this.renderStep();
  }

  renderStep() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tos-wizard");

    contentEl.createEl("h2", { text: "🚀 Trading OS 工作台安裝精靈" });
    const stepper = contentEl.createDiv({ cls: "tos-wizard-steps" });
    for (const [n, label] of [
      [1, "1. Vault 路徑偵測"],
      [2, "2. 時區與外觀皮膚"],
      [3, "3. 預覽並套用"],
    ] as const) {
      stepper.createSpan({
        cls: `tos-wizard-step${this.step === n ? " active" : this.step > n ? " done" : ""}`,
        text: label,
      });
    }

    const body = contentEl.createDiv({ cls: "tos-wizard-body" });

    if (this.step === 1) {
      body.createDiv({
        cls: "tos-editor-hint",
        text: "設定本 Vault 存放交易日誌、DRC、畫圖作業與 A+ 圖庫的資料夾路徑（分享給不同 Vault 時可自由修改，不寫死結構）。",
      });
      const fields: Array<[keyof VaultPathsConfig, string]> = [
        ["tradeDir", "單筆交易日誌資料夾"],
        ["drcDir", "每日成績單 DRC 資料夾"],
        ["hwDir", "畫圖作業 HW 資料夾"],
        ["pbDir", "A+ 圖庫 PB 資料夾"],
        ["templateDir", "交易模板資料夾"],
        ["configPath", "工作台設定檔 JSON 路徑"],
      ];
      for (const [k, lbl] of fields) {
        const fd = body.createDiv({ cls: "tos-field" });
        const exists = Boolean(this.app.vault.getAbstractFileByPath(this.paths[k]));
        const hdr = fd.createDiv({ cls: "tos-field-hdr" });
        hdr.createSpan({ text: lbl });
        hdr.createSpan({ cls: `tos-badge ${exists ? "good" : "neutral"}`, text: exists ? "✅ 已偵測" : "📁 待建立" });
        const inp = fd.createEl("input", { type: "text" });
        inp.value = this.paths[k] || "";
        inp.oninput = () => {
          this.paths[k] = inp.value.trim();
        };
      }
      const mkLbl = body.createEl("label", { cls: "tos-check" });
      const mkCb = mkLbl.createEl("input", { type: "checkbox" });
      mkCb.checked = this.createMissingDirs;
      mkCb.onchange = () => {
        this.createMissingDirs = mkCb.checked;
      };
      mkLbl.createSpan({ text: "套用時自動建立上述尚未存在的資料夾" });
    } else if (this.step === 2) {
      const tzFd = body.createDiv({ cls: "tos-field" });
      tzFd.createSpan({ text: "🕒 交易日基準時區" });
      const tzSel = tzFd.createEl("select", { cls: "tos-select" });
      for (const [v, t] of [
        ["ny17", "紐約交易日（NY 17:00 換日｜推薦，對齊 TradingView / FX365 日線）"],
        ["taipei", "台北自然日（00:00 換日｜GMT+8 本地時間）"],
      ] as const) {
        const o = tzSel.createEl("option", { value: v, text: t });
        if (this.dayCutoffMode === v) o.selected = true;
      }
      tzSel.onchange = () => {
        this.dayCutoffMode = tzSel.value as DayCutoffMode;
      };

      const skinFd = body.createDiv({ cls: "tos-field" });
      skinFd.createSpan({ text: "🎨 外觀皮膚" });
      const skinGrid = skinFd.createDiv({ cls: "tos-wizard-cards tos-wizard-cards-2" });
      for (const sk of [
        { id: "classic" as ThemeStyle, title: "⚔️ 經典戰術", desc: "高對比俐落邊框、專業終端風格" },
        { id: "m3" as ThemeStyle, title: "🌌 柔和星空", desc: "深色微網格、冷光延伸眉線、四色系全同步" },
      ]) {
        const c = skinGrid.createDiv({ cls: `tos-wizard-pick${this.style === sk.id ? " active" : ""}` });
        c.createDiv({ cls: "tos-wizard-pick-title", text: sk.title });
        c.createDiv({ cls: "tos-wizard-pick-desc", text: sk.desc });
        c.onclick = () => {
          this.style = sk.id;
          this.renderStep();
        };
      }

      const accFd = body.createDiv({ cls: "tos-field" });
      accFd.createSpan({ text: "✨ 主題強調色（Accent）" });
      const accRow = accFd.createDiv({ cls: "tos-row" });
      for (const ac of [
        { id: "emerald" as AccentTone, label: "🟢 翠綠（預設）" },
        { id: "cyan" as AccentTone, label: "🔵 青藍" },
        { id: "amber" as AccentTone, label: "🟡 琥珀金" },
        { id: "violet" as AccentTone, label: "🟣 紫羅蘭" },
      ]) {
        const b = accRow.createEl("button", {
          cls: `tos-filter-pill${this.accent === ac.id ? " active" : ""}`,
          text: ac.label,
        });
        b.onclick = () => {
          this.accent = ac.id;
          this.renderStep();
        };
      }

      const cmdLbl = body.createEl("label", { cls: "tos-check" });
      const cmdCb = cmdLbl.createEl("input", { type: "checkbox" });
      cmdCb.checked = this.showCommandBar;
      cmdCb.onchange = () => {
        this.showCommandBar = cmdCb.checked;
      };
      cmdLbl.createSpan({ text: "⚡ 顯示頂部全域快搜與 `>` 指令列" });

      const pbLbl = body.createEl("label", { cls: "tos-check" });
      const pbCb = pbLbl.createEl("input", { type: "checkbox" });
      pbCb.checked = this.showPlaybookWidget;
      pbCb.onchange = () => {
        this.showPlaybookWidget = pbCb.checked;
      };
      pbLbl.createSpan({ text: "🖼️ 在今日作戰啟用「A+ 每日視覺錨定輪播卡」" });
    } else {
      body.createDiv({
        cls: "tos-alert-box ok",
        text: "✅ 設定已就緒！按下「套用並啟動工作台」才會寫入設定，絕不動到任何既有交易筆記。",
      });
      const summary = body.createDiv({ cls: "tos-wizard-summary" });
      const rows: Array<[string, string]> = [
        ["交易日誌路徑", this.paths.tradeDir],
        ["DRC 路徑", this.paths.drcDir],
        ["畫圖 / A+ 路徑", `${this.paths.hwDir} ｜ ${this.paths.pbDir}`],
        ["設定檔 JSON", this.paths.configPath],
        ["交易日基準", this.dayCutoffMode === "ny17" ? "紐約交易日 (NY 17:00)" : "台北自然日 (00:00)"],
        ["外觀皮膚 / 主色", `${this.style} / ${this.accent}`],
        ["互動元件", `快搜列：${this.showCommandBar ? "開" : "關"} ｜ A+ 輪播：${this.showPlaybookWidget ? "開" : "關"}`],
      ];
      for (const [k, v] of rows) {
        const r = summary.createDiv({ cls: "tos-spec-item" });
        r.createSpan({ cls: "tos-spec-k", text: k });
        r.createSpan({ cls: "tos-spec-v", text: v });
      }
    }

    const foot = contentEl.createDiv({ cls: "tos-row tos-modal-actions" });
    if (this.step > 1) {
      const back = foot.createEl("button", { text: "← 上一步" });
      back.onclick = () => {
        this.step -= 1;
        this.renderStep();
      };
    }
    const cancel = foot.createEl("button", { text: "取消" });
    cancel.onclick = () => this.close();

    if (this.step < 3) {
      const next = foot.createEl("button", { cls: "mod-cta", text: "下一步 →" });
      next.onclick = () => {
        this.step += 1;
        this.renderStep();
      };
    } else {
      const apply = foot.createEl("button", { cls: "mod-cta", text: "🚀 套用並啟動工作台" });
      apply.onclick = async () => {
        await this.deps.onApply({
          paths: this.paths,
          themePatch: {
            style: this.style,
            accent: this.accent,
            showCommandBar: this.showCommandBar,
            showPlaybookWidget: this.showPlaybookWidget,
          },
          dayCutoffMode: this.dayCutoffMode,
          createMissingDirs: this.createMissingDirs,
        });
        new Notice("🎉 Trading OS 設定已套用完成！");
        this.close();
      };
    }
  }
}

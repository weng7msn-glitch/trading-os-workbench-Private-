import * as Obsidian from "obsidian";
import { Notice, Plugin } from "obsidian";
import type { PluginSettings, ThemeStyle } from "./core/types";
import { DEFAULT_PATHS, DEFAULT_PLUGIN_SETTINGS, DEFAULT_THEME } from "./core/defaults";
import { normalizeTheme } from "./view/theme-engine";
import { TradingOSSettingTab } from "./modals/settings-tab";
import { SetupWizardModal } from "./modals/setup-wizard";
import {
  VIEW_TYPE_TOS,
  TradingOSView,
  syncVaultPaths,
  getActiveDayCutoffMode,
  updateDayCutoffInConfig,
} from "./workbench-runtime";

async function ensureFolderRecursive(app: any, folderPath: string): Promise<void> {
  const clean = String(folderPath || "")
    .replace(/^\/+|\/+$/g, "")
    .trim();
  if (!clean) return;
  const parts = clean.split("/");
  let acc = "";
  for (const part of parts) {
    acc = acc ? `${acc}/${part}` : part;
    if (!app.vault.getAbstractFileByPath(acc)) {
      try {
        await app.vault.createFolder(acc);
      } catch {
        // 既有資料夾或網頁唯讀環境忽略
      }
    }
  }
}

export default class TradingOSWorkbenchPlugin extends Plugin {
  settings: PluginSettings = {
    ...DEFAULT_PLUGIN_SETTINGS,
    theme: { ...DEFAULT_THEME },
    paths: { ...DEFAULT_PATHS },
  };
  private _replacingEmptyLeaf = false;

  async onload(): Promise<void> {
    await this.loadSettings();
    syncVaultPaths(this.settings.paths);

    this.registerView(VIEW_TYPE_TOS, (leaf) => new TradingOSView(leaf, this));

    if (typeof this.addRibbonIcon === "function") {
      this.addRibbonIcon("shield", "打開 Trading OS 操控工作台", () => {
        this.activateView();
      });
    }

    if (typeof this.addCommand === "function") {
      this.addCommand({
        id: "open-trading-os-workbench",
        name: "打開 Trading OS 操控工作台",
        callback: () => this.activateView(),
      });
      this.addCommand({
        id: "open-trading-os-setup-wizard",
        name: "啟動 Trading OS 安裝與分享精靈",
        callback: () => this.openSetupWizard(),
      });
      this.addCommand({
        id: "cycle-trading-os-skin",
        name: "切換工作台外觀皮膚（經典戰術 / 柔和星空）",
        callback: async () => {
          const order: ThemeStyle[] = ["classic", "m3"];
          const labels: Record<ThemeStyle, string> = {
            classic: "⚔️ 經典戰術",
            m3: "🌌 柔和星空",
          };
          const cur = this.settings.theme?.style === "m3" ? "m3" : "classic";
          const next = order[(order.indexOf(cur) + 1) % order.length];
          this.settings.theme = normalizeTheme({ ...this.settings.theme, style: next });
          await this.saveSettings(this.settings);
          this.refreshOpenViews(false);
          new Notice(`🎨 已切換外觀皮膚：${labels[next]}`);
        },
      });
      this.addCommand({
        id: "quick-create-trade-card",
        name: "快速建立單筆交易卡",
        callback: async () => {
          const view = await this.activateView();
          if (view && typeof view.createCard === "function") {
            await view.createCard("trade");
          }
        },
      });
    }

    // 網頁版 obsidian-web-shim.js 不含 PluginSettingTab，僅在桌面/行動版原生 Obsidian 註冊設定頁
    if (typeof (this as any).addSettingTab === "function" && (Obsidian as any).PluginSettingTab) {
      this.addSettingTab(new TradingOSSettingTab(this.app, this) as any);
    }

    // 借鏡 Hearth Home Screen：啟動自動開啟工作台
    if (this.settings.openOnStartup && typeof this.app.workspace?.onLayoutReady === "function") {
      this.app.workspace.onLayoutReady(() => {
        const existing = this.app.workspace.getLeavesOfType?.(VIEW_TYPE_TOS) || [];
        if (!existing.length) {
          this.activateView();
        }
      });
    }

    // 借鏡 Hearth Replace New Tab：開啟空白新分頁時自動載入工作台
    if (typeof this.registerEvent === "function" && typeof this.app.workspace?.on === "function") {
      this.registerEvent(
        this.app.workspace.on("active-leaf-change", async (leaf: any) => {
          if (!this.settings.replaceNewTab || this._replacingEmptyLeaf || !leaf) return;
          const vType = leaf.view?.getViewType?.();
          if (vType === "empty") {
            this._replacingEmptyLeaf = true;
            try {
              await leaf.setViewState({ type: VIEW_TYPE_TOS, active: true });
            } finally {
              this._replacingEmptyLeaf = false;
            }
          }
        })
      );
    }
  }

  onunload(): void {
    // 視圖資源由 ItemView.onClose 自動釋放
  }

  async loadSettings(): Promise<void> {
    const raw = (await this.loadData()) || {};
    this.settings = {
      ...DEFAULT_PLUGIN_SETTINGS,
      ...raw,
      theme: normalizeTheme({ ...DEFAULT_THEME, ...(raw.theme || {}) }),
      paths: { ...DEFAULT_PATHS, ...(raw.paths || {}) },
    };
  }

  async saveSettings(partial?: Partial<PluginSettings>): Promise<void> {
    const patch = partial || {};
    this.settings = {
      ...this.settings,
      ...patch,
      theme: normalizeTheme({
        ...DEFAULT_THEME,
        ...(this.settings.theme || {}),
        ...(patch.theme || {}),
      }),
      paths: {
        ...DEFAULT_PATHS,
        ...(this.settings.paths || {}),
        ...(patch.paths || {}),
      },
    };
    syncVaultPaths(this.settings.paths);
    await this.saveData(this.settings);
  }

  async activateView(): Promise<any> {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType?.(VIEW_TYPE_TOS)?.[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE_TOS, active: true });
    }
    workspace.revealLeaf?.(leaf);
    return leaf?.view || null;
  }

  refreshOpenViews(forceRescan = false): void {
    const leaves = this.app.workspace?.getLeavesOfType?.(VIEW_TYPE_TOS) || [];
    for (const leaf of leaves) {
      const view: any = leaf.view;
      if (view && typeof view.render === "function") {
        view.render(forceRescan);
      }
    }
  }

  openSetupWizard(): void {
    new SetupWizardModal({
      app: this.app,
      currentPaths: { ...DEFAULT_PATHS, ...(this.settings.paths || {}) },
      currentTheme: {
        style: this.settings.theme?.style || DEFAULT_THEME.style,
        accent: this.settings.theme?.accent || DEFAULT_THEME.accent,
        showCommandBar: this.settings.theme?.showCommandBar !== false,
        showPlaybookWidget: Boolean(this.settings.theme?.showPlaybookWidget),
      },
      currentCutoff: getActiveDayCutoffMode() as "ny17" | "taipei",
      onApply: async ({ paths, themePatch, dayCutoffMode, createMissingDirs }) => {
        if (createMissingDirs) {
          for (const dir of [paths.tradeDir, paths.drcDir, paths.hwDir, paths.pbDir, paths.templateDir]) {
            await ensureFolderRecursive(this.app, dir);
          }
          if (paths.configPath && paths.configPath.includes("/")) {
            await ensureFolderRecursive(this.app, paths.configPath.slice(0, paths.configPath.lastIndexOf("/")));
          }
        }
        await this.saveSettings({
          paths,
          theme: normalizeTheme({ ...this.settings.theme, ...themePatch }),
          wizardCompleted: true,
        });
        await updateDayCutoffInConfig(this.app, dayCutoffMode);
        this.refreshOpenViews(true);
        await this.activateView();
      },
    }).open();
  }
}

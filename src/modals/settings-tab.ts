import * as Obsidian from "obsidian";
import type { AccentTone, DensityMode, ThemeStyle, VaultPathsConfig } from "../core/types";
import { DEFAULT_PATHS, DEFAULT_THEME } from "../core/defaults";

// 網頁版 obsidian-web-shim.js 不含 PluginSettingTab，以此安全降級保護確保網頁版 100% 相容
const BaseSettingTab: any = (Obsidian as any).PluginSettingTab || class {};
const SettingCtor: any = (Obsidian as any).Setting;

export class TradingOSSettingTab extends BaseSettingTab {
  plugin: any;

  constructor(app: any, plugin: any) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const containerEl: HTMLElement = (this as any).containerEl;
    if (!containerEl || !SettingCtor) return;
    containerEl.empty();

    const s = this.plugin.settings;
    if (!s.theme) s.theme = { ...DEFAULT_THEME };
    if (!s.paths) s.paths = { ...DEFAULT_PATHS };

    const saveAndRefresh = async () => {
      await this.plugin.saveSettings(s);
      this.plugin.refreshOpenViews(false);
    };

    containerEl.createEl("h2", { text: "⚔️ Trading OS Workbench 設定" });

    // 1. 啟動與整合（借鏡 Hearth Home Screen）
    containerEl.createEl("h3", { text: "🏠 啟動與工作區整合" });

    new SettingCtor(containerEl)
      .setName("啟動 Obsidian 時自動開啟工作台")
      .setDesc("開啟 Vault 完成載入後，自動顯示 Trading OS 工作台作為首頁。")
      .addToggle((t: any) =>
        t.setValue(Boolean(s.openOnStartup)).onChange(async (v: boolean) => {
          s.openOnStartup = v;
          await saveAndRefresh();
        })
      );

    new SettingCtor(containerEl)
      .setName("取代空白新分頁")
      .setDesc("開啟空白新分頁（Ctrl+T）時自動載入 Trading OS 工作台。")
      .addToggle((t: any) =>
        t.setValue(Boolean(s.replaceNewTab)).onChange(async (v: boolean) => {
          s.replaceNewTab = v;
          await saveAndRefresh();
        })
      );

    new SettingCtor(containerEl)
      .setName("🚀 重新執行安裝與分享精靈")
      .setDesc("3 步驟引導設定 Vault 路徑、交易日基準時區與外觀皮膚（適合新 Vault 或分享部署）。")
      .addButton((b: any) =>
        b.setButtonText("啟動安裝精靈").setCta().onClick(() => {
          this.plugin.openSetupWizard();
        })
      );

    // 2. 外觀與互動（借鏡 Hearth Appearance）
    containerEl.createEl("h3", { text: "🎨 外觀皮膚與互動元件" });

    new SettingCtor(containerEl)
      .setName("視覺皮膚")
      .setDesc("在經典戰術與柔和星空（深色微網格、冷光延伸眉線、全色系聯動）間切換，即時生效。")
      .addDropdown((d: any) =>
        d
          .addOption("classic", "⚔️ 經典戰術（預設）")
          .addOption("m3", "🌌 柔和星空（全色系聯動）")
          .setValue(s.theme.style === "m3" ? "m3" : "classic")
          .onChange(async (v: string) => {
            s.theme.style = v as ThemeStyle;
            await saveAndRefresh();
          })
      );

    new SettingCtor(containerEl)
      .setName("主題色系（Accent）")
      .setDesc("切換主色時，柔和星空背景、卡面層次、冷光邊框、眉線與進度條會全色系同步聯動。")
      .addDropdown((d: any) =>
        d
          .addOption("emerald", "🟢 翠綠（預設）")
          .addOption("cyan", "🔵 青藍")
          .addOption("amber", "🟡 琥珀金")
          .addOption("violet", "🟣 紫羅蘭")
          .setValue(s.theme.accent || "emerald")
          .onChange(async (v: string) => {
            s.theme.accent = v as AccentTone;
            await saveAndRefresh();
          })
      );

    new SettingCtor(containerEl)
      .setName("版面緊湊度")
      .setDesc("依螢幕尺寸微調卡片內距與元素間距。")
      .addDropdown((d: any) =>
        d
          .addOption("compact", "緊湊（筆電／分屏）")
          .addOption("comfortable", "標準（預設）")
          .addOption("spacious", "寬敞（大螢幕）")
          .setValue(s.theme.density || "comfortable")
          .onChange(async (v: string) => {
            s.theme.density = v as DensityMode;
            await saveAndRefresh();
          })
      );

    new SettingCtor(containerEl)
      .setName("卡片圓角（px）")
      .setDesc(`目前：${s.theme.radius ?? 12} px（範圍 4～22 px）`)
      .addSlider((sl: any) =>
        sl
          .setLimits(4, 22, 2)
          .setValue(Number(s.theme.radius ?? 12))
          .setDynamicTooltip()
          .onChange(async (v: number) => {
            s.theme.radius = v;
            await saveAndRefresh();
          })
      );

    new SettingCtor(containerEl)
      .setName("⚡ 顯示頂部全域快搜與 `>` 指令列")
      .setDesc("支援模糊搜筆記、#錯_ 違紀標籤、symbol:XAUUSD 與 > 快速執行工作台動作。")
      .addToggle((t: any) =>
        t.setValue(s.theme.showCommandBar !== false).onChange(async (v: boolean) => {
          s.theme.showCommandBar = v;
          await saveAndRefresh();
        })
      );

    new SettingCtor(containerEl)
      .setName("🖼️ 今日作戰顯示「A+ 每日視覺錨定輪播卡」")
      .setDesc("自動輪播你 A+ 圖庫 (PB) 筆記中的截圖，盤前強化高質量形態記憶。")
      .addToggle((t: any) =>
        t.setValue(Boolean(s.theme.showPlaybookWidget)).onChange(async (v: boolean) => {
          s.theme.showPlaybookWidget = v;
          await saveAndRefresh();
        })
      );

    // 3. Vault 路徑解耦設定（分享必備）
    containerEl.createEl("h3", { text: "📁 Vault 資料夾與檔案路徑（分享解耦）" });
    const pathDefs: Array<[keyof VaultPathsConfig, string, string]> = [
      ["tradeDir", "單筆交易日誌資料夾", DEFAULT_PATHS.tradeDir],
      ["drcDir", "每日成績單 (DRC) 資料夾", DEFAULT_PATHS.drcDir],
      ["hwDir", "看圖作業 (HW) 資料夾", DEFAULT_PATHS.hwDir],
      ["pbDir", "A+ 圖庫 (PB) 資料夾", DEFAULT_PATHS.pbDir],
      ["templateDir", "交易卡片模板資料夾", DEFAULT_PATHS.templateDir],
      ["configPath", "工作台設定檔 JSON 路徑", DEFAULT_PATHS.configPath],
      ["homeMocPath", "圖書館總目錄 MOC 路徑", DEFAULT_PATHS.homeMocPath],
      ["vaccineNotePath", "虧損疫苗庫筆記路徑", DEFAULT_PATHS.vaccineNotePath],
    ];
    for (const [key, name, ph] of pathDefs) {
      new SettingCtor(containerEl)
        .setName(name)
        .addText((tx: any) =>
          tx
            .setPlaceholder(ph)
            .setValue(s.paths[key] || ph)
            .onChange(async (v: string) => {
              s.paths[key] = v.trim() || ph;
              await this.plugin.saveSettings(s);
              this.plugin.refreshOpenViews(true);
            })
        );
    }

    new SettingCtor(containerEl)
      .setName("恢復全部預設路徑")
      .setDesc("將上述資料夾路徑重設回 Trading Vault 預設值。")
      .addButton((b: any) =>
        b.setButtonText("↺ 恢復預設路徑").onClick(async () => {
          s.paths = { ...DEFAULT_PATHS };
          await this.plugin.saveSettings(s);
          this.plugin.refreshOpenViews(true);
          this.display();
        })
      );
  }
}

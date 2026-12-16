# ⚔️ Trading OS Workbench v2.0

專為系統化交易員打造的 **Obsidian 專業操控工作台外掛**（TypeScript + esbuild 模組化架構，零框架依賴，同時 100% 相容原生 Obsidian 桌面／行動版與加密靜態網頁版）。

## 核心功能

- **⚔️ 今日作戰**：盤中策略聯動開倉閘門（3 條通用紀律 ＋ 4 條現行策略硬規則）、獨立手數與 4 倍分批算倉（含 6 大商品快速切換與自動點值推斷）、今日 DRC 快速結算、違紀免疫檢查、選配 **🖼️ A+ Playbook 每日視覺錨定輪播卡**。
- **📡 每日資訊**：紐約基準時區與 Killzones 戰術計時器、TradingView 原生經濟日曆（含公布值與 ForexFactory 備援）、6 大品種 PDH/PDL／亞盤／週高低位掃描與盤前簡報一鍵複製。
- **📐 策略聖經**：三大策略獨立切換（動能回流、動能壓縮破位 5 時框、v7.0 流動性系統），自動聯動帳本戰績。
- **📒 戰情總帳**：依紐約 17:00 換日線或台北自然日統計之月交易日曆（2/3 寬）與近 7 天 DRC（1/3 寬）並排檢視、單筆戰績明細篩選與快速建卡。
- **📊 百單體檢**：北極星五大指標（PF、勝率、累計 R、淨盈虧、合規率）、累計 R 淨值曲線、盈虧分佈甜甜圈與 25 單切片體檢。
- **🎛️ 6 欄自由編排 & 原位設定**（借鏡 Hearth）：拖曳卡片排序、一鍵切換 `1/3`・`1/2`・`2/3`・`全寬`、暫時隱藏／恢復卡片、懸停卡片右上角 `⚙️` 直接改標題與版面。
- **⚡ 全域鍵盤快搜與 `>` 指令列**：支援全庫筆記模糊搜尋、`#錯_` 違紀標籤、`symbol:XAUUSD` 商品戰績與 `>` 工作台指令。
- **🎨 雙精品皮膚與四色系同步**：內建「⚔️ 經典戰術」與「🌌 柔和星空（微網格底布、冷光延伸眉線、四主色系全套同步）」雙皮膚，以及 **雙欄全域設定中心** 與 **3 步驟安裝精靈**（路徑完全解耦，換 Vault 30 秒就緒）。

---

## 安裝方式（給同門／新 Vault 使用）

1. 解壓縮 `trading-os-workbench-v2.0.0.zip`，將 `trading-os-workbench` 資料夾放入你的 Vault 路徑：
   `<你的 Vault>/.obsidian/plugins/trading-os-workbench/`
2. 重新載入 Obsidian，至「設定 → 社群外掛」開啟 **Trading OS Workbench**。
3. 透過指令面板（`Ctrl+P`）執行 **「啟動 Trading OS 安裝與分享精靈」**，30 秒完成資料夾路徑偵測、交易日基準時區與外觀皮膚設定。

---

## 開發與打包指令

本專案存放於 Vault 外部，避免 EasySync／雲端同步污染 `node_modules`，建置時僅自動同步 `main.js`、`styles.css`、`manifest.json` 至 Vault 外掛目錄。

```bash
# 安裝開發依賴
npm install

# TypeScript 型別檢查
npm run typecheck

# 執行 Vitest 單元測試（時區換日 / 算倉與指標 / 6 欄佈局引擎）
npm test

# 正式建置並同步至 Vault 外掛目錄
npm run build

# 產出純淨可分享安裝包（不含任何個人設定與交易資料）
npm run release:zip
```

## 目錄架構

```text
trading-os-workbench/
├── src/
│   ├── main.ts                 # 外掛主入口（設定載入、Home/NewTab 整合、安裝精靈）
│   ├── workbench-runtime.ts    # TradingOSView 與 ContentEditorModal 核心視圖
│   ├── core/
│   │   ├── types.ts            # 共用型別定義
│   │   ├── defaults.ts         # 預設路徑、主題與商品規格
│   │   ├── time.ts             # NY 17:00 換日線（無夏冬令漂移）與 Killzones
│   │   ├── metrics.ts          # PF / 勝率 / R 倍數與手數試算引擎
│   │   └── layout.ts           # 6 欄卡片編排註冊表與排序引擎
│   ├── view/
│   │   ├── theme-engine.ts     # 三皮膚 × 四主色 × 密度 × 圓角引擎
│   │   ├── command-bar.ts      # 鍵盤優先快搜與 `>` 指令列
│   │   ├── playbook-card.ts    # A+ Playbook 每日視覺錨定輪播卡
│   │   └── layout-host.ts      # 6 欄拖曳編排與原位齒輪宿主
│   ├── modals/
│   │   ├── card-settings.ts    # 單卡原位設定視窗
│   │   ├── setup-wizard.ts     # 3 步驟安裝與分享精靈
│   │   └── settings-tab.ts     # Obsidian 原生設定分頁（含網頁版安全降級）
│   └── styles/
│       ├── base.css            # 既有工作台核心視覺系統
│       └── hearth-upgrade.css  # 6 欄編排、快搜、輪播、精靈與三皮膚樣式
├── tests/                      # Vitest 單元測試
├── scripts/pack-release.mjs    # 純淨分享包自動打包與安全檢查腳本
├── esbuild.config.mjs          # 單檔建置與 Vault 自動同步設定
└── manifest.json
```

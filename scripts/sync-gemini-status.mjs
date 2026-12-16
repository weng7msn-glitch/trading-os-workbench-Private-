import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();
const VAULT_ROOT = "C:\\Trading Vault";
const VAULT_PLUGIN_DIR = path.join(VAULT_ROOT, ".obsidian", "plugins", "trading-os-workbench");
const VAULT_SYS_DIR = path.join(VAULT_ROOT, "System");
const GDRIVE_L0_DIR = "G:\\我的雲端硬碟\\Trading_Vault_Gemini\\00_Gemini_黃金總控與進度";
const LOCAL_DOC = path.join(ROOT, "docs", "AI_SYNC_STATUS.md");
const OUT_FILENAME = "00_Trading_OS_外掛完整更新狀態.md";

function readJsonSafe(filePath, fallback = {}) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

function parseLayoutRegistry() {
  const layoutPath = path.join(ROOT, "src", "core", "layout.ts");
  if (!fs.existsSync(layoutPath)) return [];
  const src = fs.readFileSync(layoutPath, "utf8");
  const tabBlocks = [];
  const tabNames = {
    ops: "⚔️ 今日作戰 (ops)",
    intel: "📡 每日資訊 (intel)",
    strategy: "📐 策略聖經 (strategy)",
    ledger: "📒 交易總帳本 (ledger)",
    stats: "📊 數據儀表板 (stats)",
    map: "🗺️ 生涯地圖 (map)",
  };
  const tabKeys = Object.keys(tabNames);
  for (let i = 0; i < tabKeys.length; i++) {
    const key = tabKeys[i];
    const startIdx = src.indexOf(`  ${key}: [`);
    if (startIdx === -1) continue;
    let endIdx = src.length;
    for (let j = i + 1; j < tabKeys.length; j++) {
      const nextIdx = src.indexOf(`  ${tabKeys[j]}: [`, startIdx + 1);
      if (nextIdx !== -1 && nextIdx < endIdx) endIdx = nextIdx;
    }
    const slice = src.slice(startIdx, endIdx);
    const cards = [];
    const cardRe = /\{\s*id:\s*"([^"]+)"[^}]*?label:\s*"([^"]+)"[^}]*?defaultSpan:\s*"([^"]+)"[^}]*?editorSection:\s*"([^"]+)"/gs;
    let m;
    while ((m = cardRe.exec(slice)) !== null) {
      cards.push({ id: m[1], label: m[2], span: m[3], editorSection: m[4] });
    }
    tabBlocks.push({ key, title: tabNames[key], cards });
  }
  return tabBlocks;
}

function scanSourceFiles() {
  const srcDir = path.join(ROOT, "src");
  const out = [];
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir).sort()) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (/\.(ts|css)$/.test(name)) {
        const lines = fs.readFileSync(full, "utf8").split(/\r?\n/).length;
        out.push({ rel: path.relative(ROOT, full).replace(/\\/g, "/"), lines });
      }
    }
  }
  walk(srcDir);
  return out;
}

function getRecentGitCommits() {
  try {
    const raw = execFileSync("git", ["log", "-n", "12", "--pretty=format:- `%h` %ad｜%s", "--date=short"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return raw || "- （無 git commit 紀錄）";
  } catch {
    return "- （未初始化 git 或無法讀取 git log）";
  }
}

function getSafeDataSummary() {
  const dataPath = path.join(VAULT_PLUGIN_DIR, "data.json");
  const data = readJsonSafe(dataPath, null);
  if (!data) return "- 尚未偵測到 `data.json`（使用外掛預設值）。";
  const theme = data.theme || {};
  const customTitlesCount = data.uiTitles ? Object.keys(data.uiTitles).length : 0;
  const customModsCount = Array.isArray(data.customModules) ? data.customModules.length : 0;
  const layoutTabs = data.cardLayouts ? Object.keys(data.cardLayouts) : [];
  return [
    `- **目前啟用策略 ID**：\`${data.activeStrategyId || "reversion"}\``,
    `- **佈景主題 / 主色 / 密度**：\`${theme.style || "default"}\` / \`${theme.accent || "green"}\` / \`${theme.density || "comfortable"}\``,
    `- **快搜列**：${theme.showCommandBar !== false ? "開啟" : "關閉"}`,
    `- **自訂卡片標題數**：${customTitlesCount} 項`,
    `- **已自訂編排分頁**：${layoutTabs.length ? layoutTabs.map((t) => `\`${t}\``).join("、") : "無（全採預設佈局）"}`,
    `- **自訂強化模組數**：${customModsCount} 個`,
  ].join("\n");
}

function buildMarkdown() {
  const manifest = readJsonSafe(path.join(ROOT, "manifest.json"), {});
  const pkg = readJsonSafe(path.join(ROOT, "package.json"), {});
  const now = new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false });
  const tabs = parseLayoutRegistry();
  const totalCards = tabs.reduce((s, t) => s + t.cards.length, 0);
  const srcFiles = scanSourceFiles();
  const gitLog = getRecentGitCommits();
  const dataSummary = getSafeDataSummary();

  const tabSections = tabs
    .map((t) => {
      const rows = t.cards
        .map((c) => `| \`${c.id}\` | ${c.label} | \`${c.span}\` | \`${c.editorSection}\` |`)
        .join("\n");
      return `### ${t.title}（${t.cards.length} 張）\n| 卡片 ID | 顯示名稱 | 預設欄寬 | 編輯區段 |\n|---|---|---|---|\n${rows}`;
    })
    .join("\n\n");

  const fileRows = srcFiles.map((f) => `| \`${f.rel}\` | ${f.lines} |`).join("\n");

  return `---
type: workbench_ai_sync
plugin_id: ${manifest.id || "trading-os-workbench"}
version: ${manifest.version || "2.0.0"}
updated_at: "${now}"
---

# 🤖 Trading OS Workbench 外掛完整更新狀態（AI 同步檔）

> 本文件由外掛打包／同步腳本（\`scripts/sync-gemini-status.mjs\`）自動生成並即時寫入 Google Drive，供外部 Gemini 隨時掌握外掛最新架構、功能規則與改版狀態。

---

## 1. 基本身分與部署路徑

- **外掛名稱**：${manifest.name || "Trading OS Workbench"}（\`${manifest.id || "trading-os-workbench"}\`）
- **目前版本**：\`v${manifest.version || "2.0.0"}\`
- **最後同步時間（台北）**：${now}
- **原始碼工作區**：\`c:\\Users\\eric\\.gemini\\test\\trading-os-workbench\`
- **Obsidian 安裝路徑**：\`${VAULT_PLUGIN_DIR}\`
- **建置指令**：\`${Object.entries(pkg.scripts || {}).map(([k, v]) => `npm run ${k} (${v})`).join("` ｜ `")}\`

### Vault 資料目錄契約
- **交易日誌**：\`02_實戰練功與交易帳本/1_單筆交易日誌\`
- **每日成績單（DRC）**：\`02_實戰練功與交易帳本/2_每日成績單_DRC/YYYY-MM-DD_DRC.md\`
- **看圖作業（HW）**：\`02_實戰練功與交易帳本/3_看圖作業_HW\`
- **A+ Playbook 圖庫**：\`02_實戰練功與交易帳本/4_A+圖庫_PB\`（策略圖解自動覆蓋目錄：\`4_A+圖庫_PB/策略圖解/<代號>.png\`）
- **模板目錄**：\`02_實戰練功與交易帳本/模板\`（含 \`模板_每日成績單_DRC.md\`）

---

## 2. 最新功能規則與近期重要變更摘要

### ⚔️ 今日作戰（Ops）
- **頂部紅標數據避雷橫幅（\`renderIntelBanner\`）**：
  - 當日尚有**未公布或公布中（15 分鐘內）**之 \`High\` 紅標數據（含利率決議、非農、CPI/PCE、GDP 等所有紅標）→ 統一顯示 **紅框紅底紅字（\`.is-ban\`）**，與「🔴 紅標數據」文字對齊。
  - 當日所有紅標數據皆已公布超過 15 分鐘 → 退回**中性外框**避免全日警覺疲勞。
  - 日曆離線異常（\`calError\`）→ **黃框（\`.is-warn\`）**；無紅標數據 → **綠框（\`.is-ok\`）**。
- **持倉中極簡提醒膠囊（\`.tos-top-pos-pill\`）**：與至頂「⚔️ 今日作戰」分頁列同行吸頂顯示（空手時完全隱藏，零佔位）；有未平倉單時顯示於分頁列右側，懸停顯示持倉明細與策略保護提醒（BE / 時間止損），點擊直接開啟交易單。
- **今日候選品種決策單（\`custom-modules: watchlist\`）**：可於編排模式新增至任意分頁，盤前快速切換 6 大品種「⏳ 待看 / 🎯 等警報 / 🚫 跳過」與一句理由，跨日自動重置。
- **開倉閘門（7 題檢核）**：未全數勾選時鎖定狀態為「只要有一題未答，寧可空手。」，同步呈紅底紅框紅字警示。
- **手數試算（Position Sizer）**：已完成「四支柱」視覺校正——統一中性微卡底色與邊框、固定標籤（目前商品／餘額／風險／點值／止損）降噪為 \`--tos-text-dim\`、保留 \`1px\` 純色左側條（風險青、目標綠）、移除發光 \`box-shadow\`、鐵律條統一 \`4%\` 淡紅底＋\`1px\` 純紅左線。
- **今日 DRC 結算（\`ensureAndSaveDrc\`）**：
  - 點擊「💾 暫存草稿」或「🏁 結算並標記完成」時，自動彙整當日所有**已平倉交易單**，同步寫入 frontmatter：\`trades_count\`、\`day_r\`（兩位小數）、\`day_pnl_usd\`（淨盈虧）、\`rule_violations\`。
  - 若當日 \`YYYY-MM-DD_DRC.md\` 尚未存在，首次建檔會自動套用 \`模板_每日成績單_DRC.md\`。
  - 底部三顆操作按鈕並排：**\`📄 原檔\`**｜**\`💾 暫存草稿\`**｜**\`🏁 結算並標記完成\`**。

### 📐 策略聖經（Strategy）
- **頂部卡片合併與可收闔**：三軌策略切換卡（\`動能回流\`／\`動能壓縮破位\`／\`v7.0 流動性系統\`）與對應之**原課鐵律橫幅**已合併於同一張 \`strat_selector\` 卡片內，並加上可收闔標題（\`📐 三軌策略切換、原課鐵律\`）。
- **收闔狀態顯示**：卡片收闔時，當前選擇的策略名稱徽章緊接在標題文字正後方顯示；已移除「切此策略去作戰」按鈕，鐵律橫幅色彩濃度對齊生涯地圖 \`NEXT\` 推進條（\`7%\` 底＋\`36%\` 語意框＋\`1px\` 純色左線）。
- **進場硬標準**：已移除右上角 \`01\`/\`02\` 編號徽章，全面套用 \`1px\` 純色左線與高可讀性內文對比。
- **點擊圖說系統（\`src/view/strategy-diagrams.ts\`）**：為三大策略之 \`subSetups\`（14 項子招式）、\`checks\`（12 項進場硬標準）與核心空間 \`timeline\` 節點建立高易讀性極簡幾何 SVG 圖解（字級 11–12px 短標＋✅/❌ 對比），每張圖說皆標註 Vault 真實課程影片時間戳（點擊直達對應筆記）；支援 \`02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解/<REV-01..LIQ-07 或 diagramKey>.png\` 自動覆蓋與點擊放大預覽。
- **圖說 4 步 QA 核對規範（Pre-flight Audit）**：① 時框與位置對齊 ② 動作與方向一致 ③ 必要元素最小化 ④ 紅線不灌水（單句短警語）。

### 📒 交易總帳本（Ledger）
- **最近 7 天 DRC**：標題列右側僅保留「心流均分」與「累計 R」摘要徽章（已移除冗餘「目標 X/Y」徽章）。
- **交易日曆**：格內以雙行同時顯示當日 \`±X.XR\` 與 \`±$金額\`（\`is-dual\`）。

---

## 3. 六大分頁與全卡片結構（共 ${tabs.length} 分頁／${totalCards} 張內建卡片）

${tabSections}

---

## 4. 當前外掛運行設定摘要（非敏感）

${dataSummary}

---

## 5. 最近 Git 變更紀錄

${gitLog}

---

## 6. 原始碼檔案地圖（\`src/\`）

| 檔案路徑 | 行數 |
|---|---|
${fileRows}
`;
}

const markdown = buildMarkdown();
const targets = [
  LOCAL_DOC,
  path.join(VAULT_SYS_DIR, OUT_FILENAME),
];
if (fs.existsSync(GDRIVE_L0_DIR)) {
  targets.push(path.join(GDRIVE_L0_DIR, OUT_FILENAME));
}

for (const dest of targets) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, markdown, "utf8");
  console.log(`[sync-gemini] 已寫入：${dest}`);
}

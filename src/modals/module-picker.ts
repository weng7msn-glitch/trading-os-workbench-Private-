import { Modal, Notice } from "obsidian";
import type { CardWidthSpan, CustomModuleDef, CustomModuleKind } from "../core/types";

interface CatalogItem {
  kind: CustomModuleKind;
  group: "builtin" | "custom";
  icon: string;
  name: string;
  desc: string;
  defaultTitle: string;
  defaultSpan: CardWidthSpan;
  needsEditor: boolean;
}

const MODULE_CATALOG: CatalogItem[] = [
  {
    kind: "heatmap",
    group: "builtin",
    icon: "🔥",
    name: "35 日交易／練功熱力打卡",
    desc: "仿星夜儀表板熱力矩陣，顯示近 35 天每日交易、DRC、畫圖與 A+ 活躍度。",
    defaultTitle: "🔥 近 35 日作戰熱力打卡",
    defaultSpan: "1/3",
    needsEditor: false,
  },
  {
    kind: "mini_kpi",
    group: "builtin",
    icon: "📊",
    name: "迷你北極星 KPI 橫條",
    desc: "頂部 4 大粗體指標卡：本週 R、總勝率、PF 獲利因子、行為合規率。",
    defaultTitle: "📊 北極星核心儀表",
    defaultSpan: "full",
    needsEditor: false,
  },
  {
    kind: "playbook",
    group: "builtin",
    icon: "🖼️",
    name: "A+ Playbook 視覺錨定輪播",
    desc: "自動抓取 A+ 圖庫 (PB) 截圖每日輪播，盤前強化高勝率形態記憶。",
    defaultTitle: "🖼️ A+ Playbook 每日視覺錨定",
    defaultSpan: "1/2",
    needsEditor: false,
  },
  {
    kind: "timer",
    group: "builtin",
    icon: "⏱️",
    name: "盤中紀律專注倒數器",
    desc: "15 / 30 / 45 / 60 分鐘精準倒數，時間到提醒離開盤面防過度交易。",
    defaultTitle: "⏱️ 盤中專注紀律計時器",
    defaultSpan: "1/3",
    needsEditor: false,
  },
  {
    kind: "watchlist",
    group: "builtin",
    icon: "🎯",
    name: "今日候選品種決策單",
    desc: "盤前快速標註各品種狀態（待看 / 等警報 / 跳過）與一句扣分理由，跨日自動重置防手癢。",
    defaultTitle: "🎯 今日候選品種決策單",
    defaultSpan: "1/2",
    needsEditor: false,
  },
  {
    kind: "memo",
    group: "custom",
    icon: "📝",
    name: "自訂便利貼／心法卡",
    desc: "自由撰寫盤前心法、本週交易焦點、紅線提醒（支援 **粗體** 與清單）。",
    defaultTitle: "📝 本週盤前心法",
    defaultSpan: "1/3",
    needsEditor: true,
  },
  {
    kind: "checklist",
    group: "custom",
    icon: "✅",
    name: "自訂每日勾選清單",
    desc: "建立專屬盤前／盤後／週末復盤 Checklist，每日互動勾選自動記憶。",
    defaultTitle: "✅ 盤前專屬檢核清單",
    defaultSpan: "1/3",
    needsEditor: true,
  },
  {
    kind: "links",
    group: "custom",
    icon: "🔗",
    name: "自訂快捷按鈕組",
    desc: "一鍵開啟常用 Vault 筆記或外部網站（TradingView、券商、財經新聞）。",
    defaultTitle: "🔗 作戰快捷入口",
    defaultSpan: "1/3",
    needsEditor: true,
  },
  {
    kind: "note_embed",
    group: "custom",
    icon: "📄",
    name: "Vault 筆記即時嵌入卡",
    desc: "指定 Vault 內任一篇 Markdown 筆記，直接將內容預覽嵌在工作台上。",
    defaultTitle: "📄 核心憲法摘要",
    defaultSpan: "1/2",
    needsEditor: true,
  },
];

export class ModulePickerModal extends Modal {
  tabId: string;
  onAdd: (mod: CustomModuleDef) => Promise<void>;

  constructor(app: any, tabId: string, onAdd: (mod: CustomModuleDef) => Promise<void>) {
    super(app);
    this.tabId = tabId;
    this.onAdd = onAdd;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tos-mod-picker");

    contentEl.createEl("h2", { text: "🧩 新增工作台模組" });
    contentEl.createDiv({
      cls: "tos-editor-hint",
      text: "選擇任一模組加入目前分頁，新增後皆可自由拖曳排序、調整寬度（1/3・1/2・2/3・全寬）或點 ✏️ 編輯內容。",
    });

    const renderGroup = (title: string, items: CatalogItem[]) => {
      contentEl.createEl("h3", { cls: "tos-mod-picker-sec", text: title });
      const grid = contentEl.createDiv({ cls: "tos-mod-picker-grid" });
      for (const it of items) {
        const card = grid.createDiv({ cls: "tos-mod-picker-card" });
        const top = card.createDiv({ cls: "tos-mod-picker-top" });
        top.createSpan({ cls: "tos-mod-picker-icon", text: it.icon });
        top.createSpan({ cls: "tos-mod-picker-name", text: it.name });
        card.createDiv({ cls: "tos-mod-picker-desc", text: it.desc });
        card.onclick = async () => {
          const baseMod: CustomModuleDef = {
            id: `mod_${it.kind}_${Date.now().toString(36)}`,
            tabId: this.tabId,
            kind: it.kind,
            title: it.defaultTitle,
            span: it.defaultSpan,
            content: it.kind === "memo" ? "- **只等 A+ 結構**，沒觸發不開單\n- 連虧 2 單減速，連虧 3 單強制關機" : undefined,
            items: it.kind === "checklist" ? ["檢查今日 USD/EUR/GBP/JPY 紅標數據", "確認 NY 17:00 日線方向與關鍵流動性位", "確認本單風險 ≤ 1.0R"] : undefined,
            links:
              it.kind === "links"
                ? [
                    { label: "TradingView 看盤", target: "https://www.tradingview.com/chart/", isUrl: true },
                    { label: "L0 核心憲法", target: "01_我的交易憲法與SOP/1_我的L0核心交易憲法.md", isUrl: false },
                  ]
                : undefined,
            notePath: it.kind === "note_embed" ? "01_我的交易憲法與SOP/1_我的L0核心交易憲法.md" : undefined,
            timerMinutes: it.kind === "timer" ? 30 : undefined,
          };
          this.close();
          if (it.needsEditor) {
            new CustomModuleEditorModal(this.app, baseMod, async (finalMod) => {
              await this.onAdd(finalMod);
              new Notice(`✅ 已新增模組「${finalMod.title}」`);
            }).open();
          } else {
            await this.onAdd(baseMod);
            new Notice(`✅ 已新增模組「${baseMod.title}」`);
          }
        };
      }
    };

    renderGroup("⚡ 內建強化模組（一鍵即用）", MODULE_CATALOG.filter((x) => x.group === "builtin"));
    renderGroup("✨ 自訂模組（可無限新增）", MODULE_CATALOG.filter((x) => x.group === "custom"));
  }
}

export class CustomModuleEditorModal extends Modal {
  draft: CustomModuleDef;
  onSave: (mod: CustomModuleDef) => Promise<void>;
  onDelete?: () => Promise<void>;

  constructor(
    app: any,
    mod: CustomModuleDef,
    onSave: (mod: CustomModuleDef) => Promise<void>,
    onDelete?: () => Promise<void>
  ) {
    super(app);
    this.draft = JSON.parse(JSON.stringify(mod));
    this.onSave = onSave;
    this.onDelete = onDelete;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tos-card-cfg-modal");
    contentEl.createEl("h3", { text: `✏️ 編輯模組｜${this.draft.title || this.draft.kind}` });

    // 1. 標題
    const titleFd = contentEl.createDiv({ cls: "tos-field" });
    titleFd.createSpan({ text: "卡片標題" });
    const titleInp = titleFd.createEl("input", { type: "text" });
    titleInp.value = this.draft.title || "";
    titleInp.oninput = () => {
      this.draft.title = titleInp.value;
    };

    // 2. 寬度
    const spanFd = contentEl.createDiv({ cls: "tos-field" });
    spanFd.createSpan({ text: "桌面版寬度（6 欄網格）" });
    const spanRow = spanFd.createDiv({ cls: "tos-row tos-span-pills" });
    const spanBtns: Array<{ v: CardWidthSpan; el: HTMLButtonElement }> = [];
    const syncSpan = () => {
      for (const b of spanBtns) b.el.classList.toggle("active", b.v === (this.draft.span || "1/2"));
    };
    for (const [v, t] of [
      ["1/3", "1/3 寬"],
      ["1/2", "1/2 寬"],
      ["2/3", "2/3 寬"],
      ["full", "全寬"],
    ] as const) {
      const btn = spanRow.createEl("button", { cls: "tos-filter-pill", text: t });
      btn.onclick = (ev) => {
        ev.preventDefault();
        this.draft.span = v;
        syncSpan();
      };
      spanBtns.push({ v, el: btn });
    }
    syncSpan();

    // 3. 依類型顯示專屬編輯欄位
    if (this.draft.kind === "memo") {
      const fd = contentEl.createDiv({ cls: "tos-field" });
      fd.createSpan({ text: "便利貼內容（每行一條，支援 **粗體** 與 - 清單）" });
      const ta = fd.createEl("textarea", { cls: "tos-cmod-ta" });
      ta.rows = 6;
      ta.value = this.draft.content || "";
      ta.oninput = () => {
        this.draft.content = ta.value;
      };
    } else if (this.draft.kind === "checklist") {
      const fd = contentEl.createDiv({ cls: "tos-field" });
      fd.createSpan({ text: "檢核清單項目（每行一題，每日自動記憶勾選）" });
      const ta = fd.createEl("textarea", { cls: "tos-cmod-ta" });
      ta.rows = 6;
      ta.value = (this.draft.items || []).join("\n");
      ta.oninput = () => {
        this.draft.items = ta.value
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
      };
    } else if (this.draft.kind === "links") {
      const fd = contentEl.createDiv({ cls: "tos-field" });
      fd.createSpan({ text: "快捷按鈕（每行一組，格式：按鈕名稱 | 筆記路徑或 https://網址）" });
      const ta = fd.createEl("textarea", { cls: "tos-cmod-ta" });
      ta.rows = 6;
      ta.value = (this.draft.links || []).map((l) => `${l.label} | ${l.target}`).join("\n");
      ta.oninput = () => {
        this.draft.links = ta.value
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((line) => {
            const idx = line.indexOf("|");
            const label = idx >= 0 ? line.slice(0, idx).trim() : line;
            const target = idx >= 0 ? line.slice(idx + 1).trim() : line;
            return { label, target, isUrl: /^https?:\/\//i.test(target) };
          });
      };
    } else if (this.draft.kind === "note_embed") {
      const fd = contentEl.createDiv({ cls: "tos-field" });
      fd.createSpan({ text: "欲嵌入之 Vault 筆記相對路徑（含 .md）" });
      const inp = fd.createEl("input", { type: "text" });
      inp.value = this.draft.notePath || "";
      inp.placeholder = "01_我的交易憲法與SOP/1_我的L0核心交易憲法.md";
      inp.oninput = () => {
        this.draft.notePath = inp.value.trim();
      };
    } else if (this.draft.kind === "timer") {
      const fd = contentEl.createDiv({ cls: "tos-field" });
      fd.createSpan({ text: "預設倒數分鐘數（1～180）" });
      const inp = fd.createEl("input", { type: "number" });
      inp.value = String(this.draft.timerMinutes || 30);
      inp.oninput = () => {
        this.draft.timerMinutes = Math.max(1, Math.min(180, Number(inp.value) || 30));
      };
    }

    const foot = contentEl.createDiv({ cls: "tos-row tos-modal-actions" });
    if (this.onDelete) {
      const delBtn = foot.createEl("button", { cls: "tos-ext-btn tos-btn-danger-ghost", text: "🗑️ 移除此模組" });
      delBtn.onclick = async () => {
        await this.onDelete?.();
        new Notice("已移除自訂模組");
        this.close();
      };
    }
    const cancelBtn = foot.createEl("button", { text: "取消" });
    cancelBtn.onclick = () => this.close();
    const saveBtn = foot.createEl("button", { cls: "mod-cta", text: "💾 套用模組" });
    saveBtn.onclick = async () => {
      if (!this.draft.title.trim()) this.draft.title = "🧩 自訂模組";
      await this.onSave(this.draft);
      this.close();
    };
  }
}

import { Modal, Notice } from "obsidian";
import type { CardWidthSpan } from "../core/types";

export interface CardSettingsModalOpts {
  app: any;
  tabId: string;
  cardId: string;
  defaultLabel: string;
  titleKey?: string;
  currentTitleOverride: string;
  currentSpan: CardWidthSpan;
  currentHidden: boolean;
  isCustom?: boolean;
  onEditContent?: () => void;
  onDeleteCustom?: () => Promise<void>;
  onSave: (patch: { titleOverride?: string; span: CardWidthSpan; hidden: boolean }) => Promise<void>;
  onResetTab: () => Promise<void>;
}

/**
 * 卡片原位設定：改標題、寬度、顯隱，並一鍵直達「該卡專屬內容編輯器」
 */
export class CardSettingsModal extends Modal {
  opts: CardSettingsModalOpts;

  constructor(opts: CardSettingsModalOpts) {
    super(opts.app);
    this.opts = opts;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tos-card-cfg-modal");
    contentEl.createEl("h3", { text: `⚙️ 卡片設定｜${this.opts.defaultLabel}` });

    let nextTitle = this.opts.currentTitleOverride || "";
    let nextSpan: CardWidthSpan = this.opts.currentSpan || "auto";
    let nextHidden = Boolean(this.opts.currentHidden);

    if (this.opts.titleKey) {
      const fd = contentEl.createDiv({ cls: "tos-field" });
      fd.createSpan({ text: "自訂卡片標題（留空即恢復預設）" });
      const inp = fd.createEl("input", { type: "text" });
      inp.value = nextTitle;
      inp.placeholder = this.opts.defaultLabel;
      inp.oninput = () => {
        nextTitle = inp.value;
      };
    }

    const spanFd = contentEl.createDiv({ cls: "tos-field" });
    spanFd.createSpan({ text: "桌面版寬度檔位（6 欄網格）" });
    const spanRow = spanFd.createDiv({ cls: "tos-row tos-span-pills" });
    const spanDefs: Array<{ v: CardWidthSpan; t: string }> = [
      { v: "1/3", t: "1/3 寬" },
      { v: "1/2", t: "1/2 寬" },
      { v: "2/3", t: "2/3 寬" },
      { v: "full", t: "全寬" },
    ];
    const spanBtns: Array<{ v: CardWidthSpan; el: HTMLButtonElement }> = [];
    const syncSpan = () => {
      for (const b of spanBtns) b.el.classList.toggle("active", b.v === nextSpan);
    };
    for (const sd of spanDefs) {
      const btn = spanRow.createEl("button", { cls: "tos-filter-pill", text: sd.t });
      btn.onclick = (ev) => {
        ev.preventDefault();
        nextSpan = sd.v;
        syncSpan();
      };
      spanBtns.push({ v: sd.v, el: btn });
    }
    syncSpan();

    if (this.opts.onEditContent) {
      const contentBox = contentEl.createDiv({ cls: "tos-card-cfg-jump" });
      contentBox.createSpan({
        cls: "tos-muted",
        text: "想修改這張卡片的規則、清單或數據來源？直接開啟本卡專屬編輯器：",
      });
      const editBtn = contentBox.createEl("button", { cls: "tos-btn-lesson", text: "✏️ 編輯此卡內容 →" });
      editBtn.onclick = () => {
        this.close();
        this.opts.onEditContent?.();
      };
    }

    const hidLbl = contentEl.createEl("label", { cls: "tos-check tos-card-cfg-hide" });
    const hidCb = hidLbl.createEl("input", { type: "checkbox" });
    hidCb.checked = nextHidden;
    hidCb.onchange = () => {
      nextHidden = hidCb.checked;
    };
    hidLbl.createSpan({ text: "暫時隱藏此卡片（可於「🎛️ 編排」模式隨時恢復顯示）" });

    const foot = contentEl.createDiv({ cls: "tos-row tos-modal-actions" });
    if (this.opts.isCustom && this.opts.onDeleteCustom) {
      const delBtn = foot.createEl("button", { cls: "tos-ext-btn tos-btn-danger-ghost", text: "🗑️ 移除模組" });
      delBtn.onclick = async () => {
        await this.opts.onDeleteCustom?.();
        new Notice("已移除自訂模組");
        this.close();
      };
    } else {
      const resetBtn = foot.createEl("button", { cls: "tos-ext-btn", text: "↺ 重設本頁佈局" });
      resetBtn.onclick = async () => {
        await this.opts.onResetTab();
        new Notice("已重設本頁卡片佈局");
        this.close();
      };
    }
    const cancelBtn = foot.createEl("button", { text: "取消" });
    cancelBtn.onclick = () => this.close();
    const saveBtn = foot.createEl("button", { cls: "mod-cta", text: "💾 套用" });
    saveBtn.onclick = async () => {
      await this.opts.onSave({
        titleOverride: this.opts.titleKey ? nextTitle.trim() : undefined,
        span: nextSpan,
        hidden: nextHidden,
      });
      new Notice("✅ 卡片設定已更新");
      this.close();
    };
  }
}

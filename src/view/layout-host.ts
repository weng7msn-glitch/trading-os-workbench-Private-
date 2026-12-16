import { resolveTabLayout, SPAN_TO_COLS } from "../core/layout";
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

export interface BoardHostDeps {
  app: any;
  tabId: string;
  arrangeMode: boolean;
  cardLayouts?: TabCardLayouts;
  customModules?: CustomModuleDef[];
  uiTitles: Record<string, string>;
  theme: ThemeConfig;
  onReorder: (tabId: string, fromId: string, toId: string) => Promise<void>;
  onUpdateCard: (
    tabId: string,
    cardId: string,
    patch: { titleOverride?: string; titleKey?: string; span?: CardWidthSpan; hidden?: boolean }
  ) => Promise<void>;
  onResetTabLayout: (tabId: string) => Promise<void>;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => Promise<void>;
  onOpenModulePicker: (tabId: string) => void;
  onOpenCardEditor: (opts: {
    tabId: string;
    cardId: string;
    cardLabel: string;
    titleKey?: string;
    currentSpan: CardWidthSpan;
    currentHidden: boolean;
    editorSection: FocusedEditorSection;
    sourceHint?: string;
    customDef?: CustomModuleDef;
  }) => void;
  onDeleteCustomModule: (modId: string) => Promise<void>;
  onOpenGlobalEditor: (initialTab?: string) => void;
  onExitArrange: () => void;
}

export interface MountedBoard {
  gridEl: HTMLElement;
  mountCard: (cardId: string, cardEl: HTMLElement) => void;
  finalize: () => void;
}

const COLLAPSE_STORAGE_KEY = "tos_collapsed_cards_v1";

function loadCollapsedMap(): Record<string, boolean> {
  try {
    return JSON.parse(window.localStorage.getItem(COLLAPSE_STORAGE_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function saveCollapsedMap(map: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* 忽略無痕或儲存限制 */
  }
}

/**
 * 統一 6 欄「所見即所得編輯工作室」宿主（Studio Mode）
 * - 看盤模式：極簡無雜訊，每張卡同等級標題皆可點擊收合／展開，右上角懸停提供低調 `⚙️` 開啟統一單卡編輯器
 * - 編排模式：頂部浮現工作室控制列（新增模組 / 雙皮膚・四主色全色系同步・密度・快搜即時預覽 / 全域設定中心），
 *            每張卡單一 `✏️ 編輯` 入口同源整合「標題・寬度・顯隱 ＋ 該卡 100% 真實內容」。
 */
export function createBoardHost(parent: HTMLElement, deps: BoardHostDeps): MountedBoard {
  const layout = resolveTabLayout(deps.tabId, deps.cardLayouts, deps.customModules);
  const metaMap = new Map(layout.map((x) => [x.id, x]));
  const hiddenItems = layout.filter((x) => x.hidden);
  const collapsedMap = loadCollapsedMap();

  if (deps.arrangeMode) {
    const studio = parent.createDiv({ cls: "tos-studio-bar" });

    // 第一列：編排動作主列
    const row1 = studio.createDiv({ cls: "tos-studio-row" });
    row1.createSpan({
      cls: "tos-arrange-msg",
      text: "🎛️ 編排工作室｜拖曳卡片排序、點標題原地改名、點 ✏️ 同源編輯單卡標題與內容",
    });
    const actBtns = row1.createDiv({ cls: "tos-row tos-studio-acts" });

    const addBtn = actBtns.createEl("button", { cls: "tos-btn-lesson", text: "＋ 新增模組" });
    addBtn.onclick = () => deps.onOpenModulePicker(deps.tabId);

    const globalBtn = actBtns.createEl("button", { cls: "tos-ext-btn", text: "🔧 全域設定中心" });
    globalBtn.onclick = () => deps.onOpenGlobalEditor(deps.tabId);

    const resetBtn = actBtns.createEl("button", { cls: "tos-ext-btn", text: "↺ 重設本頁" });
    resetBtn.onclick = () => {
      for (const k of Object.keys(collapsedMap)) {
        if (k.startsWith(`${deps.tabId}:`)) delete collapsedMap[k];
      }
      saveCollapsedMap(collapsedMap);
      deps.onResetTabLayout(deps.tabId);
    };

    const doneBtn = actBtns.createEl("button", { cls: "tos-ext-btn is-active-tool", text: "✅ 完成編排" });
    doneBtn.onclick = () => deps.onExitArrange();

    // 第二列：雙皮膚 ＋ 四主色全色系即時預覽條
    const row2 = studio.createDiv({ cls: "tos-studio-row tos-studio-theme-row" });

    const skinGrp = row2.createDiv({ cls: "tos-studio-grp" });
    skinGrp.createSpan({ cls: "tos-studio-lbl", text: "皮膚" });
    for (const sk of [
      { id: "classic" as ThemeStyle, label: "⚔️ 經典戰術" },
      { id: "m3" as ThemeStyle, label: "🌌 柔和星空" },
    ]) {
      const b = skinGrp.createEl("button", {
        cls: `tos-studio-pill${deps.theme.style === sk.id ? " is-on" : ""}`,
        text: sk.label,
      });
      b.onclick = () => deps.onUpdateTheme({ style: sk.id });
    }

    const accGrp = row2.createDiv({ cls: "tos-studio-grp" });
    accGrp.createSpan({ cls: "tos-studio-lbl", text: "主色系" });
    for (const ac of [
      { id: "emerald" as AccentTone, hex: "#10b981", title: "翠綠星系（背景／邊框／眉線／進度條同步）" },
      { id: "cyan" as AccentTone, hex: "#38bdf8", title: "冰藍星系（參考圖同款冷藍全色系）" },
      { id: "amber" as AccentTone, hex: "#f59e0b", title: "琥珀星系（曜金全色系）" },
      { id: "violet" as AccentTone, hex: "#8b5cf6", title: "星雲紫系（紫羅蘭全色系）" },
    ]) {
      const dot = accGrp.createEl("button", {
        cls: `tos-swatch-dot${deps.theme.accent === ac.id ? " is-on" : ""}`,
        title: ac.title,
      });
      dot.style.background = ac.hex;
      dot.onclick = () => deps.onUpdateTheme({ accent: ac.id });
    }

    const denGrp = row2.createDiv({ cls: "tos-studio-grp" });
    denGrp.createSpan({ cls: "tos-studio-lbl", text: "密度" });
    for (const dn of [
      { id: "compact" as DensityMode, label: "緊湊" },
      { id: "comfortable" as DensityMode, label: "標準" },
      { id: "spacious" as DensityMode, label: "寬敞" },
    ]) {
      const b = denGrp.createEl("button", {
        cls: `tos-studio-pill${deps.theme.density === dn.id ? " is-on" : ""}`,
        text: dn.label,
      });
      b.onclick = () => deps.onUpdateTheme({ density: dn.id });
    }

    const cmdBtn = row2.createEl("button", {
      cls: `tos-studio-pill${deps.theme.showCommandBar !== false ? " is-on" : ""}`,
      text: deps.theme.showCommandBar !== false ? "⚡ 快搜列：開" : "⚡ 快搜列：關",
    });
    cmdBtn.onclick = () => deps.onUpdateTheme({ showCommandBar: deps.theme.showCommandBar === false });

    // 第三列（僅當本頁有隱藏卡片時顯示）
    if (hiddenItems.length) {
      const row3 = studio.createDiv({ cls: "tos-studio-row tos-studio-hidden-row" });
      row3.createSpan({ cls: "tos-studio-lbl", text: "已隱藏卡片：" });
      for (const h of hiddenItems) {
        const showBtn = row3.createEl("button", { cls: "tos-studio-pill", text: `＋ 恢復「${h.label}」` });
        showBtn.onclick = () => deps.onUpdateCard(deps.tabId, h.id, { hidden: false });
      }
    }
  }

  const gridEl = parent.createDiv({ cls: `tos-board-grid${deps.arrangeMode ? " is-arranging" : ""}` });
  const mounted = new Map<string, HTMLElement>();
  let dragFromId = "";

  const mountCard = (cardId: string, cardEl: HTMLElement) => {
    const meta = metaMap.get(cardId);
    if (!meta) {
      gridEl.appendChild(cardEl);
      return;
    }
    if (meta.hidden) {
      cardEl.remove();
      return;
    }

    const slot = document.createElement("div");
    slot.className = `tos-board-slot tos-span-${SPAN_TO_COLS[meta.span] || 6}`;
    slot.dataset.cardId = cardId;
    slot.appendChild(cardEl);

    // 統一替所有具同等級主標題的卡片掛上「點擊標題列收合／展開」功能（記憶狀態、不干擾標題內按鈕）
    const firstChild = cardEl.firstElementChild as HTMLElement | null;
    const isCardHeader =
      firstChild &&
      (firstChild.classList.contains("tos-card-title") ||
        firstChild.classList.contains("tos-panel-hdr") ||
        firstChild.classList.contains("tos-card-hdr") ||
        firstChild.classList.contains("tos-cal-head") ||
        firstChild.classList.contains("tos-intel-ctrl-head") ||
        (firstChild.classList.contains("tos-ledger-bar") && Boolean(firstChild.querySelector(".tos-sub-title"))));

    if (isCardHeader && firstChild) {
      const colKey = `${deps.tabId}:${cardId}`;
      firstChild.classList.add("tos-collapsible-hdr");
      const titleNode =
        (firstChild.classList.contains("tos-card-title") || firstChild.classList.contains("tos-panel-hdr")
          ? firstChild
          : (firstChild.querySelector(".tos-card-title, .tos-panel-hdr, .tos-sub-title") as HTMLElement | null)) ||
        firstChild;

      // 在標題文字正左側插入精巧收合箭頭（包入 inline-flex 容器避免 justify-content: space-between 拉開箭頭與文字）
      const caret = document.createElement("span");
      caret.className = "tos-collapse-caret";
      caret.setAttribute("aria-hidden", "true");
      const firstNode = titleNode.firstChild;
      if (firstNode && firstNode.nodeType === 3) {
        const lead = document.createElement("span");
        lead.className = "tos-title-lead";
        lead.appendChild(caret);
        lead.appendChild(firstNode);
        titleNode.insertBefore(lead, titleNode.firstChild);
      } else if (
        firstNode &&
        firstNode.nodeType === 1 &&
        (firstNode as HTMLElement).tagName === "SPAN" &&
        !(firstNode as HTMLElement).classList.contains("tos-badge")
      ) {
        (firstNode as HTMLElement).classList.add("tos-title-lead");
        firstNode.insertBefore(caret, firstNode.firstChild);
      } else {
        titleNode.insertBefore(caret, titleNode.firstChild);
      }

      const applyCollapse = (collapsed: boolean) => {
        cardEl.classList.toggle("is-collapsed", collapsed);
        slot.classList.toggle("is-slot-collapsed", collapsed);
        caret.textContent = collapsed ? "▸" : "▾";
        firstChild.title = collapsed ? "點擊展開此卡片" : "點擊收合此卡片";
      };

      applyCollapse(Boolean(collapsedMap[colKey]));

      firstChild.addEventListener("click", (ev: MouseEvent) => {
        const target = ev.target as HTMLElement | null;
        if (target && target.closest("button, a, input, select, label")) return;
        ev.stopPropagation();
        const next = !cardEl.classList.contains("is-collapsed");
        collapsedMap[colKey] = next;
        saveCollapsedMap(collapsedMap);
        applyCollapse(next);
      });
    }

    // 統一單卡編輯器入口（原位標題/寬度/顯隱 ＋ 該卡 100% 真實對應內容，二合一不割裂）
    const openUnifiedEditor = (ev: MouseEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      deps.onOpenCardEditor({
        tabId: deps.tabId,
        cardId: meta.id,
        cardLabel: meta.label,
        titleKey: meta.titleKey,
        currentSpan: meta.span,
        currentHidden: meta.hidden,
        editorSection: meta.editorSection,
        sourceHint: meta.sourceHint,
        customDef: meta.customDef,
      });
    };

    if (deps.arrangeMode) {
      slot.draggable = true;
      slot.addEventListener("dragstart", (ev) => {
        dragFromId = cardId;
        slot.classList.add("is-dragging");
        ev.dataTransfer?.setData("text/plain", cardId);
      });
      slot.addEventListener("dragend", () => {
        dragFromId = "";
        slot.classList.remove("is-dragging");
        gridEl.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
      });
      slot.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        if (dragFromId && dragFromId !== cardId) slot.classList.add("is-drag-over");
      });
      slot.addEventListener("dragleave", () => slot.classList.remove("is-drag-over"));
      slot.addEventListener("drop", (ev) => {
        ev.preventDefault();
        slot.classList.remove("is-drag-over");
        const from = dragFromId || ev.dataTransfer?.getData("text/plain") || "";
        if (from && from !== cardId) {
          deps.onReorder(deps.tabId, from, cardId);
        }
      });

      const handle = slot.createDiv({ cls: "tos-slot-toolbar" });
      handle.createSpan({ cls: "tos-drag-grip", text: `⋮⋮ ${meta.label}` });
      const ctrls = handle.createDiv({ cls: "tos-row" });

      const editBtn = ctrls.createEl("button", {
        cls: "tos-slot-btn is-edit",
        text: "✏️ 編輯",
        title: "統一編輯此卡標題、寬度與專屬內容",
      });
      editBtn.onclick = openUnifiedEditor;

      const spans: CardWidthSpan[] = ["1/3", "1/2", "2/3", "full"];
      const cycleBtn = ctrls.createEl("button", {
        cls: "tos-slot-btn",
        text: `${meta.span === "full" ? "全寬" : meta.span}`,
        title: "點擊快速切換寬度檔位",
      });
      cycleBtn.onclick = (ev) => {
        ev.stopPropagation();
        const next = spans[(spans.indexOf(meta.span) + 1) % spans.length];
        deps.onUpdateCard(deps.tabId, meta.id, { span: next });
      };

      if (meta.isCustom) {
        const delBtn = ctrls.createEl("button", { cls: "tos-slot-btn is-del", text: "✕", title: "移除此自訂模組" });
        delBtn.onclick = (ev) => {
          ev.stopPropagation();
          deps.onDeleteCustomModule(meta.id);
        };
      } else {
        const hideBtn = ctrls.createEl("button", { cls: "tos-slot-btn", text: "🙈", title: "暫時隱藏" });
        hideBtn.onclick = (ev) => {
          ev.stopPropagation();
          deps.onUpdateCard(deps.tabId, meta.id, { hidden: true });
        };
      }

      slot.insertBefore(handle, cardEl);
    } else {
      const gear = slot.createEl("button", {
        cls: "tos-card-gear-btn",
        text: "⚙️",
        title: `編輯「${meta.label}」標題、版面與內容`,
      });
      gear.onclick = openUnifiedEditor;
    }

    mounted.set(cardId, slot);
  };

  const finalize = () => {
    for (const item of layout) {
      const slot = mounted.get(item.id);
      if (slot) gridEl.appendChild(slot);
    }
  };

  return { gridEl, mountCard, finalize };
}

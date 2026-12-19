import { Modal, Notice } from "obsidian";
import {
  DiagramZoomModal,
  STRATEGY_DIAGRAMS,
  VideoJumpModal,
  buildTrackDiagramSeries,
  highlightPlainTextNodes,
  resolveAutoImagePath,
  resolveAutoSvgContent,
  resolveDiagramNotes,
  resolveDiagramSpec,
  resolveDiagramVideoJumps,
  sanitizeCaptionForCustomImage,
  type DiagramSpec,
} from "./strategy-diagrams";
import {
  STEPPER_PLAYBOOKS,
  type StepperDiagramRef,
  type StepperPlaybook,
  type StepperStage,
} from "./strategy-stepper-data";

export interface StepperModalOptions {
  onOpenNote?: (notePath: string) => void;
}

interface StepperState {
  playbookId: string;
  activeStage: number;
}

interface StageOverride {
  pill?: string;
  headline?: string;
  watch?: string[];
  action?: string[];
  veto?: string[];
  diagrams?: StepperDiagramRef[];
}

const STORAGE_KEY = "tos-stepper-alltracks-v1";
const EDITS_STORAGE_KEY = "tos-stepper-edits-v1";

// 否決結論詞自動標紅（對齊策略聖經「→ 已碰昨高低直接放棄」寫法）
const VETO_RE = /(直接放棄|放棄該單|直接跳過|100% 跳過|無條件跳過|永久淘汰|已淘汰|嚴禁|絕不|不得使用|不得進場)/g;

function appendVetoText(parent: HTMLElement, text: string): void {
  let last = 0;
  let m: RegExpExecArray | null;
  VETO_RE.lastIndex = 0;
  while ((m = VETO_RE.exec(text)) !== null) {
    if (m.index > last) parent.appendText(text.slice(last, m.index));
    parent.createSpan({ cls: "tos-stepper-red", text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parent.appendText(text.slice(last));
}

function loadSavedState(): StepperState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const validPb = STEPPER_PLAYBOOKS.find((x) => x.id === p?.playbookId);
      if (validPb) {
        const activeStage = Number.isFinite(p?.activeStage)
          ? Math.max(0, Math.min(validPb.stages.length - 1, Math.trunc(p.activeStage)))
          : 0;
        return { playbookId: validPb.id, activeStage };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { playbookId: STEPPER_PLAYBOOKS[0].id, activeStage: 0 };
}

function saveState(st: StepperState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    // ignore storage errors
  }
}

function loadOverrides(): Record<string, StageOverride> {
  try {
    const raw = localStorage.getItem(EDITS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {
    // ignore
  }
  return {};
}

function saveOverrides(map: Record<string, StageOverride>): void {
  try {
    localStorage.setItem(EDITS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function getSortedCatalogDiagrams(): Array<{ key: string; spec: DiagramSpec }> {
  return Object.entries(STRATEGY_DIAGRAMS)
    .map(([key, spec]) => ({ key, spec }))
    .sort((a, b) => String(a.spec.imgCode || a.key).localeCompare(String(b.spec.imgCode || b.key)));
}

export class StrategyReplayModal extends Modal {
  private state: StepperState;
  private options: StepperModalOptions;
  private activeDiagramIdx = 0;
  private editMode = false;
  private overrides: Record<string, StageOverride>;

  constructor(app: any, options: StepperModalOptions = {}) {
    super(app);
    this.options = options;
    this.state = loadSavedState();
    this.overrides = loadOverrides();
  }

  private getPlaybook(): StepperPlaybook {
    return STEPPER_PLAYBOOKS.find((p) => p.id === this.state.playbookId) || STEPPER_PLAYBOOKS[0];
  }

  private getRawStage(): StepperStage {
    const pb = this.getPlaybook();
    const idx = Math.max(0, Math.min(pb.stages.length - 1, this.state.activeStage));
    return pb.stages[idx];
  }

  private overrideKey(pbId: string, stageId: string): string {
    return `${pbId}::${stageId}`;
  }

  private getTabLabel(pb: StepperPlaybook): string {
    const ov = this.overrides[`pbTab::${pb.id}`] as any;
    return typeof ov?.headline === "string" && ov.headline.trim() ? ov.headline : pb.tabLabel;
  }

  private setTabLabel(pbId: string, val: string): void {
    const key = `pbTab::${pbId}`;
    this.overrides[key] = { headline: val };
    saveOverrides(this.overrides);
  }

  private getEffectiveStage(rawStage?: StepperStage, pbId?: string): StepperStage {
    const pb = pbId || this.getPlaybook().id;
    const base = rawStage || this.getRawStage();
    const ov = this.overrides[this.overrideKey(pb, base.id)];
    if (!ov) return base;
    return {
      ...base,
      pill: typeof ov.pill === "string" && ov.pill.trim() ? ov.pill : base.pill,
      headline: typeof ov.headline === "string" && ov.headline.trim() ? ov.headline : base.headline,
      watch: Array.isArray(ov.watch) ? ov.watch : base.watch,
      action: Array.isArray(ov.action) ? ov.action : base.action,
      veto: Array.isArray(ov.veto) ? ov.veto : base.veto,
      diagrams: Array.isArray(ov.diagrams) ? ov.diagrams : base.diagrams,
    };
  }

  private updateStageOverride<K extends keyof StageOverride>(field: K, val: StageOverride[K]): void {
    const pb = this.getPlaybook();
    const base = this.getRawStage();
    const key = this.overrideKey(pb.id, base.id);
    const cur = { ...(this.overrides[key] || {}) };
    cur[field] = val;
    this.overrides[key] = cur;
    saveOverrides(this.overrides);
  }

  private resetCurrentStageOverride(): void {
    const pb = this.getPlaybook();
    const base = this.getRawStage();
    const key = this.overrideKey(pb.id, base.id);
    let changed = false;
    if (this.overrides[key]) {
      delete this.overrides[key];
      changed = true;
    }
    const tabKey = `pbTab::${pb.id}`;
    if (this.overrides[tabKey]) {
      delete this.overrides[tabKey];
      changed = true;
    }
    if (changed) {
      saveOverrides(this.overrides);
      this.activeDiagramIdx = 0;
      new Notice("已還原此步驟與招式預設內容");
      this.render();
    }
  }

  private exportOverrides(): void {
    const json = JSON.stringify(this.overrides, null, 2);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(json).then(
        () => new Notice("已複製目前自訂設定 JSON 到剪貼簿"),
        () => new Notice("複製失敗，請檢查瀏覽器權限")
      );
    } else {
      new Notice("剪貼簿不可用");
    }
  }

  onOpen(): void {
    this.modalEl.addClass("tos-replay-modal", "tos-stepper-modal");
    this.scope.register([], "ArrowLeft", () => {
      if (this.editMode) return true;
      this.switchStage(this.state.activeStage - 1);
      return false;
    });
    this.scope.register([], "ArrowRight", () => {
      if (this.editMode) return true;
      this.switchStage(this.state.activeStage + 1);
      return false;
    });
    this.render();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private switchPlaybook(id: string): void {
    const target = STEPPER_PLAYBOOKS.find((p) => p.id === id);
    if (!target) return;
    this.state.playbookId = target.id;
    this.state.activeStage = Math.max(0, Math.min(target.stages.length - 1, this.state.activeStage));
    this.activeDiagramIdx = 0;
    saveState(this.state);
    this.render();
  }

  private switchStage(idx: number): void {
    const pb = this.getPlaybook();
    const clamped = Math.max(0, Math.min(pb.stages.length - 1, idx));
    this.state.activeStage = clamped;
    this.activeDiagramIdx = 0;
    saveState(this.state);
    this.render();
  }

  private renderDiagramEditor(container: HTMLElement, stage: StepperStage): void {
    const editor = container.createDiv({ cls: "tos-stepper-vis-edit" });
    editor.createDiv({ cls: "tos-stepper-vis-edit-title", text: "🖼️ 圖解對應與順序編輯（排第 1 張為主圖）" });

    const list = editor.createDiv({ cls: "tos-stepper-vis-edit-list" });
    const refs = stage.diagrams.map((d) => ({ ...d }));

    if (refs.length === 0) {
      list.createDiv({ cls: "tos-diag-placeholder", text: "尚未設定任何圖解，請從下方加入" });
    }

    refs.forEach((r, idx) => {
      const row = list.createDiv({ cls: "tos-stepper-vis-edit-row" });
      const spec = resolveDiagramSpec({ diagramKey: r.id });
      row.createSpan({ cls: "tos-diag-code-pill", text: spec?.imgCode || r.id });

      const lblInp = row.createEl("input", {
        cls: "tos-stepper-edit-input is-compact",
        type: "text",
      });
      lblInp.value = r.label;
      lblInp.placeholder = "按鈕顯示標籤";
      lblInp.oninput = () => {
        refs[idx].label = lblInp.value;
        this.updateStageOverride("diagrams", refs);
      };

      const upBtn = row.createEl("button", { cls: "tos-stepper-edit-btn", text: "↑", title: "上移" });
      upBtn.disabled = idx === 0;
      upBtn.onclick = () => {
        const next = [...refs];
        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
        this.updateStageOverride("diagrams", next);
        this.activeDiagramIdx = idx - 1;
        this.render();
      };

      const dnBtn = row.createEl("button", { cls: "tos-stepper-edit-btn", text: "↓", title: "下移" });
      dnBtn.disabled = idx === refs.length - 1;
      dnBtn.onclick = () => {
        const next = [...refs];
        [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
        this.updateStageOverride("diagrams", next);
        this.activeDiagramIdx = idx + 1;
        this.render();
      };

      const delBtn = row.createEl("button", { cls: "tos-stepper-edit-btn is-danger", text: "✕", title: "移除此圖" });
      delBtn.onclick = () => {
        const next = refs.filter((_, j) => j !== idx);
        this.updateStageOverride("diagrams", next);
        this.activeDiagramIdx = Math.max(0, Math.min(this.activeDiagramIdx, next.length - 1));
        this.render();
      };
    });

    const addRow = editor.createDiv({ cls: "tos-stepper-vis-add-row" });
    const sel = addRow.createEl("select", { cls: "tos-stepper-edit-select" });
    const catalog = getSortedCatalogDiagrams();
    for (const item of catalog) {
      const opt = sel.createEl("option", {
        value: item.key,
        text: `${item.spec.imgCode}｜${item.spec.title}`,
      });
      if (item.spec.imgCode === "REV-01") opt.selected = false;
    }

    const addBtn = addRow.createEl("button", { cls: "tos-stepper-edit-btn is-active", text: "＋ 加入此圖" });
    addBtn.onclick = () => {
      const chosenKey = sel.value;
      const spec = resolveDiagramSpec({ diagramKey: chosenKey });
      if (!spec) return;
      const next = [...refs, { id: chosenKey, label: `${spec.imgCode} ${spec.title.split("｜")[0]}` }];
      this.updateStageOverride("diagrams", next);
      this.activeDiagramIdx = next.length - 1;
      this.render();
    };
  }

  private renderDiagramBox(container: HTMLElement, stage: StepperStage): void {
    const refs = stage.diagrams;
    if (this.editMode) {
      this.renderDiagramEditor(container, stage);
    }

    if (refs.length === 0) {
      const body = container.createDiv({ cls: "tos-stepper-vis-body" });
      body.createDiv({ cls: "tos-diag-placeholder", text: "無圖解（請於上方加入圖解）" });
      return;
    }

    const safeIdx = Math.max(0, Math.min(refs.length - 1, this.activeDiagramIdx));
    const currentRef = refs[safeIdx];
    const item = { diagramKey: currentRef.id };
    const spec: DiagramSpec | null = resolveDiagramSpec(item);

    const head = container.createDiv({ cls: "tos-stepper-vis-head" });

    // 第一行：小標靠左對齊，圖號切換鈕 (LIQ-13 / LIQ-14 / LIQ-15 等) 靠右對齊
    const row1 = head.createDiv({ cls: "tos-stepper-vis-row1" });
    row1.createSpan({ cls: "tos-stepper-vis-title", text: spec?.title || currentRef.label });

    const codesGrp = row1.createDiv({ cls: "tos-stepper-vis-codes" });
    if (refs.length > 1) {
      refs.forEach((r, i) => {
        const code = resolveDiagramSpec({ diagramKey: r.id })?.imgCode || r.label;
        const sw = codesGrp.createEl("button", {
          cls: `tos-stepper-chip is-code ${i === safeIdx ? "is-active" : ""}`,
          text: code,
          title: r.label,
        });
        sw.onclick = () => {
          this.activeDiagramIdx = i;
          this.render();
        };
      });
    } else if (spec?.imgCode) {
      codesGrp.createSpan({ cls: "tos-diag-code-pill", text: spec.imgCode });
    }

    // 第二行：影片與筆記按鈕靠右對齊
    if (spec) {
      const jumps = resolveDiagramVideoJumps(spec.source);
      const notes = this.options.onOpenNote ? resolveDiagramNotes(spec.source) : [];
      if (jumps.length > 0 || notes.length > 0) {
        const row2 = head.createDiv({ cls: "tos-stepper-vis-row2" });
        if (jumps.length > 0) {
          const first = jumps[0];
          const playBtn = row2.createEl("button", {
            cls: "tos-diag-action-btn is-primary",
            text: jumps.length > 1 ? `▶ ${first.timeLabel} (+${jumps.length - 1})` : `▶ ${first.timeLabel}`,
            title: `直跳原課影片定位：\n${jumps.map((j) => `• ${j.courseLabel} ${j.timeLabel}：${j.topic}`).join("\n")}`,
          });
          playBtn.onclick = (ev) => {
            ev.stopPropagation();
            new VideoJumpModal(this.app, spec.title, jumps, 0, this.options.onOpenNote).open();
          };
        }
        notes.forEach((n) => {
          const noteBtn = row2.createEl("button", {
            cls: "tos-diag-action-btn",
            text: notes.length > 1 ? `📄 ${n.courseLabel} ↗` : "📄 筆記 ↗",
            title: n.notePath,
          });
          noteBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.close();
            this.options.onOpenNote?.(n.notePath);
          };
        });
      }
    }

    const body = container.createDiv({ cls: "tos-stepper-vis-body" });
    if (!spec) {
      body.createDiv({ cls: "tos-diag-placeholder", text: `找不到圖解索引：${currentRef.id}` });
      return;
    }

    const resolvedImgSrc = resolveAutoImagePath(this.app, item, spec);
    const resolvedSvg = !resolvedImgSrc ? resolveAutoSvgContent(this.app, item, spec) : "";
    const activeSpec: DiagramSpec = resolvedSvg ? { ...spec, svg: resolvedSvg } : spec;
    const displayCaption = activeSpec.caption
      ? resolvedImgSrc
        ? sanitizeCaptionForCustomImage(activeSpec.caption)
        : activeSpec.caption
      : "";

    if (resolvedImgSrc) {
      const img = body.createEl("img", { cls: "tos-stepper-img" });
      img.src = resolvedImgSrc;
      img.alt = activeSpec.title;
      body.title = "點擊放大檢視圖解";
    } else if (activeSpec.svg) {
      body.innerHTML = activeSpec.svg;
      body.title = "點擊放大檢視結構圖解";
    } else {
      body.createDiv({ cls: "tos-diag-placeholder", text: `缺少 SVG 圖解 (${activeSpec.imgCode || currentRef.id})` });
    }

    if (resolvedImgSrc || activeSpec.svg) {
      body.onclick = (ev) => {
        ev.stopPropagation();
        const series = buildTrackDiagramSeries(activeSpec, currentRef.id);
        const initIdx = Math.max(
          0,
          series.findIndex((s) => s.spec.imgCode === activeSpec.imgCode || s.diagramKey === currentRef.id)
        );
        new DiagramZoomModal(
          this.app,
          activeSpec.title,
          activeSpec,
          resolvedImgSrc,
          (path: string) => {
            this.close();
            this.options.onOpenNote?.(path);
          },
          displayCaption,
          series,
          initIdx
        ).open();
      };
    }
  }

  private renderCheckGroup(
    parent: HTMLElement,
    cls: string,
    tag: string,
    field: "watch" | "action" | "veto",
    items: string[]
  ): void {
    const box = parent.createDiv({ cls: `tos-stepper-card ${cls}` });
    box.createSpan({ cls: "tos-stepper-tag", text: tag });
    if (this.editMode) {
      const ta = box.createEl("textarea", { cls: "tos-stepper-edit-area" });
      ta.rows = Math.max(2, items.length + 1);
      ta.value = items.join("\n");
      ta.placeholder = "每行一條項目...";
      ta.oninput = () => {
        const lines = ta.value
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        this.updateStageOverride(field, lines);
      };
      return;
    }

    const ul = box.createDiv({ cls: "tos-stepper-list" });
    for (const line of items) {
      const row = ul.createDiv({ cls: "tos-stepper-li" });
      row.createSpan({ cls: "tos-stepper-dot", text: "·" });
      const txt = row.createSpan({ cls: "tos-stepper-txt" });
      appendVetoText(txt, line);
      highlightPlainTextNodes(txt);
    }
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();

    const pb = this.getPlaybook();
    const stage = this.getEffectiveStage();
    const hasOverride =
      Boolean(this.overrides[this.overrideKey(pb.id, stage.id)]) ||
      Boolean(this.overrides[`pbTab::${pb.id}`]);

    const shell = contentEl.createDiv({ cls: "tos-stepper-shell" });

    // 第 1 行：簡潔招式分頁 + 右側完整編輯工具列
    const topBar = shell.createDiv({ cls: "tos-stepper-top" });
    const tabs = topBar.createDiv({ cls: "tos-stepper-tabs" });
    for (const item of STEPPER_PLAYBOOKS) {
      const btn = tabs.createEl("button", {
        cls: `tos-stepper-tab ${item.id === pb.id ? "is-active" : ""}`,
        text: this.getTabLabel(item),
      });
      btn.onclick = () => this.switchPlaybook(item.id);
    }

    const editGrp = topBar.createDiv({ cls: "tos-stepper-edit-grp" });
    if (this.editMode) {
      const expBtn = editGrp.createEl("button", {
        cls: "tos-stepper-edit-btn",
        text: "📋 匯出",
        title: "複製所有自訂設定 JSON 到剪貼簿",
      });
      expBtn.onclick = () => this.exportOverrides();
      if (hasOverride) {
        const resetBtn = editGrp.createEl("button", {
          cls: "tos-stepper-edit-btn",
          text: "↺ 還原",
          title: "還原此步驟與招式名稱為預設值",
        });
        resetBtn.onclick = () => this.resetCurrentStageOverride();
      }
    }
    const editBtn = editGrp.createEl("button", {
      cls: `tos-stepper-edit-btn ${this.editMode ? "is-active" : ""}`,
      text: this.editMode ? "✓ 完成" : "✏️ 編輯",
      title: this.editMode ? "結束編輯並套用" : "進入全完整編輯模式（可修改招式名、步驟名、文字與圖解順序）",
    });
    editBtn.onclick = () => {
      this.editMode = !this.editMode;
      this.render();
    };

    // 第 2 行：簡潔步驟軌跡條
    const navBar = shell.createDiv({ cls: "tos-stepper-nav" });
    const steps = navBar.createDiv({ cls: "tos-stepper-steps" });
    pb.stages.forEach((st, idx) => {
      const eff = this.getEffectiveStage(st, pb.id);
      const stepBtn = steps.createEl("button", {
        cls: `tos-stepper-step ${idx === this.state.activeStage ? "is-active" : ""}`,
      });
      stepBtn.createSpan({ cls: "tos-stepper-step-num", text: String(idx + 1) });
      stepBtn.createSpan({ text: eff.pill });
      stepBtn.onclick = () => this.switchStage(idx);
    });

    // 第 3 行：標題與名稱編輯（編輯模式）或重點標題（檢視模式）
    if (this.editMode) {
      const metaEdit = shell.createDiv({ cls: "tos-stepper-edit-meta" });
      const pbInp = metaEdit.createEl("input", { cls: "tos-stepper-edit-input", type: "text" });
      pbInp.value = this.getTabLabel(pb);
      pbInp.placeholder = "招式分頁名稱";
      pbInp.oninput = () => this.setTabLabel(pb.id, pbInp.value);

      const pillInp = metaEdit.createEl("input", { cls: "tos-stepper-edit-input", type: "text" });
      pillInp.value = stage.pill;
      pillInp.placeholder = "步驟名稱";
      pillInp.oninput = () => this.updateStageOverride("pill", pillInp.value);

      const headInp = metaEdit.createEl("input", { cls: "tos-stepper-edit-input is-wide", type: "text" });
      headInp.value = stage.headline;
      headInp.placeholder = "本步重點標題";
      headInp.oninput = () => this.updateStageOverride("headline", headInp.value);
    } else {
      const headline = shell.createDiv({ cls: "tos-stepper-headline" });
      headline.appendText(stage.headline);
      highlightPlainTextNodes(headline);
      headline.title = stage.summary;
    }

    // 主內容：左欄清單 + 右欄圖解（含圖解編輯器）
    const main = shell.createDiv({ cls: "tos-stepper-main" });
    const leftCol = main.createDiv({ cls: "tos-stepper-left" });
    this.renderCheckGroup(leftCol, "is-watch", "看圖", "watch", stage.watch);
    this.renderCheckGroup(leftCol, "is-action", "執行", "action", stage.action);
    this.renderCheckGroup(leftCol, "is-veto", "否決", "veto", stage.veto);

    const rightCol = main.createDiv({ cls: "tos-stepper-right" });
    this.renderDiagramBox(rightCol, stage);
  }
}

export const StrategyStepperModal = StrategyReplayModal;

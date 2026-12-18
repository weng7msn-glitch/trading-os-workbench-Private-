import { Modal } from "obsidian";
import {
  DiagramZoomModal,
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

const STORAGE_KEY = "tos-stepper-alltracks-v1";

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

export class StrategyReplayModal extends Modal {
  private state: StepperState;
  private options: StepperModalOptions;
  private activeDiagramIdx = 0;

  constructor(app: any, options: StepperModalOptions = {}) {
    super(app);
    this.options = options;
    this.state = loadSavedState();
  }

  private getPlaybook(): StepperPlaybook {
    return STEPPER_PLAYBOOKS.find((p) => p.id === this.state.playbookId) || STEPPER_PLAYBOOKS[0];
  }

  private getStage(): StepperStage {
    const pb = this.getPlaybook();
    const idx = Math.max(0, Math.min(pb.stages.length - 1, this.state.activeStage));
    return pb.stages[idx];
  }

  onOpen(): void {
    this.modalEl.addClass("tos-replay-modal", "tos-stepper-modal");
    this.scope.register([], "ArrowLeft", () => {
      this.switchStage(this.state.activeStage - 1);
      return false;
    });
    this.scope.register([], "ArrowRight", () => {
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

  private renderDiagramBox(container: HTMLElement, stage: StepperStage): void {
    const refs = stage.diagrams;
    const safeIdx = Math.max(0, Math.min(refs.length - 1, this.activeDiagramIdx));
    const currentRef = refs[safeIdx];
    const item = { diagramKey: currentRef.id };
    const spec: DiagramSpec | null = resolveDiagramSpec(item);

    const head = container.createDiv({ cls: "tos-stepper-vis-head" });
    const leftMeta = head.createDiv({ cls: "tos-stepper-vis-meta" });
    if (refs.length > 1) {
      refs.forEach((r, i) => {
        const code = resolveDiagramSpec({ diagramKey: r.id })?.imgCode || r.label;
        const sw = leftMeta.createEl("button", {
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
      leftMeta.createSpan({ cls: "tos-diag-code-pill", text: spec.imgCode });
    }
    leftMeta.createSpan({ cls: "tos-stepper-vis-title", text: spec?.title || currentRef.label });

    const rightActs = head.createDiv({ cls: "tos-stepper-vis-acts" });
    if (spec) {
      const jumps = resolveDiagramVideoJumps(spec.source);
      if (jumps.length > 0) {
        const first = jumps[0];
        const playBtn = rightActs.createEl("button", {
          cls: "tos-diag-action-btn is-primary",
          text: jumps.length > 1 ? `▶ ${first.timeLabel} (+${jumps.length - 1})` : `▶ ${first.timeLabel}`,
          title: `直跳原課影片定位：\n${jumps.map((j) => `• ${j.courseLabel} ${j.timeLabel}：${j.topic}`).join("\n")}`,
        });
        playBtn.onclick = (ev) => {
          ev.stopPropagation();
          new VideoJumpModal(this.app, spec.title, jumps, 0, this.options.onOpenNote).open();
        };
      }
      const notes = resolveDiagramNotes(spec.source);
      if (notes.length > 0 && this.options.onOpenNote) {
        notes.forEach((n) => {
          const noteBtn = rightActs.createEl("button", {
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
    items: string[]
  ): void {
    const box = parent.createDiv({ cls: `tos-stepper-card ${cls}` });
    box.createSpan({ cls: "tos-stepper-tag", text: tag });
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
    const stage = this.getStage();

    const shell = contentEl.createDiv({ cls: "tos-stepper-shell" });

    // 第 1 行：招式
    const topBar = shell.createDiv({ cls: "tos-stepper-top" });
    const pbGroup = topBar.createDiv({ cls: "tos-stepper-pb-grp" });
    for (const item of STEPPER_PLAYBOOKS) {
      const btn = pbGroup.createEl("button", {
        cls: `tos-stepper-chip ${item.id === pb.id ? "is-active" : ""}`,
        text: item.tabLabel,
      });
      btn.onclick = () => this.switchPlaybook(item.id);
    }

    // 第 2 行：步驟（鍵盤 ← → 可切換）
    const navBar = shell.createDiv({ cls: "tos-stepper-nav" });
    const stepPills = navBar.createDiv({ cls: "tos-stepper-pills" });
    pb.stages.forEach((st, idx) => {
      const pill = stepPills.createEl("button", {
        cls: `tos-stepper-pill ${idx === this.state.activeStage ? "is-active" : ""}`,
        text: st.pill,
      });
      pill.onclick = () => this.switchStage(idx);
    });

    // 第 3 行：本步重點（摘要收進滑過提示）
    const headline = shell.createDiv({ cls: "tos-stepper-headline" });
    headline.appendText(stage.headline);
    highlightPlainTextNodes(headline);
    headline.title = stage.summary;

    // Main 2-column content: Checklist (left) + Verified SVG Diagram (right)
    const main = shell.createDiv({ cls: "tos-stepper-main" });
    const leftCol = main.createDiv({ cls: "tos-stepper-left" });
    this.renderCheckGroup(leftCol, "is-watch", "看圖", stage.watch);
    this.renderCheckGroup(leftCol, "is-action", "執行", stage.action);
    this.renderCheckGroup(leftCol, "is-veto", "否決", stage.veto);

    const rightCol = main.createDiv({ cls: "tos-stepper-right" });
    this.renderDiagramBox(rightCol, stage);
  }
}

export const StrategyStepperModal = StrategyReplayModal;

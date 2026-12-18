import { Modal } from "obsidian";
import {
  NOTE_VIDEO_MAP,
  STRATEGY_DIAGRAMS,
  countCoveredDiagrams,
  resolveAutoImagePath,
  resolveAutoSvgContent,
  resolveDiagramNotes,
  resolveDiagramSpec,
  resolveDiagramVideoJumps,
  sanitizeCaptionForCustomImage,
  type DiagramSpec,
  type VideoJumpTarget,
} from "./strategy-diagram-data";

export {
  STRATEGY_DIAGRAMS,
  countCoveredDiagrams,
  resolveAutoImagePath,
  resolveAutoSvgContent,
  resolveDiagramNotes,
  resolveDiagramSpec,
  resolveDiagramVideoJumps,
  sanitizeCaptionForCustomImage,
  type DiagramNoteTarget,
  type DiagramSource,
  type DiagramSpec,
  type VideoJumpTarget,
} from "./strategy-diagram-data";

const ALLOWED_VIDEOS = new Set(Object.values(NOTE_VIDEO_MAP).map((p) => p.replace(/\\/g, "/")));

function isAllowedVideoPath(filePath: string): boolean {
  const norm = filePath.replace(/\\/g, "/");
  return ALLOWED_VIDEOS.has(norm) || (norm.startsWith("G:/我的雲端硬碟/交易倫_課程影音備份/") && norm.endsWith(".mp4"));
}

function toObsidianLocalUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  return `app://local/${encodeURI(normalized).replace(/#/g, "%23")}`;
}

function startLocalRangeServer(): Promise<{ port: number; close: () => void } | null> {
  return new Promise((resolve) => {
    try {
      const req = (window as any).require;
      if (!req) {
        resolve(null);
        return;
      }
      const http = req("http");
      const fs = req("fs");
      if (!http || !fs) {
        resolve(null);
        return;
      }

      const server = http.createServer((request: any, response: any) => {
        try {
          const urlObj = new URL(request.url || "/", "http://127.0.0.1");
          if (urlObj.pathname !== "/video") {
            response.writeHead(404);
            response.end();
            return;
          }
          const rawFile = urlObj.searchParams.get("file") || "";
          if (!rawFile || !isAllowedVideoPath(rawFile)) {
            response.writeHead(403);
            response.end();
            return;
          }
          const winPath = rawFile.replace(/\//g, "\\");
          if (!fs.existsSync(winPath)) {
            response.writeHead(404);
            response.end();
            return;
          }

          const stat = fs.statSync(winPath);
          const fileSize = stat.size;
          const range = request.headers?.range;
          const baseHeaders = {
            "Accept-Ranges": "bytes",
            "Content-Type": "video/mp4",
            "Cache-Control": "no-store",
          };

          if (range) {
            const parts = String(range).replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 2 * 1024 * 1024 - 1, fileSize - 1);
            if (!Number.isFinite(start) || start >= fileSize || end >= fileSize || start > end) {
              response.writeHead(416, { "Content-Range": `bytes */${fileSize}` });
              response.end();
              return;
            }
            const chunkSize = end - start + 1;
            response.writeHead(206, {
              ...baseHeaders,
              "Content-Range": `bytes ${start}-${end}/${fileSize}`,
              "Content-Length": chunkSize,
            });
            const stream = fs.createReadStream(winPath, { start, end });
            stream.on("error", () => response.destroy());
            request.on("close", () => stream.destroy());
            stream.pipe(response);
          } else {
            response.writeHead(200, {
              ...baseHeaders,
              "Content-Length": fileSize,
            });
            const stream = fs.createReadStream(winPath);
            stream.on("error", () => response.destroy());
            request.on("close", () => stream.destroy());
            stream.pipe(response);
          }
        } catch {
          try {
            response.writeHead(500);
            response.end();
          } catch {
            // ignore
          }
        }
      });

      server.on("error", () => resolve(null));
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        if (addr && typeof addr === "object" && addr.port) {
          resolve({
            port: addr.port,
            close: () => {
              try {
                server.close();
              } catch {
                // ignore
              }
            },
          });
        } else {
          try {
            server.close();
          } catch {
            // ignore
          }
          resolve(null);
        }
      });
    } catch {
      resolve(null);
    }
  });
}

function openExternalVideo(filePath: string) {
  const winPath = filePath.replace(/\//g, "\\");
  try {
    const req = (window as any).require;
    if (req) {
      const electron = req("electron");
      if (electron?.shell?.openPath) {
        electron.shell.openPath(winPath);
        return;
      }
    }
  } catch {
    // ignore fallback
  }
  window.open(`file:///${encodeURI(filePath.replace(/\\/g, "/"))}`);
}

function getVideoDisplayName(videoPath: string): string {
  const base = videoPath.replace(/\\/g, "/").split("/").pop() || videoPath;
  return base.replace(/\.mp4$/i, "");
}

function attachModalDragAndAspectResize(opts: {
  modalEl: HTMLElement;
  stageEl: HTMLElement;
  getMediaAspect: () => number;
  ignoreDragSelector: string;
  minStageWidth?: number;
}): () => void {
  const { modalEl, stageEl, getMediaAspect, ignoreDragSelector, minStageWidth = 320 } = opts;
  let dragX = 0;
  let dragY = 0;
  let dragCleanup: (() => void) | null = null;
  let resizeCleanup: (() => void) | null = null;

  modalEl.onmousedown = (ev: MouseEvent) => {
    if (ev.button !== 0) return;
    const target = ev.target as HTMLElement | null;
    if (target?.closest(ignoreDragSelector)) return;
    ev.preventDefault();
    const startX = ev.clientX;
    const startY = ev.clientY;
    const baseX = dragX;
    const baseY = dragY;
    modalEl.classList.add("is-dragging");

    const onMove = (mEv: MouseEvent) => {
      const dx = mEv.clientX - startX;
      const dy = mEv.clientY - startY;
      dragX = baseX + dx;
      dragY = baseY + dy;
      modalEl.style.transform = `translate3d(${dragX}px, ${dragY}px, 0)`;
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      dragCleanup = null;
      modalEl.classList.remove("is-dragging");
    };

    dragCleanup?.();
    dragCleanup = onUp;
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  modalEl.querySelector(".tos-video-resize-handle")?.remove();
  const resizeHandle = modalEl.createDiv({ cls: "tos-video-resize-handle" });
  resizeHandle.title = "拖曳依比例縮放視窗大小";
  resizeHandle.onmousedown = (ev: MouseEvent) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    const modalRect = modalEl.getBoundingClientRect();
    const stageRect = stageEl.getBoundingClientRect();
    const chromeW = Math.max(0, modalRect.width - stageRect.width);
    const chromeH = Math.max(0, modalRect.height - stageRect.height);
    const aspect = Math.max(0.4, Math.min(3.5, getMediaAspect()));
    const startX = ev.clientX;
    const startY = ev.clientY;
    const startStageW = stageRect.width;
    const startStageH = stageRect.height;

    const onMove = (mEv: MouseEvent) => {
      const dx = mEv.clientX - startX;
      const dy = mEv.clientY - startY;
      // 依變化較明顯的軸推算目標舞台寬度，並強制鎖定原比例
      const candidateFromW = startStageW + dx;
      const candidateFromH = (startStageH + dy) * aspect;
      let nextStageW = Math.abs(dx) >= Math.abs(dy * aspect) ? candidateFromW : candidateFromH;

      const maxStageW = Math.max(minStageWidth, window.innerWidth * 0.96 - chromeW);
      const maxStageH = Math.max(minStageWidth / aspect, window.innerHeight * 0.92 - chromeH);
      nextStageW = Math.max(minStageWidth, Math.min(maxStageW, nextStageW));
      let nextStageH = nextStageW / aspect;
      if (nextStageH > maxStageH) {
        nextStageH = maxStageH;
        nextStageW = nextStageH * aspect;
      }

      modalEl.style.width = `${Math.round(nextStageW + chromeW)}px`;
      modalEl.style.maxWidth = "96vw";
      modalEl.style.height = `${Math.round(nextStageH + chromeH)}px`;
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      resizeCleanup = null;
    };

    resizeCleanup?.();
    resizeCleanup = onUp;
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return () => {
    dragCleanup?.();
    dragCleanup = null;
    resizeCleanup?.();
    resizeCleanup = null;
    modalEl.onmousedown = null;
    modalEl.classList.remove("is-dragging");
    modalEl.style.transform = "";
    modalEl.style.width = "";
    modalEl.style.maxWidth = "";
    modalEl.style.height = "";
    modalEl.querySelector(".tos-video-resize-handle")?.remove();
  };
}

export class VideoJumpModal extends Modal {
  title: string;
  jumps: VideoJumpTarget[];
  activeIdx: number;
  openNotePath?: (path: string) => void;
  private serverHandle: { port: number; close: () => void } | null = null;
  private isClosed = false;
  private interactCleanup: (() => void) | null = null;

  constructor(
    app: any,
    title: string,
    jumps: VideoJumpTarget[],
    initialIdx = 0,
    openNotePath?: (path: string) => void
  ) {
    super(app);
    this.title = title;
    this.jumps = jumps;
    this.activeIdx = Math.max(0, Math.min(initialIdx, jumps.length - 1));
    this.openNotePath = openNotePath;
  }

  async onOpen() {
    this.isClosed = false;
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tos-video-jump-modal");
    this.modalEl.addClass("tos-video-jump-shell");

    const cur = this.jumps[this.activeIdx];
    if (!cur) return;

    const head = contentEl.createDiv({ cls: "tos-video-jump-head" });
    const headLeft = head.createDiv({ cls: "tos-video-jump-head-left" });
    const titleEl = headLeft.createEl("h3", { text: `🎬 ${getVideoDisplayName(cur.videoPath)}（${cur.timeLabel}）` });
    const headActions = head.createDiv({ cls: "tos-video-jump-actions" });
    const extOpenBtn = headActions.createEl("button", { cls: "tos-diag-action-btn", text: "📂 外部播放" });
    extOpenBtn.onclick = () => openExternalVideo(this.jumps[this.activeIdx].videoPath);

    const stage = contentEl.createDiv({ cls: "tos-video-jump-stage" });
    const video = stage.createEl("video", { cls: "tos-video-jump-player" });
    video.controls = true;
    video.preload = "auto";

    this.interactCleanup = attachModalDragAndAspectResize({
      modalEl: this.modalEl,
      stageEl: stage,
      ignoreDragSelector: "video, button, .modal-close-button, .tos-video-resize-handle",
      getMediaAspect: () =>
        video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 16 / 9,
      minStageWidth: 360,
    });

    const fallbackBox = stage.createDiv({ cls: "tos-video-jump-fallback" });
    fallbackBox.style.display = "none";

    const renderFallback = () => {
      video.style.display = "none";
      fallbackBox.style.display = "flex";
      fallbackBox.empty();
      const target = this.jumps[this.activeIdx];
      fallbackBox.createDiv({
        cls: "tos-video-fallback-msg",
        text: `無法於內建播放器載入影片（可能尚未離線同步或為特殊編碼）：${target.videoPath}`,
      });
      const btns = fallbackBox.createDiv({ cls: "tos-video-fallback-btns" });
      const extBtn = btns.createEl("button", { cls: "tos-diag-action-btn is-primary", text: "📂 用系統播放器開啟" });
      extBtn.onclick = () => openExternalVideo(target.videoPath);
      if (this.openNotePath && target.notePath) {
        const noteBtn = btns.createEl("button", { cls: "tos-diag-action-btn", text: "📄 開啟原課筆記 ↗" });
        noteBtn.onclick = () => {
          this.close();
          this.openNotePath?.(target.notePath);
        };
      }
    };

    const resolvePlayUrl = (filePath: string) => {
      if (this.serverHandle) {
        return `http://127.0.0.1:${this.serverHandle.port}/video?file=${encodeURIComponent(filePath)}`;
      }
      return toObsidianLocalUrl(filePath);
    };

    const loadTarget = (idx: number) => {
      this.activeIdx = idx;
      const target = this.jumps[idx];
      titleEl.textContent = `🎬 ${getVideoDisplayName(target.videoPath)}（${target.timeLabel}）`;
      fallbackBox.style.display = "none";
      video.style.display = "block";

      const nextSrc = resolvePlayUrl(target.videoPath);
      const seekAndPlay = () => {
        try {
          if (Math.abs(video.currentTime - target.seconds) > 1.5) {
            video.currentTime = target.seconds;
          }
        } catch {
          // ignore
        }
        video.play().catch(() => {});
      };

      if (video.src !== nextSrc) {
        video.onloadedmetadata = seekAndPlay;
        video.onerror = renderFallback;
        video.src = nextSrc;
      } else {
        seekAndPlay();
      }
    };

    const foot = contentEl.createDiv({ cls: "tos-video-jump-foot" });
    const chipsWrap = foot.createDiv({ cls: "tos-video-jump-chips" });
    this.jumps.forEach((j, idx) => {
      const chip = chipsWrap.createEl("button", {
        cls: idx === this.activeIdx ? "tos-video-chip is-active" : "tos-video-chip",
        text: `▶ ${j.courseLabel} ${j.timeLabel}｜${j.topic}`,
      });
      chip.onclick = () => {
        chipsWrap.querySelectorAll(".tos-video-chip").forEach((el, k) => el.classList.toggle("is-active", k === idx));
        loadTarget(idx);
      };
    });

    this.serverHandle = await startLocalRangeServer();
    if (this.isClosed) {
      this.serverHandle?.close();
      this.serverHandle = null;
      return;
    }
    loadTarget(this.activeIdx);
  }

  onClose() {
    this.isClosed = true;
    this.interactCleanup?.();
    this.interactCleanup = null;
    const video = this.contentEl.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    if (this.serverHandle) {
      this.serverHandle.close();
      this.serverHandle = null;
    }
    this.contentEl.empty();
  }
}

export interface DiagramSeriesItem {
  diagramKey: string;
  spec: DiagramSpec;
}

export function buildTrackDiagramSeries(activeSpec: DiagramSpec, fallbackKey = ""): DiagramSeriesItem[] {
  const code = String(activeSpec.imgCode || "").trim();
  const prefixMatch = code.match(/^([A-Z]+-)\d+$/);
  if (!prefixMatch) {
    return [{ diagramKey: fallbackKey, spec: activeSpec }];
  }
  const prefix = prefixMatch[1];
  const list: DiagramSeriesItem[] = [];
  for (const [key, spec] of Object.entries(STRATEGY_DIAGRAMS)) {
    if (String(spec.imgCode || "").startsWith(prefix)) {
      list.push({ diagramKey: key, spec });
    }
  }
  list.sort((a, b) => {
    const na = Number(String(a.spec.imgCode || "").replace(/^\D+/, "")) || 999;
    const nb = Number(String(b.spec.imgCode || "").replace(/^\D+/, "")) || 999;
    return na - nb;
  });
  return list.length > 0 ? list : [{ diagramKey: fallbackKey, spec: activeSpec }];
}

export class DiagramZoomModal extends Modal {
  title: string;
  spec: DiagramSpec | null;
  imgSrc: string;
  openNotePath?: (path: string) => void;
  displayCaption: string;
  series: DiagramSeriesItem[];
  activeIdx: number;
  private outsideClickHandler: ((ev: MouseEvent) => void) | null = null;
  private keydownHandler: ((ev: KeyboardEvent) => void) | null = null;
  private isFullscreen = false;

  constructor(
    app: any,
    title: string,
    spec: DiagramSpec | null,
    imgSrc = "",
    openNotePath?: (path: string) => void,
    displayCaption?: string,
    series?: DiagramSeriesItem[],
    initialIdx = 0
  ) {
    super(app);
    this.title = title;
    this.spec = spec;
    this.imgSrc = imgSrc;
    this.openNotePath = openNotePath;
    this.displayCaption = displayCaption ?? spec?.caption ?? "";
    this.series = series && series.length > 0 ? series : spec ? [{ diagramKey: "", spec }] : [];
    this.activeIdx = Math.max(0, Math.min(initialIdx, Math.max(0, this.series.length - 1)));
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("tos-diag-zoom-modal");
    this.modalEl.addClass("tos-diag-zoom-shell");
    this.containerEl?.addClass("tos-diag-zoom-backdrop");

    const stage = contentEl.createDiv({ cls: "tos-diag-zoom-stage" });
    const mediaBox = stage.createDiv({ cls: "tos-diag-zoom-media" });
    const body = contentEl.createDiv({ cls: "tos-diag-body" });
    const capEl = body.createDiv({ cls: "tos-diag-caption" });

    const fsStorageKey = "tos_diag_zoom_fullscreen";
    try {
      this.isFullscreen = window.localStorage?.getItem(fsStorageKey) === "1";
    } catch {
      this.isFullscreen = false;
    }

    const fsBtn = this.modalEl.createEl("button", { cls: "tos-diag-fs-btn" });
    fsBtn.type = "button";
    const applyFullscreen = (on: boolean, persist = true) => {
      this.isFullscreen = on;
      this.modalEl.classList.toggle("is-fullscreen", on);
      if (on) {
        this.modalEl.style.transform = "";
        this.modalEl.style.width = "";
        this.modalEl.style.maxWidth = "";
        this.modalEl.style.height = "";
      }
      fsBtn.textContent = on ? "🗗 還原" : "⛶ 全視窗";
      fsBtn.title = on ? "還原視窗大小（F）" : "展開全視窗檢視（F）";
      if (persist) {
        try {
          window.localStorage?.setItem(fsStorageKey, on ? "1" : "0");
        } catch {
          // ignore
        }
      }
    };
    fsBtn.onclick = (ev) => {
      ev.stopPropagation();
      applyFullscreen(!this.isFullscreen);
    };
    applyFullscreen(this.isFullscreen, false);

    let imgEl: HTMLImageElement | null = null;

    const renderCurrent = (idx: number) => {
      const len = this.series.length;
      if (len === 0) return;
      this.activeIdx = ((idx % len) + len) % len;
      const entry = this.series[this.activeIdx];
      const baseSpec = entry.spec;
      const itemStub = entry.diagramKey ? { diagramKey: entry.diagramKey } : undefined;
      const resolvedImg = this.activeIdx === 0 && !entry.diagramKey ? this.imgSrc : resolveAutoImagePath(this.app, itemStub, baseSpec);
      const resolvedSvg = !resolvedImg ? resolveAutoSvgContent(this.app, itemStub, baseSpec) : "";
      const activeSpec: DiagramSpec = resolvedSvg ? { ...baseSpec, svg: resolvedSvg } : baseSpec;

      this.spec = activeSpec;
      this.title = activeSpec.title;
      const codePrefix = activeSpec.imgCode ? `${activeSpec.imgCode}｜` : "";
      const posSuffix = len > 1 ? ` (${this.activeIdx + 1}/${len})` : "";
      this.setTitle(`${codePrefix}${activeSpec.title}${posSuffix}`);

      mediaBox.empty();
      imgEl = null;
      if (resolvedImg) {
        imgEl = mediaBox.createEl("img", { cls: "tos-diag-zoom-img" });
        imgEl.src = resolvedImg;
        imgEl.alt = activeSpec.title;
      } else if (activeSpec.svg) {
        mediaBox.innerHTML = activeSpec.svg;
      }

      const rawCap = entry.diagramKey
        ? resolvedImg
          ? sanitizeCaptionForCustomImage(activeSpec.caption)
          : activeSpec.caption
        : this.displayCaption || activeSpec.caption;
      const capLines = String(rawCap || "")
        .split(/[；]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const guardrailText = activeSpec.guardrail ? String(activeSpec.guardrail).replace(/[；]+/g, " ｜ ").trim() : "";
      let triLines: string[];
      if (guardrailText && !capLines.some((l) => l.startsWith("禁："))) {
        triLines = [...capLines.slice(0, 2), `禁：${guardrailText}`];
      } else {
        triLines = capLines.slice(0, 3);
      }
      capEl.empty();
      if (triLines.length > 0) {
        body.style.display = "";
        renderHighlightedCaption(capEl, triLines.join("；"));
      } else {
        body.style.display = "none";
      }
    };

    if (this.series.length > 1) {
      const prevBtn = stage.createEl("button", { cls: "tos-diag-nav-btn is-prev", text: "‹" });
      prevBtn.type = "button";
      prevBtn.title = "上一張圖說（←）";
      prevBtn.onclick = (ev) => {
        ev.stopPropagation();
        renderCurrent(this.activeIdx - 1);
      };

      const nextBtn = stage.createEl("button", { cls: "tos-diag-nav-btn is-next", text: "›" });
      nextBtn.type = "button";
      nextBtn.title = "下一張圖說（→）";
      nextBtn.onclick = (ev) => {
        ev.stopPropagation();
        renderCurrent(this.activeIdx + 1);
      };
    }

    this.keydownHandler = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (this.series.length > 1 && ev.key === "ArrowLeft") {
        ev.preventDefault();
        renderCurrent(this.activeIdx - 1);
      } else if (this.series.length > 1 && ev.key === "ArrowRight") {
        ev.preventDefault();
        renderCurrent(this.activeIdx + 1);
      } else if ((ev.key === "f" || ev.key === "F") && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        ev.preventDefault();
        applyFullscreen(!this.isFullscreen);
      }
    };
    window.addEventListener("keydown", this.keydownHandler);

    renderCurrent(this.activeIdx);

    mediaBox.onclick = (ev) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest("svg, img.tos-diag-zoom-img")) {
        ev.stopPropagation();
        applyFullscreen(!this.isFullscreen);
      }
    };

    this.outsideClickHandler = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      if (window.getSelection()?.toString()) {
        return;
      }
      if (
        target.closest("svg, img.tos-diag-zoom-img") ||
        target.closest("button") ||
        target.closest(".modal-title")
      ) {
        return;
      }
      this.close();
    };
    this.modalEl.addEventListener("click", this.outsideClickHandler);
  }

  onClose() {
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.outsideClickHandler) {
      this.modalEl.removeEventListener("click", this.outsideClickHandler);
      this.outsideClickHandler = null;
    }
    this.modalEl.querySelector(".tos-diag-fs-btn")?.remove();
    this.modalEl.classList.remove("is-fullscreen");
    this.containerEl?.removeClass("tos-diag-zoom-backdrop");
    this.contentEl.empty();
  }
}

const DIAG_KW_RE =
  /(≥\s*1:\d+(?:\.\d+)?R?|1:\d+(?:\.\d+)?(?:[~～]\d+(?:\.\d+)?)?R?|\d+(?:\.\d+)?[~～]\d+(?:\.\d+)?R|[+-]?\d+(?:\.\d+)?R|\b(?:1D|4H|1H|30M|15M|5M|3M|1M|EMA50|EMA20|200EMA|200SMA|8EMA|21EMA|10\/20\s*EMA|BOS\/MSS|BOS|MSS|OB\/FVG|OB\/OTE|OB|OTE|FVG|Sweep|Fakeout|Limit|Pinbar|Pin\s*Bar|PO3|QM|BE|PDH\/PDL|PMH\/PML|Pivot|Order\s*Flow|BSL|SSL)\b|\d+(?:\.\d+)?%[~～]\d+(?:\.\d+)?%|\d+(?:\.\d+)?%)/g;

export function highlightPlainTextNodes(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    const parent = cur.parentElement;
    if (!parent || parent.classList.contains("tos-diag-kw") || parent.closest("[class*='tos-r-']")) {
      continue;
    }
    if (cur.nodeValue && DIAG_KW_RE.test(cur.nodeValue)) {
      nodes.push(cur as Text);
    }
    DIAG_KW_RE.lastIndex = 0;
  }
  for (const textNode of nodes) {
    const frag = document.createDocumentFragment();
    const txt = textNode.nodeValue || "";
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    DIAG_KW_RE.lastIndex = 0;
    while ((m = DIAG_KW_RE.exec(txt)) !== null) {
      if (m.index > lastIdx) frag.appendChild(document.createTextNode(txt.slice(lastIdx, m.index)));
      const span = document.createElement("span");
      span.className = "tos-diag-kw";
      span.textContent = m[0];
      frag.appendChild(span);
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < txt.length) frag.appendChild(document.createTextNode(txt.slice(lastIdx)));
    textNode.parentNode?.replaceChild(frag, textNode);
  }
}

function appendHighlightedText(container: HTMLElement, text: string) {
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  DIAG_KW_RE.lastIndex = 0;
  while ((m = DIAG_KW_RE.exec(text)) !== null) {
    if (m.index > lastIdx) {
      container.appendText(text.slice(lastIdx, m.index));
    }
    container.createSpan({ cls: "tos-diag-kw", text: m[0] });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < text.length) {
    container.appendText(text.slice(lastIdx));
  }
}

function renderHighlightedCaption(container: HTMLElement, text: string) {
  const lines = text
    .split(/[；]/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const line of lines) {
    const colonIdx = line.indexOf("：");
    if (colonIdx > 0 && colonIdx <= 10) {
      const keyTxt = line.slice(0, colonIdx).trim();
      const row = container.createDiv({ cls: `tos-diag-cap-pair${keyTxt === "禁" ? " is-veto-row" : ""}` });
      row.createSpan({ cls: "tos-diag-cap-k", text: keyTxt });
      const valEl = row.createSpan({ cls: "tos-diag-cap-v" });
      appendHighlightedText(valEl, line.slice(colonIdx + 1).trim());
    } else {
      const lineEl = container.createDiv({ cls: "tos-diag-cap-line" });
      appendHighlightedText(lineEl, line);
    }
  }
}

export function renderDiagramDrawer(
  parent: HTMLElement,
  app: any,
  item: any,
  openNotePath?: (path: string) => void,
  onCloseDrawer?: () => void
): HTMLElement | null {
  const spec = resolveDiagramSpec(item);
  if (!spec) return null;

  const drawer = parent.createDiv({ cls: "tos-diag-drawer" });
  if (onCloseDrawer) {
    drawer.title = "點擊空白處關閉圖說";
    drawer.onclick = (ev) => {
      const target = ev.target as HTMLElement | null;
      if (!target || target.closest("button, .tos-diag-visual, a")) return;
      if (window.getSelection()?.toString()) return;
      ev.stopPropagation();
      onCloseDrawer();
    };
  }
  const resolvedImgSrc = resolveAutoImagePath(app, item, spec);
  const resolvedSvg = !resolvedImgSrc ? resolveAutoSvgContent(app, item, spec) : "";
  const activeSpec: DiagramSpec = resolvedSvg ? { ...spec, svg: resolvedSvg } : spec;
  const jumps = resolveDiagramVideoJumps(activeSpec.source);

  const head = drawer.createDiv({ cls: "tos-diag-head" });
  const headLeft = head.createDiv({ cls: "tos-diag-head-left" });
  if (activeSpec.imgCode) {
    headLeft.createSpan({ cls: "tos-diag-code-pill", text: activeSpec.imgCode });
  }
  headLeft.createSpan({
    cls: `tos-diag-src-kind ${resolvedImgSrc || resolvedSvg ? "is-custom" : "is-svg"}`,
    text: resolvedImgSrc ? "自訂圖" : resolvedSvg ? "SVG (檔案)" : "SVG",
    title: resolvedImgSrc
      ? "目前已套用 Vault 策略圖庫／自訂截圖"
      : resolvedSvg
      ? `已同步讀取 4_A+圖庫_PB/策略圖解/ 內之 ${activeSpec.imgCode} SVG 檔案`
      : `內建向量示意圖（可放 ${activeSpec.imgCode}.svg 或 .png 至 4_A+圖庫_PB/策略圖解/ 自動覆蓋）`,
  });

  const headActions = head.createDiv({ cls: "tos-diag-head-actions" });
  if (jumps.length > 0) {
    const first = jumps[0];
    const playBtn = headActions.createEl("button", {
      cls: "tos-diag-action-btn is-primary",
      text: jumps.length > 1 ? `▶ ${first.timeLabel} (+${jumps.length - 1})` : `▶ ${first.timeLabel}`,
    });
    playBtn.title = `直跳原課影片定位：\n${jumps.map((j) => `• ${j.courseLabel} ${j.timeLabel}：${j.topic}`).join("\n")}`;
    playBtn.onclick = (ev) => {
      ev.stopPropagation();
      new VideoJumpModal(app, spec.title, jumps, 0, openNotePath).open();
    };
  }
  const notes = resolveDiagramNotes(spec.source);
  if (openNotePath && notes.length > 0) {
    notes.forEach((n) => {
      const noteBtn = headActions.createEl("button", {
        cls: "tos-diag-action-btn",
        text: notes.length > 1 ? `📄 ${n.courseLabel} ↗` : "📄 筆記 ↗",
      });
      noteBtn.title = n.notePath;
      noteBtn.onclick = (ev) => {
        ev.stopPropagation();
        openNotePath(n.notePath);
      };
    });
  }

  const main = drawer.createDiv({ cls: "tos-diag-main" });
  const media = main.createDiv({ cls: "tos-diag-visual" });
  if (resolvedImgSrc) {
    const img = media.createEl("img", { cls: "tos-diag-img" });
    img.src = resolvedImgSrc;
    img.alt = activeSpec.title;
    media.title = "點擊放大檢視圖解";
  } else if (activeSpec.svg) {
    media.innerHTML = activeSpec.svg;
    media.title = "點擊放大檢視結構圖解";
  } else {
    media.remove();
  }

  const hasCustomCaption = Boolean(String(item?.caption || "").trim());
  const displayCaption = activeSpec.caption
    ? resolvedImgSrc && !hasCustomCaption
      ? sanitizeCaptionForCustomImage(activeSpec.caption)
      : activeSpec.caption
    : "";

  if (media.parentElement === main) {
    media.onclick = (ev) => {
      ev.stopPropagation();
      const series = buildTrackDiagramSeries(activeSpec, String(item?.diagramKey || ""));
      const initIdx = Math.max(
        0,
        series.findIndex((s) => s.spec.imgCode === activeSpec.imgCode || (item?.diagramKey && s.diagramKey === item.diagramKey))
      );
      new DiagramZoomModal(app, activeSpec.title, activeSpec, resolvedImgSrc, openNotePath, displayCaption, series, initIdx).open();
    };
  }
  return drawer;
}

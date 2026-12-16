import { Notice, TFile } from "obsidian";
import type { CustomModuleDef } from "../core/types";
import { renderPlaybookSpotlightCard } from "./playbook-card";

export interface CustomModuleRenderDeps {
  app: any;
  stats: any;
  todayKey: string;
  openNotePath: (path: string) => void;
  createPbCard: () => void;
}

/**
 * 渲染編排工作室中「＋ 新增模組」所支援的 8 種模組（4 內建強化 ＋ 4 無限自訂）
 */
export function renderCustomModuleCard(
  parent: HTMLElement,
  mod: CustomModuleDef,
  deps: CustomModuleRenderDeps
): HTMLElement {
  if (mod.kind === "playbook") {
    const holder = parent.createDiv({ cls: "tos-card tos-pb-spotlight" });
    holder.createDiv({ cls: "tos-card-title", text: mod.title || "🖼️ A+ Playbook 每日視覺錨定" });
    renderPlaybookSpotlightCard(parent, {
      app: deps.app,
      pbList: deps.stats?.pbList || [],
      todayKey: deps.todayKey,
      titleText: mod.title || "🖼️ A+ Playbook 每日視覺錨定",
      openNotePath: deps.openNotePath,
      createPbCard: deps.createPbCard,
    }).then((readyCard) => {
      if (holder.parentElement) {
        holder.replaceWith(readyCard);
      }
    });
    return holder;
  }

  const card = parent.createDiv({ cls: `tos-card tos-cmod tos-cmod-${mod.kind}` });
  const head = card.createDiv({ cls: "tos-card-title" });
  head.createSpan({ text: mod.title || "🧩 自訂模組" });

  if (mod.kind === "heatmap") {
    renderHeatmapBody(card, head, deps);
  } else if (mod.kind === "mini_kpi") {
    renderMiniKpiBody(card, deps.stats);
  } else if (mod.kind === "timer") {
    renderFocusTimerBody(card, mod);
  } else if (mod.kind === "watchlist") {
    renderWatchlistBody(card, head, mod, deps.todayKey);
  } else if (mod.kind === "memo") {
    renderMemoBody(card, mod);
  } else if (mod.kind === "checklist") {
    renderChecklistBody(card, head, mod, deps.todayKey);
  } else if (mod.kind === "links") {
    renderLinksBody(card, mod, deps.openNotePath);
  } else if (mod.kind === "note_embed") {
    renderNoteEmbedBody(card, head, mod, deps);
  }
  return card;
}

function renderHeatmapBody(card: HTMLElement, head: HTMLElement, deps: CustomModuleRenderDeps) {
  const dayMap = new Map<string, { trades: number; drc: number; hw: number; pb: number; r: number }>();
  const touch = (d: string) => {
    const k = String(d || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return null;
    if (!dayMap.has(k)) dayMap.set(k, { trades: 0, drc: 0, hw: 0, pb: 0, r: 0 });
    return dayMap.get(k)!;
  };

  for (const t of deps.stats?.tradeDetails || []) {
    const b = touch(t.closeStr);
    if (b) {
      b.trades += 1;
      b.r += Number(t.rVal || 0);
    }
  }
  for (const d of deps.stats?.recentDrcs || []) {
    const b = touch(d.date);
    if (b) b.drc += 1;
  }
  for (const h of deps.stats?.hwList || []) {
    if (h.isExample) continue;
    const b = touch(h.date);
    if (b) b.hw += 1;
  }
  for (const p of deps.stats?.pbList || []) {
    if (p.isExample) continue;
    const b = touch(p.date);
    if (b) b.pb += 1;
  }

  // 生成近 35 天（5 週 × 7 天）熱力矩陣
  const today = new Date(`${deps.todayKey}T12:00:00Z`);
  const days: Array<{ key: string; dayNum: number; score: number; info: string; tone: string }> = [];
  let activeDays = 0;
  for (let i = 34; i >= 0; i--) {
    const dt = new Date(today.getTime() - i * 86400000);
    const key = dt.toISOString().slice(0, 10);
    const rec = dayMap.get(key);
    const total = rec ? rec.trades + rec.drc + rec.hw + rec.pb : 0;
    if (total > 0) activeDays += 1;
    let level = 0;
    if (total >= 4) level = 4;
    else if (total === 3) level = 3;
    else if (total === 2) level = 2;
    else if (total === 1) level = 1;
    const tone = rec && rec.trades > 0 ? (rec.r > 0 ? "win" : rec.r < 0 ? "loss" : "flat") : "act";
    const parts: string[] = [];
    if (rec?.trades) parts.push(`交易 ${rec.trades} 單 (${rec.r >= 0 ? "+" : ""}${rec.r.toFixed(1)}R)`);
    if (rec?.drc) parts.push(`DRC ${rec.drc}`);
    if (rec?.hw) parts.push(`畫圖 ${rec.hw}`);
    if (rec?.pb) parts.push(`A+ ${rec.pb}`);
    days.push({
      key,
      dayNum: dt.getUTCDate(),
      score: level,
      tone,
      info: parts.length ? `${key}｜${parts.join(" · ")}` : `${key}｜無紀錄`,
    });
  }

  head.createSpan({ cls: "tos-badge neutral", text: `近 35 日活躍 ${activeDays} 天` });

  const grid = card.createDiv({ cls: "tos-hm-grid" });
  for (const d of days) {
    const cell = grid.createDiv({
      cls: `tos-hm-cell lv-${d.score} tone-${d.tone}${d.key === deps.todayKey ? " is-today" : ""}`,
      text: String(d.dayNum),
    });
    cell.title = d.info;
  }

  const leg = card.createDiv({ cls: "tos-hm-legend" });
  leg.createSpan({ text: "少" });
  for (let lv = 0; lv <= 4; lv++) {
    leg.createSpan({ cls: `tos-hm-dot lv-${lv}` });
  }
  leg.createSpan({ text: "多（交易 / DRC / HW / A+）" });
}

function renderMiniKpiBody(card: HTMLElement, stats: any) {
  const ns = stats?.northStar || { n: 0, winRate: 0, pf: 0, totalR: 0, compRate: 100 };
  const weekR = Number(stats?.weekR || 0);
  const grid = card.createDiv({ cls: "tos-mkpi-grid" });

  const cells = [
    {
      label: "本週累計 R",
      val: `${weekR >= 0 ? "+" : ""}${weekR.toFixed(2)}R`,
      sub: stats?.isWeekBreaker ? "⚠️ 週熔斷半倉" : "正常 1.0R 節奏",
      tone: weekR > 0 ? "pos" : weekR < 0 ? "neg" : "",
    },
    {
      label: "總勝率 / 樣本",
      val: ns.n ? `${ns.winRate.toFixed(1)}%` : "-",
      sub: `已結算 ${ns.n} 筆`,
      tone: ns.winRate >= 50 ? "pos" : "",
    },
    {
      label: "獲利因子 PF",
      val: ns.n ? (Number.isFinite(ns.pf) ? ns.pf.toFixed(2) : "∞") : "-",
      sub: `累計 ${ns.totalR >= 0 ? "+" : ""}${ns.totalR.toFixed(1)}R`,
      tone: ns.pf >= 1.5 ? "pos" : ns.n && ns.pf < 1 ? "neg" : "",
    },
    {
      label: "行為合規率",
      val: ns.n ? `${ns.compRate.toFixed(0)}%` : "100%",
      sub: `畫圖 ${stats?.hwCount || 0} · A+ ${stats?.pbCount || 0}`,
      tone: ns.compRate >= 90 ? "pos" : "neg",
    },
  ];

  for (const c of cells) {
    const box = grid.createDiv({ cls: "tos-mkpi-box" });
    box.createDiv({ cls: "tos-mkpi-label", text: c.label });
    box.createDiv({ cls: `tos-mkpi-val ${c.tone}`, text: c.val });
    box.createDiv({ cls: "tos-mkpi-sub", text: c.sub });
  }
}

function renderFocusTimerBody(card: HTMLElement, mod: CustomModuleDef) {
  const defaultMin = Math.max(1, Math.min(180, Number(mod.timerMinutes) || 30));
  let durationMs = defaultMin * 60 * 1000;
  let remainingMs = durationMs;
  let running = false;
  let endAt = 0;
  let iv: number | null = null;

  const display = card.createDiv({ cls: "tos-timer-display" });
  const hint = card.createDiv({ cls: "tos-timer-hint", text: "防過度盯盤：時間到強制起身離開螢幕 5 分鐘。" });

  const fmt = (ms: number) => {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const stopTick = () => {
    if (iv !== null) {
      window.clearInterval(iv);
      iv = null;
    }
  };

  const paint = () => {
    if (!display.isConnected) {
      stopTick();
      return;
    }
    if (running) {
      remainingMs = Math.max(0, endAt - Date.now());
      if (remainingMs <= 0) {
        running = false;
        stopTick();
        display.classList.add("is-done");
        hint.textContent = "🔔 專注時段結束！離開盤面休息 5 分鐘，檢視情緒再看圖。";
        new Notice("⏱️ 盤中專注倒數完成，請起身休息 5 分鐘！");
      }
    }
    display.textContent = fmt(remainingMs);
  };

  const presets = card.createDiv({ cls: "tos-row tos-timer-presets" });
  for (const mins of [15, 30, 45, 60]) {
    const pb = presets.createEl("button", { cls: "tos-filter-pill", text: `${mins} 分` });
    pb.onclick = () => {
      running = false;
      stopTick();
      durationMs = mins * 60 * 1000;
      remainingMs = durationMs;
      display.classList.remove("is-done");
      hint.textContent = `已設定 ${mins} 分鐘盤中專注節奏`;
      paint();
      startBtn.textContent = "▶ 開始專注";
    };
  }

  const ctrl = card.createDiv({ cls: "tos-row tos-timer-ctrl" });
  const startBtn = ctrl.createEl("button", { cls: "tos-btn-lesson", text: "▶ 開始專注" });
  const resetBtn = ctrl.createEl("button", { cls: "tos-ghost-btn", text: "↺ 重設" });

  startBtn.onclick = () => {
    if (running) {
      remainingMs = Math.max(0, endAt - Date.now());
      running = false;
      stopTick();
      startBtn.textContent = "▶ 繼續";
    } else {
      if (remainingMs <= 0) remainingMs = durationMs;
      endAt = Date.now() + remainingMs;
      running = true;
      display.classList.remove("is-done");
      startBtn.textContent = "⏸ 暫停";
      stopTick();
      iv = window.setInterval(paint, 250);
    }
    paint();
  };

  resetBtn.onclick = () => {
    running = false;
    stopTick();
    remainingMs = durationMs;
    display.classList.remove("is-done");
    startBtn.textContent = "▶ 開始專注";
    hint.textContent = "防過度盯盤：時間到強制起身離開螢幕 5 分鐘。";
    paint();
  };

  paint();
}

function renderMemoBody(card: HTMLElement, mod: CustomModuleDef) {
  const body = card.createDiv({ cls: "tos-cmod-memo-body" });
  const lines = String(mod.content || "點擊右上 ✏️ 編輯你的盤前心法、紀律口號或提醒。").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      body.createDiv({ cls: "tos-cmod-memo-gap" });
      continue;
    }
    const p = body.createDiv({ cls: `tos-cmod-memo-line${line.startsWith("- ") || line.startsWith("• ") ? " is-bullet" : ""}` });
    const clean = line.replace(/^[-•]\s*/, "");
    // 支援簡易 **粗體** 強調
    const parts = clean.split(/(\*\*[^*]+\*\*)/g);
    for (const part of parts) {
      if (part.startsWith("**") && part.endsWith("**")) {
        p.createEl("strong", { text: part.slice(2, -2) });
      } else {
        p.appendText(part);
      }
    }
  }
}

function renderChecklistBody(card: HTMLElement, head: HTMLElement, mod: CustomModuleDef, todayKey: string) {
  const items = Array.isArray(mod.items) && mod.items.length ? mod.items : ["點右上 ✏️ 新增你的自訂檢核項目"];
  const storageKey = `tos_cmod_chk_${mod.id}_${todayKey}`;
  let state: Record<string, boolean> = {};
  try {
    state = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
  } catch {
    state = {};
  }

  const badge = head.createSpan({ cls: "tos-badge neutral", text: "" });
  const listEl = card.createDiv({ cls: "tos-cmod-chk-list" });

  const sync = () => {
    let done = 0;
    items.forEach((_, idx) => {
      if (state[String(idx)]) done += 1;
    });
    badge.textContent = `${done} / ${items.length}`;
    badge.className = `tos-badge ${done === items.length && items.length > 0 ? "good" : "neutral"}`;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* 忽略 storage 限制 */
    }
  };

  items.forEach((txt, idx) => {
    const row = listEl.createEl("label", { cls: `tos-check tos-cmod-chk-item${state[String(idx)] ? " is-done" : ""}` });
    const cb = row.createEl("input", { type: "checkbox" });
    cb.checked = Boolean(state[String(idx)]);
    cb.onchange = () => {
      state[String(idx)] = cb.checked;
      row.classList.toggle("is-done", cb.checked);
      sync();
    };
    row.createSpan({ text: txt });
  });

  sync();
}

function renderLinksBody(card: HTMLElement, mod: CustomModuleDef, openNotePath: (path: string) => void) {
  const links = Array.isArray(mod.links) ? mod.links : [];
  if (!links.length) {
    card.createDiv({ cls: "tos-muted", text: "點右上 ✏️ 新增快捷按鈕（支援 Vault 筆記或外部網址）。" });
    return;
  }
  const grid = card.createDiv({ cls: "tos-cmod-links-grid" });
  for (const lk of links) {
    const target = String(lk.target || "").trim();
    const isExternal = Boolean(lk.isUrl) || /^https?:\/\//i.test(target);
    if (isExternal) {
      const a = grid.createEl("a", {
        cls: "tos-ghost-btn tos-cmod-link-btn",
        text: `${lk.label || target} ↗`,
        href: target,
      });
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    } else {
      const b = grid.createEl("button", {
        cls: "tos-ghost-btn tos-cmod-link-btn",
        text: lk.label || target,
      });
      b.onclick = () => openNotePath(target);
    }
  }
}

function renderNoteEmbedBody(
  card: HTMLElement,
  head: HTMLElement,
  mod: CustomModuleDef,
  deps: CustomModuleRenderDeps
) {
  const notePath = String(mod.notePath || "").trim();
  if (!notePath) {
    card.createDiv({ cls: "tos-muted", text: "點右上 ✏️ 指定欲嵌入的 Vault 筆記路徑（例如：01_我的交易憲法與SOP/1_我的L0核心交易憲法.md）。" });
    return;
  }
  const openBtn = head.createEl("button", { cls: "tos-ext-btn", text: "📖 開啟原文" });
  openBtn.onclick = () => deps.openNotePath(notePath);

  const preview = card.createDiv({ cls: "tos-cmod-embed-body", text: "讀取筆記中..." });
  const file = deps.app.vault.getAbstractFileByPath(notePath);
  if (!(file instanceof TFile)) {
    preview.textContent = `⚠️ 找不到筆記：${notePath}`;
    return;
  }
  deps.app.vault
    .read(file)
    .then((raw: string) => {
      if (!preview.isConnected) return;
      const body = raw.replace(/^---[\s\S]*?---\s*/, "").trim();
      const lines = body.split(/\r?\n/).slice(0, 18);
      preview.empty();
      for (const ln of lines) {
        if (!ln.trim()) continue;
        const isH = /^#{1,4}\s/.test(ln);
        preview.createDiv({
          cls: `tos-cmod-embed-line${isH ? " is-heading" : ""}`,
          text: ln.replace(/^#{1,4}\s+/, "").replace(/\*\*/g, ""),
        });
      }
      if (body.split(/\r?\n/).length > 18) {
        preview.createDiv({ cls: "tos-muted", text: "…（點右上角「開啟原文」檢視完整內容）" });
      }
    })
    .catch(() => {
      if (preview.isConnected) preview.textContent = "⚠️ 無法讀取該筆記內容。";
    });
}

type WatchStatus = "wait" | "alert" | "skip";

interface WatchEntry {
  status: WatchStatus;
  note: string;
}

const DEFAULT_WATCHLIST_SYMBOLS = ["XAUUSD", "US100", "US30", "EURUSD", "GBPUSD", "USDJPY"];
const WATCH_CYCLE: WatchStatus[] = ["wait", "alert", "skip"];
const WATCH_META: Record<WatchStatus, { label: string; cls: string }> = {
  wait: { label: "⏳ 待看", cls: "is-wait" },
  alert: { label: "🎯 等警報", cls: "is-alert" },
  skip: { label: "🚫 跳過", cls: "is-skip" },
};

function renderWatchlistBody(card: HTMLElement, head: HTMLElement, mod: CustomModuleDef, todayKey: string) {
  const symbols =
    Array.isArray(mod.items) && mod.items.length ? mod.items : DEFAULT_WATCHLIST_SYMBOLS;
  const storageKey = `tos_cmod_watchlist_${mod.id}_${todayKey}`;
  let state: Record<string, WatchEntry> = {};
  try {
    state = JSON.parse(window.localStorage.getItem(storageKey) || "{}") || {};
  } catch {
    state = {};
  }

  const right = head.createDiv({ cls: "tos-row tos-cmod-wl-head-right" });
  const summaryEl = right.createSpan({ cls: "tos-badge neutral" });
  const resetBtn = right.createEl("button", { cls: "tos-ext-btn", text: "↺ 重置" });
  resetBtn.title = "清空今日候選狀態與備註";

  const listEl = card.createDiv({ cls: "tos-cmod-wl-list" });

  const saveState = () => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* 忽略 storage 限制 */
    }
  };

  const updateSummary = () => {
    let alerts = 0;
    let skips = 0;
    for (const sym of symbols) {
      const st = state[sym]?.status || "wait";
      if (st === "alert") alerts += 1;
      else if (st === "skip") skips += 1;
    }
    summaryEl.textContent = `🎯 ${alerts} 等警報 · 🚫 ${skips} 跳過`;
  };

  const paintRows = () => {
    listEl.empty();
    for (const sym of symbols) {
      const cur: WatchEntry = state[sym] || { status: "wait", note: "" };
      const meta = WATCH_META[cur.status] || WATCH_META.wait;
      const row = listEl.createDiv({ cls: `tos-cmod-wl-row ${meta.cls}` });

      row.createSpan({ cls: "tos-cmod-wl-sym", text: sym });

      const statusBtn = row.createEl("button", {
        cls: `tos-cmod-wl-btn ${meta.cls}`,
        text: meta.label,
      });
      statusBtn.title = "點擊切換：待看 → 等警報 → 跳過";
      statusBtn.onclick = () => {
        const idx = WATCH_CYCLE.indexOf(cur.status);
        const nextStatus = WATCH_CYCLE[(idx + 1) % WATCH_CYCLE.length];
        state[sym] = { status: nextStatus, note: cur.note };
        saveState();
        updateSummary();
        paintRows();
      };

      const inp = row.createEl("input", {
        type: "text",
        cls: "tos-cmod-wl-note",
        placeholder: cur.status === "skip" ? "跳過／扣分理由..." : "價位提醒或一句備註...",
      });
      inp.value = cur.note || "";
      inp.oninput = () => {
        state[sym] = { status: state[sym]?.status || cur.status, note: inp.value };
        saveState();
      };
    }
  };

  resetBtn.onclick = (ev) => {
    ev.stopPropagation();
    state = {};
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    updateSummary();
    paintRows();
  };

  updateSummary();
  paintRows();
}

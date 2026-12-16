import { TFile } from "obsidian";

export interface CommandAction {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  run: () => void | Promise<void>;
}

export interface CommandBarDeps {
  app: any;
  getActions: () => CommandAction[];
  openNotePath: (path: string) => void;
}

interface ResultItem {
  badge: string;
  title: string;
  sub: string;
  run: () => void;
}

/**
 * Hearth 風格鍵盤優先快搜與 `>` 指令列
 * - 無前綴：模糊搜尋全庫筆記（檔名與路徑）
 * - `#`：搜尋標籤（如 `#錯_` 違紀單）
 * - `symbol:`：搜尋指定商品交易單或筆記（如 `symbol:XAUUSD`）
 * - `>`：快速執行工作台指令
 */
export function renderCommandBar(parent: HTMLElement, deps: CommandBarDeps): HTMLElement {
  const bar = parent.createDiv({ cls: "tos-cmdbar" });
  const inputWrap = bar.createDiv({ cls: "tos-cmdbar-input-wrap" });
  inputWrap.createSpan({ cls: "tos-cmdbar-icon", text: "⚡" });

  const input = inputWrap.createEl("input", {
    type: "search",
    cls: "tos-cmdbar-input",
    placeholder: "快搜筆記、#錯_ 違紀標籤、symbol:XAUUSD，或輸入 > 執行工作台指令...",
  });

  const chips = inputWrap.createDiv({ cls: "tos-cmdbar-chips" });
  for (const ch of [
    { txt: "> 指令", val: ">" },
    { txt: "#錯_", val: "#錯_" },
    { txt: "symbol:", val: "symbol:" },
  ]) {
    const b = chips.createEl("button", { cls: "tos-cmdbar-chip", text: ch.txt });
    b.onclick = (ev) => {
      ev.preventDefault();
      input.value = ch.val;
      input.focus();
      updateResults();
    };
  }

  const dropdown = bar.createDiv({ cls: "tos-cmdbar-dropdown is-hidden" });
  let items: ResultItem[] = [];
  let activeIdx = 0;

  const closeDropdown = () => {
    dropdown.addClass("is-hidden");
    items = [];
    activeIdx = 0;
  };

  const renderDropdown = () => {
    dropdown.empty();
    if (!items.length) {
      if (input.value.trim()) {
        dropdown.removeClass("is-hidden");
        dropdown.createDiv({ cls: "tos-cmdbar-empty", text: "找不到符合項目，試試輸入 > 查看可用指令" });
      } else {
        dropdown.addClass("is-hidden");
      }
      return;
    }
    dropdown.removeClass("is-hidden");
    items.forEach((it, idx) => {
      const row = dropdown.createDiv({ cls: `tos-cmdbar-item${idx === activeIdx ? " is-active" : ""}` });
      row.createSpan({ cls: "tos-cmdbar-badge", text: it.badge });
      const body = row.createDiv({ cls: "tos-cmdbar-item-body" });
      body.createSpan({ cls: "tos-cmdbar-item-title", text: it.title });
      if (it.sub) body.createSpan({ cls: "tos-cmdbar-item-sub", text: it.sub });
      row.onmousedown = (ev) => {
        ev.preventDefault();
        closeDropdown();
        input.value = "";
        it.run();
      };
    });
  };

  const updateResults = () => {
    const raw = input.value.trim();
    if (!raw) {
      closeDropdown();
      return;
    }
    const lower = raw.toLowerCase();
    const out: ResultItem[] = [];

    if (raw.startsWith(">")) {
      const q = raw.slice(1).trim().toLowerCase();
      for (const act of deps.getActions()) {
        const hay = `${act.label} ${act.hint} ${act.keywords}`.toLowerCase();
        if (!q || hay.includes(q)) {
          out.push({
            badge: "指令",
            title: act.label,
            sub: act.hint,
            run: () => act.run(),
          });
        }
      }
    } else if (raw.startsWith("#")) {
      const tagQ = lower;
      const files: TFile[] = deps.app.vault.getMarkdownFiles();
      for (const f of files) {
        const cache = deps.app.metadataCache.getFileCache(f);
        const fmTags = Array.isArray(cache?.frontmatter?.tags)
          ? cache.frontmatter.tags.map((t: any) => (String(t).startsWith("#") ? String(t) : `#${t}`))
          : [];
        const inlineTags = Array.isArray(cache?.tags) ? cache.tags.map((t: any) => t.tag) : [];
        const allTags = [...new Set([...fmTags, ...inlineTags])];
        const hit = allTags.find((t) => t.toLowerCase().includes(tagQ));
        if (hit) {
          out.push({
            badge: hit,
            title: f.basename,
            sub: f.parent?.path || "",
            run: () => deps.openNotePath(f.path),
          });
          if (out.length >= 12) break;
        }
      }
    } else if (lower.startsWith("symbol:")) {
      const symQ = raw.slice(7).trim().toUpperCase();
      const files: TFile[] = deps.app.vault.getMarkdownFiles();
      for (const f of files) {
        const fm = deps.app.metadataCache.getFileCache(f)?.frontmatter || {};
        const sym = String(fm["商品_Symbol"] || fm.symbol || "").toUpperCase();
        if (sym && (!symQ || sym.includes(symQ))) {
          const r = fm["R倍數_R_Multiple"];
          const setup = fm["交易策略_Setup"] || fm.strategy || "";
          out.push({
            badge: sym,
            title: f.basename,
            sub: [setup, r != null ? `${Number(r) >= 0 ? "+" : ""}${r}R` : ""].filter(Boolean).join(" · "),
            run: () => deps.openNotePath(f.path),
          });
          if (out.length >= 12) break;
        }
      }
    } else {
      // 檔名與路徑模糊搜尋（支援空白多關鍵字）
      const tokens = lower.split(/\s+/).filter(Boolean);
      const files: TFile[] = deps.app.vault.getMarkdownFiles();
      const scored: Array<{ score: number; f: TFile }> = [];
      for (const f of files) {
        const nameL = f.basename.toLowerCase();
        const pathL = f.path.toLowerCase();
        if (!tokens.every((tk) => pathL.includes(tk))) continue;
        let score = 0;
        for (const tk of tokens) {
          if (nameL.startsWith(tk)) score += 30;
          else if (nameL.includes(tk)) score += 15;
          else score += 5;
        }
        scored.push({ score, f });
      }
      scored.sort((a, b) => b.score - a.score || a.f.basename.localeCompare(b.f.basename));
      for (const { f } of scored.slice(0, 10)) {
        out.push({
          badge: "筆記",
          title: f.basename,
          sub: f.parent?.path || "",
          run: () => deps.openNotePath(f.path),
        });
      }
      // 同步附上命中的工作台指令
      for (const act of deps.getActions()) {
        if (tokens.every((tk) => `${act.label} ${act.keywords}`.toLowerCase().includes(tk))) {
          out.push({
            badge: "指令",
            title: act.label,
            sub: act.hint,
            run: () => act.run(),
          });
        }
      }
    }

    items = out.slice(0, 12);
    activeIdx = 0;
    renderDropdown();
  };

  input.oninput = updateResults;
  input.onfocus = () => {
    if (input.value.trim()) updateResults();
  };
  input.onblur = () => {
    window.setTimeout(closeDropdown, 160);
  };
  input.onkeydown = (ev) => {
    if (ev.key === "Escape") {
      input.value = "";
      closeDropdown();
      input.blur();
      return;
    }
    if (!items.length) return;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      activeIdx = (activeIdx + 1) % items.length;
      renderDropdown();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      activeIdx = (activeIdx - 1 + items.length) % items.length;
      renderDropdown();
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      const target = items[activeIdx];
      if (target) {
        closeDropdown();
        input.value = "";
        target.run();
      }
    }
  };

  return bar;
}

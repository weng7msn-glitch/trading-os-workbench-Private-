import { TFile } from "obsidian";

export interface PlaybookCardDeps {
  app: any;
  pbList: any[];
  todayKey: string;
  titleText: string;
  openNotePath: (path: string) => void;
  createPbCard: () => void;
}

/**
 * 借鏡 Hearth Slideshow：A+ Playbook 每日視覺錨定輪播卡
 * 掃描使用者的 PB 筆記與內嵌截圖，每日固定一張（或手動切換），盤前強化高質量形態記憶。
 */
export async function renderPlaybookSpotlightCard(container: HTMLElement, deps: PlaybookCardDeps): Promise<HTMLElement> {
  const card = container.createDiv({ cls: "tos-card tos-pb-spotlight" });
  const hdr = card.createDiv({ cls: "tos-card-hdr" });
  hdr.createDiv({ cls: "tos-card-title", text: deps.titleText });

  const realList = (deps.pbList || []).filter((x) => !x.isExample);
  if (!realList.length) {
    const empty = card.createDiv({ cls: "tos-pb-empty" });
    empty.createSpan({ text: "尚無 A+ Playbook 截圖卡——建立你的第一張高質量範本，盤前每日自動輪播強化眼力。" });
    const btn = empty.createEl("button", { cls: "tos-btn-lesson", text: "＋ 建立首張 A+ 圖庫卡" });
    btn.onclick = () => deps.createPbCard();
    return card;
  }

  // 依今日日期決定預設索引（讓每天盤前固定看一張標準範本）
  let hash = 0;
  for (let i = 0; i < deps.todayKey.length; i++) hash = (hash * 31 + deps.todayKey.charCodeAt(i)) >>> 0;
  let curIdx = hash % realList.length;

  const nav = hdr.createDiv({ cls: "tos-row" });
  const prevBtn = nav.createEl("button", { cls: "tos-ext-btn", text: "◀" });
  const counterEl = nav.createSpan({ cls: "tos-muted tos-pb-counter", text: "" });
  const nextBtn = nav.createEl("button", { cls: "tos-ext-btn", text: "▶" });
  const randBtn = nav.createEl("button", { cls: "tos-ext-btn", text: "🎲" });
  randBtn.title = "隨機抽一張 A+ 範本";

  const body = card.createDiv({ cls: "tos-pb-body" });

  const extractFirstImageSrc = async (file: TFile): Promise<string | null> => {
    try {
      const txt = await deps.app.vault.read(file);
      const wiki = txt.match(/!\[\[([^\]|]+?\.(?:png|jpe?g|webp|gif))(?:\|[^\]]+)?\]\]/i);
      const md = txt.match(/!\[[^\]]*\]\(([^)]+?\.(?:png|jpe?g|webp|gif))\)/i);
      const linkTarget = wiki?.[1]?.trim() || md?.[1]?.trim();
      if (!linkTarget) return null;
      if (/^https?:\/\//i.test(linkTarget)) return linkTarget;
      const dest = deps.app.metadataCache.getFirstLinkpathDest(linkTarget, file.path);
      if (dest instanceof TFile && typeof deps.app.vault.getResourcePath === "function") {
        return deps.app.vault.getResourcePath(dest);
      }
      return null;
    } catch {
      return null;
    }
  };

  const paint = async () => {
    body.empty();
    const item = realList[curIdx];
    counterEl.textContent = `${curIdx + 1} / ${realList.length}`;
    if (!item) return;

    const metaRow = body.createDiv({ cls: "tos-pb-meta" });
    const titleLink = metaRow.createSpan({ cls: "tos-mistake-link tos-pb-name", text: item.name });
    titleLink.onclick = () => deps.openNotePath(item.file.path);
    const pills = metaRow.createDiv({ cls: "tos-row" });
    if (item.symbol && item.symbol !== "-") pills.createSpan({ cls: "tos-ktag", text: item.symbol });
    if (item.strategy) pills.createSpan({ cls: "tos-ktag", text: item.strategy });
    if (item.direction) pills.createSpan({ cls: "tos-ktag", text: item.direction });
    if (item.rr) pills.createSpan({ cls: "tos-ktag is-ok", text: `1:${Number(item.rr).toFixed(1)}R` });

    const imgSrc = await extractFirstImageSrc(item.file);
    if (imgSrc) {
      const imgWrap = body.createDiv({ cls: "tos-pb-img-wrap" });
      const img = imgWrap.createEl("img", { cls: "tos-pb-img" });
      img.src = imgSrc;
      img.alt = item.name;
      img.onclick = () => deps.openNotePath(item.file.path);
    } else {
      const noImg = body.createDiv({ cls: "tos-pb-noimg" });
      noImg.createSpan({ text: "此 Playbook 卡片尚未貼入截圖，點擊開啟筆記貼上 TradingView 截圖即可自動輪播。" });
      noImg.onclick = () => deps.openNotePath(item.file.path);
    }
  };

  prevBtn.onclick = () => {
    curIdx = (curIdx - 1 + realList.length) % realList.length;
    paint();
  };
  nextBtn.onclick = () => {
    curIdx = (curIdx + 1) % realList.length;
    paint();
  };
  randBtn.onclick = () => {
    if (realList.length > 1) {
      let next = curIdx;
      while (next === curIdx) next = Math.floor(Math.random() * realList.length);
      curIdx = next;
    }
    paint();
  };

  await paint();
  return card;
}

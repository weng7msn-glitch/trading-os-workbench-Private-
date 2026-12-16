import type { AccentTone, ThemeConfig } from "../core/types";
import { DEFAULT_THEME } from "../core/defaults";

interface AccentPalette {
  accent: string;
  titleDark: string;
  titleLight: string;
  soft: string;
  strong: string;
  ink: string;
  // 🌌 柔和星空全色系聯動色階（背景、網格、星雲極光、卡面漸層、子區塊底、邊框、延伸眉線、進度條漸層、淺色霧底）
  starBg: string;
  starSticky: string;
  starGlow: string;
  starGrid: string;
  starCardTop: string;
  starCardBot: string;
  starSubBg: string;
  starBorder: string;
  starBorderHover: string;
  starInset: string;
  starRuleFrom: string;
  starRuleTo: string;
  starBarGrad: string;
  starBarGlow: string;
  starLightBg: string;
  starLightSticky: string;
  starLightGrid: string;
  starLightBorder: string;
  starLightSubBg: string;
  starLightGlow: string;
}

const ACCENT_PALETTES: Record<AccentTone, AccentPalette> = {
  emerald: {
    accent: "#10b981",
    titleDark: "#34d399",
    titleLight: "#047857",
    soft: "#6ee7b7",
    strong: "#059669",
    ink: "#047857",
    starBg: "#071311",
    starSticky: "rgba(7, 19, 17, 0.90)",
    starGlow: "rgba(16, 185, 129, 0.16)",
    starGrid: "rgba(52, 211, 153, 0.055)",
    starCardTop: "rgba(13, 32, 29, 0.94)",
    starCardBot: "rgba(9, 23, 21, 0.96)",
    starSubBg: "rgba(10, 27, 24, 0.90)",
    starBorder: "rgba(52, 211, 153, 0.22)",
    starBorderHover: "rgba(52, 211, 153, 0.42)",
    starInset: "rgba(110, 231, 183, 0.08)",
    starRuleFrom: "rgba(52, 211, 153, 0.42)",
    starRuleTo: "rgba(52, 211, 153, 0.04)",
    starBarGrad: "linear-gradient(90deg, #10b981, #14b8a6 58%, #38bdf8)",
    starBarGlow: "rgba(16, 185, 129, 0.38)",
    starLightBg: "#f2faf7",
    starLightSticky: "rgba(242, 250, 247, 0.92)",
    starLightGrid: "rgba(16, 185, 129, 0.06)",
    starLightBorder: "rgba(16, 185, 129, 0.20)",
    starLightSubBg: "rgba(246, 253, 250, 0.96)",
    starLightGlow: "rgba(16, 185, 129, 0.12)",
  },
  cyan: {
    accent: "#0ea5e9",
    titleDark: "#38bdf8",
    titleLight: "#0369a1",
    soft: "#7dd3fc",
    strong: "#0284c7",
    ink: "#0369a1",
    starBg: "#090f1d",
    starSticky: "rgba(9, 15, 29, 0.90)",
    starGlow: "rgba(56, 189, 248, 0.15)",
    starGrid: "rgba(148, 163, 184, 0.05)",
    starCardTop: "rgba(17, 26, 48, 0.94)",
    starCardBot: "rgba(12, 19, 36, 0.96)",
    starSubBg: "rgba(15, 23, 44, 0.90)",
    starBorder: "rgba(125, 162, 232, 0.22)",
    starBorderHover: "rgba(125, 196, 255, 0.40)",
    starInset: "rgba(165, 206, 255, 0.08)",
    starRuleFrom: "rgba(125, 174, 240, 0.40)",
    starRuleTo: "rgba(125, 174, 240, 0.04)",
    starBarGrad: "linear-gradient(90deg, #38bdf8, #6366f1 62%, #a855f7)",
    starBarGlow: "rgba(99, 102, 241, 0.38)",
    starLightBg: "#f3f6fc",
    starLightSticky: "rgba(243, 246, 252, 0.92)",
    starLightGrid: "rgba(59, 130, 246, 0.055)",
    starLightBorder: "rgba(59, 130, 246, 0.18)",
    starLightSubBg: "rgba(248, 250, 255, 0.96)",
    starLightGlow: "rgba(56, 189, 248, 0.12)",
  },
  amber: {
    accent: "#f59e0b",
    titleDark: "#fbbf24",
    titleLight: "#b45309",
    soft: "#fcd34d",
    strong: "#d97706",
    ink: "#b45309",
    starBg: "#141008",
    starSticky: "rgba(20, 16, 8, 0.90)",
    starGlow: "rgba(245, 158, 11, 0.16)",
    starGrid: "rgba(251, 191, 36, 0.05)",
    starCardTop: "rgba(33, 26, 14, 0.94)",
    starCardBot: "rgba(24, 18, 10, 0.96)",
    starSubBg: "rgba(28, 22, 12, 0.90)",
    starBorder: "rgba(251, 191, 36, 0.24)",
    starBorderHover: "rgba(252, 211, 77, 0.44)",
    starInset: "rgba(253, 230, 138, 0.08)",
    starRuleFrom: "rgba(251, 191, 36, 0.44)",
    starRuleTo: "rgba(251, 191, 36, 0.04)",
    starBarGrad: "linear-gradient(90deg, #f59e0b, #fb923c 58%, #f43f5e)",
    starBarGlow: "rgba(245, 158, 11, 0.36)",
    starLightBg: "#fcf9f2",
    starLightSticky: "rgba(252, 249, 242, 0.92)",
    starLightGrid: "rgba(217, 119, 6, 0.055)",
    starLightBorder: "rgba(217, 119, 6, 0.22)",
    starLightSubBg: "rgba(255, 252, 245, 0.96)",
    starLightGlow: "rgba(245, 158, 11, 0.12)",
  },
  violet: {
    accent: "#8b5cf6",
    titleDark: "#a78bfa",
    titleLight: "#6d28d9",
    soft: "#c4b5fd",
    strong: "#7c3aed",
    ink: "#6d28d9",
    starBg: "#0f0a1c",
    starSticky: "rgba(15, 10, 28, 0.90)",
    starGlow: "rgba(139, 92, 246, 0.18)",
    starGrid: "rgba(167, 139, 250, 0.055)",
    starCardTop: "rgba(26, 18, 46, 0.94)",
    starCardBot: "rgba(18, 12, 34, 0.96)",
    starSubBg: "rgba(22, 15, 40, 0.90)",
    starBorder: "rgba(167, 139, 250, 0.24)",
    starBorderHover: "rgba(196, 181, 253, 0.44)",
    starInset: "rgba(221, 214, 254, 0.08)",
    starRuleFrom: "rgba(167, 139, 250, 0.44)",
    starRuleTo: "rgba(167, 139, 250, 0.04)",
    starBarGrad: "linear-gradient(90deg, #a855f7, #8b5cf6 55%, #ec4899)",
    starBarGlow: "rgba(139, 92, 246, 0.40)",
    starLightBg: "#f7f4fc",
    starLightSticky: "rgba(247, 244, 252, 0.92)",
    starLightGrid: "rgba(124, 58, 237, 0.055)",
    starLightBorder: "rgba(124, 58, 237, 0.20)",
    starLightSubBg: "rgba(250, 248, 255, 0.96)",
    starLightGlow: "rgba(139, 92, 246, 0.12)",
  },
};

export function normalizeTheme(theme?: Partial<ThemeConfig>): ThemeConfig {
  return {
    // 取消磨砂皮膚：僅保留經典戰術 (classic) 與柔和星空 (m3)，舊設定若為 glass 自動安全回落 classic
    style: theme?.style === "m3" ? "m3" : DEFAULT_THEME.style,
    accent:
      theme?.accent === "cyan" || theme?.accent === "amber" || theme?.accent === "violet"
        ? theme.accent
        : DEFAULT_THEME.accent,
    density:
      theme?.density === "compact" || theme?.density === "spacious" ? theme.density : DEFAULT_THEME.density,
    radius: Number.isFinite(Number(theme?.radius)) ? Math.max(4, Math.min(22, Number(theme?.radius))) : DEFAULT_THEME.radius,
    showCommandBar: theme?.showCommandBar !== undefined ? Boolean(theme.showCommandBar) : DEFAULT_THEME.showCommandBar,
    showPlaybookWidget:
      theme?.showPlaybookWidget !== undefined ? Boolean(theme.showPlaybookWidget) : DEFAULT_THEME.showPlaybookWidget,
  };
}

export function applyThemeToContainer(wrap: HTMLElement, rawTheme?: Partial<ThemeConfig>): ThemeConfig {
  const t = normalizeTheme(rawTheme);
  wrap.classList.remove("tos-skin-classic", "tos-skin-m3", "tos-skin-glass");
  wrap.classList.add(`tos-skin-${t.style}`);

  wrap.classList.remove("tos-density-compact", "tos-density-comfortable", "tos-density-spacious");
  wrap.classList.add(`tos-density-${t.density}`);

  const pal = ACCENT_PALETTES[t.accent] || ACCENT_PALETTES.emerald;
  wrap.style.setProperty("--tos-accent-green", pal.accent);
  wrap.style.setProperty("--tos-title-green", pal.titleDark);
  wrap.style.setProperty("--tos-title-green-light", pal.titleLight);
  wrap.style.setProperty("--tos-green-ink", pal.ink);
  wrap.style.setProperty("--tos-hover-border", pal.accent);

  // 柔和星空模式下，將 base.css 中沿用 --tos-title-color / --tos-cyan 的標題、左豎條、濾鏡膠囊與按鈕全色系同步！
  if (t.style === "m3") {
    wrap.style.setProperty("--tos-title-color", pal.titleDark);
    wrap.style.setProperty("--tos-cyan", pal.titleDark);
    wrap.style.setProperty("--tos-cyan-soft", pal.soft);
    wrap.style.setProperty("--tos-cyan-strong", pal.strong);
    wrap.style.setProperty("--tos-cyan-ink", pal.ink);
  } else if (typeof wrap.style.removeProperty === "function") {
    wrap.style.removeProperty("--tos-title-color");
    wrap.style.removeProperty("--tos-cyan");
    wrap.style.removeProperty("--tos-cyan-soft");
    wrap.style.removeProperty("--tos-cyan-strong");
    wrap.style.removeProperty("--tos-cyan-ink");
  }

  // 柔和星空全色系同步變數（底布、網格、極光、卡面、子底、邊框、延伸眉線、進度條）
  wrap.style.setProperty("--tos-star-bg", pal.starBg);
  wrap.style.setProperty("--tos-star-sticky", pal.starSticky);
  wrap.style.setProperty("--tos-star-glow", pal.starGlow);
  wrap.style.setProperty("--tos-star-grid", pal.starGrid);
  wrap.style.setProperty("--tos-star-card-top", pal.starCardTop);
  wrap.style.setProperty("--tos-star-card-bot", pal.starCardBot);
  wrap.style.setProperty("--tos-star-sub-bg", pal.starSubBg);
  wrap.style.setProperty("--tos-star-border", pal.starBorder);
  wrap.style.setProperty("--tos-star-border-hover", pal.starBorderHover);
  wrap.style.setProperty("--tos-star-inset", pal.starInset);
  wrap.style.setProperty("--tos-star-rule-from", pal.starRuleFrom);
  wrap.style.setProperty("--tos-star-rule-to", pal.starRuleTo);
  wrap.style.setProperty("--tos-star-bar-grad", pal.starBarGrad);
  wrap.style.setProperty("--tos-star-bar-glow", pal.starBarGlow);
  wrap.style.setProperty("--tos-star-light-bg", pal.starLightBg);
  wrap.style.setProperty("--tos-star-light-sticky", pal.starLightSticky);
  wrap.style.setProperty("--tos-star-light-grid", pal.starLightGrid);
  wrap.style.setProperty("--tos-star-light-border", pal.starLightBorder);
  wrap.style.setProperty("--tos-star-light-sub-bg", pal.starLightSubBg);
  wrap.style.setProperty("--tos-star-light-glow", pal.starLightGlow);

  const r = t.radius;
  wrap.style.setProperty("--tos-radius-card", `${r}px`);
  wrap.style.setProperty("--tos-radius-block", `${Math.max(4, r - 2)}px`);
  wrap.style.setProperty("--tos-radius-item", `${Math.max(4, r - 4)}px`);
  return t;
}

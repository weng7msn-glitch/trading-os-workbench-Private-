import { describe, expect, it } from "vitest";
import { normalizeTheme, applyThemeToContainer } from "../src/view/theme-engine";

describe("theme-engine — 雙皮膚與柔和星空全色系同步", () => {
  it("已移除磨砂皮膚，舊設定 glass 或無效值會安全回落為 classic", () => {
    const t = normalizeTheme({ style: "glass" as any, accent: "pink" as any, radius: 999 });
    expect(t.style).toBe("classic");
    expect(t.accent).toBe("emerald");
    expect(t.density).toBe("comfortable");
    expect(t.radius).toBe(22);
    expect(t.showCommandBar).toBe(true);
    expect(t.showPlaybookWidget).toBe(false);
  });

  it("保留柔和星空 m3 皮膚與合法四主色系並限制圓角範圍", () => {
    const t = normalizeTheme({
      style: "m3",
      accent: "violet",
      density: "compact",
      radius: 2,
      showCommandBar: false,
      showPlaybookWidget: true,
    });
    expect(t.style).toBe("m3");
    expect(t.accent).toBe("violet");
    expect(t.density).toBe("compact");
    expect(t.radius).toBe(4);
    expect(t.showCommandBar).toBe(false);
    expect(t.showPlaybookWidget).toBe(true);
  });

  it("柔和星空切換四種主色時同步寫入全套星夜背景、邊框、眉線與進度條變數", () => {
    const props: Record<string, string> = {};
    const cls = new Set<string>();
    const fakeEl: any = {
      classList: {
        add: (...xs: string[]) => xs.forEach((x) => cls.add(x)),
        remove: (...xs: string[]) => xs.forEach((x) => cls.delete(x)),
      },
      style: {
        setProperty: (k: string, v: string) => {
          props[k] = v;
        },
        removeProperty: (k: string) => {
          delete props[k];
        },
      },
    };

    applyThemeToContainer(fakeEl, { style: "m3", accent: "amber" });
    expect(cls.has("tos-skin-m3")).toBe(true);
    expect(props["--tos-star-bg"]).toBe("#141008");
    expect(props["--tos-star-bar-grad"]).toContain("#f59e0b");
    expect(props["--tos-title-color"]).toBe("#fbbf24");
    expect(props["--tos-cyan"]).toBe("#fbbf24");

    applyThemeToContainer(fakeEl, { style: "m3", accent: "violet" });
    expect(props["--tos-star-bg"]).toBe("#0f0a1c");
    expect(props["--tos-star-bar-grad"]).toContain("#a855f7");
    expect(props["--tos-title-color"]).toBe("#a78bfa");

    applyThemeToContainer(fakeEl, { style: "classic", accent: "emerald" });
    expect(props["--tos-title-color"]).toBeUndefined();
    expect(props["--tos-cyan"]).toBeUndefined();
  });
});

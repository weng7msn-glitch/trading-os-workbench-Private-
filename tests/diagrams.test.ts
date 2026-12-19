import { describe, expect, it } from "vitest";
import {
  STRATEGY_DIAGRAMS,
  countCoveredDiagrams,
  resolveAutoImagePath,
  resolveAutoSvgContent,
  resolveDiagramNotes,
  resolveDiagramSpec,
  resolveDiagramVideoJumps,
  sanitizeCaptionForCustomImage,
} from "../src/view/strategy-diagram-data";
import { STEPPER_EXTRA_DIAGRAMS, STEPPER_PLAYBOOKS } from "../src/view/strategy-stepper-data";

describe("view/strategy-diagrams — 圖說結構、時間戳與自動覆蓋守護", () => {
  it("所有內建圖說皆具備 imgCode、大字簡標 SVG、圖說與真實出處時間戳", () => {
    const entries = Object.entries(STRATEGY_DIAGRAMS);
    expect(entries.length).toBeGreaterThanOrEqual(43);

    const seenCodes = new Set<string>();
    for (const [key, spec] of entries) {
      expect(spec.imgCode, `${key} 缺少 imgCode`).toMatch(/^(REV|BRK|LIQ)-\d{2}$/);
      expect(seenCodes.has(spec.imgCode), `${key} 的 imgCode (${spec.imgCode}) 重複`).toBe(false);
      seenCodes.add(spec.imgCode);
      expect(spec.title.trim().length, `${key} 標題不可為空`).toBeGreaterThan(0);
      expect(spec.caption.trim().length, `${key} 圖說不可為空`).toBeGreaterThan(0);
      expect(spec.svg, `${key} 缺少 SVG`).toContain("<svg");
      expect(spec.svg, `${key} 缺少 viewBox`).toMatch(/viewBox="0 0 (?:220 110|1200 675)"/);
      expect(spec.source.label.trim().length, `${key} 缺少課程出處`).toBeGreaterThan(0);
      expect(spec.source.notePath.trim().length, `${key} 缺少 Vault 筆記路徑`).toBeGreaterThan(0);

      const jumps = resolveDiagramVideoJumps(spec.source);
      expect(jumps.length, `${key} 無法解析影片定位時間戳`).toBeGreaterThan(0);
      expect(jumps[0].videoPath, `${key} 缺少影片路徑`).toMatch(/\.mp4$/);
      expect(jumps[0].topic.trim().length, `${key} 缺少時間戳講解主題`).toBeGreaterThan(0);
    }
    expect(resolveDiagramNotes(STRATEGY_DIAGRAMS.rev_sub_2.source).length).toBe(2);
    expect(resolveDiagramNotes(STRATEGY_DIAGRAMS.rev_tl_be.source).length).toBe(2);
  });

  it("自動覆蓋優先級：手動 image > 4_A+圖庫_PB/策略圖解/<imgCode> > <diagramKey> > SVG", () => {
    const makeFile = (path: string) => ({ path });
    const files = new Map<string, any>([
      ["custom/manual.png", makeFile("custom/manual.png")],
      ["02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解/REV-05.png", makeFile("rev05.png")],
      ["02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解/rev_sub_1.png", makeFile("revsub1.png")],
    ]);
    const fakeApp = {
      vault: {
        getAbstractFileByPath: (p: string) => files.get(p) || null,
        getResourcePath: (f: any) => `app://local/${f.path}`,
      },
    };

    const s5 = resolveDiagramSpec({ diagramKey: "rev_5m" })!;
    expect(resolveAutoImagePath(fakeApp, { diagramKey: "rev_5m", image: "custom/manual.png" }, s5)).toBe(
      "app://local/custom/manual.png"
    );
    expect(resolveAutoImagePath(fakeApp, { diagramKey: "rev_5m" }, s5)).toBe("app://local/rev05.png");

    const s1 = resolveDiagramSpec({ diagramKey: "rev_sub_1" })!;
    expect(resolveAutoImagePath(fakeApp, { diagramKey: "rev_sub_1" }, s1)).toBe("app://local/revsub1.png");

    const s2 = resolveDiagramSpec({ diagramKey: "rev_sub_2" })!;
    expect(resolveAutoImagePath(fakeApp, { diagramKey: "rev_sub_2" }, s2)).toBe("");

    const cov = countCoveredDiagrams(fakeApp);
    expect(cov.covered).toBe(2);
    expect(cov.total).toBeGreaterThanOrEqual(27);

    // SVG 檔案自動同步讀取驗證
    const svgFiles = new Map<string, any>([
      [
        "02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解/REV-10_rev_tl_entry.svg",
        { path: "rev10.svg", content: `<svg viewBox="0 0 1200 675"><text>custom-svg</text></svg>` },
      ],
    ]);
    const fakeSvgApp = {
      vault: {
        getAbstractFileByPath: (p: string) => svgFiles.get(p) || null,
        getResourcePath: (f: any) => `app://local/${f.path}`,
      },
    };
    const s7 = resolveDiagramSpec({ diagramKey: "rev_tl_entry" })!;
    expect(resolveAutoSvgContent(fakeSvgApp, { diagramKey: "rev_tl_entry" }, s7)).toContain("custom-svg");
    expect(countCoveredDiagrams(fakeSvgApp).covered).toBe(1);

    const cleaned = sanitizeCaptionForCustomImage(
      "綠虛線：D1 實體收在上方 1/3；灰框 A：外部邊界累積；4H 結構：維持順勢側"
    );
    expect(cleaned).toBe("D1 實體收在上方 1/3；外部邊界累積；4H 結構：維持順勢側");
  });

  it("三軌 Stepper 100% 覆蓋所有策略圖解且每一步皆能解析出有效 SVG", () => {
    const referenced = new Set<string>();
    for (const pb of STEPPER_PLAYBOOKS) {
      for (const st of pb.stages) {
        expect(st.diagrams.length, `${pb.id}/${st.id} 不可沒有圖解`).toBeGreaterThan(0);
        for (const ref of st.diagrams) {
          const extra = STEPPER_EXTRA_DIAGRAMS[ref.id];
          const realKey = extra ? extra.fallback : ref.id;
          referenced.add(realKey);
          const spec = resolveDiagramSpec({ diagramKey: realKey });
          expect(spec, `${pb.id}/${st.id} 找不到圖解 ${ref.id}（暫代 ${realKey}）`).not.toBeNull();
          expect(spec!.svg, `${realKey} 缺少 SVG 內容`).toContain("<svg");
        }
      }
    }
    for (const key of Object.keys(STRATEGY_DIAGRAMS)) {
      expect(referenced.has(key), `STRATEGY_DIAGRAMS 中的 ${key} 尚未掛載進 Stepper`).toBe(true);
    }
  });
});

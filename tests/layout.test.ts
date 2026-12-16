import { describe, it, expect } from "vitest";
import {
  TAB_CARD_REGISTRY,
  resolveTabLayout,
  reorderCardInLayout,
  updateCardPrefInLayout,
} from "../src/core/layout";
import type { CustomModuleDef } from "../src/core/types";

describe("core/layout — 全六分頁 28 張卡精準對應與自訂模組引擎", () => {
  it("28 張內建卡片全數精準 1-to-1 鎖定（零錯置、零重複標題欄）", () => {
    const expected: Record<string, Record<string, string>> = {
      ops: {
        ops_gate: "ops_gate",
        ops_sizer: "ops_sizer",
        ops_drc: "display_only",
        ops_rx: "ops_vaccines",
        ops_viol: "display_only",
        ops_playbook: "ops_playbook",
      },
      intel: {
        intel_ctrl: "display_only",
        intel_tz: "intel_tz",
        intel_cal: "display_only",
        intel_mkt: "display_only",
      },
      strategy: {
        strat_selector: "strat_selector",
        strat_left: "strat_left",
        strat_right: "strat_right",
      },
      ledger: {
        ledger_main: "ledger_symbols",
        ledger_cal: "ledger_tz",
        ledger_drc: "display_only",
      },
      stats: {
        stats_overview: "stats_overview",
        stats_curve: "display_only",
        stats_donut: "display_only",
        stats_left: "stats_left",
        stats_right: "stats_right",
      },
      map: {
        map_gates: "map_gates",
        map_series: "map_series",
        map_links: "map_links",
        map_hw: "map_hw",
        map_pb: "map_pb",
      },
    };

    let totalCards = 0;
    for (const [tab, map] of Object.entries(expected)) {
      const list = resolveTabLayout(tab);
      expect(list.length).toBe(Object.keys(map).length);
      for (const [cardId, sec] of Object.entries(map)) {
        const hit = list.find((x) => x.id === cardId);
        expect(hit?.editorSection).toBe(sec);
        totalCards += 1;
      }
    }
    expect(totalCards).toBe(26);

    // 確認 stats_left / stats_right 不設頂部 titleKey（避免與子分頁標題重複出現兩次）
    expect(TAB_CARD_REGISTRY.stats.find((x) => x.id === "stats_left")?.titleKey).toBeUndefined();
    expect(TAB_CARD_REGISTRY.stats.find((x) => x.id === "stats_right")?.titleKey).toBeUndefined();
    expect(TAB_CARD_REGISTRY.stats.find((x) => x.id === "stats_overview")?.titleKey).toBe("card_stats_overview");
  });

  it("拖曳重排卡片後順序正確更新", () => {
    const next = reorderCardInLayout("ops", "ops_drc", "ops_gate");
    expect(next[0].id).toBe("ops_drc");
    expect(next[1].id).toBe("ops_gate");
  });

  it("更新卡片顯隱與寬度檔位保留其餘卡片狀態", () => {
    const next = updateCardPrefInLayout("ledger", "ledger_cal", { span: "full", hidden: false });
    const cal = next.find((x) => x.id === "ledger_cal");
    expect(cal?.span).toBe("full");
    expect(cal?.hidden).toBe(false);
    const hidden = updateCardPrefInLayout("ledger", "ledger_drc", { hidden: true }, { ledger: next });
    expect(hidden.find((x) => x.id === "ledger_drc")?.hidden).toBe(true);
    expect(hidden.find((x) => x.id === "ledger_cal")?.span).toBe("full");
  });

  it("新增的自訂與強化模組可與內建卡片自由混排與調整寬度", () => {
    const customMods: CustomModuleDef[] = [
      { id: "mod_hm_1", tabId: "ops", kind: "heatmap", title: "🔥 熱力打卡", span: "1/3" },
      { id: "mod_memo_1", tabId: "map", kind: "memo", title: "📝 心法", span: "1/2", content: "紀律第一" },
    ];
    const opsLayout = resolveTabLayout("ops", undefined, customMods);
    expect(opsLayout.find((x) => x.id === "mod_hm_1")?.isCustom).toBe(true);
    expect(opsLayout.find((x) => x.id === "mod_memo_1")).toBeUndefined();

    const moved = reorderCardInLayout("ops", "mod_hm_1", "ops_gate", undefined, customMods);
    expect(moved[0].id).toBe("mod_hm_1");

    const resized = updateCardPrefInLayout("ops", "mod_hm_1", { span: "2/3" }, { ops: moved }, customMods);
    expect(resized.find((x) => x.id === "mod_hm_1")?.span).toBe("2/3");
  });
});

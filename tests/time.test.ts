import { describe, it, expect } from "vitest";
import {
  getForexTradingDayKey,
  calcHoldingStr,
  detectSessionLabel,
  formatCountdown,
  weekStartStrForMode,
} from "../src/core/time";

describe("core/time — 紐約 17:00 交易日引擎", () => {
  it("夏令切換日 (2026-03-08) NY 16:59 與 17:00 精準換日零漂移", () => {
    expect(getForexTradingDayKey(Math.floor(Date.parse("2026-03-08T20:59:00Z") / 1000))).toBe("2026-03-08");
    expect(getForexTradingDayKey(Math.floor(Date.parse("2026-03-08T21:00:00Z") / 1000))).toBe("2026-03-09");
  });

  it("冬令切換日 (2026-11-01) NY 16:59 與 17:00 精準換日零漂移", () => {
    expect(getForexTradingDayKey(Math.floor(Date.parse("2026-11-01T21:59:00Z") / 1000))).toBe("2026-11-01");
    expect(getForexTradingDayKey(Math.floor(Date.parse("2026-11-01T22:00:00Z") / 1000))).toBe("2026-11-02");
  });

  it("週起始日正確回溯至週一", () => {
    // 2026-12-13 (週日) NY 中午 -> 該週週一應為 2026-12-07
    const sunNoon = new Date("2026-12-13T17:00:00Z"); // NY 12:00 EST
    expect(weekStartStrForMode("ny17", sunNoon)).toBe("2026-12-07");
  });

  it("盤別判斷正確 (亞 / 倫 / 紐)", () => {
    // 2026-06-10T01:00Z = NY 21:00 EDT -> 亞洲盤
    expect(detectSessionLabel(new Date("2026-06-10T01:00:00Z"))).toBe("亞洲盤");
    // 2026-06-10T07:00Z = NY 03:00 EDT -> 倫敦盤
    expect(detectSessionLabel(new Date("2026-06-10T07:00:00Z"))).toBe("倫敦盤");
    // 2026-06-10T14:00Z = NY 10:00 EDT -> 紐約盤
    expect(detectSessionLabel(new Date("2026-06-10T14:00:00Z"))).toBe("紐約盤");
  });

  it("持倉時長與倒數計算正確", () => {
    expect(calcHoldingStr("2026-12-13 10:00", "2026-12-13 10:45")).toBe("45m");
    expect(calcHoldingStr("2026-12-13 10:00", "2026-12-13 12:30")).toBe("2h 30m");
    expect(calcHoldingStr("2026-12-13 10:00", "2026-12-14 13:00")).toBe("1d 3h");
    expect(formatCountdown(1000 * 60 * 20, 0).state).toBe("imminent");
  });
});

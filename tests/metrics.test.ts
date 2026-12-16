import { describe, it, expect } from "vitest";
import {
  calcTradeMetrics,
  computePositionSize,
  inferSymbolPipSpec,
  classifyTrade,
} from "../src/core/metrics";
import { DEFAULT_SIZER_SYMBOLS } from "../src/core/defaults";

describe("core/metrics — 交易數學與算倉引擎", () => {
  it("精準計算 PF、勝率、平均虧損 R 與行為合規率", () => {
    const trades = [
      { outcome: "盈利 （WIN）", rVal: 3.0, netPnl: 300, compliant: true },
      { outcome: "盈利 （WIN）", rVal: 2.0, netPnl: 200, compliant: true },
      { outcome: "虧損 （LOSS）", rVal: -0.5, netPnl: -50, compliant: true },
      { outcome: "虧損 （LOSS）", rVal: -1.0, netPnl: -100, compliant: false },
    ];
    const m = calcTradeMetrics(trades);
    expect(m.n).toBe(4);
    expect(m.winRate).toBeCloseTo(50, 4);
    expect(m.avgWinR).toBeCloseTo(2.5, 4);
    expect(m.avgLossR).toBeCloseTo(-0.75, 4);
    expect(m.pf).toBeCloseTo(5.0 / 1.5, 4);
    expect(m.totalR).toBeCloseTo(3.5, 4);
    expect(m.compRate).toBeCloseTo(75, 4);
  });

  it("算倉與動能壓縮 4 倍手數向下取整精準", () => {
    const res = computePositionSize(10000, 1, 20, 10);
    expect(res.riskUsd).toBe(100);
    expect(res.rawLots).toBeCloseTo(0.5, 4);
    expect(res.lots4x).toBeCloseTo(0.48, 4);
    expect(res.quarterLot).toBeCloseTo(0.12, 4);
  });

  it("品種點值自動推測支援預設與跨品種", () => {
    expect(inferSymbolPipSpec("XAUUSD", DEFAULT_SIZER_SYMBOLS)?.pipVal).toBe(10);
    expect(inferSymbolPipSpec("NSXUSD", DEFAULT_SIZER_SYMBOLS)?.pipVal).toBe(1);
    expect(inferSymbolPipSpec("GBPJPY", DEFAULT_SIZER_SYMBOLS)?.pipVal).toBe(6.5);
    expect(inferSymbolPipSpec("AUDUSD", DEFAULT_SIZER_SYMBOLS)?.pipVal).toBe(10);
    expect(inferSymbolPipSpec("USOIL", DEFAULT_SIZER_SYMBOLS)?.pipVal).toBe(10);
    expect(inferSymbolPipSpec("UNKNOWN99", DEFAULT_SIZER_SYMBOLS)).toBeNull();
  });

  it("交易狀態分類正確", () => {
    expect(classifyTrade({ isOpen: true })).toBe("open");
    expect(classifyTrade({ isOpen: false, outcome: "平保 （BE）", rVal: 0 })).toBe("be");
    expect(classifyTrade({ isOpen: false, outcome: "盈利 （WIN）", rVal: 2.5 })).toBe("win");
    expect(classifyTrade({ isOpen: false, outcome: "虧損 （LOSS）", rVal: -0.5 })).toBe("loss");
  });
});

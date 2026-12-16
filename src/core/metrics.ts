import type { SizerSymbolSpec, TradeMetrics } from "./types";

export function formatTradeId(name: string, fallback = ""): string {
  const m = String(name || "").match(/(\d{2})_(\d{2})_(\d{2})_(\d{3})/);
  if (m) return `${m[1]}_${m[2]}_${m[3]}_${m[4]}`;
  return fallback || String(name || "");
}

export function classifyTrade(t: any): "open" | "win" | "loss" | "be" {
  if (t.isOpen) return "open";
  const oc = String(t.outcome || "");
  if (oc.includes("BE") || oc.includes("平")) return "be";
  if (oc.includes("WIN") || oc.includes("盈") || t.rVal > 0.001) return "win";
  if (oc.includes("LOSS") || oc.includes("虧") || t.rVal < -0.001) return "loss";
  return "be";
}

export function calcTradeMetrics(list: any[]): TradeMetrics {
  const n = list.length;
  if (!n) {
    return { n: 0, winRate: 0, avgLossR: 0, avgWinR: 0, pf: 0, totalR: 0, netPnl: 0, compRate: 0 };
  }
  let wins = 0;
  let losses = 0;
  let winR = 0;
  let lossR = 0;
  let totalR = 0;
  let netPnl = 0;
  let comp = 0;
  for (const t of list) {
    totalR += Number(t.rVal || 0);
    netPnl += Number(t.netPnl || 0);
    if (t.compliant) comp += 1;
    const oc = String(t.outcome || "");
    if (t.rVal > 0 || oc.includes("WIN") || oc.includes("盈")) {
      wins += 1;
      winR += Math.max(0, Number(t.rVal || 0));
    } else if (t.rVal < 0 || oc.includes("LOSS") || oc.includes("虧")) {
      losses += 1;
      lossR += Math.abs(Math.min(0, Number(t.rVal || 0)));
    }
  }
  const winRate = (wins / n) * 100;
  const avgWinR = wins ? winR / wins : 0;
  const avgLossR = losses ? -(lossR / losses) : 0;
  const pf = lossR > 0 ? winR / lossR : winR > 0 ? 99 : 0;
  const compRate = (comp / n) * 100;
  return { n, winRate, avgLossR, avgWinR, pf, totalR, netPnl, compRate };
}

export function groupMetrics(list: any[], field: string) {
  const map: Record<string, any[]> = {};
  for (const t of list) {
    const k = t[field] || "未填";
    if (!map[k]) map[k] = [];
    map[k].push(t);
  }
  return Object.entries(map).map(([key, arr]) => ({ [field]: key, ...calcTradeMetrics(arr) }));
}

export interface PositionSizeResult {
  riskUsd: number;
  riskPct: number;
  slPips: number;
  rawLots: number;
  lots4x: number;
  quarterLot: number;
}

export function computePositionSize(
  balance: number,
  riskPct: number,
  slPips: number,
  pipVal: number
): PositionSizeResult {
  const bal = Number(balance) || 0;
  const rPct = Number(riskPct) || 0;
  const sl = Number(slPips) || 0;
  const pv = Number(pipVal) || 0;
  const riskUsd = bal * (rPct / 100);
  const denom = sl * pv;
  const rawLots = denom > 0 ? riskUsd / denom : 0;
  const lots4x = rawLots >= 0.04 ? Math.floor((rawLots + 1e-9) / 0.04) * 0.04 : rawLots;
  return {
    riskUsd,
    riskPct: rPct,
    slPips: sl,
    rawLots,
    lots4x,
    quarterLot: lots4x / 4,
  };
}

export function inferSymbolPipSpec(
  sym: string,
  presets: SizerSymbolSpec[] = []
): { pipVal: number; unitHint: string } | null {
  const s = String(sym || "").trim().toUpperCase();
  if (!s) return null;
  const preset = presets.find((x) => x.symbol === s);
  if (preset) return { pipVal: Number(preset.pipVal) || 10, unitHint: preset.unitHint || "" };
  if (/^(USOIL|UKOIL|WTI|BRENT|XTIUSD|XBRUSD)$/.test(s)) return { pipVal: 10, unitHint: "參考 0.01$=1pip" };
  if (/^(US30|US100|US500|NAS100|SPX500|NDX|SPX|JP225|NI225|HK50|DE40|GER40|UK100|DJ30)$/.test(s)) {
    return { pipVal: 1, unitHint: "參考 1點=$1" };
  }
  if (/^(BTCUSD|ETHUSD|SOLUSD|BTCUSDT|ETHUSDT)$/.test(s)) return { pipVal: 1, unitHint: "參考 $1=1點" };
  if (/^(XAUUSD|XAGUSD|GOLD|SILVER)$/.test(s)) return { pipVal: 10, unitHint: "參考 0.1$=1pip" };
  if (/^[A-Z]{3}JPY$/.test(s)) return { pipVal: 6.5, unitHint: "參考 0.01=1pip" };
  if (/^[A-Z]{3}USD$/.test(s)) return { pipVal: 10, unitHint: "參考 0.0001=1pip" };
  if (/^USDCAD$/.test(s)) return { pipVal: 7.3, unitHint: "參考，依匯率微調" };
  if (/^USDCHF$/.test(s)) return { pipVal: 11, unitHint: "參考，依匯率微調" };
  if (/^[A-Z]{3}GBP$/.test(s)) return { pipVal: 12.7, unitHint: "參考，依匯率微調" };
  if (/^[A-Z]{3}(CAD|AUD|NZD|CHF|EUR)$/.test(s)) return { pipVal: 7, unitHint: "交叉盤參考，請核對券商" };
  return null;
}

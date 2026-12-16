import type { DayCutoffMode } from "./types";

export interface NyParts {
  year: number;
  month: number;
  day: number;
  weekday: string;
  hour: number;
  minute: number;
  tzName: string;
  dateStr: string;
}

export function getNyParts(dateObj: Date): NyParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  }).formatToParts(dateObj);
  const get = (k: string) => parts.find((p) => p.type === k)?.value || "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: get("weekday"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    tzName: get("timeZoneName"),
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

/**
 * 依紐約 17:00 切換交易日（對齊 TradingView / FX365 日線，無夏冬令切換日 1h 邊界漂移）
 */
export function getForexTradingDayKey(tsSec: number): string {
  const ny = getNyParts(new Date(tsSec * 1000));
  if (ny.hour >= 17) {
    const next = new Date(Date.UTC(ny.year, ny.month - 1, ny.day + 1));
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
  }
  return ny.dateStr;
}

export function todayStrForMode(mode: DayCutoffMode, now: Date = new Date()): string {
  if (mode === "ny17") {
    return getForexTradingDayKey(Math.floor(now.getTime() / 1000));
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function weekStartStrForMode(mode: DayCutoffMode, now: Date = new Date()): string {
  const base = todayStrForMode(mode, now);
  const [y, m, da] = base.split("-").map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1, da || 1));
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function getDayCutoffBadgeTextForMode(mode: DayCutoffMode, now: Date = new Date()): string {
  if (mode === "taipei") return "台北自然日 (00:00｜GMT+8)";
  const ny = getNyParts(now);
  return `紐約交易日 (NY 17:00｜${ny.tzName || "EST"})`;
}

export function detectSessionLabel(now: Date = new Date()): string {
  const ny = getNyParts(now);
  const h = ny.hour;
  if (h >= 19 || h < 1) return "亞洲盤";
  if (h >= 1 && h < 8) return "倫敦盤";
  return "紐約盤";
}

export function calcHoldingStr(openStr: string, closeStr: string): string {
  if (!openStr || !closeStr) return "-";
  const t1 = Date.parse(String(openStr).replace(" ", "T"));
  const t2 = Date.parse(String(closeStr).replace(" ", "T"));
  if (Number.isNaN(t1) || Number.isNaN(t2) || t2 < t1) return "-";
  const mins = Math.round((t2 - t1) / 60000);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return remH > 0 ? `${d}d ${remH}h` : `${d}d`;
}

export function formatCountdown(targetMs: number, nowMs: number) {
  const diff = targetMs - nowMs;
  if (diff <= -15 * 60 * 1000) return { text: "✅ 已公布", state: "past" };
  if (diff <= 0) return { text: "🔥 公布中", state: "live" };
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return { text: `⏳ ${mins}m 後`, state: mins <= 30 ? "imminent" : "soon" };
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return { text: `⏳ ${h}h ${m}m`, state: h <= 2 ? "soon" : "upcoming" };
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return { text: `📅 ${d}d ${remH}h`, state: "future" };
}

export function getNyClockMeta(now: Date = new Date()) {
  const ny = getNyParts(now);
  const isDST = ny.tzName === "EDT";
  const mins = ny.hour * 60 + ny.minute;
  const isWeekendClosed =
    ny.weekday === "Sat" ||
    (ny.weekday === "Fri" && mins >= 17 * 60) ||
    (ny.weekday === "Sun" && mins < 17 * 60);

  let activeKz = "非 Killzone（觀望／等結構）";
  let inKz = false;
  if (isWeekendClosed) activeKz = "週末休市";
  else if (mins >= 19 * 60 && mins < 23 * 60) {
    activeKz = "🌏 亞盤 Killzone (19:00–23:00 NY)";
    inKz = true;
  } else if (mins >= 1 * 60 && mins < 5 * 60) {
    activeKz = "🇬🇧 倫敦盤 Killzone (01:00–05:00 NY)";
    inKz = true;
  } else if (mins >= 9 * 60 + 30 && mins < 11 * 60) {
    activeKz = "🇺🇸 美股開盤 Killzone (09:30–11:00 NY)";
    inKz = true;
  }

  const weekdayTips: string[] = [];
  if (ny.weekday === "Mon" || ny.weekday === "Tue") {
    weekdayTips.push("📌 週一／二規則：收開盤跳空無視（0918/1030/1103）");
  }
  if (ny.weekday === "Fri") {
    weekdayTips.push("🏖️ 週五避險提醒：盡量於收盤前平倉，不持倉過週末賭跳空");
  }
  if (!isDST) {
    weekdayTips.push("❄️ 冬令時間 (EST)：美股開盤延後 1 小時（台北 22:30）");
  } else {
    weekdayTips.push("☀️ 夏令時間 (EDT)：美股開盤（台北 21:30）");
  }

  return { now, ny, isDST, mins, isWeekendClosed, activeKz, inKz, weekdayTips };
}

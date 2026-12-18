import { Modal, Notice, TFile } from "obsidian";
import {
  resolveAutoImagePath,
  resolveAutoSvgContent,
  resolveDiagramNotes,
  resolveDiagramSpec,
  resolveDiagramVideoJumps,
  type DiagramSpec,
} from "./strategy-diagrams";

export interface StepperModalOptions {
  onCreatePb?: () => void;
  onOpenNote?: (notePath: string) => void;
}

interface StepperDiagramRef {
  id: string;
  label: string;
}

interface StepperStage {
  id: string;
  pill: string;
  tfTag: string;
  headline: string;
  summary: string;
  diagrams: StepperDiagramRef[];
  watch: string[];
  action: string[];
  veto: string[];
}

interface StepperPlaybook {
  id: string;
  tabLabel: string;
  badge: string;
  stages: StepperStage[];
}

interface StepperState {
  playbookId: string;
  activeStage: number;
}

const STORAGE_KEY = "tos-stepper-reversion-v1";
const PB_TEMPLATE_PATH = "02_實戰練功與交易帳本/模板/模板_A+Playbook截圖卡.md";

const STEPPER_PLAYBOOKS: StepperPlaybook[] = [
  {
    id: "rev_new1",
    tabLabel: "🌊 新第一招｜雙時框共振",
    badge: "勝率最高",
    stages: [
      {
        id: "result",
        pill: "成果",
        tfTag: "1:3R 閉環",
        headline: "新第一招成果：1H＋4H 雙碰紅 EMA50，穩拿 1:3R",
        summary: "雙時框同時貼近紅 EMA50 並見煞車力竭，是動能回流勝率最高的標準模型。",
        diagrams: [{ id: "rev_sub_1", label: "新第一招結構" }],
        watch: [
          "1D 純強動能推離紅 EMA50，回調全程未碰昨高低（PDH/PDL）",
          "1H 與 4H 雙雙回調貼近紅 EMA50，4H 收長影線／釘形／吞噬煞車",
          "5M BOS 回調未測 OB/OTE 進場，止損極端外側（-1R）",
        ],
        action: [
          "浮盈 +0.8R～+1.0R 時先減半風險，將止損推進至 -0.5R",
          "5M 形成首個有效 Pivot 後立刻推至 BE（保本）",
          "動能回流不分批平倉，完整持有至 1:3R 目標位",
        ],
        veto: [
          "任一時框回調先掃過昨日高低點（PDH/PDL）直接放棄",
          "前方 1:1～1:1.2 淨空間內緊貼週／日級關鍵障礙物",
        ],
      },
      {
        id: "overview",
        pill: "總覽",
        tfTag: "四屏聯動",
        headline: "總覽：1D 定勢 → 1H 慢調 → 4H 雙共振力竭 → 5M 精準切入",
        summary: "先確認大方向與淨空間，再等雙時框貼線煞車，最後才切 5M 找右腳進場。",
        diagrams: [{ id: "rev_sub_1", label: "新第一招總覽" }],
        watch: [
          "全程只看紅色 EMA50（不使用 EMA20）作為動能回流主軸",
          "4H 與 1H 幾乎同步靠近紅 EMA50，形成時間與空間共振",
          "疊加未測試 OB 區域時，升級為頂級 A+ 執行機會",
        ],
        action: [
          "1D 畫出昨日高低點（PDH/PDL）與前方第一阻力／支撐距離",
          "4H／1H 到位後，只等 1~2 根明確煞車 K 線確認力竭",
          "切入 5M 等待反轉 BOS，算清 1:3R 是否在障礙前達成",
        ],
        veto: [
          "4H 未見煞車力竭前絕不提前掛單接刀",
          "1:3R 目標穿過前方明確大結構障礙物（盈虧比不足）",
        ],
      },
      {
        id: "1d",
        pill: "1D 定勢",
        tfTag: "1D",
        headline: "1D 定勢：純強動能收極端前 1/3，前方淨空間充足",
        summary: "日線必須有明確單邊動能推進，且回調期間絕不能碰昨日高低點。",
        diagrams: [{ id: "rev_d1", label: "1D 純強動能定勢" }],
        watch: [
          "基準 K 線實體飽滿，收盤落在極端前 1/3，推離紅 EMA50",
          "順勢前方無緊貼的大型月／週／日級未測結構阻礙",
          "價格回調時，未曾觸及或刺破昨日高點（做多）／低點（做空）",
        ],
        action: [
          "標記 1D 前一日高低點（PDH / PDL）作為禁碰紅線",
          "量測進場潛在區間到前方最近障礙物，確認 ≥ 1:1~1:1.2 淨空間",
        ],
        veto: [
          "日線為十字星、長雙影線震盪或大方向貼在紅 EMA50 糾纏",
          "回調已先碰 PDH / PDL，動能結構遭破壞直接跳過",
        ],
      },
      {
        id: "1h",
        pill: "1H 回調",
        tfTag: "1H",
        headline: "1H 回調：慢速階梯縮量貼近紅 EMA50，守住關鍵結構",
        summary: "回調越慢、越無力，代表原趨勢籌碼越穩；急殺 V 反不可做回流。",
        diagrams: [{ id: "rev_1h", label: "1H 慢速回調紅 EMA50" }],
        watch: [
          "價格以緩坡、小實體階梯方式回調靠近紅 EMA50",
          "回調動能明顯衰減，未跌破／突破 1D 起漲／起跌結構",
          "全程保持在昨日高低點紅線安全側內",
        ],
        action: [
          "觀察 1H 貼近紅 EMA50 時是否出現下影線／吞噬減速訊號",
          "同步比對 4H 價格與紅 EMA50 距離，確認是否雙共振",
        ],
        veto: [
          "1H 出現連續大實體反方向急殺、無減速直接貫穿紅 EMA50",
          "回調過程已將 1:3R 上方空間壓縮到不足",
        ],
      },
      {
        id: "4h",
        pill: "4H 定招",
        tfTag: "4H",
        headline: "4H 定招（新第一招）：4H 同步貼線＋1~2 根煞車力竭確認",
        summary: "新第一招核心在於 4H 與 1H 同時靠近紅 EMA50，並出現明確煞車 K 線。",
        diagrams: [{ id: "rev_4h", label: "4H 煞車力竭＋OB 共振" }],
        watch: [
          "4H 價格回調貼近紅 EMA50（雙時框共振）",
          "4H（1~2 根）出現長影線、釘形或吞噬 K 煞車力竭",
          "加分項：煞車處正好踩在未測試 OB／FVG 區域（質量更高）",
        ],
        action: [
          "確認 4H 收線完成煞車力竭後，標記 4H OB／關鍵支撐壓區",
          "將主畫面切換至 5M 準備捕捉右側結構轉折",
        ],
        veto: [
          "4H K 棒仍在收實體加速反方向，尚未煞車（嚴禁左側盲目掛單）",
          "屬於舊第三招無力竭裸 K 形態（已淘汰，不得進場）",
        ],
      },
      {
        id: "5m",
        pill: "5M 進場",
        tfTag: "5M",
        headline: "5M 進場：等待反轉 BOS，回調未測 OB／OTE 掛單切入",
        summary: "大時框確認力竭後，5M 只做有 BOS 保護的右側進場，確保結構止損與 1:3R。",
        diagrams: [{ id: "rev_5m", label: "5M BOS＋OB/OTE 進場" }],
        watch: [
          "5M 出現明確反方向 BOS（破壞回調末段高／低點結構）",
          "BOS 下方／上方留有乾淨未測試 OB 與 OTE（61.8%–79%）重疊區",
        ],
        action: [
          "於未測 OB 邊緣或 OTE 61.8%–79% 掛 Limit 單進場",
          "止損設於 5M 轉折結構極端外側（-1R），目標設於 1:3R",
        ],
        veto: [
          "5M 還沒出 BOS 就搶先市價追進",
          "止損距離過大導致 1:3R 目標撞上 1H/1D 前方阻力障礙",
        ],
      },
      {
        id: "risk",
        pill: "在途風控",
        tfTag: "風控管理",
        headline: "在途風控：+0.8~1.0R 減半至 -0.5R → 首 Pivot 推 BE → 直拿 1:3R",
        summary: "動能回流靠完整 1:3R 獲利拉開期望值，在途依鐵律減風險並保本，不分批減倉。",
        diagrams: [
          { id: "rev_tl_be", label: "減半風險與推 BE" },
          { id: "rev_tl_trail", label: "1:3R 全倉止盈路徑" },
        ],
        watch: [
          "浮盈推進至 +0.8R ~ +1.0R 區間（動能脫離成本區）",
          "5M 走出第一波推進並形成首個明確回調 Pivot",
        ],
        action: [
          "抵達 +0.8R~+1.0R：先將止損上調／下調至 -0.5R，風險減半",
          "出現首個 5M Pivot：立刻將止損推至 BE（開倉價保本）",
          "維持全倉至 1:3R 目標位一次性止盈",
        ],
        veto: [
          "未到 +0.8R 就急著推 BE，容易被正常 5M 洗盤掃出",
          "1:1 或 1:1.5 時手動提早半倉／全平（破壞 1:3R 策略正期望值）",
        ],
      },
    ],
  },
  {
    id: "rev_new2",
    tabLabel: "🌊 新第二招｜順勢側未碰線",
    badge: "高質量",
    stages: [
      {
        id: "result",
        pill: "成果",
        tfTag: "1:3R 閉環",
        headline: "新第二招成果：強勢不碰線提早煞車，依然鎖定 1:3R",
        summary: "當趨勢極強、價格在紅 EMA50 順勢側尚未碰線就於 4H 力竭時，果斷用新第二招切入。",
        diagrams: [{ id: "rev_sub_2", label: "新第二招結構" }],
        watch: [
          "1D 純強動能推進，回調未碰 PDH/PDL",
          "4H 價格位於紅 EMA50 順勢側上方（多）／下方（空），未碰線即收煞車 K",
          "1H 配合貼線或形成結構支撐，5M 出 BOS 回調 OB/OTE 進場",
        ],
        action: [
          "不死等 4H 碰線錯過強勢行情，4H 順勢側力竭即切 5M 找 BOS",
          "+0.8R~+1.0R 推 -0.5R → 首個 5M Pivot 推 BE → 直拿 1:3R",
        ],
        veto: [
          "4H 離紅 EMA50 過遠且無任何力竭 K 線，硬追高／殺低",
          "上方／下方 1:3R 淨空間不足或已觸碰昨高低",
        ],
      },
      {
        id: "overview",
        pill: "總覽",
        tfTag: "四屏聯動",
        headline: "總覽：強勢趨勢下的「未碰線力竭」高質量模型",
        summary: "強勢行情常不給 4H 碰紅 EMA50 的機會，只要 4H 順勢側出現力竭＋1H 配合即可執行。",
        diagrams: [{ id: "rev_sub_2", label: "新第二招總覽" }],
        watch: [
          "4H 保持在紅 EMA50 順勢側，展現強買盤／強賣盤承接",
          "4H（1~2 根）於關鍵位提前出現長影線／釘形／吞噬煞車",
        ],
        action: [
          "確認 1D 淨空間與禁碰昨高低後，重點觀察 1H 貼線與 4H 煞車",
          "5M BOS 確認轉強後進場，風控節奏與新第一招完全一致",
        ],
        veto: [
          "沒有 4H 煞車力竭、單憑「感覺強勢」就在半空中進場",
        ],
      },
      {
        id: "1d",
        pill: "1D 定勢",
        tfTag: "1D",
        headline: "1D 定勢：強勢單邊動能＋前方 ≥ 1:1~1:1.2 淨空間",
        summary: "強勢不碰線的本質來自 1D 動能極強，但同樣受「禁碰昨高低」與淨空間約束。",
        diagrams: [{ id: "rev_d1", label: "1D 純強動能定勢" }],
        watch: [
          "1D 純強動能 K 收極端前 1/3，明顯脫離紅 EMA50",
          "回調全程不碰昨日高／低點（PDH/PDL）",
        ],
        action: [
          "確認前方最近日線／週線障礙距離足夠容納 1:3R",
        ],
        veto: [
          "上方已貼近大級別阻力或已經碰過昨日高低點",
        ],
      },
      {
        id: "1h",
        pill: "1H 回調",
        tfTag: "1H",
        headline: "1H 回調：1H 貼近紅 EMA50 蓄勢，撐住強勢結構",
        summary: "4H 雖未碰線，1H 通常會回調至紅 EMA50 附近完成小級別蓄勢。",
        diagrams: [{ id: "rev_1h", label: "1H 回調紅 EMA50" }],
        watch: [
          "1H 緩步回調貼近紅 EMA50，無暴力反殺結構",
          "1H 形成明顯底部／頂部止跌止漲小結構",
        ],
        action: [
          "以 1H 紅 EMA50 作為核心防守觀察區，對齊 4H 煞車 K",
        ],
        veto: [
          "1H 已經加速跌破／突破紅 EMA50 且無力竭跡象",
        ],
      },
      {
        id: "4h",
        pill: "4H 定招",
        tfTag: "4H",
        headline: "4H 定招（新第二招）：順勢側未碰線＋明確煞車力竭",
        summary: "與新第一招的最大差別：4H 不必碰到紅 EMA50，只要在順勢側收出煞車力竭即可。",
        diagrams: [{ id: "rev_4h", label: "4H 煞車力竭確認" }],
        watch: [
          "價格維持在 4H 紅 EMA50 順勢側（未觸及均線即止跌／止漲）",
          "4H（1~2 根）收出長影線／釘形／吞噬 K 煞車，若疊加未測 OB 更佳",
        ],
        action: [
          "確認 4H 收盤留影線／吞噬力竭後，切入 5M 等待 BOS",
        ],
        veto: [
          "4H 尚未收出煞車確認就猜底摸頂",
        ],
      },
      {
        id: "5m",
        pill: "5M 進場",
        tfTag: "5M",
        headline: "5M 進場：右側 BOS 確認，OB／OTE 掛單不追高殺低",
        summary: "因為 4H 未碰線，5M 更要嚴格等 BOS 回調未測 OB/OTE，避免買在短線高點。",
        diagrams: [{ id: "rev_5m", label: "5M BOS＋OB/OTE 進場" }],
        watch: [
          "5M 明確打出反轉 BOS 結構",
          "回調至未測 OB 或 OTE 61.8%–79% 出現縮量止穩",
        ],
        action: [
          "Limit 單進場，止損放 5M 轉折外側（-1R），目標 ≥ 1:3R",
        ],
        veto: [
          "因怕錯過強勢行情而直接市價追單，導致止損過寬、盈虧比不足 1:3R",
        ],
      },
      {
        id: "risk",
        pill: "在途風控",
        tfTag: "風控管理",
        headline: "在途風控：+0.8~1.0R 減半至 -0.5R → 首 Pivot 推 BE → 1:3R",
        summary: "強勢行情啟動快，更要嚴守 +0.8R 減風險與 Pivot 推 BE，不提早落袋。",
        diagrams: [
          { id: "rev_tl_be", label: "減半風險與推 BE" },
          { id: "rev_tl_trail", label: "1:3R 全倉止盈路徑" },
        ],
        watch: [
          "價格脫離成本達到 +0.8R~+1.0R",
          "5M 形成首個順勢推進後的高／低點 Pivot",
        ],
        action: [
          "+0.8R~+1.0R → 止損縮至 -0.5R",
          "首個 Pivot 確立 → 止損推至 BE（保本）",
          "不分批平倉，完整抱到 1:3R",
        ],
        veto: [
          "見小幅回檔就恐慌手動平倉，錯過順勢主升段",
        ],
      },
    ],
  },
  {
    id: "rev_new3",
    tabLabel: "🌊 新第三招｜單時框極簡",
    badge: "嚴控空間",
    stages: [
      {
        id: "result",
        pill: "成果",
        tfTag: "1:3R 閉環",
        headline: "新第三招成果：1H 單時框貼線力竭，精選高空間 1:3R",
        summary: "4H 結構較模糊時，只用 1H 貼紅 EMA50 力竭＋5M BOS 切入；風險略高，空間要求最嚴格。",
        diagrams: [{ id: "rev_sub_3", label: "新第三招結構" }],
        watch: [
          "1D 明確強動能且前方空間非常乾淨，未碰 PDH/PDL",
          "1H 貼近紅 EMA50 出現極明確的長影線／吞噬力竭＋OB 共振",
          "5M BOS 回調未測 OB/OTE 進場，精準鎖定 1:3R",
        ],
        action: [
          "進場後嚴格執行 +0.8R~+1.0R 推 -0.5R 與首 Pivot 推 BE",
          "若品質不如新 1/2 招，寧可降倉或直接等下一個 A+ 機會",
        ],
        veto: [
          "1D 方向模糊或 1H 煞車不夠明顯時強行使用新第三招",
          "舊第三招（無力竭條件）已正式淘汰，絕不使用",
        ],
      },
      {
        id: "overview",
        pill: "總覽",
        tfTag: "四屏聯動",
        headline: "總覽：4H 無訊號時，以 1H 貼紅 EMA50＋力竭為唯一支柱",
        summary: "新第三招少了 4H 明確結構保護，因此對 1D 淨空間與 1H 煞車質量要求更高。",
        diagrams: [{ id: "rev_sub_3", label: "新第三招總覽" }],
        watch: [
          "1D 純強動能無阻礙，且 1H 乾淨貼近紅 EMA50",
          "1H 本身具備清晰煞車力竭與未測 OB 共振",
        ],
        action: [
          "先用 1D 濾掉空間不足的盤面，再由 1H 直接對接 5M BOS",
        ],
        veto: [
          "把「看不懂的震盪盤」當成新第三招來做",
        ],
      },
      {
        id: "1d",
        pill: "1D 定勢",
        tfTag: "1D",
        headline: "1D 定勢：單邊動能清晰、前方空間極度開闊",
        summary: "沒有 4H 共振加持時，1D 的方向強度與淨空間是唯一的保護傘。",
        diagrams: [{ id: "rev_d1", label: "1D 純強動能定勢" }],
        watch: [
          "1D 收在極端前 1/3 的純強動能 K，且遠離對側障礙",
          "完全未觸碰 PDH / PDL",
        ],
        action: [
          "從嚴檢視前方 ≥ 1:1~1:1.2 淨空間與 1:3R 到達路徑",
        ],
        veto: [
          "1D 動能普通或已靠近前高前低障礙區",
        ],
      },
      {
        id: "1h",
        pill: "1H 回調",
        tfTag: "1H",
        headline: "1H 回調：貼近紅 EMA50＋清楚煞車力竭（品質要求更高）",
        summary: "因為這是單時框切入，1H 必須自己交出夠漂亮的貼線與煞車力竭。",
        diagrams: [{ id: "rev_1h", label: "1H 貼線與力竭" }],
        watch: [
          "1H 緩慢回調貼緊紅 EMA50，收長影線／釘形／吞噬 K 煞車",
          "若 1H 同時踩在未測 OB 上，可靠性顯著提升",
        ],
        action: [
          "確認 1H 煞車 K 收盤完成後再切 5M",
        ],
        veto: [
          "1H 連像樣的煞車影線都沒有就急著進場",
        ],
      },
      {
        id: "4h",
        pill: "4H 定招",
        tfTag: "4H",
        headline: "4H 定招（新第三招）：4H 暫無訊號，確認無反方向破壞即可",
        summary: "確認 4H 沒有出現反方向大動能破壞結構，將定招重心放在 1H 貼線力竭。",
        diagrams: [{ id: "rev_4h", label: "4H 結構與煞車檢查" }],
        watch: [
          "4H 雖未同步碰線或結構較發散，但未出現強烈反轉吞噬破壞 1D 方向",
          "仍須遵守「未見力竭前不掛單」鐵律",
        ],
        action: [
          "把 4H 當作環境過濾器，確認無逆勢警報後交由 1H＋5M 執行",
        ],
        veto: [
          "4H 已出現明確逆勢大實體破位（此時不該做順勢回流）",
        ],
      },
      {
        id: "5m",
        pill: "5M 進場",
        tfTag: "5M",
        headline: "5M 進場：只取高盈虧比 BOS 回調（確保 ≥ 1:3R）",
        summary: "單時框模型下，5M 進場點必須更精準，絕不放寬止損。",
        diagrams: [{ id: "rev_5m", label: "5M BOS＋OB/OTE 進場" }],
        watch: [
          "5M 明確 BOS 反轉，留有乾淨未測 OB / OTE（61.8%–79%）",
        ],
        action: [
          "嚴格掛限價單於 OB/OTE，確保止損小且 1:3R 在結構障礙內",
        ],
        veto: [
          "止損過大、1:3R 算不出來時直接放棄該單",
        ],
      },
      {
        id: "risk",
        pill: "在途風控",
        tfTag: "風控管理",
        headline: "在途風控：+0.8~1.0R 減半至 -0.5R → 首 Pivot 推 BE → 1:3R",
        summary: "嚴守減風險與 BE 紀律，保護單時框模型下的淨值曲線。",
        diagrams: [
          { id: "rev_tl_be", label: "減半風險與推 BE" },
          { id: "rev_tl_trail", label: "1:3R 全倉止盈路徑" },
        ],
        watch: [
          "浮盈到達 +0.8R~+1.0R 減風險觸發點",
          "首個 5M Pivot 成形",
        ],
        action: [
          "+0.8R~+1.0R 推止損至 -0.5R",
          "首個 Pivot 確立推 BE（保本）並抱至 1:3R",
        ],
        veto: [
          "扛單、擴大止損或在 BE 前取消止損",
        ],
      },
    ],
  },
];

function loadSavedState(): StepperState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const validPb = STEPPER_PLAYBOOKS.some((x) => x.id === p?.playbookId);
      const activeStage = Number.isFinite(p?.activeStage) ? Math.max(0, Math.min(6, Math.trunc(p.activeStage))) : 0;
      if (validPb) {
        return { playbookId: p.playbookId, activeStage };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { playbookId: "rev_new1", activeStage: 0 };
}

function saveState(st: StepperState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    // ignore storage errors
  }
}

export class StrategyReplayModal extends Modal {
  private state: StepperState;
  private options: StepperModalOptions;
  private activeDiagramIdx = 0;

  constructor(app: any, options: StepperModalOptions = {}) {
    super(app);
    this.options = options;
    this.state = loadSavedState();
  }

  private getPlaybook(): StepperPlaybook {
    return STEPPER_PLAYBOOKS.find((p) => p.id === this.state.playbookId) || STEPPER_PLAYBOOKS[0];
  }

  private getStage(): StepperStage {
    const pb = this.getPlaybook();
    const idx = Math.max(0, Math.min(pb.stages.length - 1, this.state.activeStage));
    return pb.stages[idx];
  }

  onOpen(): void {
    this.modalEl.addClass("tos-replay-modal", "tos-stepper-modal");
    this.render();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private switchPlaybook(id: string): void {
    this.state.playbookId = id;
    this.activeDiagramIdx = 0;
    saveState(this.state);
    this.render();
  }

  private switchStage(idx: number): void {
    const pb = this.getPlaybook();
    const clamped = Math.max(0, Math.min(pb.stages.length - 1, idx));
    this.state.activeStage = clamped;
    this.activeDiagramIdx = 0;
    saveState(this.state);
    this.render();
  }

  private openPbTemplate(): void {
    if (this.options.onOpenNote) {
      this.close();
      this.options.onOpenNote(PB_TEMPLATE_PATH);
      return;
    }
    const f = this.app.vault.getAbstractFileByPath(PB_TEMPLATE_PATH);
    if (f instanceof TFile) {
      this.close();
      this.app.workspace.getLeaf(false).openFile(f);
    } else {
      new Notice(`找不到模板檔案：${PB_TEMPLATE_PATH}`);
    }
  }

  private renderDiagramBox(container: HTMLElement, stage: StepperStage): void {
    const refs = stage.diagrams;
    const safeIdx = Math.max(0, Math.min(refs.length - 1, this.activeDiagramIdx));
    const currentRef = refs[safeIdx];
    const item = { id: currentRef.id };
    const spec: DiagramSpec | null = resolveDiagramSpec(item);

    const head = container.createDiv({ cls: "tos-stepper-vis-head" });
    const leftMeta = head.createDiv({ cls: "tos-stepper-vis-meta" });
    if (spec?.imgCode) {
      leftMeta.createSpan({ cls: "tos-diag-code-pill", text: spec.imgCode });
    }
    leftMeta.createSpan({ cls: "tos-stepper-vis-title", text: spec?.title || currentRef.label });

    const rightActs = head.createDiv({ cls: "tos-stepper-vis-acts" });
    if (refs.length > 1) {
      refs.forEach((r, i) => {
        const sw = rightActs.createEl("button", {
          cls: `tos-stepper-chip ${i === safeIdx ? "is-active" : ""}`,
          text: r.label,
        });
        sw.onclick = () => {
          this.activeDiagramIdx = i;
          this.render();
        };
      });
    }

    if (spec) {
      const notes = resolveDiagramNotes(spec.source);
      if (notes.length > 0 && this.options.onOpenNote) {
        const n = notes[0];
        const noteBtn = rightActs.createEl("button", {
          cls: "tos-stepper-chip",
          text: "📄 筆記",
          title: n.notePath,
        });
        noteBtn.onclick = () => {
          this.close();
          this.options.onOpenNote?.(n.notePath);
        };
      }
      const jumps = resolveDiagramVideoJumps(spec.source);
      if (jumps.length > 0) {
        rightActs.createSpan({
          cls: "tos-stepper-chip",
          text: `▶ ${jumps[0].timeLabel}`,
          title: `${jumps[0].courseLabel} ${jumps[0].timeLabel}：${jumps[0].topic}`,
        });
      }
    }

    const body = container.createDiv({ cls: "tos-stepper-vis-body" });
    if (!spec) {
      body.createDiv({ cls: "tos-diag-placeholder", text: `暫無對應圖解 (${currentRef.id})` });
      return;
    }

    const resolvedImgSrc = resolveAutoImagePath(this.app, item, spec);
    const resolvedSvg = !resolvedImgSrc ? resolveAutoSvgContent(this.app, item, spec) : "";
    const activeSpec: DiagramSpec = resolvedSvg ? { ...spec, svg: resolvedSvg } : spec;

    if (resolvedImgSrc) {
      const img = body.createEl("img", { cls: "tos-stepper-img" });
      img.src = resolvedImgSrc;
      img.alt = activeSpec.title;
    } else if (activeSpec.svg) {
      body.innerHTML = activeSpec.svg;
    } else {
      body.createDiv({ cls: "tos-diag-placeholder", text: `請放入 ${activeSpec.imgCode || currentRef.id}.svg / .png` });
    }

    if (activeSpec.caption) {
      container.createDiv({ cls: "tos-stepper-vis-cap", text: activeSpec.caption });
    }
  }

  private renderCheckGroup(
    parent: HTMLElement,
    cls: string,
    title: string,
    items: string[]
  ): void {
    const box = parent.createDiv({ cls: `tos-stepper-card ${cls}` });
    box.createDiv({ cls: "tos-stepper-card-t", text: title });
    const ul = box.createEl("ul", { cls: "tos-stepper-list" });
    for (const line of items) {
      ul.createEl("li", { text: line });
    }
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();

    const pb = this.getPlaybook();
    const stage = this.getStage();
    const total = pb.stages.length;

    const shell = contentEl.createDiv({ cls: "tos-stepper-shell" });

    // Top bar: New Setups 1/2/3 + PB actions
    const topBar = shell.createDiv({ cls: "tos-stepper-top" });
    const pbGroup = topBar.createDiv({ cls: "tos-stepper-pb-grp" });
    for (const item of STEPPER_PLAYBOOKS) {
      const btn = pbGroup.createEl("button", {
        cls: `tos-stepper-chip ${item.id === pb.id ? "is-active" : ""}`,
        text: item.tabLabel,
      });
      btn.onclick = () => this.switchPlaybook(item.id);
    }

    const actionGroup = topBar.createDiv({ cls: "tos-stepper-act-grp" });
    if (this.options.onCreatePb) {
      const createBtn = actionGroup.createEl("button", {
        cls: "tos-stepper-btn is-primary",
        text: "🎯 建立 PB 案例卡",
        title: "使用最新 A+ 案例逐步拆解模板建立 Playbook 筆記",
      });
      createBtn.onclick = () => {
        this.close();
        this.options.onCreatePb?.();
      };
    }
    const tplBtn = actionGroup.createEl("button", {
      cls: "tos-stepper-btn",
      text: "📄 PB 模板",
      title: PB_TEMPLATE_PATH,
    });
    tplBtn.onclick = () => this.openPbTemplate();

    // Step navigation bar (no "STEP" prefix)
    const navBar = shell.createDiv({ cls: "tos-stepper-nav" });
    const stepPills = navBar.createDiv({ cls: "tos-stepper-pills" });
    pb.stages.forEach((st, idx) => {
      const pill = stepPills.createEl("button", {
        cls: `tos-stepper-pill ${idx === this.state.activeStage ? "is-active" : ""}`,
        text: st.pill,
      });
      pill.onclick = () => this.switchStage(idx);
    });

    const pager = navBar.createDiv({ cls: "tos-stepper-pager" });
    const prevBtn = pager.createEl("button", {
      cls: "tos-stepper-btn",
      text: "← 上步",
    });
    prevBtn.disabled = this.state.activeStage <= 0;
    prevBtn.onclick = () => this.switchStage(this.state.activeStage - 1);

    pager.createSpan({
      cls: "tos-stepper-counter",
      text: `${this.state.activeStage + 1} / ${total}`,
    });

    const nextBtn = pager.createEl("button", {
      cls: "tos-stepper-btn is-primary",
      text: "下步 →",
    });
    nextBtn.disabled = this.state.activeStage >= total - 1;
    nextBtn.onclick = () => this.switchStage(this.state.activeStage + 1);

    // Header summary
    const hdr = shell.createDiv({ cls: "tos-stepper-hdr" });
    const badges = hdr.createDiv({ cls: "tos-stepper-badges" });
    badges.createSpan({ cls: "tos-stepper-tf", text: stage.tfTag });
    badges.createSpan({ cls: "tos-stepper-badge", text: pb.badge });
    hdr.createDiv({ cls: "tos-stepper-headline", text: stage.headline });
    hdr.createDiv({ cls: "tos-stepper-summary", text: stage.summary });

    // Main 2-column content: Checklist (left) + Verified SVG Diagram (right)
    const main = shell.createDiv({ cls: "tos-stepper-main" });
    const leftCol = main.createDiv({ cls: "tos-stepper-left" });
    this.renderCheckGroup(leftCol, "is-watch", "🟢 看圖條件", stage.watch);
    this.renderCheckGroup(leftCol, "is-action", "⚡ 執行動作", stage.action);
    this.renderCheckGroup(leftCol, "is-veto", "🔴 否決紅線", stage.veto);

    const rightCol = main.createDiv({ cls: "tos-stepper-right" });
    this.renderDiagramBox(rightCol, stage);
  }
}

export const StrategyStepperModal = StrategyReplayModal;

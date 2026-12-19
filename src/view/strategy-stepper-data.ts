export interface StepperDiagramRef {
  id: string;
  label: string;
}

export interface StepperStage {
  id: string;
  /** 同一軌多招共用（編輯覆寫改存到 `<commonKey>::<stageId>`） */
  common?: boolean;
  pill: string;
  tfTag: string;
  headline: string;
  summary: string;
  diagrams: StepperDiagramRef[];
  watch: string[];
  action: string[];
  veto: string[];
}

export interface StepperPlaybook {
  id: string;
  /** 共用步驟的覆寫鍵前綴，例如 rev_common */
  commonKey?: string;
  trackId: "reversion" | "squeeze" | "liquidity";
  trackLabel: string;
  tabLabel: string;
  badge: string;
  stages: StepperStage[];
}

/**
 * 實戰拆解專用「新圖」。圖檔由主人自行生成後，放入以下任一路徑即自動顯示（檔名 = 下方 key）：
 *   <Vault>/02_實戰練功與交易帳本/4_A+圖庫_PB/策略圖解/<key>.svg 或 .png/.jpg/.webp
 * 尚未放入時，改用 fallback 指定的既有內建圖暫代，不會出現空白。
 * 之後要改標題、說明或暫代圖，直接改這裡。
 */
export interface StepperExtraDiagram {
  title: string;
  caption: string;
  fallback: string;
}

export const STEPPER_EXTRA_DIAGRAMS: Record<string, StepperExtraDiagram> = {
  rev_1d_bias: {
    title: "日線偏向與結構",
    caption: "判：前根已收盤日 K 收極端前 1/3，推離紅 EMA50；做：確認日線偏向與結構再往下看",
    fallback: "rev_d1",
  },
  rev_1d_rr: {
    title: "以終為始與空間",
    caption: "判：先量前方障礙與空間，預留 ≥ 1:3R 才值得往小時框找進場",
    fallback: "rev_5m",
  },
  rev_5m_entry: {
    title: "5M 破位進場鐵律",
    caption: "做：5M 碴結構（BOS）後，回調未測 OB（可切 3M）或 OTE 61.8%～79% 掛限價",
    fallback: "rev_5m",
  },
  rev_5m_bonus: {
    title: "高勝率加分濾網",
    caption: "判：先見 4H/1H 長影線或吞噬；有亞盤假突破為高勝率加分，無仍常規做",
    fallback: "rev_tl_entry",
  },
  rev_5m_risk: {
    title: "0.5R 砍半與防禦",
    caption: "做：達 0.8~1.0R 拉近止損砍半至 -0.5R（倉位不變）；禁：動能回流嚴禁過早部分平倉",
    fallback: "rev_tl_be",
  },
  rev_5m_trail: {
    title: "移動止損最大化",
    caption: "做：首個 Pivot 推平價保護（BE），再沿 1H EMA50 後方移損，不設固定止盈天花板",
    fallback: "rev_tl_trail",
  },
  sq_5m_main: {
    title: "5M 起步由下而上",
    caption: "做：5M 找 15～100 根窄箱 → 15M/1H 驗 8/21 EMA 順排貼 8EMA → 4H/1D 定止盈與障礙",
    fallback: "sq_tf_5m",
  },
  sq_mgmt: {
    title: "1.2R 減倉與四階鎖利",
    caption: "做：觸 +1.2R 先平 25% 並移損鎖 +0.3R；4R 斐波鎖 75%，大起飛改跟 M15 EMA21",
    fallback: "sq_tl_be",
  },
};

function buildReversionStages(
  setupId: "rev_sub_1" | "rev_sub_2" | "rev_sub_3",
  setupName: string,
  badgeDesc: string,
  overviewDiagLabel: string,
  d4Watch: string[],
  d4Summary: string
): StepperStage[] {
  return [
    {
      id: "result",
      pill: "成果",
      tfTag: "1:3R 閉環",
      headline: `${setupName}成果：對齊標準四時框，穩健執行 1:3R 閉環`,
      summary: `${badgeDesc}。全程只看紅 EMA50，確保 1D 淨空間與 4H/1H 煞車力竭後，5M BOS 進場直拿 1:3R。`,
      diagrams: [
        { id: setupId, label: setupName },
        { id: "rev_tl_trail", label: "三階移動止損" },
      ],
      watch: [
        "1D 純強動能推離紅 EMA50，回調全程未碰昨高低（PDH/PDL）",
        ...d4Watch,
        "5M BOS 回調未測 OB（可切 3M）／OTE（61.8%–79%）進場",
      ],
      action: [
        "浮盈 +0.8R～+1.0R 先將止損縮至 -0.5R（風險砍半）",
        "首個 5M Pivot 形成後推進至 BE（保本），並依 1H EMA50 三階移損追蹤",
        "目標 ≥ 1:3R，不分批平倉，交由移動止損直到打破 1H 結構才離場",
      ],
      veto: [
        "任一時框回調先掃過昨日高低點（PDH/PDL）直接放棄",
        "前方 1:1～1:1.2 淨空間內緊貼大結構障礙物",
      ],
    },
    {
      id: "overview",
      pill: "總覽",
      tfTag: "標準四分屏",
      headline: "總覽：1D 定勢 → 1H 慢調 → 4H 定招力竭 → 5M 精準切入",
      summary: "打開標準四分屏（1D / 4H / 1H / 5M）與唯一紅 EMA50，自上而下完成過濾。",
      diagrams: [
        { id: "rev_tf_4", label: "REV-01 四分屏" },
        { id: setupId, label: overviewDiagLabel },
      ],
      watch: [
        "全程只使用紅色 EMA50 作為動能回流主軸（不用藍 EMA20）",
        "先確認 1D 空間與禁碰昨高低，再對齊 1H/4H 回調型態",
      ],
      action: [
        "於 1D 標記 PDH/PDL 紅線與前方第一障礙距離",
        "4H/1H 到位並出現煞車力竭後，切入 5M 等待反轉 BOS",
      ],
      veto: [
        "大時框尚未收出煞車力竭前，嚴禁左側提前掛單接刀",
        "原第三招（無力竭裸 K）已永久淘汰（勝率 38%），不得使用",
      ],
    },
    {
      id: "1d",
      common: true,
      pill: "1D 定勢",
      tfTag: "1D",
      headline: "1D 定勢：純強動能 K 收極端前 1/3，前方淨空間充足",
      summary: "視覺三分法確認日線單邊動能推離紅 EMA50，且前方無緊貼障礙阻擋。",
      diagrams: [
        { id: "rev_1d_bias", label: "REV-01 日線偏向與結構" },
        { id: "rev_1d_rr", label: "REV-02 以終為始與空間" },
      ],
      watch: [
        "基準 K 線實體飽滿，收盤落在極端前 1/3",
        "價格回調時，未曾觸及昨日高點（多）／低點（空）",
      ],
      action: [
        "畫出 PDH / PDL 禁碰線，確認 ≥ 1:1~1:1.2 淨空間",
      ],
      veto: [
        "日線呈十字星震盪或回調已先碰觸 PDH / PDL",
      ],
    },
    {
      id: "1h",
      pill: "1H 回調",
      tfTag: "1H",
      headline: "1H 回調：0721 新規 — 慢速縮量貼紅 EMA50 且不碰昨高低",
      summary: "1H 緩步階梯式回調代表原趨勢穩健；若急殺 V 反無減速則直接否決。",
      diagrams: [{ id: "rev_1h", label: "REV-03 1H 回調" }],
      watch: [
        "1H 緩坡階梯回調貼近紅 EMA50，未跌破／突破 1D 起漲起跌點",
        "嚴格遵守 0721 新規：回調過程不碰昨日高低位",
      ],
      action: [
        "觀察 1H 貼線後是否出現長影線／吞噬減速訊號",
      ],
      veto: [
        "1H 連續大實體急殺貫穿紅 EMA50 且無煞車跡象",
      ],
    },
    {
      id: "4h",
      pill: "4H 定招",
      tfTag: "4H",
      headline: `4H 定招（${setupName}）：煞車力竭確認（疊加未測 OB 更佳）`,
      summary: d4Summary,
      diagrams: [
        { id: "rev_4h", label: "REV-04 煞車力竭" },
        { id: setupId, label: setupName },
        { id: "rev_sub_ban", label: "REV-09 淘汰警示" },
      ],
      watch: [
        ...d4Watch,
        "4H（1~2 根）出現長影線、釘形或吞噬 K 煞車力竭（疊加未測 OB 為質量加分）",
      ],
      action: [
        "確認 4H 收盤完成煞車力竭後，標記 OB／關鍵區間，切換至 5M",
      ],
      veto: [
        "未見力竭前不掛單；原第三招已永久淘汰，絕不硬做",
      ],
    },
    {
      id: "5m",
      common: true,
      pill: "5M 進場",
      tfTag: "5M / 3M",
      headline: "5M 進場：等 BOS 破壞結構，回調未測 OB（可切 3M）／OTE ≥ 1:3R",
      summary: "只在右側 BOS 確認後掛限價單於未測 OB 或 OTE 61.8%–79%，確保止損小、目標達 1:3R。",
      diagrams: [
        { id: "rev_5m_entry", label: "REV-05 5M 破位進場鐵律" },
        { id: "rev_5m_bonus", label: "REV-06 高勝率加分濾網" },
        { id: "rev_5m_risk", label: "REV-07 0.5R 砍半與防禦" },
        { id: "rev_5m_trail", label: "REV-08 移動止損最大化" },
      ],
      watch: [
        "5M 出現明確反方向 BOS 結構破壞",
        "回調區間保留乾淨未測 OB（必要時切 3M 精準化）與 OTE 61.8%–79%",
        "加分項：先見 4H/1H 長影線或吞噬，有亞盤假突破為高勝率加分，無仍常規做",
      ],
      action: [
        "於 OB 邊緣或 OTE 掛 Limit 單，止損置於結構極端外側（-1R）",
        "進場後：+0.8~1.0R 砍半至 -0.5R，首個 Pivot 推 BE，沿 1H EMA50 移損（詳見「在途風控」）",
      ],
      veto: [
        "未出 BOS 前搶先市價追進，或 1:3R 目標撞上大結構障礙",
      ],
    },
    {
      id: "risk",
      pill: "在途風控",
      tfTag: "風控管理",
      headline: "在途風控：+0.8~1.0R 砍半至 -0.5R → 首 Pivot 推 BE → 8H 時間止損",
      summary: "風險先砍半再保本，配合 1H EMA50 三階追蹤；若橫盤 8 小時無動能則主動離場。",
      diagrams: [
        { id: "rev_tl_be", label: "REV-11 砍半-0.5R" },
        { id: "rev_tl_trail", label: "REV-12 BE與移動止損" },
        { id: "rev_tl_time_exit", label: "REV-13 8H時間離場" },
      ],
      watch: [
        "浮盈達 +0.8R ~ +1.0R（脫離成本區）",
        "首個 5M Pivot 成立；或持倉超過 8 小時仍在橫盤無動能",
      ],
      action: [
        "+0.8~1.0R 拉近止損至 -0.5R（倉位不變、風險砍半）",
        "首個 Pivot 推 BE（保本）並依 1H EMA50 追蹤至 1:3R；橫盤逾 8 小時主動平倉",
      ],
      veto: [
        "未達 +0.8R 就急著推 BE 被洗盤掃出，或提早分批減倉破壞 1:3R 期望值",
      ],
    },
  ];
}

export const STEPPER_PLAYBOOKS: StepperPlaybook[] = [
  // =========================================================================
  // 軌 A：動能回流 (REV-01 .. REV-13)
  // =========================================================================
  {
    id: "rev_new1",
    trackId: "reversion",
    commonKey: "rev_common",
    trackLabel: "🌊 軌 A｜動能回流",
    tabLabel: "🌊動能回流.1｜雙時框共振",
    badge: "勝率最高",
    stages: buildReversionStages(
      "rev_sub_1",
      "新第一招",
      "1H 與 4H 同時回調貼近紅 EMA50，雙時框共振勝率最高",
      "REV-06 新第一招",
      ["1H 與 4H 同步回調貼近紅 EMA50，形成時間與空間雙重共振"],
      "1H 與 4H 雙碰紅 EMA50 並出現煞車力竭，是動能回流最優先執行的標準型態。"
    ),
  },
  {
    id: "rev_new2",
    trackId: "reversion",
    commonKey: "rev_common",
    trackLabel: "🌊 軌 A｜動能回流",
    tabLabel: "🌊動能回流.2｜順勢側未碰線",
    badge: "強勢高質",
    stages: buildReversionStages(
      "rev_sub_2",
      "新第二招",
      "1H 回調 EMA50、4H 維持在順勢側未碰線即煞車力竭",
      "REV-07 新第二招",
      ["1H 回調貼近紅 EMA50，4H 位於紅 EMA50 順勢側（不硬等碰線）"],
      "強勢趨勢常不給 4H 碰線機會；只要 4H 在順勢側提前煞車力竭＋1H 貼線即可切入。"
    ),
  },
  {
    id: "rev_new3",
    trackId: "reversion",
    commonKey: "rev_common",
    trackLabel: "🌊 軌 A｜動能回流",
    tabLabel: "🌊動能回流.3｜單時框反側",
    badge: "嚴控空間",
    stages: buildReversionStages(
      "rev_sub_3",
      "新第三招",
      "1H 回調 EMA50、4H 在反側（偏逆勢），需嚴格篩選 1D 空間",
      "REV-08 新第三招",
      ["1H 回調貼近紅 EMA50 煞車力竭，4H 處於反側（需更嚴格檢視 1D 淨空間）"],
      "少了 4H 順勢保護，必須確認 1D 動能與前方淨空間極度開闊且 1H 力竭訊號夠乾淨。"
    ),
  },

  // =========================================================================
  // 軌 B：動能壓縮破位 (BRK-01 .. BRK-15)
  // =========================================================================
  {
    id: "sq_main",
    trackId: "squeeze",
    trackLabel: "⚡ 軌 B｜壓縮破位",
    tabLabel: "⚡動能壓縮破位",
    badge: "1:4 斐波鎖利",
    stages: [
      {
        id: "result",
        pill: "成果",
        tfTag: "4R 閉環",
        headline: "壓縮破位成果：抓準 0721 合法破位路徑，鎖定 4R 斐波目標",
        summary: "涵蓋「① 內縮直破昨高低」「② 外側二次壓縮」「③ 假破回內反轉」與「逆大框短打」，以 4R 為終極鎖利目標。",
        diagrams: [
          { id: "sq_sub_1", label: "BRK-07 ①內縮直破" },
          { id: "sq_sub_2", label: "BRK-08 ②二次壓縮" },
          { id: "sq_sub_3", label: "BRK-09 ③假破反轉" },
          { id: "sq_sub_4", label: "BRK-10 逆大框短打" },
        ],
        watch: [
          "15～100 根窄幅箱體收斂，8/21 EMA 順向排列蓄勢",
          "確認屬於 0721 三大合法破位路徑之一（或逆大框短打至 OB）",
        ],
        action: [
          "破位 K 撕裂最長影線並收盤於外側後，掛 Limit 單進場",
          "+1.2R 推至零風險保本，4R 斐波分段鎖利",
        ],
        veto: [
          "純內部震盪未破關鍵邊界（BRK-11：100% 跳過）",
          "重大數據公布前或緊貼 4H 200SMA 障礙位",
        ],
      },
      {
        id: "overview",
        pill: "時框與路徑",
        tfTag: "5 時框聯動",
        headline: "總覽：5M / 15M 起步 5 時框分工 ＋ 0721 三大合法路徑",
        summary: "熟練者可用 5M 起步、新手推薦 15M 起步；所有進場必須對上 0721 三大合法破位路徑。",
        diagrams: [
          { id: "sq_tf_5m", label: "BRK-01 5M起步" },
          { id: "sq_tf_15m", label: "BRK-02 15M起步" },
          { id: "sq_path", label: "BRK-03 合法路徑" },
        ],
        watch: [
          "由下而上 5 時框聯動確認大框沒有緊貼逆向障礙",
          "明確對齊路徑 ① 內縮直破、② 二次壓縮、或 ③ 假破反轉",
        ],
        action: [
          "依自身節奏選擇 5M 或 15M 作為箱體執行基準時框",
        ],
        veto: [
          "找不到明確歸屬路徑就憑感覺追突破",
        ],
      },
      {
        id: "5m",
        pill: "5M 起步",
        tfTag: "5M 起步",
        headline: "5M 起步：由下而上找窄箱，+1.2R 減倉後依 4R 斐波鎖利",
        summary: "5M 找窄箱、大框驗證再定障礙；觸 +1.2R 先減倉。",
        diagrams: [
          { id: "sq_5m_main", label: "BRK-01 5M 起步由下而上" },
          { id: "sq_mgmt", label: "BRK-02 1.2R 減倉與四階鎖利" },
        ],
        watch: [
          "5M 找 15～100 根窄箱，15M/1H 驗 8/21 EMA 順排且貼 8EMA",
          "4H/1D 確認止盈空間與前方障礙",
        ],
        action: [
          "觸 +1.2R 先平 25% 並移損鎖 +0.3R",
          "4R 斐波鎖 75%，大起飛改跟 M15 EMA21",
        ],
        veto: [
          "5M 短線嚴禁過夜；98% 人禁用 1M，必與動能回流獨立帳戶",
        ],
      },
      {
        id: "box",
        pill: "窄箱識別",
        tfTag: "箱體收斂",
        headline: "箱體識別：15～100 根 K 線窄箱收斂 ＋ 8/21 EMA 順排",
        summary: "窄箱累積時間夠長（15~100 根）且 8/21 EMA 呈順勢貼合排列，破位才具爆發力。",
        diagrams: [{ id: "sq_box", label: "BRK-04 窄箱+EMA" }],
        watch: [
          "箱體波動逐步收窄，K 線數量落在 15～100 根區間",
          "8/21 EMA 緊貼箱體並呈順向擴散準備",
        ],
        action: [
          "精準畫出箱體上下沿與最長影線邊界，等待收盤突破",
        ],
        veto: [
          "箱體過寬或 K 線數不足 15 根的假收斂",
        ],
      },
      {
        id: "entry",
        pill: "破位掛單",
        tfTag: "觸發執行",
        headline: "破位掛單：撕裂最長影線收盤 → 掛 Limit ＋ 2K / 1:1.2 撤單鐵律",
        summary: "必須收盤撕裂箱體最長影線才掛 Limit 單；若 2 根 K 沒成交或先跑出 1:1.2 立刻撤單。",
        diagrams: [
          { id: "sq_brk", label: "BRK-05 撕裂+Limit" },
          { id: "sq_tl_limit", label: "BRK-12 2K撤單鐵律" },
        ],
        watch: [
          "破位 K 收盤實體明確站上／跌破箱體最長影線極端",
          "掛 Limit 單後計算後續 2 根 K 線反應與運行距離",
        ],
        action: [
          "收盤確認後立即於回測位置掛 Limit 單",
          "超過 2 根 K 線未成交或價格已先奔出 1:1.2，果斷撤單不追",
        ],
        veto: [
          "盤中未收盤就搶先市價追單，或撤單鐵律觸發後硬追",
        ],
      },
      {
        id: "veto",
        pill: "障礙與禁做",
        tfTag: "紅線濾網",
        headline: "障礙與禁做：數據避雷、避開 4H 200SMA、純內部震盪 100% 跳過",
        summary: "破位最怕撞牆與消息面掃盤，4H 200SMA 與純內部震盪是絕對禁區。",
        diagrams: [
          { id: "sq_obs", label: "BRK-06 障礙避雷" },
          { id: "sq_sub_ban", label: "BRK-11 內部震盪禁做" },
        ],
        watch: [
          "前方是否有 4H 200SMA 緊貼阻擋破位空間",
          "是否處於昨日高低點純內部來回震盪（無實質破位）",
        ],
        action: [
          "高衝擊數據前空倉觀望，避開雙向流動性掃盤",
        ],
        veto: [
          "純內部震盪無條件跳過（100% 不做）",
        ],
      },
      {
        id: "risk",
        pill: "保本與鎖利",
        tfTag: "在途風控",
        headline: "保本鎖利：+1.2R 推零風險點 → 4R 斐波分段鎖利與四大主觀處置",
        summary: "突破單節奏極快，+1.2R 即鎖定零風險，並依 4R 斐波結構分段兌現利潤。",
        diagrams: [
          { id: "sq_tl_be", label: "BRK-13 +1.2R保本" },
          { id: "sq_tl_4r", label: "BRK-14 4R分段鎖利" },
        ],
        watch: [
          "破位後順利推進至 +1.2R 零風險臨界點",
          "觀察 4R 斐波目標位與沿途動能衰減訊號",
        ],
        action: [
          "+1.2R 立即推 BE 鎖死零風險",
          "依 4R 斐波分段鎖利，遇四大主觀撤退訊號果斷減倉／離場",
        ],
        veto: [
          "已經過 +1.2R 卻未保護導致原本獲利單打回止損",
        ],
      },
      {
        id: "rules",
        pill: "帳戶鐵律",
        tfTag: "停盤與分帳",
        headline: "紀律紅線：不過夜、停盤熔斷與獨立分帳管理",
        summary: "壓縮破位屬高爆發日內策略，必須嚴守不過夜與獨立分帳風控，絕不混帳扛單。",
        diagrams: [{ id: "sq_tl_rule", label: "BRK-15 分帳與熔斷" }],
        watch: [
          "接近收盤／換日線動能停滯，或單日觸及連虧熔斷線",
        ],
        action: [
          "嚴格執行日內不過夜，觸發停盤線立刻關軟體離場",
          "與動能回流帳戶獨立分帳，避免心理與淨值互相干擾",
        ],
        veto: [
          "虧損單硬留過夜期待奇蹟，或跨策略混用倉位額度",
        ],
      },
    ],
  },

  // =========================================================================
  // 軌 C：流動性雙向系統 (LIQ-01 .. LIQ-15)
  // =========================================================================
  {
    id: "liq_main",
    trackId: "liquidity",
    trackLabel: "💧 軌 C｜流動性",
    tabLabel: "💧 流動性雙向",
    badge: "外側掃蕩 ≥1:2R",
    stages: [
      {
        id: "result",
        pill: "成果",
        tfTag: "≥1:2R 閉環",
        headline: "流動性成果：只在外側做高盈虧比掃蕩／真破位，重塑機率大腦",
        summary: "結合 D1 外部區間與 1H 訂單流，在區間外側捕捉 PO3/雙掃/真破位，並嚴守止損留白與動態保本。",
        diagrams: [
          { id: "v7_sub_1", label: "LIQ-07 六大微觀" },
          { id: "v7_sub_2", label: "LIQ-08 真破位" },
          { id: "v7_sub_3", label: "LIQ-09 1H簡化" },
          { id: "v7_sub_4", label: "LIQ-10 EMA加倉" },
        ],
        watch: [
          "D1 外部高低區間清楚，價格明確來到區間外側流動性池",
          "出現右側掃蕩收回（PO3/雙掃）或大實體真破位確認",
        ],
        action: [
          "以外側止損反推入場點，確保盈虧比 ≥ 1:2R",
          "依動態保本（BE）與遇阻分批落袋執行，個人帳可採 10/20 EMA 加倉",
        ],
        veto: [
          "在中軸區間來回內耗、或僅憑單一 PDH 盲目逆勢摸頂",
        ],
      },
      {
        id: "overview",
        pill: "雙時框總覽",
        tfTag: "標準 / 日內",
        headline: "總覽：標準雙時框（D1+1H）與日內等價（4H+30M+5M）",
        summary: "大架構看 D1 區間配 1H Order Flow；日內高頻可等價切換至 4H 區間＋30M 訂單流＋5M 觸發。",
        diagrams: [
          { id: "v7_tf_std", label: "LIQ-01 標準雙時框" },
          { id: "v7_tf_intra", label: "LIQ-02 日內等價" },
        ],
        watch: [
          "先定義清楚本筆交易採用「標準雙時框」還是「日內等價」",
        ],
        action: [
          "標準流：D1 劃定外部區間 → 1H 追蹤訂單流方向與流動性目標",
        ],
        veto: [
          "交易中途隨意切換時框標準（例如 5M 進場卻用 D1 扛單）",
        ],
      },
      {
        id: "range",
        pill: "區間定位",
        tfTag: "D1 + 1H",
        headline: "區間定位：D1 外部高低區間 ＋ 1H Order Flow 指向",
        summary: "確定市場正在獵殺哪一側的外部流動性，以及 1H 訂單流主導方向。",
        diagrams: [{ id: "v7_range", label: "LIQ-03 區間與訂單流" }],
        watch: [
          "D1 明顯外部高點（BSL）與外部低點（SSL）邊界",
          "1H Order Flow 結構延續或轉折意圖",
        ],
        action: [
          "只標註區間「最外側」流動性池，耐心等待價格到位",
        ],
        veto: [
          "區間邊界模糊、高低點重疊無法辨識外部目標",
        ],
      },
      {
        id: "outer",
        pill: "外側黃金法則",
        tfTag: "絕不進中軸",
        headline: "外側法則：只在區間外側獵殺進場，嚴禁中軸內耗與單看 PDH",
        summary: "中軸是散戶被雙巴的絞肉機；流動性系統 90% 的勝算來自「只做外側」。",
        diagrams: [
          { id: "v7_outer", label: "LIQ-04 外側黃金法則" },
          { id: "v7_sub_ban", label: "LIQ-11 中軸禁做" },
        ],
        watch: [
          "價格必須真實觸及或刺穿外部流動性邊界",
        ],
        action: [
          "價格還在區間 30%–70% 中軸地帶時，雙手離開滑鼠純觀察",
        ],
        veto: [
          "在中軸猜方向開單，或只看單一 PDH 不看整體區間訂單流（嚴禁）",
        ],
      },
      {
        id: "pattern",
        pill: "右側型態",
        tfTag: "掃蕩 / 破位",
        headline: "右側確認：掃蕩收回（PO3/雙掃/1H經典K）或大實體真破位",
        summary: "不做左側盲目猜頂底，一律等右側出現流動性收回或真破位實體確認。",
        diagrams: [
          { id: "v7_pat", label: "LIQ-05 右側確認" },
          { id: "v7_sub_1", label: "LIQ-07 六大微觀" },
          { id: "v7_sub_2", label: "LIQ-08 真破位" },
          { id: "v7_sub_3", label: "LIQ-09 1H經典K" },
        ],
        watch: [
          "反轉型：掃蕩外側後快速收回區間內（PO3 / 雙掃 / 1H 吞噬長影）",
          "延續型：大實體強動能真破位並站穩外側",
        ],
        action: [
          "依時間與專注度選擇 5M 微觀形態或 1H 經典 K 簡化進場",
        ],
        veto: [
          "外側尚未出現收回或站穩訊號就搶先左側逆勢摸頂／抄底",
        ],
      },
      {
        id: "rr",
        pill: "止損與 RR",
        tfTag: "≥ 1:2R 反推",
        headline: "止損與 RR：外側止損留白防甩尾，反推入場確保 ≥ 1:2R",
        summary: "止損必須放在流動性極端外側並留出點差緩衝；若反推盈虧比不到 1:2R 則放棄。",
        diagrams: [
          { id: "v7_rr", label: "LIQ-06 止損反推RR" },
          { id: "v7_tl_rr", label: "LIQ-12 留白與不重進" },
        ],
        watch: [
          "結構止損距離對比區間對側目標，是否滿足 ≥ 1:2R（安全損門檻 ≥ 1:1.3R）",
        ],
        action: [
          "止損外側適度留白防二次甩尾掃損",
          "若不幸被掃損，嚴格執行「不原地立刻重進」冷靜規則",
        ],
        veto: [
          "盈虧比低於 1:2R 仍硬做，或被掃後情緒化原地加倍重進",
        ],
      },
      {
        id: "manage",
        pill: "保本與試煉",
        tfTag: "風控與百單",
        headline: "風控與試煉：動態 BE＋遇阻分批、10/20 EMA 加倉、百筆小真倉重塑大腦",
        summary: "遇前方關鍵阻力適時分批鎖利＋推 BE；高階個人帳可搭 10/20 EMA 加倉，並以百筆小真倉建立機率思維。",
        diagrams: [
          { id: "v7_tl_be", label: "LIQ-13 動態保本分批" },
          { id: "v7_tl_add", label: "LIQ-14 EMA加倉" },
          { id: "v7_tl_100", label: "LIQ-15 百筆試煉" },
        ],
        watch: [
          "推進途中遇關鍵結構阻力或內部高／低點",
          "個人帳順勢回調 10/20 EMA 再次轉強訊號（僅限個人帳）",
        ],
        action: [
          "遇阻先分批落袋並推進動態 BE，餘倉看對側流動性目標",
          "以 100 筆固定小風險真倉累積統計樣本，戒掉單筆得失心",
        ],
        veto: [
          "自營考試／考核帳違規使用高階加倉，或因 1~2 筆連虧就擅自改系統",
        ],
      },
    ],
  },
];

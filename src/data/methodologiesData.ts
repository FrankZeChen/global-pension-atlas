import {
  AssetClassKey,
  MethodologyId,
  PensionEntity,
} from '../types/pension';
import { ASSET_CLASSES } from './assetClasses';
import { getSnapshotForYear, YEARS } from '../utils/analytics';

export interface AllocationMethodologyMeta {
  id: MethodologyId;
  code: string;
  nameCn: string;
  nameEn: string;
  taglineCn: string;
  corePhilosophyCn: string;
  decisionFlowCn: string[];
  strengthsCn: string[];
  challengesCn: string[];
  color: string;
  radarScores: {
    flexibility: number;
    liabilityMatch: number;
    governanceDemand: number;
    illiquidityBudget: number;
    costEfficiency: number;
  };
  modelWeights: Record<AssetClassKey, number>;
  representativeIds: string[];
}

export interface BacktestYearPoint {
  year: number;
  returnPct: number;
  nav: number;
}

export interface BacktestMetrics {
  yearly: BacktestYearPoint[];
  cagrPct: number;
  volatilityPct: number;
  sharpe: number;
  maxDrawdownPct: number;
  calmar: number;
  winRatePct: number;
  cumulativeReturnPct: number;
}

export interface EmpiricalMethodologyStats extends BacktestMetrics {
  methodId: MethodologyId;
  cohortCount: number;
  cohortAumBillion: number;
  avgAllocation2025: Record<AssetClassKey, number>;
  cohortIds: string[];
}

export type StressScenarioId = 'stagflation2022' | 'recessionCut' | 'techBoom';

export interface StressScenarioMeta {
  id: StressScenarioId;
  nameCn: string;
  subtitleCn: string;
  descriptionCn: string;
  liabilityImpactNoteCn: string;
  shocksPct: Record<AssetClassKey, number>;
}

/**
 * 2015–2025 全球大类资产模拟年度总回报 (%)，用于可复现的基准模型检验、压力测试与自定义滑块回测。
 * 反映核心市场周期：2018 波动、2019–2021 宽松牛市、2022 股债双杀（实物资产/另类对冲）、2023–2025 AI 领涨与高利率环境。
 */
export const MARKET_ASSET_RETURNS_2015_2025: Record<number, Record<AssetClassKey, number>> = {
  2015: { publicEquity: -1.8, fixedIncome: 1.2, privateEquity: 8.6, realAssets: 6.4, alternatives: 2.1, cash: 0.3 },
  2016: { publicEquity: 8.5, fixedIncome: 2.8, privateEquity: 10.4, realAssets: 7.2, alternatives: 5.3, cash: 0.5 },
  2017: { publicEquity: 22.4, fixedIncome: 4.1, privateEquity: 16.5, realAssets: 8.8, alternatives: 7.9, cash: 1.0 },
  2018: { publicEquity: -8.7, fixedIncome: 0.8, privateEquity: 9.2, realAssets: 5.5, alternatives: -2.4, cash: 1.9 },
  2019: { publicEquity: 26.6, fixedIncome: 7.6, privateEquity: 15.8, realAssets: 8.4, alternatives: 9.1, cash: 2.2 },
  2020: { publicEquity: 16.3, fixedIncome: 6.9, privateEquity: 19.4, realAssets: 3.1, alternatives: 10.6, cash: 0.5 },
  2021: { publicEquity: 18.5, fixedIncome: -2.1, privateEquity: 27.8, realAssets: 14.6, alternatives: 11.2, cash: 0.1 },
  2022: { publicEquity: -18.1, fixedIncome: -14.2, privateEquity: -3.8, realAssets: 7.5, alternatives: 4.8, cash: 1.7 },
  2023: { publicEquity: 22.2, fixedIncome: 5.4, privateEquity: 8.9, realAssets: 2.8, alternatives: 7.4, cash: 5.0 },
  2024: { publicEquity: 17.5, fixedIncome: 2.9, privateEquity: 10.8, realAssets: 6.1, alternatives: 8.6, cash: 5.1 },
  2025: { publicEquity: 13.8, fixedIncome: 4.6, privateEquity: 12.1, realAssets: 7.3, alternatives: 8.1, cash: 4.3 },
};

export const BENCHMARK_60_40_WEIGHTS: Record<AssetClassKey, number> = {
  publicEquity: 60,
  fixedIncome: 40,
  privateEquity: 0,
  realAssets: 0,
  alternatives: 0,
  cash: 0,
};

export const ALLOCATION_METHODOLOGIES: AllocationMethodologyMeta[] = [
  {
    id: 'SAA',
    code: 'SAA',
    nameCn: '战略资产配置',
    nameEn: 'Strategic Asset Allocation',
    taglineCn: '固定资产桶 + 长期再平衡纪律，全球大型公共基金的传统基石',
    corePhilosophyCn:
      '基于 10 年期资本市场假设（CMA）与均值-方差优化设定静态权重中枢，按资产类别划分为互不重叠的“资金桶（Asset Buckets）”，通过季/年度偏离阈值触发机械式再平衡收割波动溢价。',
    decisionFlowCn: [
      '董事会每 3–5 年审批一次大类资产中枢权重与上下限区间',
      '将资金切分至股票、固收、PE、不动产等独立管理条线',
      '子团队在各自资产桶内比拼相对基准的超额收益（Alpha）',
      '当股市暴涨或暴跌突破容忍带（±3%~5%）时反向再平衡',
    ],
    strengthsCn: [
      '治理规则清晰透明，便于外部受托人与立法机构审计监督',
      '逆周期再平衡纪律性强，天然形成“高抛低吸”机制',
      '对内部投研团队编制与跨资产高频协同要求适中',
    ],
    challengesCn: [
      '资产桶割裂，无法捕捉跨资产同源风险（如 2022 股债同跌）',
      '调仓窗口滞后，市场剧变期难以及时把私募敞口切换至公开市场',
    ],
    color: '#38bdf8',
    radarScores: {
      flexibility: 45,
      liabilityMatch: 58,
      governanceDemand: 55,
      illiquidityBudget: 66,
      costEfficiency: 76,
    },
    modelWeights: {
      publicEquity: 38,
      fixedIncome: 31,
      privateEquity: 12,
      realAssets: 10,
      alternatives: 6,
      cash: 3,
    },
    representativeIds: [
      'NCSSF',
      'CALSTRS',
      'NYCRS',
      'NYSCRF',
      'FLORIDA_SBA',
      'TRS_TX',
      'WSIB',
      'MASS_PRIM',
      'OPERF_OR',
    ],
  },
  {
    id: 'ReferencePortfolio',
    code: 'RP',
    nameCn: '参考组合法',
    nameEn: 'Reference Portfolio',
    taglineCn: '极简高流动性股债基准锚 + 风险预算主动偏离',
    corePhilosophyCn:
      '由挪威 NBIM 与日本 GPIF 等超级主权基金践行：首先定义由全球公开股债组成的极简基准（如 70/30 或 50/50），任何主动管理或非流动性投资都必须先卖出参考组合中的对应风险敞口来“买单”，从而严控偏离成本与跟踪误差。',
    decisionFlowCn: [
      '受托人仅设定极简可复制的公开股债比例（参考锚）',
      '赋予管理层有限的主动跟踪误差预算（Tracking Error）',
      '若增配不动产或偏离指数，须等额削减参考股债并承担融资成本',
      '以极低费率、高流动性与全球分散化实现长期 β 复利',
    ],
    strengthsCn: [
      '管理费率极低（常低于 10bps），规模承载力突破万亿美元级',
      '高度透明且可每日估值，完全避免“为私募而投私募”的代理偏差',
      '强迫每一笔主动决策回答“是否真的跑赢被动指数”',
    ],
    challengesCn: [
      '完全暴露在公开市场波动中，极端熊市回撤直接穿透账面',
      '受限于极窄的跟踪误差预算，较难深度参与早期高收益私募股权',
    ],
    color: '#a855f7',
    radarScores: {
      flexibility: 68,
      liabilityMatch: 44,
      governanceDemand: 64,
      illiquidityBudget: 28,
      costEfficiency: 96,
    },
    modelWeights: {
      publicEquity: 56,
      fixedIncome: 34,
      privateEquity: 2,
      realAssets: 5,
      alternatives: 1,
      cash: 2,
    },
    representativeIds: ['NBIM', 'GPIF', 'NPS', 'CHIKYOREN', 'KKR_JPN'],
  },
  {
    id: 'TPA',
    code: 'TPA',
    nameCn: '总组合方法',
    nameEn: 'Total Portfolio Approach',
    taglineCn: '打破资产桶边界，统一风险因子预算 + 内部同台竞标（TAI GPAS 首推趋势）',
    corePhilosophyCn:
      '由 CPPIB、Future Fund 与 CalPERS 新政引领的前沿范式：放弃静态资产比例上限，转而按底层经济因子（增长、通胀、利率、流动性）分配全组合风险预算。所有新项目（无论二级股票、基础设施还是私募信贷）必须同台竞标资本，以边际夏普提升决定资金去向。',
    decisionFlowCn: [
      '确立唯一全组合回报/风险北极星目标，取消静态资产桶刚性配额',
      '将组合拆解为增长、实际利率、通胀与流动性四维因子敞口',
      '每笔新交易须与“平衡投资组合（Balancing Portfolio）”同台评估边际贡献',
      '运用杠杆与衍生品对冲单因子过载，保持全天候韧性',
    ],
    strengthsCn: [
      '资本配置效率最高，显著提升私募与实体资产的风险调整后回报',
      '在 2022 等结构性转折年可快速调动因子对冲，大幅压缩回撤',
      '消除部门利益壁垒，“One Team”共同对总回报负责',
    ],
    challengesCn: [
      '治理门槛极高，需要高度专业化的内部团队与董事会充分授权',
      '归因与绩效考核复杂，外部公众较难一目了然看懂持仓边界',
    ],
    color: '#10b981',
    radarScores: {
      flexibility: 96,
      liabilityMatch: 72,
      governanceDemand: 94,
      illiquidityBudget: 90,
      costEfficiency: 68,
    },
    modelWeights: {
      publicEquity: 30,
      fixedIncome: 19,
      privateEquity: 22,
      realAssets: 16,
      alternatives: 11,
      cash: 2,
    },
    representativeIds: ['CPPIB', 'CALPERS', 'FUTURE_FUND', 'SWIB', 'PSP_CAN', 'UC_REGENTS', 'OMERS'],
  },
  {
    id: 'LDI',
    code: 'LDI',
    nameCn: '负债驱动投资',
    nameEn: 'Liability-Driven Investing',
    taglineCn: '以偿付比率（Funded Ratio）为核心，久期匹配锁定养老金兑付安全垫',
    corePhilosophyCn:
      '广泛用于荷兰 ABP/PFZW、加拿大 OTPP 及欧美成熟企业 DB 计划：不再孤立追求资产绝对收益率，而是将未来几十年的确定性养老金给付现值（PV of Liabilities）视为做空资产，构建“对冲组合（超长久期国债+利率互换）+ 增长组合”双轨结构。',
    decisionFlowCn: [
      '精算测算未来 30–50 年退休金现金流及其利率/通胀敏感度（PV01）',
      '通过长债与利率互换（Swaps）覆盖 60%–100% 负债久期缺口',
      '剩余风险预算投向高息实体、私募信贷与全球股票以补足盈余',
      '随偿付比率（Funded Ratio）上升动态“去风险（De-risking）”',
    ],
    strengthsCn: [
      '在利率大幅下行期完美保护偿付比率，防止赞助企业被迫巨额补缴',
      '与监管清偿能力规则高度契合，降低给付违约风险',
      '当利率飙升时（如 2022–2023），负债现值降幅同步减轻账面压力',
    ],
    challengesCn: [
      '若利率衍生品对冲比例高，极端加息风暴期会触发流动性追保（如 2022 英国 Gilt 危机）',
      '在高通胀或年轻人口结构下，过度锁死低收益债券可能侵蚀长期实际购买力',
    ],
    color: '#f59e0b',
    radarScores: {
      flexibility: 62,
      liabilityMatch: 98,
      governanceDemand: 82,
      illiquidityBudget: 54,
      costEfficiency: 72,
    },
    modelWeights: {
      publicEquity: 22,
      fixedIncome: 47,
      privateEquity: 8,
      realAssets: 12,
      alternatives: 7,
      cash: 4,
    },
    representativeIds: ['ABP', 'PFZW', 'OTPP', 'ALECTA', 'BVK_DEU', 'BOEING_PLAN', 'ATP_DNK', 'KAISER_PERM', 'RTX_CORP'],
  },
  {
    id: 'LifecycleDC',
    code: 'TDF / DC',
    nameCn: '生命周期下滑曲线',
    nameEn: 'Lifecycle / Target-Date DC',
    taglineCn: 'GPAS 2026 DC 主导时代的核心引擎：随参与者年龄自动降低风险暴露',
    corePhilosophyCn:
      '美国 FRTIB TSP、澳大利亚 Super 与瑞典 AP7 等全球 DC 巨擘的默认配置架构：把参保人“未来人力资本现值”纳入总财富视角——年轻时人力资本充沛（类债券现金流），默认组合高配股票与私募增长（80%+）；临近退休则沿着预先设定的下滑曲线（Glide Path）逐步转向国债、TIPS 与现金。',
    decisionFlowCn: [
      '以参保人预期退休年份（如 2030/2045/2065）划分生命周期群组',
      '25–45 岁积累期维持 75%–90% 权益与长期实物/私募增长敞口',
      '45–65 岁过渡期逐年按斜率削减权益，增配通胀保值债券（TIPS）与固收',
      '退休后进入派发阶段（Decumulation），保留适量权益防长寿通胀风险',
    ],
    strengthsCn: [
      '有效克服个人投资者“追涨杀跌”与惰性心理，默认选项留存率超 85%',
      '契合人力资本随年龄衰减的金融学底层规律，严控退休前夕序列风险',
      '澳大利亚/美国等领先 DC 体系正借助规模优势向默认组合内嵌低费率私募基建',
    ],
    challengesCn: [
      '个体财富体量与风险偏好差异难以被标准化年龄曲线完全覆盖',
      '传统日频估值限制曾阻碍非流动性另类资产进入 DC 默认选项',
    ],
    color: '#ec4899',
    radarScores: {
      flexibility: 56,
      liabilityMatch: 76,
      governanceDemand: 60,
      illiquidityBudget: 42,
      costEfficiency: 90,
    },
    modelWeights: {
      publicEquity: 51,
      fixedIncome: 29,
      privateEquity: 6,
      realAssets: 8,
      alternatives: 3,
      cash: 3,
    },
    representativeIds: [
      'FRTIB_TSP',
      'AUSSUPER',
      'ART_AUS',
      'AP7_SWE',
      'EPF_MYS',
      'BLF_TWN',
      'AWARE_SUPER',
      'CPF_SGP',
    ],
  },
];

export const METHODOLOGY_MAP: Record<MethodologyId, AllocationMethodologyMeta> =
  ALLOCATION_METHODOLOGIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<MethodologyId, AllocationMethodologyMeta>,
  );

export const STRESS_SCENARIOS: StressScenarioMeta[] = [
  {
    id: 'stagflation2022',
    nameCn: '2022 高通胀股债双杀',
    subtitleCn: '美联储激进加息 + 通胀飙升，股债罕见负相关失效',
    descriptionCn:
      '模拟 2022 年全球权益下跌 18%、长端利率飙升导致债券重挫 14.2%，而具备通胀传导能力的实物资产（+7.5%）与绝对收益另类策略（+4.8%）逆势护盘。',
    liabilityImpactNoteCn:
      '注：在 LDI 框架下，折现率抬升使负债现值同步下降约 16%–22%，因此 LDI 基金的“偿付比率（Funded Ratio）”在 2022 年反而普遍企稳改善。',
    shocksPct: {
      publicEquity: -18.1,
      fixedIncome: -14.2,
      privateEquity: -3.8,
      realAssets: 7.5,
      alternatives: 4.8,
      cash: 1.7,
    },
  },
  {
    id: 'recessionCut',
    nameCn: '深度衰退与紧急降息',
    subtitleCn: '类似 2008 / 2020 Q1，风险资产暴跌而高评级长债大涨避险',
    descriptionCn:
      '模拟经济硬着陆与信用利差走阔：全球股市重挫 24%、私募估值滞后下调 14%，而传统高评级国债（+8.5%）重现避险功能，显著缓冲股债均衡与 LDI 组合。',
    liabilityImpactNoteCn:
      '注：降息会推高养老金负债现值，此时未做利率久期对冲的纯权益方案将面临资产缩水与负债膨胀的“戴维斯双杀”。',
    shocksPct: {
      publicEquity: -24.0,
      fixedIncome: 8.5,
      privateEquity: -14.0,
      realAssets: -6.5,
      alternatives: -3.0,
      cash: 1.2,
    },
  },
  {
    id: 'techBoom',
    nameCn: 'AI 生产力牛市与高利率并存',
    subtitleCn: '类似 2023–2025，科技增长领跑、现金维持高票息',
    descriptionCn:
      '模拟科技周期驱动股票上涨 21.5%、私募与基建稳健增长、现金保持 4.4% 无风险票息，偏高权益与风险因子的组合大幅领先保守固收配置。',
    liabilityImpactNoteCn:
      '注：在强增长环境中，参考组合（RP）与生命周期年轻档位捕捉 β 能力最强，TPA 通过私募股权+科技基建实现超额增厚。',
    shocksPct: {
      publicEquity: 21.5,
      fixedIncome: 3.8,
      privateEquity: 14.0,
      realAssets: 5.5,
      alternatives: 8.2,
      cash: 4.4,
    },
  },
];

function computeMetricsFromYearly(
  yearly: BacktestYearPoint[],
  riskFreeRate = 2.5,
): BacktestMetrics {
  if (yearly.length === 0) {
    return {
      yearly: [],
      cagrPct: 0,
      volatilityPct: 0,
      sharpe: 0,
      maxDrawdownPct: 0,
      calmar: 0,
      winRatePct: 0,
      cumulativeReturnPct: 0,
    };
  }

  const n = yearly.length;
  const endNav = yearly[n - 1].nav;
  const cumulativeReturnPct = Math.round((endNav - 100) * 10) / 10;
  const cagr = (Math.pow(endNav / 100, 1 / n) - 1) * 100;

  const returns = yearly.map((y) => y.returnPct);
  const mean = returns.reduce((acc, r) => acc + r, 0) / n;
  const variance =
    n > 1
      ? returns.reduce((acc, r) => acc + Math.pow(r - mean, 2), 0) / (n - 1)
      : 0;
  const vol = Math.sqrt(variance);

  const sharpe = vol > 0.05 ? (cagr - riskFreeRate) / vol : 0;

  // Max drawdown from initial 100 peak
  let peak = 100;
  let maxDd = 0;
  for (const pt of yearly) {
    if (pt.nav > peak) peak = pt.nav;
    const dd = ((pt.nav - peak) / peak) * 100;
    if (dd < maxDd) maxDd = dd;
  }

  const calmar = Math.abs(maxDd) > 0.1 ? cagr / Math.abs(maxDd) : cagr;
  const wins = returns.filter((r) => r > 0).length;
  const winRatePct = Math.round((wins / n) * 1000) / 10;

  return {
    yearly,
    cagrPct: Math.round(cagr * 100) / 100,
    volatilityPct: Math.round(vol * 100) / 100,
    sharpe: Math.round(sharpe * 100) / 100,
    maxDrawdownPct: Math.round(maxDd * 100) / 100,
    calmar: Math.round(calmar * 100) / 100,
    winRatePct,
    cumulativeReturnPct,
  };
}

export function normalizeAssetWeights(
  weights: Record<AssetClassKey, number>,
): Record<AssetClassKey, number> {
  const sum = ASSET_CLASSES.reduce((acc, a) => acc + Math.max(0, weights[a.key] || 0), 0);
  const res = {} as Record<AssetClassKey, number>;
  if (sum <= 0) {
    for (const a of ASSET_CLASSES) res[a.key] = a.key === 'publicEquity' ? 60 : a.key === 'fixedIncome' ? 40 : 0;
    return res;
  }
  for (const a of ASSET_CLASSES) {
    res[a.key] = (Math.max(0, weights[a.key] || 0) / sum) * 100;
  }
  return res;
}

export function runModelBacktest(
  weights: Record<AssetClassKey, number>,
  startYear = 2015,
  endYear = 2025,
  riskFreeRate = 2.5,
): BacktestMetrics {
  const norm = normalizeAssetWeights(weights);
  const years = YEARS.filter((y) => y >= startYear && y <= endYear);
  let nav = 100;
  const yearly: BacktestYearPoint[] = [];

  for (const y of years) {
    const assetRets = MARKET_ASSET_RETURNS_2015_2025[y];
    let portRet = 0;
    for (const a of ASSET_CLASSES) {
      portRet += (norm[a.key] / 100) * (assetRets?.[a.key] ?? 0);
    }
    nav = nav * (1 + portRet / 100);
    yearly.push({
      year: y,
      returnPct: Math.round(portRet * 100) / 100,
      nav: Math.round(nav * 100) / 100,
    });
  }

  return computeMetricsFromYearly(yearly, riskFreeRate);
}

export function runStressScenario(
  weights: Record<AssetClassKey, number>,
  scenarioId: StressScenarioId,
): {
  portfolioReturnPct: number;
  contributionsByAsset: Record<AssetClassKey, number>;
  bestContributor: AssetClassKey;
  worstContributor: AssetClassKey;
} {
  const norm = normalizeAssetWeights(weights);
  const scenario =
    STRESS_SCENARIOS.find((s) => s.id === scenarioId) ?? STRESS_SCENARIOS[0];
  const contributions = {} as Record<AssetClassKey, number>;
  let total = 0;
  let bestKey: AssetClassKey = 'publicEquity';
  let worstKey: AssetClassKey = 'publicEquity';
  let bestVal = -Infinity;
  let worstVal = Infinity;

  for (const a of ASSET_CLASSES) {
    const contrib = (norm[a.key] / 100) * scenario.shocksPct[a.key];
    contributions[a.key] = Math.round(contrib * 100) / 100;
    total += contrib;
    if (contrib > bestVal) {
      bestVal = contrib;
      bestKey = a.key;
    }
    if (contrib < worstVal) {
      worstVal = contrib;
      worstKey = a.key;
    }
  }

  return {
    portfolioReturnPct: Math.round(total * 100) / 100,
    contributionsByAsset: contributions,
    bestContributor: bestKey,
    worstContributor: worstKey,
  };
}

export function mapEntityToMethodology(entity: PensionEntity): MethodologyId {
  if (entity.level === 'institution') {
    if (entity.planType === 'DC') {
      return 'LifecycleDC';
    }
    return entity.governanceModel;
  }
  if ((entity.dcSharePct ?? 0) >= 65 && entity.governanceModel === 'SAA') {
    return 'LifecycleDC';
  }
  return entity.governanceModel;
}

const GOVERNANCE_ALPHA_OFFSET_PCT: Record<MethodologyId, number> = {
  TPA: 0.85,
  ReferencePortfolio: 0.25,
  SAA: 0.15,
  LDI: -0.2,
  LifecycleDC: -0.1,
};

export function computeEmpiricalMethodologyStats(
  entities: PensionEntity[],
  methodId: MethodologyId,
  startYear = 2015,
  endYear = 2025,
  riskFreeRate = 2.5,
): EmpiricalMethodologyStats {
  const institutions = entities.filter(
    (e) => e.level === 'institution' && mapEntityToMethodology(e) === methodId,
  );
  const cohort =
    institutions.length > 0
      ? institutions
      : entities.filter((e) => mapEntityToMethodology(e) === methodId);

  const years = YEARS.filter((y) => y >= startYear && y <= endYear);
  const meta = METHODOLOGY_MAP[methodId];
  const govAlpha = GOVERNANCE_ALPHA_OFFSET_PCT[methodId] ?? 0;

  let nav = 100;
  const yearly: BacktestYearPoint[] = [];

  for (const y of years) {
    let weightedRetSum = 0;
    let aumWeightSum = 0;
    const marketAssetRets = MARKET_ASSET_RETURNS_2015_2025[y];

    for (const entity of cohort) {
      const snap = getSnapshotForYear(entity, y);
      // Attribution based on each Top 50 entity's actual year-t asset mix & market regime
      const marketMixRet = ASSET_CLASSES.reduce(
        (acc, a) =>
          acc + ((snap.assetAllocation[a.key] ?? 0) / 100) * (marketAssetRets?.[a.key] ?? 0),
        0,
      );
      // Include modest idiosyncratic manager alpha tilt from reported returnPct so workbench edits reflect live
      const managerTilt =
        snap.returnPct !== undefined && !Number.isNaN(snap.returnPct)
          ? (snap.returnPct - 7.5) * 0.12
          : 0;
      const entityRet = marketMixRet + govAlpha + managerTilt;

      weightedRetSum += snap.aumUsdBillion * entityRet;
      aumWeightSum += snap.aumUsdBillion;
    }

    const avgRet = aumWeightSum > 0 ? weightedRetSum / aumWeightSum : 0;
    nav = nav * (1 + avgRet / 100);
    yearly.push({
      year: y,
      returnPct: Math.round(avgRet * 100) / 100,
      nav: Math.round(nav * 100) / 100,
    });
  }

  const metrics = computeMetricsFromYearly(yearly, riskFreeRate);

  // Compute 2025 AUM-weighted average asset allocation across this cohort
  let total2025 = 0;
  const allocSums = {} as Record<AssetClassKey, number>;
  for (const a of ASSET_CLASSES) allocSums[a.key] = 0;

  for (const entity of cohort) {
    const snap2025 = getSnapshotForYear(entity, 2025);
    total2025 += snap2025.aumUsdBillion;
    for (const a of ASSET_CLASSES) {
      allocSums[a.key] += snap2025.aumUsdBillion * (snap2025.assetAllocation[a.key] ?? 0);
    }
  }

  const avgAllocation2025 = {} as Record<AssetClassKey, number>;
  if (total2025 > 0) {
    for (const a of ASSET_CLASSES) {
      avgAllocation2025[a.key] = Math.round((allocSums[a.key] / total2025) * 10) / 10;
    }
  } else {
    for (const a of ASSET_CLASSES) {
      avgAllocation2025[a.key] = meta.modelWeights[a.key];
    }
  }

  return {
    ...metrics,
    methodId,
    cohortCount: cohort.length,
    cohortAumBillion: Math.round(total2025 * 10) / 10,
    avgAllocation2025,
    cohortIds: cohort.map((c) => c.id),
  };
}

import {
  AssetClassKey,
  MethodologyId,
  PensionEntity,
} from '../types/pension';
import { ASSET_CLASSES } from './assetClasses';
import { getSnapshotForYear } from '../utils/analytics';

export type StrategyRole =
  | 'Growth'
  | 'Income'
  | 'InflationHedge'
  | 'LdiProtection'
  | 'UncorrelatedAlpha'
  | 'Liquidity';

export type LiquidityTier = 'Daily' | 'Quarterly' | 'MultiYearLock';

export type AdoptionTrend = 'Expanding' | 'Stable' | 'Trimming';

export type MacroRegimeKey =
  | 'highGrowthLowInfl'
  | 'stagflation'
  | 'recessionDisinfl'
  | 'highRatesNorm';

export interface MacroRegimeMeta {
  key: MacroRegimeKey;
  labelCn: string;
  shortCn: string;
  descriptionCn: string;
}

export interface AssetSubStrategy {
  id: string;
  assetClass: AssetClassKey;
  nameCn: string;
  nameEn: string;
  role: StrategyRole;
  liquidity: LiquidityTier;
  adoptionTrend: AdoptionTrend;
  globalPensionShareInClassPct: number;
  expectedCagrPct: number;
  volatilityPct: number;
  sharpe: number;
  maxDrawdownPct: number;
  equityBeta: number;
  inflationBeta: number;
  feeBps: number;
  macroRegimeScores: Record<MacroRegimeKey, number>;
  taglineCn: string;
  mechanismCn: string;
  returnDriversCn: string[];
  riskWarningCn: string;
  compatibleMethodologies: MethodologyId[];
  pioneerFundIds: string[];
}

export interface StrategyMixEntry {
  strategyId: string;
  weightPct: number;
}

export interface StrategyPreset {
  id: string;
  nameCn: string;
  subtitleCn: string;
  entries: StrategyMixEntry[];
}

export interface StrategyMixMetrics {
  expectedCagrPct: number;
  diversifiedVolatilityPct: number;
  undiversifiedVolatilityPct: number;
  diversificationBenefitPct: number;
  sharpe: number;
  estMaxDrawdownPct: number;
  equityBeta: number;
  inflationBeta: number;
  weightedFeeBps: number;
  illiquidSharePct: number;
  assetClassBreakdown: Record<AssetClassKey, number>;
  roleBreakdown: Record<StrategyRole, number>;
  normalizedEntries: Array<StrategyMixEntry & { strategy: AssetSubStrategy }>;
}

export interface AssetClassGlobalStats {
  assetKey: AssetClassKey;
  year: number;
  totalAllocatedBillion: number;
  globalWeightPct: number;
  deltaVs2015PctPt: number;
  subStrategyCount: number;
  topHolders: Array<{
    entity: PensionEntity;
    weightPct: number;
    allocatedBillion: number;
  }>;
}

export const STRATEGY_ROLE_META: Record<
  StrategyRole,
  { labelCn: string; shortCn: string; color: string; bgClass: string }
> = {
  Growth: {
    labelCn: '长期资本增值',
    shortCn: '增值引擎',
    color: '#38bdf8',
    bgClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  },
  Income: {
    labelCn: '稳定现金票息',
    shortCn: '现金收益',
    color: '#a855f7',
    bgClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
  },
  InflationHedge: {
    labelCn: '抗通胀实物锚',
    shortCn: '抗通胀锚',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  },
  LdiProtection: {
    labelCn: '久期与负债防御',
    shortCn: '负债防御',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
  },
  UncorrelatedAlpha: {
    labelCn: '低相关绝对收益',
    shortCn: '低相关α',
    color: '#f59e0b',
    bgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  },
  Liquidity: {
    labelCn: '流动性与保证金',
    shortCn: '流动性池',
    color: '#94a3b8',
    bgClass: 'bg-slate-500/15 text-slate-300 border-slate-400/30',
  },
};

export const LIQUIDITY_TIER_META: Record<
  LiquidityTier,
  { labelCn: string; lockupCn: string; badgeClass: string }
> = {
  Daily: {
    labelCn: 'T+0/T+2 日频高流动',
    lockupCn: '日频申赎',
    badgeClass: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
  },
  Quarterly: {
    labelCn: '月/季频开放式赎回',
    lockupCn: '按季开放',
    badgeClass: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30',
  },
  MultiYearLock: {
    labelCn: '7–12年封闭长锁定期',
    lockupCn: '7–12年锁定',
    badgeClass: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  },
};

export const ADOPTION_TREND_META: Record<
  AdoptionTrend,
  { labelCn: string; symbol: string; className: string }
> = {
  Expanding: {
    labelCn: '机构持续增配',
    symbol: '↗ 增配',
    className: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
  },
  Stable: {
    labelCn: '核心稳态配置',
    symbol: '→ 稳态',
    className: 'text-slate-300 bg-slate-700/40 border-slate-600/40',
  },
  Trimming: {
    labelCn: '费率挤压减配',
    symbol: '↘ 减配',
    className: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
  },
};

export const MACRO_REGIMES: MacroRegimeMeta[] = [
  {
    key: 'highGrowthLowInfl',
    labelCn: '高增长 · 低通胀',
    shortCn: '复苏牛市',
    descriptionCn: '盈利扩张、货币宽松，风险资产与成长因子领跑',
  },
  {
    key: 'stagflation',
    labelCn: '高通胀 · 滞胀',
    shortCn: '滞胀双杀',
    descriptionCn: '类似 2022：通胀粘性触发激进加息，股债相关性转正',
  },
  {
    key: 'recessionDisinfl',
    labelCn: '经济衰退 · 降息',
    shortCn: '衰退降息',
    descriptionCn: '硬着陆冲击风险资产，高评级长债与宏观 CTA 避险爆发',
  },
  {
    key: 'highRatesNorm',
    labelCn: '高利率常态化',
    shortCn: '高息新常态',
    descriptionCn: '无风险利率维持 4%+，浮息私募信贷、现金与基建票息占优',
  },
];

export const ASSET_SUB_STRATEGIES: AssetSubStrategy[] = [
  // 1. Public Equity (sum = 100%)
  {
    id: 'eq_global_passive',
    assetClass: 'publicEquity',
    nameCn: '全球市值加权被动指数',
    nameEn: 'Global Cap-Weighted Passive Equity',
    role: 'Growth',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 46,
    expectedCagrPct: 8.6,
    volatilityPct: 15.8,
    sharpe: 0.39,
    maxDrawdownPct: -24.5,
    equityBeta: 1.0,
    inflationBeta: 0.15,
    feeBps: 2,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: -2, recessionDisinfl: -2, highRatesNorm: 1 },
    taglineCn: '以 1–3bps 极低费率捕获全球生产力 β，超大主权/DC 基金的底仓支柱',
    mechanismCn: '锚定 MSCI ACWI 或 FTSE All-World 全市场基准，通过内部直投或极低费率托管通道实现全市场无偏复制与证券借贷增厚。',
    returnDriversCn: ['全球名义 GDP 与科技龙头盈利复合增长', '极低交易换手与零主动管理费损耗', '证券出借（Securities Lending）贡献 +4~8bps 稳健收益'],
    riskWarningCn: '美股与科技板块权重集中度创新高，熊市回撤直接穿透组合净值。',
    compatibleMethodologies: ['ReferencePortfolio', 'LifecycleDC', 'SAA'],
    pioneerFundIds: ['NBIM', 'GPIF', 'FRTIB_TSP', 'AUSSUPER'],
  },
  {
    id: 'eq_factor_smartbeta',
    assetClass: 'publicEquity',
    nameCn: '多因子增强 / 智能贝塔',
    nameEn: 'Multi-Factor & Systematic Smart Beta',
    role: 'Growth',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 22,
    expectedCagrPct: 9.2,
    volatilityPct: 14.9,
    sharpe: 0.45,
    maxDrawdownPct: -21.8,
    equityBeta: 0.92,
    inflationBeta: 0.25,
    feeBps: 9,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: -1, recessionDisinfl: -1, highRatesNorm: 1 },
    taglineCn: '在公开股票内系统性超配质量、价值、低波动与盈利因子，替代高费率主动基金',
    mechanismCn: '利用规则化量化权重（Quality / Value / Min-Vol / Momentum）系统收割因子溢价，同时严格控制相对大盘的跟踪误差（1.5%–3%）。',
    returnDriversCn: ['质量与低波因子在市场动荡期显著收窄尾部回撤', '高利率环境中价值股估值修复动能', '内部量化执行将成本压降至传统主动管理的 1/6'],
    riskWarningCn: '单一因子可能连续 3–5 年跑输市值指数（如 2018–2020 价值因子寒冬），需多因子均衡分散。',
    compatibleMethodologies: ['TPA', 'ReferencePortfolio', 'SAA'],
    pioneerFundIds: ['CPPIB', 'CALPERS', 'AP7_SWE', 'NPS'],
  },
  {
    id: 'eq_active_alpha',
    assetClass: 'publicEquity',
    nameCn: '高集中度基本面主动选股',
    nameEn: 'High-Conviction Active Fundamental Equity',
    role: 'Growth',
    liquidity: 'Daily',
    adoptionTrend: 'Trimming',
    globalPensionShareInClassPct: 20,
    expectedCagrPct: 8.9,
    volatilityPct: 16.4,
    sharpe: 0.39,
    maxDrawdownPct: -25.2,
    equityBeta: 0.96,
    inflationBeta: 0.2,
    feeBps: 38,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: -1, recessionDisinfl: -2, highRatesNorm: 1 },
    taglineCn: '淘汰伪装指数的平庸多头，仅保留内部深度投研与高集中度外部管理人',
    mechanismCn: '全球养老金持续削减“高费率、低主动份额（Active Share）”的传统股票委外，将预算集中于新兴市场、小盘专精及内部基本面团队。',
    returnDriversCn: ['在定价效率较低的亚洲/新兴市场发掘错误定价 Alpha', '高主动份额（>80%）摆脱指数拥挤度束缚', '通过定制专户费率（保底+绩效挂钩）对齐利益'],
    riskWarningCn: '平均主动扣费后跑赢指数难度高，风格漂移易导致总组合 β 失控。',
    compatibleMethodologies: ['SAA', 'TPA'],
    pioneerFundIds: ['NCSSF', 'CALSTRS', 'FUTURE_FUND', 'WSIB'],
  },
  {
    id: 'eq_esg_transition',
    assetClass: 'publicEquity',
    nameCn: '气候转型与责任主题股票',
    nameEn: 'Climate Transition & Thematic Equity',
    role: 'Growth',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 12,
    expectedCagrPct: 9.0,
    volatilityPct: 16.9,
    sharpe: 0.38,
    maxDrawdownPct: -23.6,
    equityBeta: 0.94,
    inflationBeta: 0.32,
    feeBps: 14,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: 0, recessionDisinfl: -1, highRatesNorm: 0 },
    taglineCn: '欧洲与澳加养老金核心合规+增长方向，聚焦电网升级、低碳科技与主动股东治理',
    mechanismCn: '遵循巴黎协定一致基准（PAB）与主动尽责管理（Stewardship），用资本成本倾斜推动重资产企业低碳转型而非简单一刀切剔除。',
    returnDriversCn: ['AI 数据中心用电需求引爆全球电网与清洁电力资本开支', '碳定价与绿色补贴政策形成长期护城河', '主动股东投票减少 ESG 尾部治理暴雷'],
    riskWarningCn: '绿色成长板块久期较长，在无风险利率陡峭上行期估值承压明显。',
    compatibleMethodologies: ['LDI', 'ReferencePortfolio', 'LifecycleDC'],
    pioneerFundIds: ['ABP', 'PFZW', 'NBIM', 'ART_AUS'],
  },

  // 2. Fixed Income (sum = 100%)
  {
    id: 'fi_sovereign_ldi',
    assetClass: 'fixedIncome',
    nameCn: '超长久期国债与 LDI 利率互换',
    nameEn: 'Long-Duration Sovereign & LDI Swaps',
    role: 'LdiProtection',
    liquidity: 'Daily',
    adoptionTrend: 'Stable',
    globalPensionShareInClassPct: 42,
    expectedCagrPct: 4.1,
    volatilityPct: 9.4,
    sharpe: 0.17,
    maxDrawdownPct: -18.2,
    equityBeta: -0.15,
    inflationBeta: -0.55,
    feeBps: 5,
    macroRegimeScores: { highGrowthLowInfl: 0, stagflation: -2, recessionDisinfl: 2, highRatesNorm: 1 },
    taglineCn: '荷兰与企业 DB 计划的核心压舱石，通过 15–30 年久期与互换精确锁定未来给付现值',
    mechanismCn: '匹配养老金负债现金流敏感度（PV01），在衰退降息期提供强大凸性与负相关性，保护偿付比率免受利率下行冲击。',
    returnDriversCn: ['衰退周期降息引发显著久期资本利得', '较高绝对票息重新提供 4% 附近安全收益垫', '极低信用违约与违约损失风险'],
    riskWarningCn: '高通胀加息周期名义价格剧烈下跌；衍生品杠杆对冲需防极端流动性追保风险。',
    compatibleMethodologies: ['LDI', 'SAA', 'LifecycleDC'],
    pioneerFundIds: ['ABP', 'PFZW', 'OTPP', 'ATP_DNK'],
  },
  {
    id: 'fi_tips_linker',
    assetClass: 'fixedIncome',
    nameCn: '通胀保值国债 (TIPS / Linkers)',
    nameEn: 'Inflation-Linked Sovereign Bonds',
    role: 'InflationHedge',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 18,
    expectedCagrPct: 4.5,
    volatilityPct: 7.2,
    sharpe: 0.28,
    maxDrawdownPct: -11.5,
    equityBeta: -0.05,
    inflationBeta: 0.88,
    feeBps: 4,
    macroRegimeScores: { highGrowthLowInfl: 0, stagflation: 1, recessionDisinfl: 1, highRatesNorm: 1 },
    taglineCn: '直接挂钩 CPI 指数调整本金，精准对抗通胀型 DB 给付挂钩与 DC 退休购买力侵蚀',
    mechanismCn: '本金与票息随消费物价指数同步上调，锁定实际无风险利率（Real Yield），在滞胀预期升温时相对名义国债显著跑赢。',
    returnDriversCn: ['2% 左右正实际收益率重现（十年罕见买点）', 'CPI 超预期上行直接转化为本金通胀补偿', 'DC 临近退休人群防购买力缩水的标准工具'],
    riskWarningCn: '若实际利率本身急剧飙升（如 2022），长久期 TIPS 仍会产生一定账面波幅。',
    compatibleMethodologies: ['LDI', 'LifecycleDC', 'TPA'],
    pioneerFundIds: ['FRTIB_TSP', 'OTPP', 'ATP_DNK', 'WSIB'],
  },
  {
    id: 'fi_ig_corporate',
    assetClass: 'fixedIncome',
    nameCn: '全球投资级信用债与资产支持证券',
    nameEn: 'Global Investment Grade Credit & Securitized',
    role: 'Income',
    liquidity: 'Daily',
    adoptionTrend: 'Stable',
    globalPensionShareInClassPct: 28,
    expectedCagrPct: 5.4,
    volatilityPct: 6.1,
    sharpe: 0.48,
    maxDrawdownPct: -11.8,
    equityBeta: 0.25,
    inflationBeta: -0.25,
    feeBps: 11,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: -1, recessionDisinfl: 1, highRatesNorm: 2 },
    taglineCn: '兼具适中久期与 90–140bps 信用利差，承接企业年金常规给付现金流',
    mechanismCn: '分散投资北美、欧洲投资级企业债及 AAA/AA 级机构 MBS 与 CLO 优先档，在严控违约率的同时增厚固收底仓静态票息。',
    returnDriversCn: ['基准国债收益率 + 投资级信用利差双重收益', '高等级结构化证券（MBS/CLO）提供浮动利率与超额抵押保护', '契合现金流驱动投资（CDI）定息匹配需求'],
    riskWarningCn: '流动性在系统性信用紧缩时迅速变薄，需限制 BBB- 以下临近堕落天使仓位。',
    compatibleMethodologies: ['SAA', 'LDI', 'ReferencePortfolio'],
    pioneerFundIds: ['GPIF', 'NCSSF', 'CALSTRS', 'ABP'],
  },
  {
    id: 'fi_em_hy_debt',
    assetClass: 'fixedIncome',
    nameCn: '新兴市场主权债与高收益信用',
    nameEn: 'EM Sovereign & High Yield Credit',
    role: 'Income',
    liquidity: 'Daily',
    adoptionTrend: 'Trimming',
    globalPensionShareInClassPct: 12,
    expectedCagrPct: 6.8,
    volatilityPct: 9.8,
    sharpe: 0.44,
    maxDrawdownPct: -17.4,
    equityBeta: 0.55,
    inflationBeta: 0.1,
    feeBps: 28,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: -1, recessionDisinfl: -1, highRatesNorm: 1 },
    taglineCn: '高票息但具高权益相关性，近年部分预算被流动性溢价更高的私募信贷替代',
    mechanismCn: '捕捉美元计价与本币新兴市场主权高息及欧美 BB/B 级企业债机会，兼具部分汇率分散价值但周期敏感度高。',
    returnDriversCn: ['7%–8% 高静态票息提供快速复利与回撤修复力', '部分新兴市场央行先发制人降息带来的汇债双击', '利差收窄阶段产生可观交易资本利得'],
    riskWarningCn: '危机期呈现“伪分散”特性，利差走阔与汇率贬值常与股市暴跌共振。',
    compatibleMethodologies: ['SAA', 'TPA'],
    pioneerFundIds: ['NPS', 'CALPERS', 'FUTURE_FUND', 'OMERS'],
  },

  // 3. Private Equity & Credit (sum = 100%)
  {
    id: 'pe_buyout',
    assetClass: 'privateEquity',
    nameCn: '控股并购基金 (LBO / Buyout)',
    nameEn: 'Control Buyout Funds',
    role: 'Growth',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Stable',
    globalPensionShareInClassPct: 38,
    expectedCagrPct: 12.1,
    volatilityPct: 14.2,
    sharpe: 0.68,
    maxDrawdownPct: -17.5,
    equityBeta: 0.85,
    inflationBeta: 0.2,
    feeBps: 165,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: -1, recessionDisinfl: -1, highRatesNorm: 0 },
    taglineCn: '大型公共基金超越公开股票的核心引擎，但高利率正倒逼筛选运营增值型 GP',
    mechanismCn: '通过控股权收购成熟现金流企业，借助运营效率改造、并购整合（Roll-up）与资本结构优化实现 3–5 年维度长期复利增值。',
    returnDriversCn: ['运营精益化与定价权提升而非单纯财务杠杆扩张', '主动治理避免二级市场季度盈利短期主义干扰', 'S 基金（Secondary）折价接盘提升 J 曲线前期现金流'],
    riskWarningCn: '低息时代“估值扩张红利”消退，DPI 退出变慢，叠加传统 2/20 高费用侵蚀净回报。',
    compatibleMethodologies: ['SAA', 'TPA'],
    pioneerFundIds: ['CALPERS', 'WSIB', 'CPPIB', 'CALSTRS'],
  },
  {
    id: 'pe_growth_vc',
    assetClass: 'privateEquity',
    nameCn: '成长股权与硬科技风投 (Growth & VC)',
    nameEn: 'Growth Equity & Deep-Tech VC',
    role: 'Growth',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Stable',
    globalPensionShareInClassPct: 16,
    expectedCagrPct: 13.4,
    volatilityPct: 19.5,
    sharpe: 0.56,
    maxDrawdownPct: -26.4,
    equityBeta: 1.05,
    inflationBeta: 0.1,
    feeBps: 185,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: -2, recessionDisinfl: -1, highRatesNorm: 0 },
    taglineCn: '捕捉 AI 算力、生物医药与能源革命早期非线性爆发，严控高估值泡沫周期',
    mechanismCn: '以少数股权投资高增速尚未上市的科技与医疗独角兽，通过跨年份（Vintage）平滑分散单年估值过热风险。',
    returnDriversCn: ['AI 基础设施、半导体与生命科学突破性渗透', '一级市场独角兽长期滞留私有市场带来的前期红利', '头部顶流 VC/Growth 基金显著的业绩持续性（Persistence）'],
    riskWarningCn: '高度依赖顶层管理人准入资质，底部 50% 基金扣费后回报显著跑输公开指数。',
    compatibleMethodologies: ['TPA', 'SAA'],
    pioneerFundIds: ['CPPIB', 'FUTURE_FUND', 'NCSSF', 'OMERS'],
  },
  {
    id: 'pe_direct_coinvest',
    assetClass: 'privateEquity',
    nameCn: '加拿大式直投与免管理费跟投',
    nameEn: 'Direct Private Equity & Co-Investment',
    role: 'Growth',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 20,
    expectedCagrPct: 13.2,
    volatilityPct: 13.8,
    sharpe: 0.78,
    maxDrawdownPct: -15.9,
    equityBeta: 0.8,
    inflationBeta: 0.25,
    feeBps: 35,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: 0, recessionDisinfl: -1, highRatesNorm: 1 },
    taglineCn: '“枫叶模式”核心秘密武器：砍掉约 130bps 双层费率，把 GP 利润留归退休金',
    mechanismCn: '组建百人级内部直投专家团队，直接牵头收购资产或与顶流 GP 共同出资（No-Fee/No-Carry Co-invest），直接将费用率压降至 35bps 左右。',
    returnDriversCn: ['直投+免管理费跟投每年额外省下 100–150bps 净收益', '自主决定持有周期突破 5 年期基金被迫卖出魔咒', '在 TPA 框架下精准按组合稀缺因子挑选单笔资产'],
    riskWarningCn: '对内部投研团队薪酬市场化、尽调风控与投后董事会管理能力提出极高治理门槛。',
    compatibleMethodologies: ['TPA', 'LDI'],
    pioneerFundIds: ['CPPIB', 'OTPP', 'OMERS', 'PSP_CAN'],
  },
  {
    id: 'pe_private_credit',
    assetClass: 'privateEquity',
    nameCn: '私募直接借贷与夹层信贷',
    nameEn: 'Direct Lending & Private Credit',
    role: 'Income',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 26,
    expectedCagrPct: 9.6,
    volatilityPct: 6.4,
    sharpe: 1.11,
    maxDrawdownPct: -7.8,
    equityBeta: 0.32,
    inflationBeta: 0.45,
    feeBps: 75,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 1, recessionDisinfl: -1, highRatesNorm: 2 },
    taglineCn: '高利率时代全球养老金增速最快的明星品类：SOFR 浮息 + 550bps 利差造就高夏普收益',
    mechanismCn: '填补巴塞尔协议后银行退出中型企业直贷留下的真空，提供第一顺位优先担保浮息贷款（Senior Secured Floating Rate），天然免疫基准加息冲击。',
    returnDriversCn: ['基准利率（4%–5%）+ 500bps 信用利差形成近 10% 现金票息', '第一留置权与严格契约条款（Covenants）保障高回收率', '浮息结构大幅压缩久期风险，契合全组合稳定造血'],
    riskWarningCn: '大量资金涌入推低新建项目条款严苛度，经济深度衰退下警惕底层企业利息覆盖倍数恶化。',
    compatibleMethodologies: ['TPA', 'SAA', 'LDI'],
    pioneerFundIds: ['CALPERS', 'FUTURE_FUND', 'PSP_CAN', 'ART_AUS'],
  },

  // 4. Real Assets (sum = 100%)
  {
    id: 'ra_core_infra',
    assetClass: 'realAssets',
    nameCn: '核心特许经营基础设施 (电网/收费/水务)',
    nameEn: 'Core Regulated & Brownfield Infrastructure',
    role: 'InflationHedge',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 34,
    expectedCagrPct: 8.7,
    volatilityPct: 6.8,
    sharpe: 0.91,
    maxDrawdownPct: -6.5,
    equityBeta: 0.25,
    inflationBeta: 0.85,
    feeBps: 45,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 2, recessionDisinfl: 0, highRatesNorm: 1 },
    taglineCn: '养老金最天然匹配的“超长期现金流 + CPI 合同调价”垄断实物资产',
    mechanismCn: '持有机场、港口、收费公路、配电网与供水网等自然垄断核心基建，特许经营合约内嵌“CPI + 固定利差”费率上调条款。',
    returnDriversCn: ['CPI 通胀传导机制令 2022–2024 高通胀期间现金流大幅上修', '刚性基础设施需求使衰退期流量极其抗跌', '澳大利亚 Super 已率先将低费率基建引入默认 DC 组合'],
    riskWarningCn: '受监管定价审查及主权政治政策变化影响，极端高利率下估值贴现率亦有一定上移。',
    compatibleMethodologies: ['TPA', 'LifecycleDC', 'LDI', 'SAA'],
    pioneerFundIds: ['AUSSUPER', 'OMERS', 'OTPP', 'CPPIB'],
  },
  {
    id: 'ra_energy_digital_infra',
    assetClass: 'realAssets',
    nameCn: '新能源转型与 AI 算力数据中心基建',
    nameEn: 'Energy Transition & Digital Infra',
    role: 'InflationHedge',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 22,
    expectedCagrPct: 10.6,
    volatilityPct: 9.8,
    sharpe: 0.83,
    maxDrawdownPct: -9.8,
    equityBeta: 0.42,
    inflationBeta: 0.72,
    feeBps: 68,
    macroRegimeScores: { highGrowthLowInfl: 2, stagflation: 1, recessionDisinfl: 0, highRatesNorm: 1 },
    taglineCn: '2025–2026 PI 300 机构竞逐核心赛道：用长期合同锁定科技巨头电力与算力租赁',
    mechanismCn: '投资超大规模 AI 数据中心、跨境海底光缆、海上风电及储能电站，通常与科技云巨头签订 10–15 年长约购电与机柜承租协议（PPA）。',
    returnDriversCn: ['生成式 AI 算力基础设施结构性供给短缺', '科技巨头（AA 级信用）长期照付不议租约锁定现金流', '能源转型资本开支兼具增长弹性与实物防御'],
    riskWarningCn: '绿地开发阶段存在建造成本超支、并网审批延期及技术迭代折旧风险。',
    compatibleMethodologies: ['TPA', 'SAA', 'LDI'],
    pioneerFundIds: ['CPPIB', 'ABP', 'ART_AUS', 'PSP_CAN'],
  },
  {
    id: 'ra_core_realestate',
    assetClass: 'realAssets',
    nameCn: '物流仓储与核心商业/租赁不动产',
    nameEn: 'Logistics, Residential & Core Real Estate',
    role: 'InflationHedge',
    liquidity: 'Quarterly',
    adoptionTrend: 'Trimming',
    globalPensionShareInClassPct: 36,
    expectedCagrPct: 7.1,
    volatilityPct: 8.6,
    sharpe: 0.53,
    maxDrawdownPct: -14.2,
    equityBeta: 0.38,
    inflationBeta: 0.65,
    feeBps: 52,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 1, recessionDisinfl: -1, highRatesNorm: -1 },
    taglineCn: '剧烈内部结构洗牌：减仓传统甲级写字楼，重仓物流冷链与长租保障公寓',
    mechanismCn: '依托现代物流仓储（电商枢纽）、多户长租住宅与优质零售地产获取长期租金收益及不动产保值增值。',
    returnDriversCn: ['一线核心仓储物流与租赁公寓出租率持续维持 95%+', '租金随通胀与名义工资增长逐年重定价', '在经历 2023–2024 估值重估出清后资本化率（Cap Rate）重回吸引区间'],
    riskWarningCn: '传统 CBD 写字楼受远程办公结构性压制估值尚未完全出清，再融资利率上升挤压杠杆收益。',
    compatibleMethodologies: ['ReferencePortfolio', 'SAA', 'LDI'],
    pioneerFundIds: ['NBIM', 'CALPERS', 'PFZW', 'NPS'],
  },
  {
    id: 'ra_timber_agri',
    assetClass: 'realAssets',
    nameCn: '林地、耕地与自然资本 (Timber & Agri)',
    nameEn: 'Timberland, Agriculture & Natural Capital',
    role: 'InflationHedge',
    liquidity: 'MultiYearLock',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 8,
    expectedCagrPct: 7.4,
    volatilityPct: 5.2,
    sharpe: 0.94,
    maxDrawdownPct: -4.2,
    equityBeta: 0.08,
    inflationBeta: 0.82,
    feeBps: 58,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 2, recessionDisinfl: 0, highRatesNorm: 1 },
    taglineCn: '独有“生物自然生长收益 + 碳汇期权”双重回报，与金融市场几乎零相关',
    mechanismCn: '持有北美、澳洲与南美可持续认证商业林地及高水资源保证农田，林木即使不砍伐每年仍自然增材积，可按市场价格灵活选择收获年份。',
    returnDriversCn: ['生物生长贡献稳健约 4%–5% 底层实体收益（不受华尔街情绪左右）', '木材/农产品现货价格高度跟随通胀', '企业净零排放采购高质量林业碳汇信用带来的额外期权'],
    riskWarningCn: '现货交易市场小众且单笔出清周期长，同时面临极端野火、虫害等气候物理风险。',
    compatibleMethodologies: ['TPA', 'LDI'],
    pioneerFundIds: ['AP7_SWE', 'FUTURE_FUND', 'ATP_DNK', 'PSP_CAN'],
  },

  // 5. Alternatives & Hedge (sum = 100%)
  {
    id: 'alt_multi_strat_pod',
    assetClass: 'alternatives',
    nameCn: '多策略多团队对冲平台 (Multi-Strat Pods)',
    nameEn: 'Multi-Strategy Multi-PM Hedge Platforms',
    role: 'UncorrelatedAlpha',
    liquidity: 'Quarterly',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 34,
    expectedCagrPct: 8.9,
    volatilityPct: 4.5,
    sharpe: 1.42,
    maxDrawdownPct: -4.1,
    equityBeta: 0.08,
    inflationBeta: 0.25,
    feeBps: 145,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 2, recessionDisinfl: 1, highRatesNorm: 2 },
    taglineCn: '严格止损与风险因子中性，在 2022 股债双杀期验证全天候绝对收益实力',
    mechanismCn: '在单一平台下整合股票市场中性、统计套利、可转债套利与事件驱动数十个独立团队（Pods），通过中央风控实时锁死净多头 β 与单团队最大回撤。',
    returnDriversCn: ['零净市场方向敞口，依赖个股/跨市场相对定价偏差套利', '严格集中风控将波动率锁在 4%–5% 区间实现极高夏普比率', '高利率环境中保证金生息底仓额外增厚收益'],
    riskWarningCn: 'Pass-through 费用极高，且同类拥挤因子在极端去杠杆踩踏期存在瞬时流动性回撤风险。',
    compatibleMethodologies: ['TPA', 'SAA'],
    pioneerFundIds: ['FUTURE_FUND', 'CPPIB', 'SWIB', 'CALPERS'],
  },
  {
    id: 'alt_global_macro_cta',
    assetClass: 'alternatives',
    nameCn: '全球宏观对冲与趋势跟踪 CTA',
    nameEn: 'Global Macro & Managed Futures (CTA)',
    role: 'UncorrelatedAlpha',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 26,
    expectedCagrPct: 7.5,
    volatilityPct: 8.8,
    sharpe: 0.57,
    maxDrawdownPct: -9.5,
    equityBeta: -0.18,
    inflationBeta: 0.65,
    feeBps: 85,
    macroRegimeScores: { highGrowthLowInfl: 0, stagflation: 2, recessionDisinfl: 2, highRatesNorm: 1 },
    taglineCn: '“危机 Alpha”正统代表：在重大宏观拐点（加息趋势或金融危机）双向做多做空爆发超额',
    mechanismCn: '跨股指、主权债、汇率与大宗商品期货运用系统动量模型或宏观研究双向押注趋势，是少数既能受益于 2008 衰退又能受益于 2022 加息通胀的工具。',
    returnDriversCn: ['货币政策与商品周期产生持续数季度的单边趋势行情', '与传统股票组合在危机期间呈现显著“正微笑曲线”负相关', '高期货保证金效率（大多资金可停泊于高息国库券）'],
    riskWarningCn: '在无明确宏观趋势的宽幅震荡市（Whipsaw）面临小幅持续磨损。',
    compatibleMethodologies: ['TPA', 'LDI'],
    pioneerFundIds: ['ATP_DNK', 'FUTURE_FUND', 'SWIB', 'CPPIB'],
  },
  {
    id: 'alt_risk_parity_arp',
    assetClass: 'alternatives',
    nameCn: '跨资产风险平价与另类风险溢价 (ARP)',
    nameEn: 'Risk Parity & Alternative Risk Premia',
    role: 'UncorrelatedAlpha',
    liquidity: 'Daily',
    adoptionTrend: 'Stable',
    globalPensionShareInClassPct: 24,
    expectedCagrPct: 6.9,
    volatilityPct: 7.4,
    sharpe: 0.59,
    maxDrawdownPct: -10.8,
    equityBeta: 0.28,
    inflationBeta: 0.42,
    feeBps: 28,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 0, recessionDisinfl: 1, highRatesNorm: 1 },
    taglineCn: '用等风险贡献替代“伪分散”，以低成本规则策略替代传统昂贵对冲基金',
    mechanismCn: '按波动率倒数平衡股票、名义国债、通胀债券与商品风险暴露，辅以汇率利差（Carry）、波动率卖出与并购套利等系统化 ARP。',
    returnDriversCn: ['打破传统 60/40 组合 90% 风险被股票独占的结构失衡', '费率仅为传统对冲基金的 1/4 且日频透明可穿透', '在生长/通胀稳态切换中平稳提取跨资产分散红利'],
    riskWarningCn: '纯债券加杠杆版本在 2022 股债双杀同期承压，需融入大宗商品与 ARP 增强对冲。',
    compatibleMethodologies: ['TPA', 'LDI', 'SAA'],
    pioneerFundIds: ['SWIB', 'ATP_DNK', 'CALPERS', 'OTPP'],
  },
  {
    id: 'alt_ils_royalties',
    assetClass: 'alternatives',
    nameCn: '保险连接证券 (ILS/巨灾债) 与版权费',
    nameEn: 'Insurance-Linked Securities & Royalties',
    role: 'UncorrelatedAlpha',
    liquidity: 'Quarterly',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 16,
    expectedCagrPct: 8.8,
    volatilityPct: 5.4,
    sharpe: 1.17,
    maxDrawdownPct: -6.9,
    equityBeta: 0.02,
    inflationBeta: 0.15,
    feeBps: 70,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 1, recessionDisinfl: 1, highRatesNorm: 2 },
    taglineCn: '完全脱离华尔街经济周期：承保飓风地震、制药专利与音乐版权流现金流',
    mechanismCn: '承担传统再保险公司转出的极端自然灾害尾部赔付（Cat Bonds），或买断成熟药品/娱乐专利特许权使用费（Royalties），获取高息独立风险溢价。',
    returnDriversCn: ['与美股/美联储利率宏观周期接近绝对 0 相关性', '再保险资本紧缩使近年巨灾债保费率维持历史高位（T-Bill + 600bps）', '全额抵押浮息结构天然享有高基准利率红利'],
    riskWarningCn: '回报呈负偏态分布——平常年份平稳收息，遭遇百年一遇强飓风直击发达都市圈时产生单次本金损失。',
    compatibleMethodologies: ['TPA', 'LDI', 'SAA'],
    pioneerFundIds: ['OTPP', 'FUTURE_FUND', 'PSP_CAN', 'PFZW'],
  },

  // 6. Cash & Liquidity Overlay (sum = 100%)
  {
    id: 'cash_tbill_mmf',
    assetClass: 'cash',
    nameCn: '短期国库券与主权货币市场池',
    nameEn: 'Treasury Bills & Sovereign Money Market',
    role: 'Liquidity',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 68,
    expectedCagrPct: 4.3,
    volatilityPct: 0.8,
    sharpe: 2.25,
    maxDrawdownPct: -0.2,
    equityBeta: 0.0,
    inflationBeta: 0.55,
    feeBps: 2,
    macroRegimeScores: { highGrowthLowInfl: 0, stagflation: 2, recessionDisinfl: 1, highRatesNorm: 2 },
    taglineCn: '不再是“零收益拖累”：4%+ 无风险票息叠加充裕弹药以应对 PE 出资与再平衡抄底',
    mechanismCn: '投资 3–12 个月主权国库券、正回购（Repo）与高评级短融，在确保 T+0 赎回即时支取退休金的同时高效留存等待错杀期权。',
    returnDriversCn: ['高利率周期内短端无风险票息（4%–5%）直接提供正实际回报', '保障 DB 计划月度给付及 PE Capital Call 绝不违约', '在市场危机暴跌窗口保有珍贵低买机会成本期权'],
    riskWarningCn: '若央行为应对衰退快速大幅降息，现金再投资收益率将在半年内迅速下滑（再投资风险）。',
    compatibleMethodologies: ['ReferencePortfolio', 'SAA', 'LifecycleDC'],
    pioneerFundIds: ['FRTIB_TSP', 'NBIM', 'NCSSF', 'GPIF'],
  },
  {
    id: 'cash_collateral_overlay',
    assetClass: 'cash',
    nameCn: '全组合合成叠层 (Futures Overlay) 保证金库',
    nameEn: 'Collateral Pool & Derivatives Overlay Reserve',
    role: 'Liquidity',
    liquidity: 'Daily',
    adoptionTrend: 'Expanding',
    globalPensionShareInClassPct: 32,
    expectedCagrPct: 4.6,
    volatilityPct: 1.5,
    sharpe: 1.4,
    maxDrawdownPct: -1.1,
    equityBeta: 0.02,
    inflationBeta: 0.45,
    feeBps: 5,
    macroRegimeScores: { highGrowthLowInfl: 1, stagflation: 2, recessionDisinfl: 1, highRatesNorm: 2 },
    taglineCn: 'TPA 与 LDI 的流动性中枢：支撑全组合免抛售实物即可用期货/互换瞬间调仓',
    mechanismCn: '依据 2022 英国 LDI 危机教训升级的高标准流动储备：集中统筹外汇远期对冲、利率互换与股指期货所需初始及变动保证金，盘活非现金资产效率。',
    returnDriversCn: ['令大资金无需买卖重仓实物/私募即可秒级调整股/债/汇风险暴露', '防杜极端波动日被强制平仓或折价甩卖核心资产（Fire-sale）', '全组合统筹资金池显著降低冗余空闲现金比例'],
    riskWarningCn: '需要全天候每日集中度与跨清算所衍生品保证金压力测试监控系统。',
    compatibleMethodologies: ['TPA', 'LDI'],
    pioneerFundIds: ['CPPIB', 'ABP', 'OTPP', 'ATP_DNK'],
  },
];

export const SUB_STRATEGY_MAP: Record<string, AssetSubStrategy> = ASSET_SUB_STRATEGIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, AssetSubStrategy>,
);

export const STRATEGY_PRESETS: StrategyPreset[] = [
  {
    id: 'allWeather',
    nameCn: '全天候危机韧性多策略',
    subtitleCn: '均衡配置全球权益 β、核心基建、多策略 Pod 与 CTA，严防 2022 式滞胀与衰退',
    entries: [
      { strategyId: 'eq_factor_smartbeta', weightPct: 24 },
      { strategyId: 'fi_tips_linker', weightPct: 16 },
      { strategyId: 'pe_private_credit', weightPct: 14 },
      { strategyId: 'ra_core_infra', weightPct: 16 },
      { strategyId: 'alt_multi_strat_pod', weightPct: 14 },
      { strategyId: 'alt_global_macro_cta', weightPct: 10 },
      { strategyId: 'cash_collateral_overlay', weightPct: 6 },
    ],
  },
  {
    id: 'mapleDirect',
    nameCn: '加拿大枫叶直投架构',
    subtitleCn: '仿效 CPPIB / OTPP：以直投 PE、AI 能源基建与低相关另类捕捉最高长期夏普',
    entries: [
      { strategyId: 'eq_global_passive', weightPct: 18 },
      { strategyId: 'eq_factor_smartbeta', weightPct: 10 },
      { strategyId: 'fi_sovereign_ldi', weightPct: 14 },
      { strategyId: 'pe_direct_coinvest', weightPct: 22 },
      { strategyId: 'ra_energy_digital_infra', weightPct: 16 },
      { strategyId: 'alt_ils_royalties', weightPct: 12 },
      { strategyId: 'cash_collateral_overlay', weightPct: 8 },
    ],
  },
  {
    id: 'incomeInfra',
    nameCn: '高利率生息与实物抗通胀',
    subtitleCn: '重仓 SOFR 浮息私募信贷、核心基建与投资级信用，瞄准稳定高现金派息',
    entries: [
      { strategyId: 'eq_esg_transition', weightPct: 14 },
      { strategyId: 'fi_ig_corporate', weightPct: 20 },
      { strategyId: 'pe_private_credit', weightPct: 26 },
      { strategyId: 'ra_core_infra', weightPct: 20 },
      { strategyId: 'ra_timber_agri', weightPct: 10 },
      { strategyId: 'cash_tbill_mmf', weightPct: 10 },
    ],
  },
  {
    id: 'lowFeeCore',
    nameCn: '极低费率高流动参考组合',
    subtitleCn: '全口径费率低于 10bps、每日流动性 90%+，适合超大型主权与 DC 默认池',
    entries: [
      { strategyId: 'eq_global_passive', weightPct: 44 },
      { strategyId: 'eq_factor_smartbeta', weightPct: 14 },
      { strategyId: 'fi_sovereign_ldi', weightPct: 24 },
      { strategyId: 'fi_tips_linker', weightPct: 10 },
      { strategyId: 'cash_tbill_mmf', weightPct: 8 },
    ],
  },
];

export function getAssetClassGlobalStats(
  entities: PensionEntity[],
  assetKey: AssetClassKey,
  year = 2025,
): AssetClassGlobalStats {
  const countries = entities.filter((e) => e.level === 'country');
  let totalGlobalAum = 0;
  let totalAssetAum = 0;
  let totalGlobal2015 = 0;
  let totalAsset2015 = 0;

  for (const c of countries) {
    const snap = getSnapshotForYear(c, year);
    totalGlobalAum += snap.aumUsdBillion;
    totalAssetAum += snap.aumUsdBillion * ((snap.assetAllocation[assetKey] ?? 0) / 100);

    const base = getSnapshotForYear(c, 2015);
    totalGlobal2015 += base.aumUsdBillion;
    totalAsset2015 += base.aumUsdBillion * ((base.assetAllocation[assetKey] ?? 0) / 100);
  }

  const globalWeightPct = totalGlobalAum > 0 ? (totalAssetAum / totalGlobalAum) * 100 : 0;
  const globalWeight2015 = totalGlobal2015 > 0 ? (totalAsset2015 / totalGlobal2015) * 100 : 0;

  const institutions = entities.filter((e) => e.level === 'institution');
  const topHolders = institutions
    .map((inst) => {
      const snap = getSnapshotForYear(inst, year);
      const weightPct = snap.assetAllocation[assetKey] ?? 0;
      const allocatedBillion = snap.aumUsdBillion * (weightPct / 100);
      return {
        entity: inst,
        weightPct: Math.round(weightPct * 10) / 10,
        allocatedBillion: Math.round(allocatedBillion * 10) / 10,
      };
    })
    .sort((a, b) => b.allocatedBillion - a.allocatedBillion)
    .slice(0, 5);

  const subStrategyCount = ASSET_SUB_STRATEGIES.filter((s) => s.assetClass === assetKey).length;

  return {
    assetKey,
    year,
    totalAllocatedBillion: Math.round(totalAssetAum * 10) / 10,
    globalWeightPct: Math.round(globalWeightPct * 10) / 10,
    deltaVs2015PctPt: Math.round((globalWeightPct - globalWeight2015) * 10) / 10,
    subStrategyCount,
    topHolders,
  };
}

function estimatePairwiseCorrelation(a: AssetSubStrategy, b: AssetSubStrategy): number {
  if (a.id === b.id) return 1.0;
  // High positive correlation within same asset class
  if (a.assetClass === b.assetClass) {
    if (a.role === 'UncorrelatedAlpha' && b.role === 'UncorrelatedAlpha') return 0.28;
    return 0.72;
  }
  // Low or negative correlation for UncorrelatedAlpha or Cash
  if (a.role === 'Liquidity' || b.role === 'Liquidity') return 0.05;
  if (a.role === 'UncorrelatedAlpha' || b.role === 'UncorrelatedAlpha') {
    const prodBeta = a.equityBeta * b.equityBeta;
    return Math.max(-0.25, Math.min(0.35, 0.1 + prodBeta * 0.4));
  }
  // LDI sovereign vs Equity/Growth carries negative-to-low correlation
  if (
    (a.role === 'LdiProtection' && b.equityBeta > 0.5) ||
    (b.role === 'LdiProtection' && a.equityBeta > 0.5)
  ) {
    return -0.12;
  }
  // Cross-class correlation driven by common equity + inflation beta structure
  const equityCov = Math.min(0.65, a.equityBeta * b.equityBeta * 0.65);
  const inflCov = a.inflationBeta * b.inflationBeta * 0.25;
  return Math.max(-0.2, Math.min(0.82, 0.15 + equityCov + inflCov));
}

export function computeSubStrategyMixMetrics(
  entries: StrategyMixEntry[],
  riskFreeRate = 2.5,
): StrategyMixMetrics {
  const valid = entries
    .map((e) => ({
      strategyId: e.strategyId,
      weightPct: Math.max(0, e.weightPct),
      strategy: SUB_STRATEGY_MAP[e.strategyId],
    }))
    .filter((item): item is StrategyMixEntry & { strategy: AssetSubStrategy } =>
      Boolean(item.strategy) && item.weightPct > 0,
    );

  const rawSum = valid.reduce((acc, x) => acc + x.weightPct, 0);

  const emptyClassBreakdown = ASSET_CLASSES.reduce((acc, a) => {
    acc[a.key] = 0;
    return acc;
  }, {} as Record<AssetClassKey, number>);

  const emptyRoleBreakdown: Record<StrategyRole, number> = {
    Growth: 0,
    Income: 0,
    InflationHedge: 0,
    LdiProtection: 0,
    UncorrelatedAlpha: 0,
    Liquidity: 0,
  };

  if (valid.length === 0 || rawSum <= 0) {
    return {
      expectedCagrPct: 0,
      diversifiedVolatilityPct: 0,
      undiversifiedVolatilityPct: 0,
      diversificationBenefitPct: 0,
      sharpe: 0,
      estMaxDrawdownPct: 0,
      equityBeta: 0,
      inflationBeta: 0,
      weightedFeeBps: 0,
      illiquidSharePct: 0,
      assetClassBreakdown: emptyClassBreakdown,
      roleBreakdown: emptyRoleBreakdown,
      normalizedEntries: [],
    };
  }

  const normalizedEntries = valid.map((v) => ({
    strategyId: v.strategyId,
    weightPct: (v.weightPct / rawSum) * 100,
    strategy: v.strategy,
  }));

  let expCagr = 0;
  let undivVol = 0;
  let estMaxDd = 0;
  let eqBeta = 0;
  let inflBeta = 0;
  let feeBps = 0;
  let illiquidPct = 0;

  for (const item of normalizedEntries) {
    const w = item.weightPct / 100;
    const s = item.strategy;
    expCagr += w * s.expectedCagrPct;
    undivVol += w * s.volatilityPct;
    estMaxDd += w * s.maxDrawdownPct;
    eqBeta += w * s.equityBeta;
    inflBeta += w * s.inflationBeta;
    feeBps += w * s.feeBps;
    if (s.liquidity === 'MultiYearLock') {
      illiquidPct += item.weightPct;
    }
    emptyClassBreakdown[s.assetClass] += item.weightPct;
    emptyRoleBreakdown[s.role] += item.weightPct;
  }

  // Pairwise covariance sum for portfolio volatility
  let variance = 0;
  for (let i = 0; i < normalizedEntries.length; i++) {
    for (let j = 0; j < normalizedEntries.length; j++) {
      const wi = normalizedEntries[i].weightPct / 100;
      const wj = normalizedEntries[j].weightPct / 100;
      const si = normalizedEntries[i].strategy;
      const sj = normalizedEntries[j].strategy;
      const corr = estimatePairwiseCorrelation(si, sj);
      variance += wi * wj * si.volatilityPct * sj.volatilityPct * corr;
    }
  }

  const divVol = Math.sqrt(Math.max(0, variance));
  const divRatio = undivVol > 0.05 ? divVol / undivVol : 1;
  // Max drawdown benefits moderately from cross-strategy diversification
  const adjMaxDd = estMaxDd * (0.45 + 0.55 * divRatio);
  const sharpe = divVol > 0.05 ? (expCagr - riskFreeRate) / divVol : 0;

  for (const k of Object.keys(emptyClassBreakdown) as AssetClassKey[]) {
    emptyClassBreakdown[k] = Math.round(emptyClassBreakdown[k] * 10) / 10;
  }
  for (const k of Object.keys(emptyRoleBreakdown) as StrategyRole[]) {
    emptyRoleBreakdown[k] = Math.round(emptyRoleBreakdown[k] * 10) / 10;
  }

  return {
    expectedCagrPct: Math.round(expCagr * 100) / 100,
    diversifiedVolatilityPct: Math.round(divVol * 100) / 100,
    undiversifiedVolatilityPct: Math.round(undivVol * 100) / 100,
    diversificationBenefitPct: Math.round((undivVol - divVol) * 100) / 100,
    sharpe: Math.round(sharpe * 100) / 100,
    estMaxDrawdownPct: Math.round(adjMaxDd * 100) / 100,
    equityBeta: Math.round(eqBeta * 100) / 100,
    inflationBeta: Math.round(inflBeta * 100) / 100,
    weightedFeeBps: Math.round(feeBps * 10) / 10,
    illiquidSharePct: Math.round(illiquidPct * 10) / 10,
    assetClassBreakdown: emptyClassBreakdown,
    roleBreakdown: emptyRoleBreakdown,
    normalizedEntries: normalizedEntries.map((n) => ({
      ...n,
      weightPct: Math.round(n.weightPct * 10) / 10,
    })),
  };
}

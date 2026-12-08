import { AssetClassKey, AssetClassMeta, GovernanceModel } from '../types/pension';

export const ASSET_CLASSES: AssetClassMeta[] = [
  {
    key: 'publicEquity',
    labelCn: '公开市场股票',
    shortCn: '公开股票',
    labelEn: 'Public Equity',
    color: '#06b6d4',
    isPrivateOrAlt: false,
  },
  {
    key: 'fixedIncome',
    labelCn: '固定收益与国债',
    shortCn: '固定收益',
    labelEn: 'Fixed Income & LDI',
    color: '#3b82f6',
    isPrivateOrAlt: false,
  },
  {
    key: 'privateEquity',
    labelCn: '私募股权与信贷',
    shortCn: '私募股权/信贷',
    labelEn: 'Private Equity & Credit',
    color: '#8b5cf6',
    isPrivateOrAlt: true,
  },
  {
    key: 'realAssets',
    labelCn: '基建与房地产',
    shortCn: '基建/不动产',
    labelEn: 'Infra & Real Estate',
    color: '#10b981',
    isPrivateOrAlt: true,
  },
  {
    key: 'alternatives',
    labelCn: '多策略与对冲另类',
    shortCn: '对冲/多策略',
    labelEn: 'Hedge & Multi-Strategy',
    color: '#f59e0b',
    isPrivateOrAlt: true,
  },
  {
    key: 'cash',
    labelCn: '现金与短期流动性',
    shortCn: '现金流动性',
    labelEn: 'Cash & Liquidity',
    color: '#64748b',
    isPrivateOrAlt: false,
  },
];

export const ASSET_CLASS_MAP: Record<AssetClassKey, AssetClassMeta> = ASSET_CLASSES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<AssetClassKey, AssetClassMeta>,
);

export const GOVERNANCE_META: Record<
  GovernanceModel,
  { labelCn: string; badgeCn: string; color: string; bgClass: string; descCn: string }
> = {
  TPA: {
    labelCn: '总组合法 (TPA)',
    badgeCn: 'TPA 总组合',
    color: '#22d3ee',
    bgClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    descCn: '以单一总风险预算与流动性协同替代刚性大类配额，强调全组合风险因子穿透与跨资产竞争。',
  },
  ReferencePortfolio: {
    labelCn: '参考组合 (Reference Portfolio)',
    badgeCn: '参考组合',
    color: '#a78bfa',
    bgClass: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
    descCn: '以简洁低成本的被动股债组合作为机会成本基准，要求一切主动管理与私募另类配置证明超额价值。',
  },
  SAA: {
    labelCn: '战略资产配置 (SAA)',
    badgeCn: 'SAA 战略配置',
    color: '#34d399',
    bgClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    descCn: '围绕既定长期战略权重区间开展大类资产配置与动态再平衡，兼顾制度约束与长期收益目标。',
  },
  LDI: {
    labelCn: '负债驱动 (LDI / SAA)',
    badgeCn: 'LDI 负债驱动',
    color: '#fbbf24',
    bgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    descCn: '围绕给付型养老金久期与偿付率构建利率对冲组合，同时通过成长性卫星资产增厚收益。',
  },
};

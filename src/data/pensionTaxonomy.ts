import {
  AssetClassKey,
  PlanType,
  RegionKey,
  SponsorType,
  YearlyAllocation,
} from '../types/pension';

export const SPONSOR_META: Record<
  SponsorType,
  { labelCn: string; shortCn: string; color: string; bgClass: string; descCn: string }
> = {
  Sovereign: {
    labelCn: '主权养老/储备基金',
    shortCn: '主权基金',
    color: '#f59e0b',
    bgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    descCn: '由国家层面设立与监管的跨代际主权养老储备池（占 Top 300 机构数量约 8%）。',
  },
  Public: {
    labelCn: '公共部门养老基金',
    shortCn: '公共养老',
    color: '#22d3ee',
    bgClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    descCn: '覆盖公务员、教师、军公教等州/省/国家级公共部门计划（占 Top 300 约 42%，主权+公共合计占总资产 71.1%）。',
  },
  Corporate: {
    labelCn: '企业雇主养老计划',
    shortCn: '企业年金',
    color: '#60a5fa',
    bgClass: 'bg-blue-500/15 text-blue-300 border-blue-400/35',
    descCn: '由大型跨国公司为雇员发起的企业 DB/DC/混合退休金计划（占 Top 300 机构数量约 27%）。',
  },
  Independent: {
    labelCn: '独立/多雇主与行业基金',
    shortCn: '独立/行业',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    descCn: '面向多雇主或行业成员的专业受托养老金池，如澳洲 Super、荷兰行业基金及北欧机构（占 Top 300 约 22%）。',
  },
};

export const PLAN_TYPE_META: Record<
  PlanType,
  { labelCn: string; shortCn: string; color: string; bgClass: string; descCn: string }
> = {
  DB: {
    labelCn: '确定给付型 (DB)',
    shortCn: 'DB 给付型',
    color: '#60a5fa',
    bgClass: 'bg-blue-500/15 text-blue-200 border-blue-400/35',
    descCn: '承诺固定退休待遇公式，机构承担长寿与投资风险，在 P&I Top 300 资产中仍占 57.8%。',
  },
  DC: {
    labelCn: '确定缴费型 (DC)',
    shortCn: 'DC 缴费型',
    color: '#34d399',
    bgClass: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
    descCn: '个人账户积累与默认组合(TDF/MySuper)主导，在 P7 七大市场占比已达 63%，Top 300 占 28.5%。',
  },
  Reserve: {
    labelCn: '国家/社会保障储备型 (Reserve)',
    shortCn: '储备基金',
    color: '#fbbf24',
    bgClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    descCn: '跨周期平滑人口老龄化支付缺口的主权/国民储备资金（占 Top 300 资产约 12.8%）。',
  },
  Hybrid: {
    labelCn: '混合型 / 集体DC (Hybrid/CDC)',
    shortCn: '混合/CDC',
    color: '#a78bfa',
    bgClass: 'bg-violet-500/15 text-violet-200 border-violet-400/35',
    descCn: '结合DB风险共担与DC账户机制的新型架构（如荷兰WTP改革、北欧保证收益与美国混合计划，占 Top 300 约 0.9%）。',
  },
};

export const TAI_2026_BENCHMARKS = {
  p22TotalUsdB: 68274,
  p22GrowthPct: 9.6,
  p22GdpPct: 74,
  p7TotalUsdB: 61975,
  p7ShareOfP22Pct: 91,
  p7DcSharePct: 63,
  p7AssetMix: { equities: 48, bonds: 31, other: 19, cash: 3 },
  top300TotalUsdB: 27700,
  top300GrowthPct: 13.4,
  top20TotalUsdB: 11900,
  top20GrowthPct: 14.7,
  top300PlanShares: { DB: 57.8, DC: 28.5, Reserve: 12.8, Hybrid: 0.9 },
  top300SponsorCounts: { Public: 127, Corporate: 82, Independent: 67, Sovereign: 24 },
  sovereignPublicAumSharePct: 71.1,
} as const;

export type AnchorPoint = {
  year: number;
  aumUsdBillion: number;
  returnPct: number;
  assetAllocation: Record<AssetClassKey, number>;
  regionalAllocation: Record<RegionKey, number>;
};

const ASSET_KEYS: AssetClassKey[] = [
  'publicEquity',
  'fixedIncome',
  'privateEquity',
  'realAssets',
  'alternatives',
  'cash',
];

const REGION_KEYS: RegionKey[] = [
  'domestic',
  'northAmerica',
  'europe',
  'japan',
  'asiaPacExJp',
  'emergingMarkets',
];

export function normalizeTo100<K extends string>(
  record: Record<K, number>,
  keys: K[],
): Record<K, number> {
  const result = { ...record };
  let sum = 0;
  for (const k of keys) {
    result[k] = Math.round(Math.max(0, result[k]) * 10) / 10;
    sum += result[k];
  }
  const diff = Math.round((100 - sum) * 10) / 10;
  if (Math.abs(diff) > 0) {
    let maxKey = keys[0];
    for (const k of keys) {
      if (result[k] > result[maxKey]) maxKey = k;
    }
    result[maxKey] = Math.round((result[maxKey] + diff) * 10) / 10;
  }
  return result;
}

export function build11YearHistory(anchors: AnchorPoint[]): YearlyAllocation[] {
  const sorted = [...anchors].sort((a, b) => a.year - b.year);
  const history: YearlyAllocation[] = [];

  for (let year = 2015; year <= 2025; year++) {
    const exact = sorted.find((a) => a.year === year);
    if (exact) {
      history.push({
        year,
        aumUsdBillion: Math.round(exact.aumUsdBillion * 10) / 10,
        returnPct: Math.round(exact.returnPct * 10) / 10,
        assetAllocation: normalizeTo100(exact.assetAllocation, ASSET_KEYS),
        regionalAllocation: normalizeTo100(exact.regionalAllocation, REGION_KEYS),
      });
      continue;
    }

    let left = sorted[0];
    let right = sorted[sorted.length - 1];
    for (let i = 0; i < sorted.length - 1; i++) {
      if (year >= sorted[i].year && year <= sorted[i + 1].year) {
        left = sorted[i];
        right = sorted[i + 1];
        break;
      }
    }

    const span = right.year - left.year || 1;
    const t = (year - left.year) / span;

    const assetRaw = {} as Record<AssetClassKey, number>;
    for (const k of ASSET_KEYS) {
      assetRaw[k] = left.assetAllocation[k] + (right.assetAllocation[k] - left.assetAllocation[k]) * t;
    }

    const regionRaw = {} as Record<RegionKey, number>;
    for (const k of REGION_KEYS) {
      regionRaw[k] =
        left.regionalAllocation[k] + (right.regionalAllocation[k] - left.regionalAllocation[k]) * t;
    }

    history.push({
      year,
      aumUsdBillion:
        Math.round((left.aumUsdBillion + (right.aumUsdBillion - left.aumUsdBillion) * t) * 10) / 10,
      returnPct: Math.round((left.returnPct + (right.returnPct - left.returnPct) * t) * 10) / 10,
      assetAllocation: normalizeTo100(assetRaw, ASSET_KEYS),
      regionalAllocation: normalizeTo100(regionRaw, REGION_KEYS),
    });
  }

  return history;
}

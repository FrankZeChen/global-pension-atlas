import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  RefreshCw,
  Scale,
  Cpu,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { MethodologyId } from '../../types/pension';

interface MethodologyDiagramsProps {
  activeMethod: MethodologyId;
}

/* ============================================================================
 * 1. SAA: 固定资产桶 + 偏离容忍带与机械再平衡
 * ==========================================================================*/
type MarketRegime = 'balanced' | 'equityBoom' | 'equityCrash';

interface BucketState {
  nameCn: string;
  target: number;
  min: number;
  max: number;
  actual: number;
  color: string;
}

const SaaBucketDiagram: React.FC = () => {
  const [regime, setRegime] = useState<MarketRegime>('equityBoom');
  const [rebalanced, setRebalanced] = useState(false);

  const buckets: BucketState[] = useMemo(() => {
    const base = [
      { nameCn: '公开市场股票', target: 40, min: 35, max: 45, color: '#38bdf8' },
      { nameCn: '固定收益债券', target: 30, min: 25, max: 35, color: '#818cf8' },
      { nameCn: '私募股权 (PE)', target: 15, min: 10, max: 20, color: '#10b981' },
      { nameCn: '实物与另类', target: 15, min: 10, max: 20, color: '#f59e0b' },
    ];
    const shifts: Record<MarketRegime, number[]> = {
      balanced: [40.2, 29.8, 15.1, 14.9],
      equityBoom: [47.8, 24.1, 14.6, 13.5],
      equityCrash: [32.4, 36.4, 15.9, 15.3],
    };
    return base.map((b, i) => ({
      ...b,
      actual: rebalanced ? b.target : shifts[regime][i],
    }));
  }, [regime, rebalanced]);

  const breaches = buckets.filter((b) => b.actual > b.max || b.actual < b.min);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'balanced' as const, label: '常态均衡' },
            { id: 'equityBoom' as const, label: '牛市股票超配 (+25%)' },
            { id: 'equityCrash' as const, label: '熊市股票低配 (-20%)' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setRegime(btn.id);
                setRebalanced(false);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                regime === btn.id
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-900/70 border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setRebalanced((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
            rebalanced
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
              : breaches.length > 0
                ? 'bg-amber-500/20 border-amber-400 text-amber-200 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-slate-300'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {rebalanced ? '已恢复目标权重 (查看漂移态)' : '执行纪律再平衡'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {buckets.map((b) => {
          const isOver = b.actual > b.max;
          const isUnder = b.actual < b.min;
          const breached = isOver || isUnder;
          const diff = Math.round((b.actual - b.target) * 10) / 10;

          return (
            <div
              key={b.nameCn}
              className={`rounded-xl border p-3 transition-all ${
                breached
                  ? 'bg-rose-950/25 border-rose-500/60'
                  : 'bg-slate-900/70 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-100">{b.nameCn}</span>
                <span
                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                    isOver
                      ? 'bg-rose-500/20 text-rose-300'
                      : isUnder
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {isOver ? '触及上限' : isUnder ? '跌破下限' : '区间内'}
                </span>
              </div>

              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xl font-bold font-mono text-white">
                  {b.actual.toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-400">
                  中枢 {b.target}% ({diff >= 0 ? `+${diff}` : diff}%)
                </span>
              </div>

              {/* Tolerance Band Track (0% to 60% scale) */}
              <div className="relative h-4 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                {/* Allowed corridor */}
                <div
                  className="absolute top-0 bottom-0 bg-slate-700/45 border-x border-slate-500/60"
                  style={{
                    left: `${(b.min / 60) * 100}%`,
                    width: `${((b.max - b.min) / 60) * 100}%`,
                  }}
                />
                {/* Actual bar */}
                <div
                  className="absolute top-1 bottom-1 left-0 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, (b.actual / 60) * 100)}%`,
                    backgroundColor: breached ? '#fb7185' : b.color,
                  }}
                />
                {/* Target tick */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                  style={{ left: `${(b.target / 60) * 100}%` }}
                />
              </div>

              <div className="flex justify-between text-[10px] text-slate-400 mt-1.5 font-mono">
                <span>下限 {b.min}%</span>
                <span>目标 {b.target}%</span>
                <span>上限 {b.max}%</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          {breaches.length > 0 ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                触发机制：
                {regime === 'equityBoom'
                  ? ' 股票突破 45% 上限、债券跌破 25% 下限 → 系统强迫卖出 7.8% 股票补仓债券与实物资产，锁定牛市浮盈。'
                  : ' 股票跌破 35% 下限、债券超配至 36.4% → 逆周期减持避险国债、抄底增配折价权益。'}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                所有资产桶均稳定落在政策容忍区间内，各子条线继续围绕独立基准开展 Alpha 考核。
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Reference Portfolio: 极简参考锚 + 主动偏离融资法则
 * ==========================================================================*/
const ReferencePortfolioDiagram: React.FC = () => {
  const [activeTiltPct, setActiveTiltPct] = useState(12);
  const [equitySplitPct, setEquitySplitPct] = useState(70);

  const passiveShare = 100 - activeTiltPct;
  const pubEq = Math.round(((passiveShare * equitySplitPct) / 100) * 10) / 10;
  const pubBond = Math.round((passiveShare - pubEq) * 10) / 10;
  const trackingError = (0.35 + activeTiltPct * 0.14).toFixed(2);
  const feeBps = Math.round(5 + activeTiltPct * 0.65);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium">
              主动非流动性/选股偏离度 (Funded by Selling Ref)
            </span>
            <span className="font-mono font-bold text-purple-300">{activeTiltPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={25}
            step={1}
            value={activeTiltPct}
            onChange={(e) => setActiveTiltPct(Number(e.target.value))}
            className="w-full accent-purple-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium">参考组合公开股/债锚定比例</span>
            <span className="font-mono font-bold text-sky-300">
              {equitySplitPct} / {100 - equitySplitPct}
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={80}
            step={5}
            value={equitySplitPct}
            onChange={(e) => setEquitySplitPct(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-stretch">
        {/* Left: Passive Reference Anchor */}
        <div className="md:col-span-5 rounded-xl bg-slate-900/75 border border-purple-500/30 p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-purple-200">
                1. 极简参考组合锚 (被动可复制)
              </span>
              <span className="text-xs font-mono font-bold text-white">{passiveShare}%</span>
            </div>
            <div className="h-6 rounded-lg overflow-hidden flex border border-slate-800 mb-2.5">
              <div
                className="bg-sky-500/80 flex items-center justify-center text-[10px] font-mono font-bold text-slate-950 transition-all"
                style={{ width: `${equitySplitPct}%` }}
              >
                全球股 {pubEq}%
              </div>
              <div
                className="bg-indigo-500/80 flex items-center justify-center text-[10px] font-mono font-bold text-white transition-all"
                style={{ width: `${100 - equitySplitPct}%` }}
              >
                国债 {pubBond}%
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            零主动选股偏差基准，类似挪威 NBIM (70/30) 或日本 GPIF (50/50)。
          </p>
        </div>

        {/* Center: Funding Rule */}
        <div className="md:col-span-1 flex md:flex-col items-center justify-center gap-1 py-1 text-purple-300">
          <Scale className="w-5 h-5" />
          <ArrowRight className="w-4 h-4 md:rotate-0 rotate-90" />
          <span className="text-[10px] font-mono text-center text-slate-400">等额置换</span>
        </div>

        {/* Right: Active / Real Estate Sleeve */}
        <div className="md:col-span-5 rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-300">
                2. 主动偏离与实物/因子卫星仓
              </span>
              <span className="text-xs font-mono font-bold text-emerald-300">{activeTiltPct}%</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center mb-2.5">
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">主动跟踪误差</div>
                <div className="text-sm font-bold font-mono text-white">{trackingError}%</div>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">全口径费率</div>
                <div className="text-sm font-bold font-mono text-emerald-300">{feeBps} bps</div>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">超额门槛</div>
                <div className="text-sm font-bold font-mono text-amber-300">
                  +{(0.4 + activeTiltPct * 0.05).toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            资金来源规则：每增配 1% 非上市不动产/基础设施，必须立即卖出等风险敞口的参考股债，避免隐性加杠杆。
          </p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. TPA: 总组合统一风险因子 + 新项目同台竞标模拟器
 * ==========================================================================*/
interface TpaDeal {
  id: string;
  nameCn: string;
  assetTypeCn: string;
  expReturnPct: number;
  factorProfile: { growth: number; inflation: number; rates: number; liquidityCost: number };
  sharpeLift: number;
  verdictCn: string;
  approved: boolean;
}

const TPA_DEALS: TpaDeal[] = [
  {
    id: 'wind',
    nameCn: '北欧海上风电与电网特许权',
    assetTypeCn: '实物基建（通胀挂钩）',
    expReturnPct: 8.8,
    factorProfile: { growth: 35, inflation: 85, rates: -25, liquidityCost: 70 },
    sharpeLift: 0.09,
    verdictCn: '中标通过：补齐组合稀缺的抗通胀因子并降低股市相关性，平衡组合卖出 60/40 公开资产为其腾出预算。',
    approved: true,
  },
  {
    id: 'buyout',
    nameCn: '北美高估值科技 LBO 并购基金',
    assetTypeCn: '私募股权（高增长 β）',
    expReturnPct: 11.4,
    factorProfile: { growth: 95, inflation: 20, rates: -45, liquidityCost: 85 },
    sharpeLift: -0.04,
    verdictCn: '竞标驳回：虽然表面收益较高，但与公开股票“经济增长因子”高度重叠且锁定期长，边际夏普反降 -0.04！',
    approved: false,
  },
  {
    id: 'privateCredit',
    nameCn: '欧洲一级担保浮动利率私募信贷',
    assetTypeCn: '另类信贷（低久期利差）',
    expReturnPct: 9.3,
    factorProfile: { growth: 45, inflation: 55, rates: 15, liquidityCost: 50 },
    sharpeLift: 0.07,
    verdictCn: '中标通过：浮息票息天然免疫利率上行风险，与高波动权益形成互补，净提升总组合风控后收益。',
    approved: true,
  },
];

const TpaCompetitionDiagram: React.FC = () => {
  const [selectedDealId, setSelectedDealId] = useState<string>('wind');
  const deal = TPA_DEALS.find((d) => d.id === selectedDealId) ?? TPA_DEALS[0];

  const baseFactors = [
    { key: 'growth', label: '经济增长因子', current: 58, color: '#38bdf8' },
    { key: 'inflation', label: '通胀保护因子', current: 24, color: '#f59e0b' },
    { key: 'rates', label: '利率与防御因子', current: 36, color: '#818cf8' },
    { key: 'liquidity', label: '非流动性预算已用', current: 52, color: '#10b981' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
          <Cpu className="w-4 h-4 text-emerald-400" />
          选择待竞标投资机会（打破资产桶限制，按边际贡献优胜劣汰）：
        </span>
        <div className="flex flex-wrap gap-1.5">
          {TPA_DEALS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDealId(d.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                selectedDealId === d.id
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900/75 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {d.nameCn}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Underlying Risk Factor Engine */}
        <div className="lg:col-span-7 rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold text-slate-100">全组合风险因子统一驾驶舱</span>
            <span className="text-[11px] text-slate-400 font-mono">无静态资产桶配额</span>
          </div>
          {baseFactors.map((f) => {
            const delta =
              f.key === 'growth'
                ? Math.round(deal.factorProfile.growth * 0.14)
                : f.key === 'inflation'
                  ? Math.round(deal.factorProfile.inflation * 0.16)
                  : f.key === 'rates'
                    ? Math.round(deal.factorProfile.rates * 0.12)
                    : Math.round(deal.factorProfile.liquidityCost * 0.12);
            const after = Math.max(5, Math.min(98, f.current + delta));
            return (
              <div key={f.key} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">{f.label}</span>
                  <span className="font-mono text-slate-200">
                    {f.current}%{' '}
                    <span className={delta >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                      ({delta >= 0 ? `+${delta}` : delta}%)
                    </span>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${Math.min(f.current, after)}%`, backgroundColor: f.color }}
                  />
                  {delta > 0 && (
                    <div
                      className="h-full bg-white/70 transition-all duration-300"
                      style={{ width: `${Math.max(0, after - f.current)}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Competition Verdict */}
        <div
          className={`lg:col-span-5 rounded-xl border p-3.5 flex flex-col justify-between ${
            deal.approved
              ? 'bg-emerald-950/20 border-emerald-500/40'
              : 'bg-rose-950/20 border-rose-500/40'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900/90 text-slate-300 border border-slate-700">
                {deal.assetTypeCn}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded ${
                  deal.approved
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {deal.approved ? '准予出资' : '淘汰出局'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 my-2.5">
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">单项目预期回报</div>
                <div className="text-base font-bold font-mono text-white">
                  {deal.expReturnPct.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">全组合边际 Sharpe 变动</div>
                <div
                  className={`text-base font-bold font-mono ${
                    deal.sharpeLift >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {deal.sharpeLift >= 0 ? `+${deal.sharpeLift.toFixed(2)}` : deal.sharpeLift.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">{deal.verdictCn}</p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. LDI: 利率久期匹配 + 偿付比率护城河模拟器
 * ==========================================================================*/
const LdiFundingDiagram: React.FC = () => {
  const [rateShiftBps, setRateShiftBps] = useState(-100);
  const [hedgeRatioPct, setHedgeRatioPct] = useState(80);

  // Initial Asset = 102, Liability = 100 (Funded ratio 102%)
  // Liability duration = 14 yrs; Rate shift changes PV of liability by approx -14 * (bps/10000)
  const liabilityDuration = 14;
  const dr = rateShiftBps / 10000;
  const liabilityPv = Math.max(68, Math.round((100 * (1 - liabilityDuration * dr)) * 10) / 10);

  // Hedging sleeve tracks (hedgeRatioPct%) of liability rate move; growth sleeve drops slightly in rate shock or gains in cut
  const hedgeChange = (hedgeRatioPct / 100) * (-liabilityDuration * dr) * 100;
  const growthShock = rateShiftBps > 50 ? -4.5 : rateShiftBps < -50 ? 2.5 : 1.0;
  const totalAssets = Math.max(65, Math.round((102 + hedgeChange + growthShock) * 10) / 10);

  const fundedRatio = Math.round((totalAssets / liabilityPv) * 1000) / 10;
  const marginCallRisk = rateShiftBps >= 120 && hedgeRatioPct >= 85;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium">长期无风险利率变动情景</span>
            <span className="font-mono font-bold text-amber-300">
              {rateShiftBps >= 0 ? `+${rateShiftBps}` : rateShiftBps} bps
            </span>
          </div>
          <input
            type="range"
            min={-150}
            max={150}
            step={25}
            value={rateShiftBps}
            onChange={(e) => setRateShiftBps(Number(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-500 mt-1">
            <span>降息衰退 (-150bp)</span>
            <span>中性</span>
            <span>激进加息 (+150bp)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium">LDI 利率互换与长债对冲比例</span>
            <span className="font-mono font-bold text-sky-300">{hedgeRatioPct}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            step={10}
            value={hedgeRatioPct}
            onChange={(e) => setHedgeRatioPct(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-500 mt-1">
            <span>20% (裸露负债缺口)</span>
            <span>80% (典型荷兰 DB)</span>
            <span>100% 全锁定</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5">
          <div className="text-[11px] text-slate-400 mb-1">资产端双轨总市值 (基准=102)</div>
          <div className="text-2xl font-bold font-mono text-white">${totalAssets.toFixed(1)}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            含长债+互换对冲 {hedgeRatioPct}% 利率敏感度
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5">
          <div className="text-[11px] text-slate-400 mb-1">精算未来给付负债现值 (基准=100)</div>
          <div className="text-2xl font-bold font-mono text-amber-300">${liabilityPv.toFixed(1)}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            负债久期 14 年 · 利率越低现值越膨胀
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            fundedRatio >= 100
              ? 'bg-emerald-950/20 border-emerald-500/40'
              : 'bg-rose-950/20 border-rose-500/40'
          }`}
        >
          <div className="text-[11px] text-slate-300 mb-1">养老金偿付比率 (Funded Ratio)</div>
          <div
            className={`text-2xl font-bold font-mono ${
              fundedRatio >= 100 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {fundedRatio.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            {fundedRatio >= 105
              ? '盈余充裕：触发自动去风险 (锁定固定收益)'
              : fundedRatio >= 100
                ? '安全达标：满足精算全额覆盖要求'
                : '出现精算赤字：对冲不足导致久期失配'}
          </div>
        </div>
      </div>

      {marginCallRisk && (
        <div className="rounded-xl bg-amber-950/35 border border-amber-500/50 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-200">
          <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            压力提示（类似 2022 英国 Gilt 危机）：高比例利率衍生品对冲在短期暴涨 +{rateShiftBps}bps 时偿付比率虽稳健，但必须预留充足现金抵押品应对保证金追缴（Collateral Call）！
          </span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 5. Lifecycle DC: 生命周期下滑曲线 (Glide Path) 交互图
 * ==========================================================================*/
const LifecycleGlidepathDiagram: React.FC = () => {
  const [age, setAge] = useState(38);

  const calcWeightsAtAge = (a: number) => {
    const t = Math.max(0, Math.min(1, (a - 25) / 45)); // 25..70
    // Smooth glide path
    const equity = Math.round(76 - t * 46); // 76% -> 30%
    const privInfra = Math.round(12 - t * 6); // 12% -> 6%
    const bondsTips = Math.round(9 + t * 43); // 9% -> 52%
    const cash = Math.max(2, 100 - equity - privInfra - bondsTips);
    const humanCapitalShare = Math.round((1 - t * 0.92) * 100);
    return { equity, privInfra, bondsTips, cash, humanCapitalShare };
  };

  const curr = calcWeightsAtAge(age);

  const stageName =
    age < 40
      ? '年轻财富积累期（高风险容忍度）'
      : age < 58
        ? '中年稳健过渡期（斜率降风险）'
        : age < 65
          ? '临近退休防御期（防序列风险）'
          : '退休年金派发期（对抗长寿通胀）';

  // Build SVG stacked paths from age 25 to 75
  const sampleAges = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75];
  const width = 640;
  const height = 180;
  const padL = 36;
  const padR = 16;
  const padT = 12;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xForAge = (a: number) => padL + ((a - 25) / 50) * plotW;
  const yForPct = (p: number) => padT + ((100 - p) / 100) * plotH;

  const points = sampleAges.map((a) => {
    const w = calcWeightsAtAge(a);
    return {
      a,
      x: xForAge(a),
      yEq: yForPct(w.equity),
      yPriv: yForPct(w.equity + w.privInfra),
      yBond: yForPct(w.equity + w.privInfra + w.bondsTips),
    };
  });

  const eqArea = `M ${points[0].x} ${yForPct(0)} ${points.map((p) => `L ${p.x} ${p.yEq}`).join(' ')} L ${points[points.length - 1].x} ${yForPct(0)} Z`;
  const privArea = `M ${points.map((p) => `${p.x} ${p.yEq}`).join(' L ')} ${[...points].reverse().map((p) => `L ${p.x} ${p.yPriv}`).join(' ')} Z`;
  const bondArea = `M ${points.map((p) => `${p.x} ${p.yPriv}`).join(' L ')} ${[...points].reverse().map((p) => `L ${p.x} ${p.yBond}`).join(' ')} Z`;
  const cashArea = `M ${points.map((p) => `${p.x} ${p.yBond}`).join(' L ')} L ${points[points.length - 1].x} ${yForPct(100)} L ${points[0].x} ${yForPct(100)} Z`;

  const cursorX = xForAge(age);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
        <div className="flex-1 min-w-[220px]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-pink-400" />
              拖动模拟参保人年龄：
            </span>
            <span className="font-mono font-bold text-pink-300">
              {age} 岁 · {stageName}
            </span>
          </div>
          <input
            type="range"
            min={25}
            max={75}
            step={1}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="w-full accent-pink-500 cursor-pointer"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { label: '28岁 职场新人', val: 28 },
            { label: '48岁 中坚期', val: 48 },
            { label: '62岁 临近退休', val: 62 },
            { label: '70岁 退休派发', val: 70 },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              onClick={() => setAge(preset.val)}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                age === preset.val
                  ? 'bg-pink-500/20 border-pink-400 text-pink-200'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Stacked Glide Path SVG */}
      <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
          <path d={eqArea} fill="rgba(56, 189, 248, 0.55)" />
          <path d={privArea} fill="rgba(16, 185, 129, 0.55)" />
          <path d={bondArea} fill="rgba(129, 140, 248, 0.55)" />
          <path d={cashArea} fill="rgba(148, 163, 184, 0.45)" />

          {/* Y axis labels */}
          {[0, 50, 100].map((v) => (
            <text
              key={v}
              x={4}
              y={yForPct(v) + 4}
              fontSize="10"
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {v}%
            </text>
          ))}

          {/* X axis labels */}
          {[25, 35, 45, 55, 65, 75].map((a) => (
            <text
              key={a}
              x={xForAge(a) - 10}
              y={height - 6}
              fontSize="10"
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {a}岁
            </text>
          ))}

          {/* Interactive vertical age cursor */}
          <line
            x1={cursorX}
            y1={padT}
            x2={cursorX}
            y2={height - padB}
            stroke="#f472b6"
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
          <circle cx={cursorX} cy={yForPct(curr.equity)} r="4.5" fill="#f472b6" stroke="#0f172a" strokeWidth="1.5" />
        </svg>

        {/* Allocation & Human Capital Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2.5">
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
            <div className="text-[10px] text-sky-300">公开市场股票</div>
            <div className="text-sm font-bold font-mono text-white">{curr.equity}%</div>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
            <div className="text-[10px] text-emerald-300">私募基建 (DC赋能)</div>
            <div className="text-sm font-bold font-mono text-white">{curr.privInfra}%</div>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
            <div className="text-[10px] text-indigo-300">国债与 TIPS</div>
            <div className="text-sm font-bold font-mono text-white">{curr.bondsTips}%</div>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
            <div className="text-[10px] text-slate-300">现金缓冲</div>
            <div className="text-sm font-bold font-mono text-white">{curr.cash}%</div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg bg-pink-950/30 border border-pink-500/40 p-2">
            <div className="text-[10px] text-pink-300">剩余人力资本占比</div>
            <div className="text-sm font-bold font-mono text-pink-200">{curr.humanCapitalShare}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const MethodologyDiagrams: React.FC<MethodologyDiagramsProps> = ({ activeMethod }) => {
  return (
    <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-sky-400" />
          <h4 className="text-sm font-semibold text-white">
            核心运作机制 · 可交互原理示意图
          </h4>
        </div>
        <span className="text-[11px] text-slate-400">
          支持调节参数实时观察配置引擎响应逻辑
        </span>
      </div>

      {activeMethod === 'SAA' && <SaaBucketDiagram />}
      {activeMethod === 'ReferencePortfolio' && <ReferencePortfolioDiagram />}
      {activeMethod === 'TPA' && <TpaCompetitionDiagram />}
      {activeMethod === 'LDI' && <LdiFundingDiagram />}
      {activeMethod === 'LifecycleDC' && <LifecycleGlidepathDiagram />}
    </div>
  );
};

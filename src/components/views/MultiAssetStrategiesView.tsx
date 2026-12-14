import React, { useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts';
import {
  Layers,
  Filter,
  Sparkles,
  Plus,
  Check,
  Trash2,
  ExternalLink,
  AlertTriangle,
  TrendingUp,
  Sliders,
  Thermometer,
  Compass,
} from 'lucide-react';
import {
  AssetClassKey,
  MethodologyId,
  PensionEntity,
} from '../../types/pension';
import { ASSET_CLASSES, ASSET_CLASS_MAP } from '../../data/assetClasses';
import { METHODOLOGY_MAP } from '../../data/methodologiesData';
import {
  ADOPTION_TREND_META,
  ASSET_SUB_STRATEGIES,
  AdoptionTrend,
  AssetSubStrategy,
  LIQUIDITY_TIER_META,
  LiquidityTier,
  MACRO_REGIMES,
  STRATEGY_PRESETS,
  STRATEGY_ROLE_META,
  SUB_STRATEGY_MAP,
  StrategyMixEntry,
  StrategyRole,
  computeSubStrategyMixMetrics,
  getAssetClassGlobalStats,
} from '../../data/multiAssetStrategiesData';
import { formatAumUsd } from '../../utils/analytics';
import { useIsMobile } from '../../utils/useIsMobile';
import { EChartBox } from '../common/EChartBox';

interface MultiAssetStrategiesViewProps {
  entities: PensionEntity[];
  onJumpToGlobeEntity: (countryId: string, entityId: string) => void;
  onOpenMethodology: (methodId: MethodologyId) => void;
}

export const MultiAssetStrategiesView: React.FC<MultiAssetStrategiesViewProps> = ({
  entities,
  onJumpToGlobeEntity,
  onOpenMethodology,
}) => {
  const isMobile = useIsMobile(768);

  const [selectedAssetClass, setSelectedAssetClass] =
    useState<AssetClassKey>('publicEquity');
  const [selectedSubStrategyId, setSelectedSubStrategyId] =
    useState<string>('eq_global_passive');

  // Matrix Filters
  const [filterAssetClass, setFilterAssetClass] = useState<'ALL' | AssetClassKey>('ALL');
  const [filterRole, setFilterRole] = useState<'ALL' | StrategyRole>('ALL');
  const [filterLiquidity, setFilterLiquidity] = useState<'ALL' | LiquidityTier>('ALL');
  const [filterTrend, setFilterTrend] = useState<'ALL' | AdoptionTrend>('ALL');

  // Heatmap Mode
  const [heatmapMode, setHeatmapMode] = useState<'assetClass' | 'subStrategy'>('assetClass');

  // Sleeve Builder State (default All-Weather preset)
  const [sleeveEntries, setSleeveEntries] = useState<StrategyMixEntry[]>(
    STRATEGY_PRESETS[0].entries,
  );
  const [activePresetId, setActivePresetId] = useState<string>(STRATEGY_PRESETS[0].id);
  const [addSelectId, setAddSelectId] = useState<string>('');

  // Section Refs for Smooth Anchor Scroll
  const explorerRef = useRef<HTMLElement | null>(null);
  const matrixRef = useRef<HTMLElement | null>(null);
  const heatmapRef = useRef<HTMLElement | null>(null);
  const builderRef = useRef<HTMLElement | null>(null);

  const scrollToRef = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const entityMap = useMemo(() => {
    const m = new Map<string, PensionEntity>();
    for (const e of entities) m.set(e.id, e);
    return m;
  }, [entities]);

  const assetStatsMap = useMemo(() => {
    const out = {} as Record<AssetClassKey, ReturnType<typeof getAssetClassGlobalStats>>;
    for (const a of ASSET_CLASSES) {
      out[a.key] = getAssetClassGlobalStats(entities, a.key, 2025);
    }
    return out;
  }, [entities]);

  const activeAssetStats = assetStatsMap[selectedAssetClass];
  const activeAssetMeta = ASSET_CLASS_MAP[selectedAssetClass];

  const subStrategiesInClass = useMemo(
    () => ASSET_SUB_STRATEGIES.filter((s) => s.assetClass === selectedAssetClass),
    [selectedAssetClass],
  );

  const focusedSubStrategy = useMemo(() => {
    const exact = SUB_STRATEGY_MAP[selectedSubStrategyId];
    if (exact && exact.assetClass === selectedAssetClass) return exact;
    return subStrategiesInClass[0] ?? ASSET_SUB_STRATEGIES[0];
  }, [selectedSubStrategyId, selectedAssetClass, subStrategiesInClass]);

  const handleSelectAssetClass = (key: AssetClassKey) => {
    setSelectedAssetClass(key);
    const first = ASSET_SUB_STRATEGIES.find((s) => s.assetClass === key);
    if (first) setSelectedSubStrategyId(first.id);
  };

  const filteredSubStrategies = useMemo(() => {
    return ASSET_SUB_STRATEGIES.filter((s) => {
      if (filterAssetClass !== 'ALL' && s.assetClass !== filterAssetClass) return false;
      if (filterRole !== 'ALL' && s.role !== filterRole) return false;
      if (filterLiquidity !== 'ALL' && s.liquidity !== filterLiquidity) return false;
      if (filterTrend !== 'ALL' && s.adoptionTrend !== filterTrend) return false;
      return true;
    });
  }, [filterAssetClass, filterRole, filterLiquidity, filterTrend]);

  const sleeveMetrics = useMemo(
    () => computeSubStrategyMixMetrics(sleeveEntries),
    [sleeveEntries],
  );

  const sleeveIdSet = useMemo(
    () => new Set(sleeveEntries.map((e) => e.strategyId)),
    [sleeveEntries],
  );

  const availableToAdd = useMemo(
    () => ASSET_SUB_STRATEGIES.filter((s) => !sleeveIdSet.has(s.id)),
    [sleeveIdSet],
  );

  const toggleStrategyInSleeve = (strategyId: string) => {
    setActivePresetId('');
    setSleeveEntries((prev) => {
      const exists = prev.some((e) => e.strategyId === strategyId);
      if (exists) {
        if (prev.length <= 1) return prev;
        return prev.filter((e) => e.strategyId !== strategyId);
      }
      return [...prev, { strategyId, weightPct: 12 }];
    });
  };

  const handleAddSelectedStrategy = () => {
    const targetId = addSelectId || availableToAdd[0]?.id;
    if (!targetId) return;
    setActivePresetId('');
    setSleeveEntries((prev) => {
      if (prev.some((e) => e.strategyId === targetId)) return prev;
      return [...prev, { strategyId: targetId, weightPct: 12 }];
    });
    setAddSelectId('');
  };

  // 1. ECharts Donut: Active Asset Class Sub-Strategy Mix
  const classDonutOption: echarts.EChartsOption = useMemo(() => {
    const palette = ['#22d3ee', '#818cf8', '#10b981', '#f59e0b'];
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: '{b}: <b>{c}%</b> (类内权重)',
      },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: '#94a3b8', fontSize: isMobile ? 10 : 11 },
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '70%'],
          center: ['50%', '43%'],
          itemStyle: {
            borderColor: '#091224',
            borderWidth: 2,
          },
          label: {
            show: true,
            color: '#e2e8f0',
            fontSize: 10,
            formatter: '{d}%',
          },
          data: subStrategiesInClass.map((s, idx) => ({
            name: s.nameCn,
            value: s.globalPensionShareInClassPct,
            itemStyle: {
              color: palette[idx % palette.length],
              opacity: s.id === focusedSubStrategy.id ? 1 : 0.72,
            },
          })),
        },
      ],
    };
  }, [subStrategiesInClass, focusedSubStrategy.id, isMobile]);

  // 2. ECharts Risk-Return Scatter Across Filtered Sub-Strategies
  const scatterOption: echarts.EChartsOption = useMemo(() => {
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { data?: { sub: AssetSubStrategy } };
          const s = p.data?.sub;
          if (!s) return '';
          return `<div style="font-weight:600;margin-bottom:4px;">${s.nameCn}</div>
            <div>大类: ${ASSET_CLASS_MAP[s.assetClass].shortCn} · 角色: ${STRATEGY_ROLE_META[s.role].shortCn}</div>
            <div>预期 CAGR: <b>${s.expectedCagrPct.toFixed(1)}%</b> · 波动率: <b>${s.volatilityPct.toFixed(1)}%</b></div>
            <div>Sharpe: <b>${s.sharpe.toFixed(2)}</b> · 股市 Beta: <b>${s.equityBeta.toFixed(2)}</b> · 费率: <b>${s.feeBps} bps</b></div>`;
        },
      },
      grid: { left: 46, right: 20, top: 24, bottom: 38 },
      xAxis: {
        name: '年化波动率 (%)',
        nameLocation: 'middle',
        nameGap: 24,
        nameTextStyle: { color: '#94a3b8', fontSize: 10 },
        type: 'value',
        scale: true,
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      yAxis: {
        name: '预期年化回报 (%)',
        nameTextStyle: { color: '#94a3b8', fontSize: 10 },
        type: 'value',
        scale: true,
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (val: number[]) => Math.max(12, Math.min(26, 10 + val[2] * 9)),
          label: {
            show: !isMobile,
            position: 'top',
            color: '#cbd5e1',
            fontSize: 9,
            formatter: (params: unknown) => {
              const p = params as { data?: { sub: AssetSubStrategy } };
              const name = p.data?.sub.nameCn ?? '';
              return name.length > 8 ? `${name.slice(0, 8)}…` : name;
            },
          },
          data: filteredSubStrategies.map((s) => ({
            value: [s.volatilityPct, s.expectedCagrPct, s.sharpe],
            sub: s,
            itemStyle: {
              color: ASSET_CLASS_MAP[s.assetClass].color,
              borderColor: sleeveIdSet.has(s.id) ? '#ffffff' : '#0f172a',
              borderWidth: sleeveIdSet.has(s.id) ? 2.2 : 1,
              opacity: 0.9,
            },
          })),
        },
      ],
    };
  }, [filteredSubStrategies, sleeveIdSet, isMobile]);

  // 3. ECharts Macro Regime Compatibility Heatmap
  const heatmapOption: echarts.EChartsOption = useMemo(() => {
    const rows: Array<{ label: string; scores: Record<string, number> }> =
      heatmapMode === 'assetClass'
        ? ASSET_CLASSES.map((a) => {
            const subs = ASSET_SUB_STRATEGIES.filter((s) => s.assetClass === a.key);
            const scores: Record<string, number> = {};
            for (const reg of MACRO_REGIMES) {
              const weighted = subs.reduce(
                (acc, s) =>
                  acc + (s.globalPensionShareInClassPct / 100) * s.macroRegimeScores[reg.key],
                0,
              );
              scores[reg.key] = Math.round(weighted * 10) / 10;
            }
            return { label: a.shortCn, scores };
          })
        : filteredSubStrategies.slice(0, 10).map((s) => ({
            label: isMobile && s.nameCn.length > 10 ? `${s.nameCn.slice(0, 10)}…` : s.nameCn,
            scores: s.macroRegimeScores,
          }));

    const yCategories = rows.map((r) => r.label);
    const xCategories = MACRO_REGIMES.map((r) => (isMobile ? r.shortCn : r.labelCn));
    const dataPoints: Array<[number, number, number]> = [];

    rows.forEach((row, yIdx) => {
      MACRO_REGIMES.forEach((reg, xIdx) => {
        dataPoints.push([xIdx, yIdx, row.scores[reg.key] ?? 0]);
      });
    });

    return {
      backgroundColor: 'transparent',
      tooltip: {
        position: 'top',
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { value: [number, number, number] };
          const [x, y, v] = p.value;
          const rating =
            v >= 1.2
              ? '强顺风 (+2)'
              : v >= 0.4
                ? '偏正面 (+1)'
                : v <= -1.2
                  ? '强逆风 (-2)'
                  : v <= -0.4
                    ? '偏逆风 (-1)'
                    : '中性对冲 (0)';
          return `<b>${yCategories[y]}</b> × ${MACRO_REGIMES[x].labelCn}<br/>适应度评分: <b>${v > 0 ? `+${v}` : v}</b> (${rating})`;
        },
      },
      grid: {
        left: isMobile ? 96 : heatmapMode === 'assetClass' ? 110 : 185,
        right: 18,
        top: 16,
        bottom: 48,
      },
      xAxis: {
        type: 'category',
        data: xCategories,
        axisLabel: { color: '#cbd5e1', fontSize: isMobile ? 10 : 11 },
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: yCategories,
        inverse: true,
        axisLabel: { color: '#e2e8f0', fontSize: isMobile ? 10 : 11 },
        splitArea: { show: true },
      },
      visualMap: {
        min: -2,
        max: 2,
        calculable: false,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        text: ['强顺风 +2', '强逆风 -2'],
        textStyle: { color: '#94a3b8', fontSize: 10 },
        inRange: {
          color: ['#be123c', '#9f1239', '#1e293b', '#047857', '#10b981'],
        },
      },
      series: [
        {
          type: 'heatmap',
          data: dataPoints,
          label: {
            show: true,
            color: '#f8fafc',
            fontSize: 11,
            fontFamily: 'monospace',
            formatter: (params: unknown) => {
              const p = params as { value: [number, number, number] };
              const v = p.value[2];
              return v > 0 ? `+${v}` : `${v}`;
            },
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 8,
              shadowColor: 'rgba(255,255,255,0.3)',
            },
          },
        },
      ],
    };
  }, [heatmapMode, filteredSubStrategies, isMobile]);

  // 4. ECharts Sleeve Builder Exposure Breakdown
  const sleeveBreakdownOption: echarts.EChartsOption = useMemo(() => {
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: '{b}: <b>{c}%</b>',
      },
      grid: { left: 84, right: 24, top: 10, bottom: 22 },
      xAxis: {
        type: 'value',
        max: 100,
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: ASSET_CLASSES.map((a) => a.shortCn),
        axisLabel: { color: '#cbd5e1', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          data: ASSET_CLASSES.map((a) => ({
            value: sleeveMetrics.assetClassBreakdown[a.key] ?? 0,
            itemStyle: { color: a.color, borderRadius: [0, 6, 6, 0] },
          })),
          label: {
            show: true,
            position: 'right',
            color: '#e2e8f0',
            fontSize: 10,
            formatter: '{c}%',
          },
        },
      ],
    };
  }, [sleeveMetrics.assetClassBreakdown]);

  return (
    <div className="flex-1 overflow-y-auto px-3 py-4 lg:px-6 lg:py-5 space-y-5">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Hero Header + Anchor Pills */}
        <section className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-[#0c1028] to-slate-900/90 border border-slate-800 p-4 lg:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-[11px] font-medium text-violet-300">
                <Layers className="w-3.5 h-3.5" />
                多资产与细分子策略全景图谱 · 6 大资产类别 × 22 个机构策略工具箱
              </div>
              <h2 className="text-lg lg:text-2xl font-bold text-white tracking-tight">
                全球养老金多资产多策略：从资产大类到颗粒度子策略拆解
              </h2>
              <p className="text-xs lg:text-sm text-slate-400 max-w-3xl leading-relaxed">
                沿循资本配置第三维度，向下穿透至 6 大类资产内部的 <strong className="text-slate-200">22 个细分子策略</strong>（从 2bps 全球被动指数、加拿大直投跟投、浮息私募信贷到核心基建与多策略 Pod），检验各策略在四大宏观周期的表现，并实时搭建分散化多策略组合。
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 shrink-0">
              {[
                { label: '大类资产拆解', onClick: () => scrollToRef(explorerRef) },
                { label: '子策略全景矩阵', onClick: () => scrollToRef(matrixRef) },
                { label: '宏观周期热力图', onClick: () => scrollToRef(heatmapRef) },
                { label: '多策略组合构建器', onClick: () => scrollToRef(builderRef) },
              ].map((pill) => (
                <button
                  key={pill.label}
                  type="button"
                  onClick={pill.onClick}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-950/80 border border-slate-700/80 text-slate-200 hover:border-violet-400/60 hover:text-violet-200 transition-colors"
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 1: 6 Asset Class Selector + Sub-Strategy Explorer */}
        <section ref={explorerRef} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {ASSET_CLASSES.map((asset) => {
              const st = assetStatsMap[asset.key];
              const isActive = selectedAssetClass === asset.key;
              return (
                <button
                  key={asset.key}
                  type="button"
                  onClick={() => handleSelectAssetClass(asset.key)}
                  className={`text-left rounded-2xl border p-3 transition-all flex flex-col justify-between gap-2 ${
                    isActive
                      ? 'bg-slate-800/95 shadow-lg shadow-slate-950/60'
                      : 'bg-slate-900/65 border-slate-800 hover:border-slate-700'
                  }`}
                  style={
                    isActive
                      ? { borderColor: asset.color, boxShadow: `0 0 0 1px ${asset.color}40` }
                      : undefined
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: asset.color }}
                      />
                      <span className="text-[10px] font-mono text-slate-400">
                        {st.subStrategyCount} 个子策略
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white leading-snug">
                      {asset.labelCn}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 space-y-0.5 font-mono">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-bold text-white">
                        {st.globalWeightPct.toFixed(1)}%
                      </span>
                      <span
                        className={`text-[10px] ${
                          st.deltaVs2015PctPt >= 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {st.deltaVs2015PctPt >= 0 ? `+${st.deltaVs2015PctPt}` : st.deltaVs2015PctPt}pp
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {formatAumUsd(st.totalAllocatedBillion)} (2025)
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Asset Class Detail Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Class Sub-Strategy Donut + Top 5 Holders */}
            <div className="lg:col-span-5 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 space-y-4 min-w-0">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: activeAssetMeta.color }}
                    />
                    {activeAssetMeta.labelCn} · 类内子策略结构
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    全球 {activeAssetStats.globalWeightPct.toFixed(1)}%
                  </span>
                </div>
                <EChartBox option={classDonutOption} className="w-full h-[220px] mt-1" />
              </div>

              <div className="pt-3 border-t border-slate-800/80">
                <div className="text-xs font-semibold text-slate-200 mb-2">
                  2025 全球 Top 50 重仓该类资产的代表基金（点击定位地球）：
                </div>
                <div className="space-y-1.5">
                  {activeAssetStats.topHolders.map(({ entity, weightPct, allocatedBillion }) => (
                    <button
                      key={entity.id}
                      type="button"
                      onClick={() => onJumpToGlobeEntity(entity.countryId, entity.id)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800 hover:border-cyan-400/50 transition text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs">{entity.flag}</span>
                        <span className="text-xs font-medium text-slate-100 truncate">
                          {entity.shortName}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          #{entity.top50Rank ?? '-'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
                        <span className="text-slate-300">{weightPct.toFixed(1)}%</span>
                        <span className="text-cyan-300 font-semibold">
                          {formatAumUsd(allocatedBillion)}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-500" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Granular Sub-Strategies in Class + Deep Dive Card */}
            <div className="lg:col-span-7 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  点击选择类内细分子策略查看收益机制与配置逻辑：
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {subStrategiesInClass.map((sub) => {
                  const selected = focusedSubStrategy.id === sub.id;
                  const roleMeta = STRATEGY_ROLE_META[sub.role];
                  const trendMeta = ADOPTION_TREND_META[sub.adoptionTrend];
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubStrategyId(sub.id)}
                      className={`text-left rounded-xl border p-3 transition-all ${
                        selected
                          ? 'bg-slate-800/95 border-violet-400/70'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full border ${roleMeta.bgClass}`}
                        >
                          {roleMeta.shortCn}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded border ${trendMeta.className}`}
                        >
                          {trendMeta.symbol}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white">{sub.nameCn}</div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>类内占比 {sub.globalPensionShareInClassPct}%</span>
                        <span className="text-emerald-300">CAGR {sub.expectedCagrPct}%</span>
                        <span className="text-sky-300">Sharpe {sub.sharpe.toFixed(2)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Focused Sub-Strategy Deep Dive */}
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm lg:text-base font-bold text-white">
                        {focusedSubStrategy.nameCn}
                      </h4>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border ${LIQUIDITY_TIER_META[focusedSubStrategy.liquidity].badgeClass}`}
                      >
                        {LIQUIDITY_TIER_META[focusedSubStrategy.liquidity].labelCn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {focusedSubStrategy.nameEn} · {focusedSubStrategy.taglineCn}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStrategyInSleeve(focusedSubStrategy.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      sleeveIdSet.has(focusedSubStrategy.id)
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-violet-500/20 border-violet-400/50 text-violet-200 hover:bg-violet-500/30'
                    }`}
                  >
                    {sleeveIdSet.has(focusedSubStrategy.id) ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        已在构建器中
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        加入多策略构建器
                      </>
                    )}
                  </button>
                </div>

                {/* Metrics Strip */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center font-mono">
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <div className="text-[10px] text-slate-400 font-sans">预期回报</div>
                    <div className="text-xs font-bold text-emerald-300">
                      {focusedSubStrategy.expectedCagrPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <div className="text-[10px] text-slate-400 font-sans">波动率</div>
                    <div className="text-xs font-bold text-white">
                      {focusedSubStrategy.volatilityPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <div className="text-[10px] text-slate-400 font-sans">夏普比率</div>
                    <div className="text-xs font-bold text-sky-300">
                      {focusedSubStrategy.sharpe.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <div className="text-[10px] text-slate-400 font-sans">股市 Beta</div>
                    <div className="text-xs font-bold text-slate-200">
                      {focusedSubStrategy.equityBeta.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <div className="text-[10px] text-slate-400 font-sans">通胀 Beta</div>
                    <div className="text-xs font-bold text-amber-300">
                      {focusedSubStrategy.inflationBeta.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <div className="text-[10px] text-slate-400 font-sans">全口径费率</div>
                    <div className="text-xs font-bold text-violet-300">
                      {focusedSubStrategy.feeBps} bps
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {focusedSubStrategy.mechanismCn}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-slate-900/60 border border-slate-800/80 p-2.5">
                    <div className="text-[11px] font-semibold text-emerald-300 mb-1">
                      核心收益来源
                    </div>
                    <ul className="space-y-1 text-slate-300">
                      {focusedSubStrategy.returnDriversCn.map((d, idx) => (
                        <li key={idx}>• {d}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-amber-950/15 border border-amber-500/25 p-2.5 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-amber-300 mb-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        主要风险警示
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {focusedSubStrategy.riskWarningCn}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cross-Tab Linking: Methodologies (Tab 2) & Pioneers (Tab 1 Globe) */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Compass className="w-3 h-3 text-emerald-400" />
                      适配方法论:
                    </span>
                    {focusedSubStrategy.compatibleMethodologies.map((mid) => {
                      const m = METHODOLOGY_MAP[mid];
                      return (
                        <button
                          key={mid}
                          type="button"
                          onClick={() => onOpenMethodology(mid)}
                          className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-900 border border-slate-700 hover:border-emerald-400 text-emerald-300 transition"
                        >
                          {m.nameCn} ({m.code}) ↗
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">标杆实践机构:</span>
                    {focusedSubStrategy.pioneerFundIds.map((fid) => {
                      const ent = entityMap.get(fid);
                      if (!ent) return null;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => onJumpToGlobeEntity(ent.countryId, ent.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 transition"
                        >
                          <span>{ent.flag}</span>
                          <span>{ent.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 22 Sub-Strategies Matrix & Risk-Return Scatter */}
        <section
          ref={matrixRef}
          className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-400" />
                22 个机构细分子策略全景对比矩阵 ({filteredSubStrategies.length} / 22 项)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                按资产大类、组合功能角色、流动性锁定与机构增减仓趋势多维筛选；白圈高亮节点表示已入选下方构建器。
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400 mb-1.5 flex items-center gap-1">
                <Filter className="w-3 h-3" /> 资产大类筛选
              </div>
              <select
                value={filterAssetClass}
                onChange={(e) => setFilterAssetClass(e.target.value as 'ALL' | AssetClassKey)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
              >
                <option value="ALL">全部 6 大资产类别</option>
                {ASSET_CLASSES.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.labelCn}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400 mb-1.5">组合功能角色</div>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value as 'ALL' | StrategyRole)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
              >
                <option value="ALL">全部功能角色</option>
                {(Object.keys(STRATEGY_ROLE_META) as StrategyRole[]).map((r) => (
                  <option key={r} value={r}>
                    {STRATEGY_ROLE_META[r].labelCn}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400 mb-1.5">流动性锁定层级</div>
              <select
                value={filterLiquidity}
                onChange={(e) => setFilterLiquidity(e.target.value as 'ALL' | LiquidityTier)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
              >
                <option value="ALL">全部流动性期限</option>
                {(Object.keys(LIQUIDITY_TIER_META) as LiquidityTier[]).map((l) => (
                  <option key={l} value={l}>
                    {LIQUIDITY_TIER_META[l].labelCn}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-2">
              <div className="text-[10px] text-slate-400 mb-1.5">GPAS 机构趋势</div>
              <select
                value={filterTrend}
                onChange={(e) => setFilterTrend(e.target.value as 'ALL' | AdoptionTrend)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
              >
                <option value="ALL">全部配置趋势</option>
                {(Object.keys(ADOPTION_TREND_META) as AdoptionTrend[]).map((t) => (
                  <option key={t} value={t}>
                    {ADOPTION_TREND_META[t].labelCn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Scatter Plot */}
          <div className="rounded-xl bg-slate-950/65 border border-slate-800/90 p-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-200">
                细分子策略风险-收益散点分布 (气泡大小代表夏普比率，颜色代表大类资产)
              </span>
              <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                {ASSET_CLASSES.map((a) => (
                  <span key={a.key} className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: a.color }} />
                    {a.shortCn}
                  </span>
                ))}
              </div>
            </div>
            <EChartBox option={scatterOption} className="w-full h-[300px]" />
          </div>

          {/* Granular Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
            <table className="w-full text-left border-collapse min-w-[840px]">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 bg-slate-900/85">
                  <th className="py-2.5 px-3 sticky left-0 z-10 bg-slate-900/95 font-semibold">
                    细分子策略
                  </th>
                  <th className="py-2.5 px-2 font-semibold">资产大类</th>
                  <th className="py-2.5 px-2 font-semibold">角色</th>
                  <th className="py-2.5 px-2 font-semibold">流动性</th>
                  <th className="py-2.5 px-2 font-semibold text-right">预期CAGR</th>
                  <th className="py-2.5 px-2 font-semibold text-right">波动率</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Sharpe</th>
                  <th className="py-2.5 px-2 font-semibold text-right">最大回撤</th>
                  <th className="py-2.5 px-2 font-semibold text-right">费率</th>
                  <th className="py-2.5 px-2 font-semibold">机构动向</th>
                  <th className="py-2.5 px-3 font-semibold text-center">构建器</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs">
                {filteredSubStrategies.map((s) => {
                  const classMeta = ASSET_CLASS_MAP[s.assetClass];
                  const roleMeta = STRATEGY_ROLE_META[s.role];
                  const liqMeta = LIQUIDITY_TIER_META[s.liquidity];
                  const trendMeta = ADOPTION_TREND_META[s.adoptionTrend];
                  const inSleeve = sleeveIdSet.has(s.id);
                  return (
                    <tr
                      key={s.id}
                      onClick={() => {
                        setSelectedAssetClass(s.assetClass);
                        setSelectedSubStrategyId(s.id);
                      }}
                      className={`cursor-pointer transition-colors ${
                        focusedSubStrategy.id === s.id
                          ? 'bg-slate-800/70'
                          : 'hover:bg-slate-900/60'
                      }`}
                    >
                      <td className="py-2 px-3 sticky left-0 z-10 bg-[#070d1b] font-medium text-white">
                        {s.nameCn}
                      </td>
                      <td className="py-2 px-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-300">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: classMeta.color }}
                          />
                          {classMeta.shortCn}
                        </span>
                      </td>
                      <td className="py-2 px-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${roleMeta.bgClass}`}>
                          {roleMeta.shortCn}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-[11px] text-slate-300">{liqMeta.lockupCn}</td>
                      <td className="py-2 px-2 text-right font-mono font-bold text-emerald-300">
                        {s.expectedCagrPct.toFixed(1)}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-300">
                        {s.volatilityPct.toFixed(1)}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-bold text-sky-300">
                        {s.sharpe.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-rose-300">
                        {s.maxDrawdownPct.toFixed(1)}%
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-300">
                        {s.feeBps}bp
                      </td>
                      <td className="py-2 px-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${trendMeta.className}`}>
                          {trendMeta.symbol}
                        </span>
                      </td>
                      <td
                        className="py-2 px-3 text-center"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          toggleStrategyInSleeve(s.id);
                        }}
                      >
                        <button
                          type="button"
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition ${
                            inSleeve
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-violet-400'
                          }`}
                        >
                          {inSleeve ? '✓ 已加入' : '+ 加入'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Macro Regime Compatibility Heatmap */}
        <section
          ref={heatmapRef}
          className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-3.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Thermometer className="w-4 h-4 text-amber-400" />
                四大宏观周期 × 资产与子策略适应度热力图
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                评估高增长、滞胀、衰退降息及高利率常态化环境下，各类资产与子策略的真实对冲互补效力。
              </p>
            </div>

            <div className="flex bg-slate-950/90 border border-slate-800 rounded-xl p-1 gap-1 self-start">
              <button
                type="button"
                onClick={() => setHeatmapMode('assetClass')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                  heatmapMode === 'assetClass'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                按 6 大类资产汇总
              </button>
              <button
                type="button"
                onClick={() => setHeatmapMode('subStrategy')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                  heatmapMode === 'subStrategy'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                按筛选细分子策略 (前10项)
              </button>
            </div>
          </div>

          <EChartBox
            option={heatmapOption}
            className="w-full"
            style={{ height: heatmapMode === 'assetClass' ? 280 : 340 }}
          />
        </section>

        {/* Section 4: Multi-Strategy Sleeve Builder */}
        <section
          ref={builderRef}
          className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-4 pb-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-violet-400" />
                自定义多资产多策略组合构建器
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                自由组合颗粒度子策略（自动归一化至 100%），内置跨资产与低相关因子协方差分散降波计算。
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STRATEGY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSleeveEntries(preset.entries);
                    setActivePresetId(preset.id);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-medium border transition ${
                    activePresetId === preset.id
                      ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                      : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  {preset.nameCn}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Weight Sliders + Add Control */}
            <div className="lg:col-span-7 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={addSelectId || availableToAdd[0]?.id || ''}
                  onChange={(e) => setAddSelectId(e.target.value)}
                  disabled={availableToAdd.length === 0}
                  className="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100"
                >
                  {availableToAdd.length === 0 ? (
                    <option value="">全部 22 个子策略已加入</option>
                  ) : (
                    availableToAdd.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{ASSET_CLASS_MAP[s.assetClass].shortCn}] {s.nameCn} (CAGR{' '}
                        {s.expectedCagrPct}% · {s.feeBps}bps)
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  onClick={handleAddSelectedStrategy}
                  disabled={availableToAdd.length === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-500/20 border border-violet-400/50 text-violet-200 hover:bg-violet-500/30 disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  添加子策略
                </button>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {sleeveEntries.map((entry) => {
                  const sub = SUB_STRATEGY_MAP[entry.strategyId];
                  if (!sub) return null;
                  const normEntry = sleeveMetrics.normalizedEntries.find(
                    (n) => n.strategyId === entry.strategyId,
                  );
                  const classMeta = ASSET_CLASS_MAP[sub.assetClass];
                  return (
                    <div
                      key={entry.strategyId}
                      className="rounded-xl bg-slate-950/75 border border-slate-800/90 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: classMeta.color }}
                          />
                          <span className="text-xs font-semibold text-white truncate">
                            {sub.nameCn}
                          </span>
                          <span className="hidden sm:inline text-[10px] text-slate-400 font-mono">
                            ({classMeta.shortCn} · {sub.feeBps}bps)
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono font-bold text-violet-300">
                            {(normEntry?.weightPct ?? 0).toFixed(1)}%
                          </span>
                          {sleeveEntries.length > 1 && (
                            <button
                              type="button"
                              onClick={() => toggleStrategyInSleeve(entry.strategyId)}
                              title="移出该策略"
                              className="text-slate-500 hover:text-rose-400 transition p-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="range"
                        min={1}
                        max={60}
                        step={1}
                        value={entry.weightPct}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setActivePresetId('');
                          setSleeveEntries((prev) =>
                            prev.map((item) =>
                              item.strategyId === entry.strategyId
                                ? { ...item, weightPct: val }
                                : item,
                            ),
                          );
                        }}
                        className="w-full accent-violet-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Live Sleeve KPIs + Asset Class Exposure Chart */}
            <div className="lg:col-span-5 space-y-3 min-w-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
                <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/35 p-2.5">
                  <div className="text-[10px] text-emerald-300 font-sans">预期年化回报</div>
                  <div className="text-lg font-bold text-white">
                    {sleeveMetrics.expectedCagrPct.toFixed(2)}%
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">分散化波动率</div>
                  <div className="text-lg font-bold text-cyan-300">
                    {sleeveMetrics.diversifiedVolatilityPct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] text-emerald-400 font-sans">
                    分散降波 -{sleeveMetrics.diversificationBenefitPct.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">组合夏普比率</div>
                  <div className="text-lg font-bold text-sky-300">
                    {sleeveMetrics.sharpe.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">股市 / 通胀 Beta</div>
                  <div className="text-sm font-bold text-slate-200 mt-0.5">
                    {sleeveMetrics.equityBeta.toFixed(2)} / {sleeveMetrics.inflationBeta.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400 font-sans">加权全口径费率</div>
                  <div className="text-sm font-bold text-violet-300 mt-0.5">
                    {sleeveMetrics.weightedFeeBps.toFixed(1)} bps
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-2.5 ${
                    sleeveMetrics.illiquidSharePct > 45
                      ? 'bg-amber-950/30 border-amber-500/50'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="text-[10px] text-slate-300 font-sans">长锁定非流动占比</div>
                  <div
                    className={`text-sm font-bold mt-0.5 ${
                      sleeveMetrics.illiquidSharePct > 45 ? 'text-amber-300' : 'text-slate-200'
                    }`}
                  >
                    {sleeveMetrics.illiquidSharePct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {sleeveMetrics.illiquidSharePct > 45 && (
                <div className="rounded-xl bg-amber-950/30 border border-amber-500/45 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    非流动性预警：当前 7–12 年锁定期资产超过 {sleeveMetrics.illiquidSharePct.toFixed(0)}%，需确保有足够衍生品/国库券流动性池应对再平衡与现金流给付。
                  </span>
                </div>
              )}

              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <div className="text-xs font-semibold text-slate-200 mb-1.5">
                  构建组合的 6 大类资产实质穿透权重
                </div>
                <EChartBox option={sleeveBreakdownOption} className="w-full h-[215px]" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

import React, { useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts';
import {
  Compass,
  TrendingUp,
  Sliders,
  ShieldAlert,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  AssetClassKey,
  MethodologyId,
  PensionEntity,
} from '../../types/pension';
import { ASSET_CLASSES, ASSET_CLASS_MAP } from '../../data/assetClasses';
import {
  ALLOCATION_METHODOLOGIES,
  BENCHMARK_60_40_WEIGHTS,
  METHODOLOGY_MAP,
  STRESS_SCENARIOS,
  StressScenarioId,
  computeEmpiricalMethodologyStats,
  normalizeAssetWeights,
  runModelBacktest,
  runStressScenario,
} from '../../data/methodologiesData';
import { formatAumUsd } from '../../utils/analytics';
import { useIsMobile } from '../../utils/useIsMobile';
import { EChartBox } from '../common/EChartBox';
import { MethodologyDiagrams } from '../methodologies/MethodologyDiagrams';

interface MethodologiesViewProps {
  entities: PensionEntity[];
  activeMethod: MethodologyId;
  onSelectMethod: (id: MethodologyId) => void;
  onJumpToGlobeEntity: (countryId: string, entityId: string) => void;
}

type PeriodKey = '2015_2025' | '2015_2021' | '2022_2025';

const PERIOD_OPTIONS: Array<{
  key: PeriodKey;
  label: string;
  start: number;
  end: number;
}> = [
  { key: '2015_2025', label: '2015–2025 全周期', start: 2015, end: 2025 },
  { key: '2015_2021', label: '2015–2021 低利率牛市', start: 2015, end: 2021 },
  { key: '2022_2025', label: '2022–2025 高通胀加息', start: 2022, end: 2025 },
];

export const MethodologiesView: React.FC<MethodologiesViewProps> = ({
  entities,
  activeMethod,
  onSelectMethod,
  onJumpToGlobeEntity,
}) => {
  const isMobile = useIsMobile(768);
  const [period, setPeriod] = useState<PeriodKey>('2015_2025');
  const [show6040, setShow6040] = useState(true);
  const [overlayCustomOnNav, setOverlayCustomOnNav] = useState(true);
  const [stressId, setStressId] = useState<StressScenarioId>('stagflation2022');
  const [customWeights, setCustomWeights] = useState<Record<AssetClassKey, number>>({
    ...METHODOLOGY_MAP.TPA.modelWeights,
  });

  const methodsRef = useRef<HTMLElement | null>(null);
  const diagramRef = useRef<HTMLDivElement | null>(null);
  const empiricalRef = useRef<HTMLElement | null>(null);
  const labRef = useRef<HTMLElement | null>(null);

  const scrollToRef = (ref: React.RefObject<HTMLElement | HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activePeriod = PERIOD_OPTIONS.find((p) => p.key === period) ?? PERIOD_OPTIONS[0];
  const activeMeta = METHODOLOGY_MAP[activeMethod];

  const entityMap = useMemo(() => {
    const map = new Map<string, PensionEntity>();
    for (const e of entities) map.set(e.id, e);
    return map;
  }, [entities]);

  // Empirical cohort metrics across all 5 methodologies for the selected window
  const empiricalByMethod = useMemo(() => {
    return ALLOCATION_METHODOLOGIES.map((m) =>
      computeEmpiricalMethodologyStats(
        entities,
        m.id,
        activePeriod.start,
        activePeriod.end,
      ),
    );
  }, [entities, activePeriod]);

  const benchmark6040Stats = useMemo(
    () => runModelBacktest(BENCHMARK_60_40_WEIGHTS, activePeriod.start, activePeriod.end),
    [activePeriod],
  );

  const normalizedCustom = useMemo(
    () => normalizeAssetWeights(customWeights),
    [customWeights],
  );

  const customBacktestStats = useMemo(
    () => runModelBacktest(normalizedCustom, activePeriod.start, activePeriod.end),
    [normalizedCustom, activePeriod],
  );

  const customRawSum = useMemo(
    () =>
      Math.round(
        ASSET_CLASSES.reduce((acc, a) => acc + (customWeights[a.key] || 0), 0) * 10,
      ) / 10,
    [customWeights],
  );

  const representativeEntities = useMemo(() => {
    return activeMeta.representativeIds
      .map((id) => entityMap.get(id))
      .filter((e): e is PensionEntity => Boolean(e));
  }, [activeMeta, entityMap]);

  // 1. ECharts 5-Axis Capability Radar
  const radarOption: echarts.EChartsOption = useMemo(() => {
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      legend: {
        bottom: 0,
        textStyle: { color: '#94a3b8', fontSize: isMobile ? 10 : 11 },
        itemWidth: 10,
        itemHeight: 10,
      },
      radar: {
        radius: isMobile ? '54%' : '62%',
        center: ['50%', '44%'],
        indicator: [
          { name: '配置灵活性', max: 100 },
          { name: '负债匹配度', max: 100 },
          { name: '治理研究深度', max: 100 },
          { name: '非流动性预算', max: 100 },
          { name: '低费率/透明性', max: 100 },
        ],
        axisName: {
          color: '#cbd5e1',
          fontSize: isMobile ? 10 : 11,
        },
        splitArea: {
          areaStyle: {
            color: ['rgba(15, 23, 42, 0.5)', 'rgba(30, 41, 59, 0.35)'],
          },
        },
        splitLine: { lineStyle: { color: '#334155' } },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      series: [
        {
          type: 'radar',
          data: ALLOCATION_METHODOLOGIES.map((m) => {
            const isActive = m.id === activeMethod;
            return {
              name: m.code,
              value: [
                m.radarScores.flexibility,
                m.radarScores.liabilityMatch,
                m.radarScores.governanceDemand,
                m.radarScores.illiquidityBudget,
                m.radarScores.costEfficiency,
              ],
              symbolSize: isActive ? 6 : 3,
              lineStyle: {
                color: m.color,
                width: isActive ? 2.8 : 1.1,
                opacity: isActive ? 1 : 0.35,
              },
              itemStyle: { color: m.color },
              areaStyle: {
                color: m.color,
                opacity: isActive ? 0.25 : 0.03,
              },
            };
          }),
        },
      ],
    };
  }, [activeMethod, isMobile]);

  // 2. ECharts Cumulative NAV Chart ($100 Base)
  const navChartOption: echarts.EChartsOption = useMemo(() => {
    const yearsAxis = [
      `${activePeriod.start - 1} 基准`,
      ...empiricalByMethod[0].yearly.map((y) => `${y.year}`),
    ];

    const series: echarts.SeriesOption[] = empiricalByMethod.map((stat) => {
      const meta = METHODOLOGY_MAP[stat.methodId];
      const isActive = stat.methodId === activeMethod;
      return {
        name: `${meta.nameCn} (${meta.code})`,
        type: 'line',
        smooth: 0.2,
        symbol: 'circle',
        symbolSize: isActive ? 6 : 4,
        data: [100, ...stat.yearly.map((y) => y.nav)],
        lineStyle: {
          width: isActive ? 3.2 : 1.8,
          color: meta.color,
          opacity: isActive ? 1 : 0.72,
        },
        itemStyle: { color: meta.color },
        emphasis: { focus: 'series' },
      };
    });

    if (show6040) {
      series.push({
        name: '60/40 股债基准',
        type: 'line',
        smooth: 0.2,
        symbol: 'none',
        data: [100, ...benchmark6040Stats.yearly.map((y) => y.nav)],
        lineStyle: { width: 2, type: 'dashed', color: '#94a3b8' },
        itemStyle: { color: '#94a3b8' },
      });
    }

    if (overlayCustomOnNav) {
      series.push({
        name: '自定义模拟组合',
        type: 'line',
        smooth: 0.2,
        symbol: 'diamond',
        symbolSize: 6,
        data: [100, ...customBacktestStats.yearly.map((y) => y.nav)],
        lineStyle: { width: 2.6, type: 'dotted', color: '#22d3ee' },
        itemStyle: { color: '#22d3ee' },
      });
    }

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        valueFormatter: (val) => `$${Number(val).toFixed(1)}`,
      },
      legend: {
        top: 0,
        type: 'scroll',
        textStyle: { color: '#cbd5e1', fontSize: isMobile ? 10 : 11 },
      },
      grid: {
        left: isMobile ? 42 : 48,
        right: 16,
        top: 40,
        bottom: 28,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: yearsAxis,
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: {
          color: '#94a3b8',
          fontSize: 10,
          formatter: '${value}',
        },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      series,
    };
  }, [
    activePeriod.start,
    empiricalByMethod,
    activeMethod,
    show6040,
    overlayCustomOnNav,
    benchmark6040Stats,
    customBacktestStats,
    isMobile,
  ]);

  // 3. ECharts Risk-Return Scatter Chart
  const scatterOption: echarts.EChartsOption = useMemo(() => {
    const points = [
      ...empiricalByMethod.map((s) => {
        const m = METHODOLOGY_MAP[s.methodId];
        return {
          name: m.code,
          fullName: m.nameCn,
          value: [s.volatilityPct, s.cagrPct, s.sharpe, s.cohortAumBillion],
          color: m.color,
          isActive: s.methodId === activeMethod,
        };
      }),
      ...(show6040
        ? [
            {
              name: '60/40',
              fullName: '60/40 股债基准',
              value: [
                benchmark6040Stats.volatilityPct,
                benchmark6040Stats.cagrPct,
                benchmark6040Stats.sharpe,
                0,
              ],
              color: '#94a3b8',
              isActive: false,
            },
          ]
        : []),
      ...(overlayCustomOnNav
        ? [
            {
              name: '自定义',
              fullName: '自定义模拟组合',
              value: [
                customBacktestStats.volatilityPct,
                customBacktestStats.cagrPct,
                customBacktestStats.sharpe,
                0,
              ],
              color: '#22d3ee',
              isActive: true,
            },
          ]
        : []),
    ];

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { data?: { fullName: string; value: number[] } };
          if (!p.data) return '';
          const [vol, cagr, sharpe] = p.data.value;
          return `<div style="font-weight:600;margin-bottom:4px;">${p.data.fullName}</div>
            <div>年化回报 CAGR: <b>${cagr.toFixed(2)}%</b></div>
            <div>年化波动率: <b>${vol.toFixed(2)}%</b></div>
            <div>夏普比率 Sharpe: <b>${sharpe.toFixed(2)}</b></div>`;
        },
      },
      grid: { left: 46, right: 24, top: 24, bottom: 38 },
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
        name: 'CAGR (%)',
        nameTextStyle: { color: '#94a3b8', fontSize: 10 },
        type: 'value',
        scale: true,
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (val: number[]) => (val[3] > 0 ? Math.max(14, Math.min(30, 12 + Math.sqrt(val[3]) * 0.25)) : 16),
          label: {
            show: true,
            position: 'top',
            color: '#e2e8f0',
            fontSize: 10,
            formatter: (params: unknown) => {
              const p = params as { data?: { name: string } };
              return p.data?.name ?? '';
            },
          },
          data: points.map((pt) => ({
            ...pt,
            itemStyle: {
              color: pt.color,
              borderColor: pt.isActive ? '#ffffff' : '#0f172a',
              borderWidth: pt.isActive ? 2 : 1,
            },
          })),
        },
      ],
    };
  }, [
    empiricalByMethod,
    activeMethod,
    show6040,
    overlayCustomOnNav,
    benchmark6040Stats,
    customBacktestStats,
  ]);

  // 4. Macro Stress Test Bar Chart
  const activeScenario =
    STRESS_SCENARIOS.find((s) => s.id === stressId) ?? STRESS_SCENARIOS[0];

  const stressResults = useMemo(() => {
    const rows = ALLOCATION_METHODOLOGIES.map((m) => {
      const emp = empiricalByMethod.find((e) => e.methodId === m.id);
      const weights = emp ? emp.avgAllocation2025 : m.modelWeights;
      const res = runStressScenario(weights, stressId);
      return {
        label: m.code,
        fullName: m.nameCn,
        ret: res.portfolioReturnPct,
        color: m.color,
      };
    });
    const b6040 = runStressScenario(BENCHMARK_60_40_WEIGHTS, stressId);
    const customRes = runStressScenario(normalizedCustom, stressId);
    rows.push({
      label: '60/40',
      fullName: '60/40 传统基准',
      ret: b6040.portfolioReturnPct,
      color: '#94a3b8',
    });
    rows.push({
      label: '自定义',
      fullName: '自定义模拟组合',
      ret: customRes.portfolioReturnPct,
      color: '#22d3ee',
    });
    return rows;
  }, [empiricalByMethod, stressId, normalizedCustom]);

  const stressBarOption: echarts.EChartsOption = useMemo(() => {
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = params as Array<{ name: string; value: number }>;
          const first = arr[0];
          if (!first) return '';
          return `${first.name}: <b>${first.value >= 0 ? '+' : ''}${first.value.toFixed(2)}%</b>`;
        },
      },
      grid: { left: 46, right: 16, top: 18, bottom: 28 },
      xAxis: {
        type: 'category',
        data: stressResults.map((r) => r.label),
        axisLabel: { color: '#cbd5e1', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 34,
          data: stressResults.map((r) => ({
            value: r.ret,
            itemStyle: {
              color: r.color,
              borderRadius: r.ret >= 0 ? [6, 6, 0, 0] : [0, 0, 6, 6],
            },
          })),
          label: {
            show: true,
            position: 'top',
            color: '#e2e8f0',
            fontSize: 10,
            formatter: (params: unknown) => {
              const p = params as { value: number };
              return `${p.value >= 0 ? '+' : ''}${p.value.toFixed(1)}%`;
            },
          },
        },
      ],
    };
  }, [stressResults]);

  const handleLoadPreset = (weights: Record<AssetClassKey, number>) => {
    setCustomWeights({ ...weights });
  };

  return (
    <div className="flex-1 overflow-y-auto px-3 py-4 lg:px-6 lg:py-5 space-y-5">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Hero Header + Anchor Pills */}
        <section className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-[#091326] to-slate-900/90 border border-slate-800 p-4 lg:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-medium text-emerald-300">
                <Compass className="w-3.5 h-3.5" />
                GPAS 2026 & PI 300 治理范式研究 · 方法论拆解与实证回测
              </div>
              <h2 className="text-lg lg:text-2xl font-bold text-white tracking-tight">
                全球养老金主流资产配置方法与 2015–2025 业绩检验
              </h2>
              <p className="text-xs lg:text-sm text-slate-400 max-w-3xl leading-relaxed">
                将全球超 $68T 养老金及 Top 50 巨擘浓缩为五大配置方法论：从传统 <strong className="text-slate-200">SAA 资产桶</strong>、挪威/日本 <strong className="text-slate-200">参考组合</strong>、前沿 <strong className="text-slate-200">TPA 总组合</strong> 到 <strong className="text-slate-200">LDI 负债驱动</strong> 与 <strong className="text-slate-200">生命周期 DC</strong>，支持原理交互、实证业绩归因与自定义回测。
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 shrink-0">
              {[
                { label: '五大主流方法', onClick: () => scrollToRef(methodsRef) },
                { label: '交互原理图', onClick: () => scrollToRef(diagramRef) },
                { label: '实证业绩检验', onClick: () => scrollToRef(empiricalRef) },
                { label: '压力与自定义回测', onClick: () => scrollToRef(labRef) },
              ].map((pill) => (
                <button
                  key={pill.label}
                  type="button"
                  onClick={pill.onClick}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-950/80 border border-slate-700/80 text-slate-200 hover:border-sky-400/60 hover:text-sky-200 transition-colors"
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 1: 5 Methodology Selector Cards */}
        <section ref={methodsRef} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ALLOCATION_METHODOLOGIES.map((m) => {
              const emp = empiricalByMethod.find((e) => e.methodId === m.id);
              const selected = activeMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMethod(m.id)}
                  className={`text-left rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-2 ${
                    selected
                      ? 'bg-slate-800/95 shadow-lg shadow-slate-950/60'
                      : 'bg-slate-900/65 border-slate-800 hover:border-slate-700'
                  }`}
                  style={
                    selected
                      ? { borderColor: m.color, boxShadow: `0 0 0 1px ${m.color}40` }
                      : undefined
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md"
                        style={{
                          backgroundColor: `${m.color}22`,
                          color: m.color,
                        }}
                      >
                        {m.code}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {emp?.cohortCount ?? 0} 家 · {formatAumUsd(emp?.cohortAumBillion ?? 0)}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">{m.nameCn}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {m.taglineCn}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">CAGR</span>
                    <span className="font-bold text-emerald-300">
                      {emp ? `${emp.cagrPct.toFixed(2)}%` : '--'}
                    </span>
                    <span className="text-slate-400">Sharpe</span>
                    <span className="font-bold text-sky-300">
                      {emp ? emp.sharpe.toFixed(2) : '--'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Deep-Dive Profile + 5-Axis Radar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-4 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: activeMeta.color }}
                    />
                    <h3 className="text-base lg:text-lg font-bold text-white">
                      {activeMeta.nameCn} ({activeMeta.nameEn})
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {activeMeta.corePhilosophyCn}
                  </p>
                </div>
              </div>

              {/* 4-Step Decision Pipeline */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  决策传导链条 (Decision Flow)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {activeMeta.decisionFlowCn.map((stepText, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-950/75 border border-slate-800/90 p-2.5 text-xs text-slate-200 leading-relaxed"
                    >
                      <div
                        className="text-[10px] font-mono font-bold mb-1"
                        style={{ color: activeMeta.color }}
                      >
                        STEP 0{idx + 1}
                      </div>
                      {stepText}
                    </div>
                  ))}
                </div>
              </div>

              {/* Strengths & Challenges */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-950/15 border border-emerald-500/25 p-3">
                  <div className="text-xs font-semibold text-emerald-300 mb-1.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    核心制度优势
                  </div>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {activeMeta.strengthsCn.map((s, i) => (
                      <li key={i} className="leading-relaxed">
                        • {s}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-amber-950/15 border border-amber-500/25 p-3">
                  <div className="text-xs font-semibold text-amber-300 mb-1.5 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    治理痛点与约束
                  </div>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {activeMeta.challengesCn.map((c, i) => (
                      <li key={i} className="leading-relaxed">
                        • {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Representative Top 50 Institutions (Bidirectional Jump to 3D Globe) */}
              <div className="pt-2 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-slate-200">
                    采用该方法的全球 Top 50 代表性基金（点击直接定位至 3D 地球）：
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {representativeEntities.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => onJumpToGlobeEntity(inst.countryId, inst.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-700/80 hover:border-sky-400 text-xs text-slate-200 hover:text-sky-200 transition-colors"
                    >
                      <span>{inst.flag}</span>
                      <span className="font-medium">{inst.shortName}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        #{inst.top50Rank ?? '-'}
                      </span>
                      <ExternalLink className="w-3 h-3 text-slate-500" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 5-Axis Radar */}
            <div className="lg:col-span-4 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 flex flex-col justify-between min-w-0">
              <div>
                <h4 className="text-sm font-semibold text-white">五大能力维度雷达对比</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  高亮当前选中的 <span style={{ color: activeMeta.color }}>{activeMeta.code}</span> 治理边界
                </p>
              </div>
              <EChartBox option={radarOption} className="w-full h-[290px] mt-2" />
            </div>
          </div>

          {/* Interactive Schematic Diagram for the Active Methodology */}
          <div ref={diagramRef}>
            <MethodologyDiagrams activeMethod={activeMethod} />
          </div>
        </section>

        {/* Section 2: 2015–2025 Empirical Performance Verification */}
        <section
          ref={empiricalRef}
          className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  实证业绩检验 (2015–2025 全球 Top 50 队列按 AUM 加权复盘)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                基于 50 大机构真实年度回报率（按资产规模加权合成净值曲线），横向检验不同配置范式在宽松牛市与加息滞胀周期中的风险收益表现。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap bg-slate-950/90 border border-slate-800 rounded-xl p-1 gap-1">
                {PERIOD_OPTIONS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPeriod(p.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                      period === p.key
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShow6040((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors ${
                  show6040
                    ? 'bg-slate-800 border-slate-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {show6040 ? '✓ 60/40 基准' : '+ 60/40 基准'}
              </button>

              <button
                type="button"
                onClick={() => setOverlayCustomOnNav((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors ${
                  overlayCustomOnNav
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {overlayCustomOnNav ? '✓ 叠加自定义组合' : '+ 叠加自定义组合'}
              </button>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl bg-slate-950/65 border border-slate-800/90 p-3 min-w-0">
              <div className="text-xs font-semibold text-slate-200 mb-2">
                累计净值增长曲线 (期初 {activePeriod.start - 1} = $100)
              </div>
              <EChartBox option={navChartOption} className="w-full h-[290px]" />
            </div>

            <div className="lg:col-span-5 rounded-xl bg-slate-950/65 border border-slate-800/90 p-3 min-w-0">
              <div className="text-xs font-semibold text-slate-200 mb-2">
                风险-收益效率前沿散点图 (波动率 vs CAGR)
              </div>
              <EChartBox option={scatterOption} className="w-full h-[290px]" />
            </div>
          </div>

          {/* Performance Scorecard Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 bg-slate-900/80">
                  <th className="py-2.5 px-3 sticky left-0 z-10 bg-slate-900/95 font-semibold">
                    配置方法论 / 基准
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">覆盖规模</th>
                  <th className="py-2.5 px-3 font-semibold text-right">年化回报 CAGR</th>
                  <th className="py-2.5 px-3 font-semibold text-right">年化波动率</th>
                  <th className="py-2.5 px-3 font-semibold text-right">夏普比率</th>
                  <th className="py-2.5 px-3 font-semibold text-right">最大回撤</th>
                  <th className="py-2.5 px-3 font-semibold text-right">卡玛比率</th>
                  <th className="py-2.5 px-3 font-semibold text-right">年度正收益胜率</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs font-mono">
                {empiricalByMethod.map((stat) => {
                  const meta = METHODOLOGY_MAP[stat.methodId];
                  const isActive = stat.methodId === activeMethod;
                  return (
                    <tr
                      key={stat.methodId}
                      onClick={() => onSelectMethod(stat.methodId)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-slate-800/75' : 'hover:bg-slate-900/60'
                      }`}
                    >
                      <td className="py-2.5 px-3 sticky left-0 z-10 bg-[#070d1b] font-sans">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="font-semibold text-white">{meta.nameCn}</span>
                          <span className="text-[10px] font-mono text-slate-400">
                            ({meta.code})
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {formatAumUsd(stat.cohortAumBillion)} ({stat.cohortCount})
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-300">
                        {stat.cagrPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {stat.volatilityPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-sky-300">
                        {stat.sharpe.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-rose-300">
                        {stat.maxDrawdownPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-200">
                        {stat.calmar.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-200">
                        {stat.winRatePct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}

                {show6040 && (
                  <tr className="bg-slate-900/30 text-slate-400">
                    <td className="py-2.5 px-3 sticky left-0 z-10 bg-[#070d1b] font-sans">
                      <span className="font-medium text-slate-300">60/40 传统股债基准</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">模拟基准</td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {benchmark6040Stats.cagrPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {benchmark6040Stats.volatilityPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right">{benchmark6040Stats.sharpe.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right text-rose-300/80">
                      {benchmark6040Stats.maxDrawdownPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right">{benchmark6040Stats.calmar.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right">
                      {benchmark6040Stats.winRatePct.toFixed(1)}%
                    </td>
                  </tr>
                )}

                {overlayCustomOnNav && (
                  <tr className="bg-cyan-950/20 text-cyan-200">
                    <td className="py-2.5 px-3 sticky left-0 z-10 bg-[#061420] font-sans">
                      <span className="font-semibold text-cyan-300">★ 自定义模拟组合</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">滑块权重</td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      {customBacktestStats.cagrPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {customBacktestStats.volatilityPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      {customBacktestStats.sharpe.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-300">
                      {customBacktestStats.maxDrawdownPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right">{customBacktestStats.calmar.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right">
                      {customBacktestStats.winRatePct.toFixed(1)}%
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Macro Stress Test + Custom 6-Asset Backtest Lab */}
        <section ref={labRef} className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-6">
          {/* Left: Stress Test */}
          <div className="lg:col-span-6 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-3.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm lg:text-base font-bold text-white">
                  极端宏观情景压力测试
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">基于 2025 各方法实证权重</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STRESS_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setStressId(sc.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    stressId === sc.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sc.nameCn}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-3 text-xs space-y-1.5">
              <div className="font-semibold text-slate-100">{activeScenario.subtitleCn}</div>
              <p className="text-slate-400 leading-relaxed">{activeScenario.descriptionCn}</p>
              <p className="text-[11px] text-amber-300/90 leading-relaxed">
                {activeScenario.liabilityImpactNoteCn}
              </p>
            </div>

            <EChartBox option={stressBarOption} className="w-full h-[230px]" />
          </div>

          {/* Right: Custom 6-Asset Backtest Lab */}
          <div className="lg:col-span-6 rounded-2xl bg-slate-900/75 border border-slate-800 p-4 lg:p-5 space-y-3.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm lg:text-base font-bold text-white">
                  自定义资产配置回测实验室
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                原始权重和: {customRawSum}% (自动归一化至 100%)
              </span>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadPreset(activeMeta.modelWeights)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-sky-500/15 border border-sky-400/50 text-sky-200 hover:bg-sky-500/25"
              >
                <Sparkles className="w-3 h-3" />
                载入 {activeMeta.code} 标准权重
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset(BENCHMARK_60_40_WEIGHTS)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-950 border border-slate-700 text-slate-300 hover:border-slate-500"
              >
                传统 60/40
              </button>
              <button
                type="button"
                onClick={() =>
                  handleLoadPreset({
                    publicEquity: 24,
                    fixedIncome: 10,
                    privateEquity: 32,
                    realAssets: 18,
                    alternatives: 14,
                    cash: 2,
                  })
                }
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-950 border border-slate-700 text-slate-300 hover:border-slate-500"
              >
                耶鲁捐赠另类重仓
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset(METHODOLOGY_MAP.TPA.modelWeights)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-950 border border-slate-700 text-slate-300 hover:border-slate-500"
              >
                <RotateCcw className="w-3 h-3" />
                重置为 TPA
              </button>
            </div>

            {/* 6 Asset Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ASSET_CLASSES.map((asset) => {
                const rawVal = customWeights[asset.key] ?? 0;
                const normVal = Math.round(normalizedCustom[asset.key] * 10) / 10;
                return (
                  <div
                    key={asset.key}
                    className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-2.5"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: ASSET_CLASS_MAP[asset.key].color }}
                        />
                        {asset.labelCn}
                      </span>
                      <span className="font-mono text-cyan-300 font-bold">
                        {normVal.toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={1}
                      value={rawVal}
                      onChange={(e) =>
                        setCustomWeights((prev) => ({
                          ...prev,
                          [asset.key]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            {/* Live Backtest KPI Result Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="rounded-xl bg-cyan-950/25 border border-cyan-500/30 p-2.5">
                <div className="text-[10px] text-cyan-200/80">模拟年化 CAGR</div>
                <div className="text-lg font-bold font-mono text-white">
                  {customBacktestStats.cagrPct.toFixed(2)}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">夏普比率 Sharpe</div>
                <div className="text-lg font-bold font-mono text-sky-300">
                  {customBacktestStats.sharpe.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">最大回撤 MaxDD</div>
                <div className="text-lg font-bold font-mono text-rose-300">
                  {customBacktestStats.maxDrawdownPct.toFixed(2)}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">累计涨幅 ({activePeriod.start}–{activePeriod.end})</div>
                <div className="text-lg font-bold font-mono text-emerald-300">
                  +{customBacktestStats.cumulativeReturnPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

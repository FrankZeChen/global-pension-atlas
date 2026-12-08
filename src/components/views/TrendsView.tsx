import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { GitCompareArrows, Layers, Globe2, TrendingUp } from 'lucide-react';
import { PensionEntity } from '../../types/pension';
import { ASSET_CLASSES, GOVERNANCE_META } from '../../data/assetClasses';
import { PLAN_TYPE_META, SPONSOR_META } from '../../data/pensionTaxonomy';
import { REGIONS } from '../../data/regions';
import {
  YEARS,
  computeGlobalCountryAggregate,
  formatAumUsd,
  getOverseasShare,
  getPrivateAndAltShare,
  getSnapshotForYear,
} from '../../utils/analytics';
import { EChartBox } from '../common/EChartBox';

interface TrendsViewProps {
  entities: PensionEntity[];
  initialEntityId: string;
}

export const TrendsView: React.FC<TrendsViewProps> = ({ entities, initialEntityId }) => {
  const [primaryId, setPrimaryId] = useState<string>(
    initialEntityId && entities.some((e) => e.id === initialEntityId)
      ? initialEntityId
      : 'CPPIB',
  );
  const [compareId, setCompareId] = useState<string>('NCSSF');

  const primary = useMemo(
    () => entities.find((e) => e.id === primaryId) || entities[0],
    [entities, primaryId],
  );
  const benchmark = useMemo(
    () => (compareId === 'NONE' ? null : entities.find((e) => e.id === compareId) || null),
    [entities, compareId],
  );

  // 1. Asset Class 2015-2025 Stacked Area
  const assetAreaOption = useMemo<echarts.EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: '#cbd5e1', fontSize: 11 } },
      grid: { left: 45, right: 16, top: 38, bottom: 26 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: YEARS.map(String),
        axisLabel: { color: '#94a3b8' },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
      },
      series: ASSET_CLASSES.map((ac) => ({
        name: ac.shortCn,
        type: 'line',
        stack: 'total',
        smooth: 0.25,
        areaStyle: { opacity: 0.78 },
        lineStyle: { width: 1.2 },
        symbol: 'none',
        itemStyle: { color: ac.color },
        data: YEARS.map((y) => getSnapshotForYear(primary, y).assetAllocation[ac.key]),
      })),
    };
  }, [primary]);

  // 2. Net 10-Year Shift Bar (2025 vs 2015 pp)
  const netShiftOption = useMemo<echarts.EChartsOption>(() => {
    const s15 = getSnapshotForYear(primary, 2015);
    const s25 = getSnapshotForYear(primary, 2025);
    const deltas = ASSET_CLASSES.map((ac) => ({
      label: ac.shortCn,
      delta: Math.round((s25.assetAllocation[ac.key] - s15.assetAllocation[ac.key]) * 10) / 10,
    }));

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = params as Array<{ name: string; value: number }>;
          const p = arr[0];
          return `${p.name}: <b>${p.value >= 0 ? '+' : ''}${p.value} pp</b> (2015→2025)`;
        },
      },
      grid: { left: 90, right: 26, top: 18, bottom: 26 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#94a3b8', formatter: '{value}pp' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
      },
      yAxis: {
        type: 'category',
        data: deltas.map((d) => d.label),
        axisLabel: { color: '#e2e8f0', fontSize: 11 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      series: [
        {
          type: 'bar',
          barWidth: 16,
          data: deltas.map((d) => ({
            value: d.delta,
            itemStyle: {
              color: d.delta >= 0 ? '#10b981' : '#f43f5e',
              borderRadius: d.delta >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4],
            },
          })),
          label: {
            show: true,
            position: 'right',
            color: '#cbd5e1',
            fontSize: 10,
            formatter: (p: { value?: unknown }) => {
              const v = Number(p.value);
              return `${v >= 0 ? '+' : ''}${v.toFixed(1)}`;
            },
          },
        },
      ],
    };
  }, [primary]);

  // 3. Regional Allocation 2015-2025 Evolution Multi-Line
  const regionalTrendOption = useMemo<echarts.EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: '#cbd5e1', fontSize: 11 } },
      grid: { left: 45, right: 16, top: 38, bottom: 26 },
      xAxis: {
        type: 'category',
        data: YEARS.map(String),
        axisLabel: { color: '#94a3b8' },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
      },
      series: REGIONS.map((reg) => ({
        name: reg.shortCn,
        type: 'line',
        smooth: 0.25,
        symbolSize: 5,
        lineStyle: { width: reg.key === 'domestic' ? 3 : 2 },
        itemStyle: { color: reg.color },
        data: YEARS.map((y) => getSnapshotForYear(primary, y).regionalAllocation[reg.key]),
      })),
    };
  }, [primary]);

  // 4. Dual-Entity Structural Comparison (Private/Alt % & Overseas %)
  const dualComparisonOption = useMemo<echarts.EChartsOption>(() => {
    const series: echarts.SeriesOption[] = [
      {
        name: `${primary.shortName} · 私募与另类%`,
        type: 'line',
        smooth: 0.25,
        itemStyle: { color: '#8b5cf6' },
        lineStyle: { width: 2.5 },
        data: YEARS.map((y) => getPrivateAndAltShare(getSnapshotForYear(primary, y))),
      },
      {
        name: `${primary.shortName} · 海外配置%`,
        type: 'line',
        smooth: 0.25,
        itemStyle: { color: '#22d3ee' },
        lineStyle: { width: 2.5 },
        data: YEARS.map((y) => getOverseasShare(getSnapshotForYear(primary, y))),
      },
    ];

    if (benchmark) {
      series.push(
        {
          name: `${benchmark.shortName} · 私募与另类%`,
          type: 'line',
          smooth: 0.25,
          itemStyle: { color: '#f59e0b' },
          lineStyle: { width: 2, type: 'dashed' },
          data: YEARS.map((y) => getPrivateAndAltShare(getSnapshotForYear(benchmark, y))),
        },
        {
          name: `${benchmark.shortName} · 海外配置%`,
          type: 'line',
          smooth: 0.25,
          itemStyle: { color: '#10b981' },
          lineStyle: { width: 2, type: 'dashed' },
          data: YEARS.map((y) => getOverseasShare(getSnapshotForYear(benchmark, y))),
        },
      );
    }

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: '#cbd5e1', fontSize: 11 } },
      grid: { left: 45, right: 16, top: 44, bottom: 26 },
      xAxis: {
        type: 'category',
        data: YEARS.map(String),
        axisLabel: { color: '#94a3b8' },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
      },
      series,
    };
  }, [primary, benchmark]);

  // Global Macro Takeaways computed live from dataset
  const global2015 = useMemo(() => computeGlobalCountryAggregate(entities, 2015), [entities]);
  const global2025 = useMemo(() => computeGlobalCountryAggregate(entities, 2025), [entities]);

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-3 sm:p-4 lg:p-6 pb-safe space-y-4 sm:space-y-5 bg-[#040914]">
      {/* Entity Selectors */}
      <div className="glass-card rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 shrink-0">主分析对象:</span>
            <select
              value={primary.id}
              onChange={(e) => setPrimaryId(e.target.value)}
              className="w-full sm:w-auto max-w-full bg-slate-900 border border-cyan-500/40 rounded-xl px-3 py-1.5 text-xs text-slate-100 outline-none cursor-pointer"
            >
              <optgroup label="全球 Top 1–20 养老基金">
                {entities
                  .filter((e) => e.level === 'institution' && (e.top50Rank ?? 999) <= 20)
                  .sort((a, b) => (a.top50Rank ?? 999) - (b.top50Rank ?? 999))
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      #{e.top50Rank} {e.flag} {e.shortName} ({e.countryNameCn})
                    </option>
                  ))}
              </optgroup>
              <optgroup label="全球 Top 21–50 养老基金">
                {entities
                  .filter((e) => e.level === 'institution' && (e.top50Rank ?? 999) > 20)
                  .sort((a, b) => (a.top50Rank ?? 999) - (b.top50Rank ?? 999))
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      #{e.top50Rank} {e.flag} {e.shortName} ({e.countryNameCn})
                    </option>
                  ))}
              </optgroup>
              <optgroup label="22大国家宏观市场 (P7 / P22)">
                {entities
                  .filter((e) => e.level === 'country')
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.flag} {e.nameCn}
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <GitCompareArrows className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs text-slate-400 shrink-0">对标基准:</span>
            <select
              value={compareId}
              onChange={(e) => setCompareId(e.target.value)}
              className="w-full sm:w-auto max-w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 outline-none cursor-pointer"
            >
              <option value="NONE">暂不叠加对比</option>
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.flag} {e.nameCn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
          {primary.top50Rank && (
            <span className="px-2 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 font-bold">
              Top #{primary.top50Rank}
            </span>
          )}
          <span
            className={`px-2 py-1 rounded-full border ${
              SPONSOR_META[primary.sponsorType].bgClass
            }`}
          >
            {SPONSOR_META[primary.sponsorType].shortCn}
          </span>
          <span
            className={`px-2 py-1 rounded-full border ${
              PLAN_TYPE_META[primary.planType].bgClass
            }`}
          >
            {PLAN_TYPE_META[primary.planType].shortCn}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full border ${
              GOVERNANCE_META[primary.governanceModel].bgClass
            }`}
          >
            {GOVERNANCE_META[primary.governanceModel].labelCn}
          </span>
          <span className="text-slate-400">
            2015→2025 规模:{' '}
            <b className="text-cyan-300">
              {formatAumUsd(getSnapshotForYear(primary, 2015).aumUsdBillion)} →{' '}
              {formatAumUsd(getSnapshotForYear(primary, 2025).aumUsdBillion)}
            </b>
          </span>
        </div>
      </div>

      {/* 4 Global Structural Megatrend Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="glass-card rounded-xl p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
            <Layers className="w-4 h-4" /> 趋势一：私募化与实物化浪潮
          </div>
          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
            追踪十国加权私募与实物另类占比由2015年{' '}
            <b className="tabular-nums text-white">
              {global2015.weightedPrivateAltShare.toFixed(1)}%
            </b>{' '}
            升至2025年{' '}
            <b className="tabular-nums text-violet-300">
              {global2025.weightedPrivateAltShare.toFixed(1)}%
            </b>
            ，加拿大CPPIB、澳未来基金已达50%–67%。
          </p>
        </div>

        <div className="glass-card rounded-xl p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <Globe2 className="w-4 h-4" /> 趋势二：北美成长权重持续虹吸
          </div>
          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
            全球主权与公共基金(如NBIM、GPIF、NPS、ABP)近十年普遍削减欧洲及本土债股，将北美权重推升至海外盘面的30%–54%。
          </p>
        </div>

        <div className="glass-card rounded-xl p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <TrendingUp className="w-4 h-4" /> 趋势三：东亚加速“去本土化”
          </div>
          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
            韩国NPS本土比例由76%降至44%，日本GPIF稳步外移至50%海外，中国全国社保基金亦保持约14%海外多元化探索。
          </p>
        </div>

        <div className="glass-card rounded-xl p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <GitCompareArrows className="w-4 h-4" /> 趋势四：TPA 与参考组合兴起
          </div>
          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
            从CalPERS、NPS到Future Fund，越来越多机构超越刚性SAA资产桶，引入总组合法(TPA)与参考组合作为机会成本标尺。
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 glass-card rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            {primary.flag} {primary.shortName} · 2015–2025 大类资产配置演变
          </h3>
          <p className="text-[11px] text-slate-400 mb-2">
            观察十年周期内公开权益、固收与私募/基建另类的结构性替代路径
          </p>
          <EChartBox option={assetAreaOption} className="w-full h-72" />
        </div>

        <div className="glass-card rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            2015 → 2025 十年净增减配幅度 (pp)
          </h3>
          <p className="text-[11px] text-slate-400 mb-2">
            绿色代表十年间权重上升的资产类别，红色代表被系统性削减的资产
          </p>
          <EChartBox option={netShiftOption} className="w-full h-72" />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            {primary.flag} {primary.shortName} · 2015–2025 地域流向迁移轨迹
          </h3>
          <p className="text-[11px] text-slate-400 mb-2">
            追踪本土(Home Bias)与北美、欧洲、日本、亚太除日、新兴市场权重变化
          </p>
          <EChartBox option={regionalTrendOption} className="w-full h-72" />
        </div>

        <div className="glass-card rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-slate-100 mb-1">
            双实体核心指标对比：海外配置率 vs 私募另类渗透率
          </h3>
          <p className="text-[11px] text-slate-400 mb-2">
            实线为主分析对象 ({primary.shortName})，虚线为对标基准 (
            {benchmark ? benchmark.shortName : '未选'})
          </p>
          <EChartBox option={dualComparisonOption} className="w-full h-72" />
        </div>
      </div>
    </div>
  );
};

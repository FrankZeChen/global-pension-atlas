import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { Trophy, Search, Globe2, ArrowUpDown, Layers } from 'lucide-react';
import {
  GovernanceModel,
  PensionEntity,
  PlanType,
  SponsorType,
} from '../../types/pension';
import { ASSET_CLASSES, GOVERNANCE_META } from '../../data/assetClasses';
import {
  PLAN_TYPE_META,
  SPONSOR_META,
  TAI_2026_BENCHMARKS,
} from '../../data/pensionTaxonomy';
import {
  computeGlobalCountryAggregate,
  formatAumUsd,
  getOverseasShare,
  getPrivateAndAltShare,
  getSnapshotForYear,
} from '../../utils/analytics';
import { EChartBox } from '../common/EChartBox';
import { TimelineDock } from '../layout/TimelineDock';
import { useIsMobile } from '../../utils/useIsMobile';

interface Top50AndTypesViewProps {
  entities: PensionEntity[];
  currentYear: number;
  onChangeYear: (y: number) => void;
  onJumpToGlobeEntity: (countryId: string, entityId: string) => void;
}

type Top50SortKey = 'rank' | 'aum' | 'privateAlt' | 'overseas' | 'growth10y';

export const Top50AndTypesView: React.FC<Top50AndTypesViewProps> = ({
  entities,
  currentYear,
  onChangeYear,
  onJumpToGlobeEntity,
}) => {
  const isMobile = useIsMobile();
  const [search, setSearch] = useState('');
  const [sponsorFilter, setSponsorFilter] = useState<'ALL' | SponsorType>('ALL');
  const [planFilter, setPlanFilter] = useState<'ALL' | PlanType>('ALL');
  const [govFilter, setGovFilter] = useState<'ALL' | GovernanceModel>('ALL');
  const [sortBy, setSortBy] = useState<Top50SortKey>('rank');

  const top50All = useMemo(() => {
    return entities
      .filter((e) => e.level === 'institution')
      .sort((a, b) => (a.top50Rank ?? 999) - (b.top50Rank ?? 999));
  }, [entities]);

  const countriesAll = useMemo(
    () => entities.filter((e) => e.level === 'country'),
    [entities],
  );

  // Chart A: 4 Sponsor Types Weighted Asset Allocation (Sovereign / Public / Corporate / Independent)
  const sponsorComparisonOption = useMemo<echarts.EChartsOption>(() => {
    const types: SponsorType[] = ['Sovereign', 'Public', 'Corporate', 'Independent'];
    const aggregates = types.map((st) => {
      const subset = top50All.filter((f) => f.sponsorType === st);
      const agg = computeGlobalCountryAggregate(entities, currentYear, subset);
      return { type: st, count: subset.length, agg };
    });

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
      },
      legend: { top: 0, textStyle: { color: '#cbd5e1', fontSize: 10 } },
      grid: { left: isMobile ? 74 : 96, right: 16, top: isMobile ? 48 : 34, bottom: 24 },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
      },
      yAxis: {
        type: 'category',
        data: aggregates.map((a) => `${SPONSOR_META[a.type].shortCn} (${a.count})`),
        axisLabel: { color: '#e2e8f0', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      series: ASSET_CLASSES.map((ac) => ({
        name: ac.shortCn,
        type: 'bar',
        stack: 'total',
        barWidth: 18,
        itemStyle: { color: ac.color },
        data: aggregates.map((a) => a.agg.weightedAssetAllocation[ac.key]),
      })),
    };
  }, [top50All, entities, currentYear, isMobile]);

  // Chart B: 4 Plan Types Weighted Asset Mix (DB / DC / Reserve / Hybrid)
  const planComparisonOption = useMemo<echarts.EChartsOption>(() => {
    const types: PlanType[] = ['DB', 'DC', 'Reserve', 'Hybrid'];
    const aggregates = types.map((pt) => {
      const subset = top50All.filter((f) => f.planType === pt);
      const agg = computeGlobalCountryAggregate(entities, currentYear, subset);
      return { type: pt, count: subset.length, agg };
    });

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
      },
      legend: { top: 0, textStyle: { color: '#cbd5e1', fontSize: 10 } },
      grid: { left: isMobile ? 74 : 96, right: 16, top: isMobile ? 48 : 34, bottom: 24 },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
      },
      yAxis: {
        type: 'category',
        data: aggregates.map((a) => `${PLAN_TYPE_META[a.type].shortCn} (${a.count})`),
        axisLabel: { color: '#e2e8f0', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      series: ASSET_CLASSES.map((ac) => ({
        name: ac.shortCn,
        type: 'bar',
        stack: 'total',
        barWidth: 18,
        itemStyle: { color: ac.color },
        data: aggregates.map((a) => a.agg.weightedAssetAllocation[ac.key]),
      })),
    };
  }, [top50All, entities, currentYear, isMobile]);

  // Chart C: GPAS 2026 Core Markets DB vs DC & Assets/GDP %
  const countryStructureOption = useMemo<echarts.EChartsOption>(() => {
    const focusIds = ['AUS', 'USA', 'SGP', 'MYS', 'CAN', 'GBR', 'CHE', 'NLD', 'JPN', 'CHN', 'KOR'];
    const selected = focusIds
      .map((cid) => countriesAll.find((c) => c.countryId === cid))
      .filter((c): c is PensionEntity => Boolean(c));

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
      },
      legend: { top: 0, textStyle: { color: '#cbd5e1', fontSize: 10 } },
      grid: { left: 42, right: 44, top: 38, bottom: 32 },
      xAxis: {
        type: 'category',
        data: selected.map((c) => c.shortName),
        axisLabel: { color: '#cbd5e1', fontSize: 10, rotate: isMobile ? 25 : 0 },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      yAxis: [
        {
          type: 'value',
          min: 0,
          max: 100,
          axisLabel: { color: '#94a3b8', fontSize: 10, formatter: '{value}%' },
          splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.3)' } },
        },
        {
          type: 'value',
          name: '资产/GDP%',
          nameTextStyle: { color: '#fbbf24', fontSize: 10 },
          axisLabel: { color: '#fbbf24', fontSize: 10, formatter: '{value}%' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'DC 确定缴费占比 %',
          type: 'bar',
          stack: 'dc_db',
          barWidth: isMobile ? 14 : 20,
          itemStyle: { color: '#34d399' },
          data: selected.map((c) => c.dcSharePct ?? 30),
        },
        {
          name: 'DB/储备/混合占比 %',
          type: 'bar',
          stack: 'dc_db',
          barWidth: isMobile ? 14 : 20,
          itemStyle: { color: '#3b82f6' },
          data: selected.map((c) => Math.max(0, 100 - (c.dcSharePct ?? 30))),
        },
        {
          name: '养老金资产/GDP %',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 6,
          itemStyle: { color: '#fbbf24' },
          lineStyle: { width: 2 },
          data: selected.map((c) => c.gdpSharePct ?? 50),
        },
      ],
    };
  }, [countriesAll, isMobile]);

  const filteredTop50 = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = top50All.filter((f) => {
      if (sponsorFilter !== 'ALL' && f.sponsorType !== sponsorFilter) return false;
      if (planFilter !== 'ALL' && f.planType !== planFilter) return false;
      if (govFilter !== 'ALL' && f.governanceModel !== govFilter) return false;
      if (!q) return true;
      return (
        f.nameCn.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        f.shortName.toLowerCase().includes(q) ||
        f.countryNameCn.toLowerCase().includes(q) ||
        String(f.top50Rank ?? '') === q
      );
    });

    return list.sort((a, b) => {
      const sa = getSnapshotForYear(a, currentYear);
      const sb = getSnapshotForYear(b, currentYear);
      if (sortBy === 'rank') return (a.top50Rank ?? 999) - (b.top50Rank ?? 999);
      if (sortBy === 'aum') return sb.aumUsdBillion - sa.aumUsdBillion;
      if (sortBy === 'privateAlt') return getPrivateAndAltShare(sb) - getPrivateAndAltShare(sa);
      if (sortBy === 'overseas') return getOverseasShare(sb) - getOverseasShare(sa);
      const ga =
        (sa.aumUsdBillion - getSnapshotForYear(a, 2015).aumUsdBillion) /
        Math.max(1, getSnapshotForYear(a, 2015).aumUsdBillion);
      const gb =
        (sb.aumUsdBillion - getSnapshotForYear(b, 2015).aumUsdBillion) /
        Math.max(1, getSnapshotForYear(b, 2015).aumUsdBillion);
      return gb - ga;
    });
  }, [top50All, search, sponsorFilter, planFilter, govFilter, sortBy, currentYear]);

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-3 sm:p-4 lg:p-6 pb-safe space-y-4 sm:space-y-5 bg-[#040914]">
      {/* Header Banner + Timeline */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-100">
              TAI GPAS 2026 资产类型谱系 & P&I 全球 Top 50 养老基金全景榜
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            融合 Thinking Ahead Institute《全球养老金资产研究 2026》P22/P7 基准与《PI-300 2026》全球前 50 大养老基金结构数据
          </p>
        </div>

        <div className="w-full xl:w-[560px]">
          <TimelineDock currentYear={currentYear} onChangeYear={onChangeYear} floating={false} />
        </div>
      </div>

      {/* 4 TAI 2026 Headline KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="glass-card rounded-xl p-3.5">
          <div className="text-[11px] text-slate-400">GPAS 2026 · P22 全球总规模</div>
          <div className="text-lg sm:text-xl font-bold tabular-nums text-cyan-300 mt-1">
            $68.27T
          </div>
          <div className="text-[11px] text-emerald-400 mt-0.5 tabular-nums">
            同比 +{TAI_2026_BENCHMARKS.p22GrowthPct}% · 占P22 GDP {TAI_2026_BENCHMARKS.p22GdpPct}%
          </div>
        </div>

        <div className="glass-card rounded-xl p-3.5">
          <div className="text-[11px] text-slate-400">GPAS 2026 · P7 七大市场集中度</div>
          <div className="text-lg sm:text-xl font-bold tabular-nums text-amber-300 mt-1">
            $61.98T
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5">
            占P22的 <b>91%</b> · 加拿大首超日本居第二
          </div>
        </div>

        <div className="glass-card rounded-xl p-3.5">
          <div className="text-[11px] text-slate-400">P7 确定缴费(DC)资产占比</div>
          <div className="text-lg sm:text-xl font-bold tabular-nums text-emerald-300 mt-1">
            {TAI_2026_BENCHMARKS.p7DcSharePct}%
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5">
            澳洲 90% / 美国 72% / 加拿大 44% / 英国 40%
          </div>
        </div>

        <div className="glass-card rounded-xl p-3.5">
          <div className="text-[11px] text-slate-400">PI-300 2026 · Top 300 基金总规模</div>
          <div className="text-lg sm:text-xl font-bold tabular-nums text-violet-300 mt-1">
            $27.70T
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
            +13.4% YoY · 主权与公共部门占 71.1%
          </div>
        </div>
      </div>

      {/* 3 Pension Asset Type Analytical Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-300" />
              四大发起主体类型配置差异 ({currentYear})
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            主权基金(Sovereign) · 公共养老(Public) · 企业计划(Corporate) · 独立/行业基金(Independent)
          </p>
          <EChartBox option={sponsorComparisonOption} className="w-full h-64" />
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-300" />
              四大制度给付类型配置对比 ({currentYear})
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            DB给付型(Top300占57.8%) · DC缴费型(28.5%) · 国家储备型(12.8%) · 混合/CDC(0.9%)
          </p>
          <EChartBox option={planComparisonOption} className="w-full h-64" />
        </div>
      </div>

      {/* Country DB vs DC & GDP Penetration Chart */}
      <div className="glass-card rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-slate-100 mb-1">
          GPAS 2026 核心市场：DC 确定缴费 vs DB/混合占比 & 养老金资产/GDP 深度
        </h3>
        <p className="text-[11px] text-slate-400 mb-2">
          柱状图展示各国养老金 DC 与 DB 结构比例，黄色折线展示养老金总规模占本国 GDP 比重
        </p>
        <EChartBox option={countryStructureOption} className="w-full h-64" />
      </div>

      {/* Global Top 50 Interactive Table */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              全球前 50 大养老基金详细榜单与配置剖析 (#1 – #50 · {currentYear})
            </h3>
            <p className="text-[11px] text-slate-400">
              支持按发起主体、制度类型、治理模式筛选；点击任一行即可飞往 3D 地球查看该基金跨境配置飞线
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative flex-1 sm:flex-initial min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索基金名称/国家/排名..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>

            <select
              value={sponsorFilter}
              onChange={(e) => setSponsorFilter(e.target.value as 'ALL' | SponsorType)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 outline-none cursor-pointer"
            >
              <option value="ALL">全部发起主体</option>
              <option value="Sovereign">主权基金 (Sovereign)</option>
              <option value="Public">公共部门 (Public)</option>
              <option value="Corporate">企业雇主 (Corporate)</option>
              <option value="Independent">独立/行业 (Independent)</option>
            </select>

            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as 'ALL' | PlanType)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 outline-none cursor-pointer"
            >
              <option value="ALL">全部制度类型</option>
              <option value="DB">DB 确定给付</option>
              <option value="DC">DC 确定缴费</option>
              <option value="Reserve">Reserve 储备型</option>
              <option value="Hybrid">Hybrid 混合型</option>
            </select>

            <select
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value as 'ALL' | GovernanceModel)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 outline-none cursor-pointer"
            >
              <option value="ALL">全部治理模式</option>
              <option value="TPA">TPA 总组合法</option>
              <option value="ReferencePortfolio">参考组合</option>
              <option value="SAA">SAA 战略配置</option>
              <option value="LDI">LDI 负债驱动</option>
            </select>

            <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as Top50SortKey)}
                className="bg-transparent text-xs text-slate-100 outline-none cursor-pointer"
              >
                <option value="rank" className="bg-slate-900">按 PI-300 排名 (#1-#50)</option>
                <option value="aum" className="bg-slate-900">按管理规模 AUM</option>
                <option value="privateAlt" className="bg-slate-900">按私募与另类占比</option>
                <option value="overseas" className="bg-slate-900">按海外跨境占比</option>
                <option value="growth10y" className="bg-slate-900">按十年规模增幅</option>
              </select>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 tabular-nums">
          当前匹配 <b className="text-cyan-300">{filteredTop50.length}</b> 家机构 · 合计管理规模{' '}
          <b className="text-cyan-300">
            {formatAumUsd(
              filteredTop50.reduce(
                (acc, f) => acc + getSnapshotForYear(f, currentYear).aumUsdBillion,
                0,
              ),
            )}
          </b>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="sticky left-0 z-10 bg-[#0a1324] py-2.5 px-2.5 font-medium whitespace-nowrap">
                  排名 & 基金
                </th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">国家/市场</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">发起主体</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">制度</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">治理</th>
                <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">
                  {currentYear} 规模
                </th>
                <th className="py-2.5 px-2 font-medium min-w-[165px] whitespace-nowrap">
                  大类配置 (股 / 债 / 私募另类)
                </th>
                <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">海外占比</th>
                <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">3D 定位</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTop50.map((fund) => {
                const snap = getSnapshotForYear(fund, currentYear);
                const privAlt = getPrivateAndAltShare(snap);
                const overseas = getOverseasShare(snap);
                const sMeta = SPONSOR_META[fund.sponsorType];
                const pMeta = PLAN_TYPE_META[fund.planType];
                const gMeta = GOVERNANCE_META[fund.governanceModel];

                return (
                  <tr
                    key={fund.id}
                    onClick={() => onJumpToGlobeEntity(fund.countryId, fund.id)}
                    className="hover:bg-cyan-500/10 transition cursor-pointer"
                  >
                    <td className="sticky left-0 z-10 bg-[#0a1324] py-2 px-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 w-8 text-center">
                          #{fund.top50Rank}
                        </span>
                        <div>
                          <div className="font-semibold text-slate-100">{fund.shortName}</div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                            {fund.nameEn}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap text-slate-300">
                      <span className="mr-1">{fund.flag}</span>
                      {fund.countryNameCn}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${sMeta.bgClass}`}>
                        {sMeta.shortCn}
                      </span>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${pMeta.bgClass}`}>
                        {fund.planType}
                      </span>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${gMeta.bgClass}`}>
                        {gMeta.badgeCn}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums font-semibold text-cyan-300 whitespace-nowrap">
                      {formatAumUsd(snap.aumUsdBillion)}
                    </td>
                    <td className="py-2 px-2">
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden flex">
                        <div
                          className="bg-cyan-500"
                          style={{ width: `${snap.assetAllocation.publicEquity}%` }}
                          title={`公开股票 ${snap.assetAllocation.publicEquity}%`}
                        />
                        <div
                          className="bg-blue-500"
                          style={{ width: `${snap.assetAllocation.fixedIncome}%` }}
                          title={`固定收益 ${snap.assetAllocation.fixedIncome}%`}
                        />
                        <div
                          className="bg-violet-500"
                          style={{ width: `${privAlt}%` }}
                          title={`私募与另类 ${privAlt}%`}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-400 tabular-nums mt-0.5">
                        <span>股 {snap.assetAllocation.publicEquity.toFixed(0)}%</span>
                        <span>债 {snap.assetAllocation.fixedIncome.toFixed(0)}%</span>
                        <span className="text-violet-300">另 {privAlt.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums text-amber-300 font-medium whitespace-nowrap">
                      {overseas.toFixed(1)}%
                    </td>
                    <td className="py-2 px-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToGlobeEntity(fund.countryId, fund.id);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/35 text-cyan-200 text-[10px] cursor-pointer"
                      >
                        <Globe2 className="w-3 h-3" />
                        <span>飞线</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

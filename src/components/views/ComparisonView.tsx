import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import {
  GovernanceModel,
  PensionEntity,
  PlanType,
  SponsorType,
} from '../../types/pension';
import { ASSET_CLASSES, GOVERNANCE_META } from '../../data/assetClasses';
import { SPONSOR_META } from '../../data/pensionTaxonomy';
import { REGIONS } from '../../data/regions';
import {
  formatAumUsd,
  getOverseasShare,
  getPrivateAndAltShare,
  getSnapshotForYear,
} from '../../utils/analytics';
import { EChartBox } from '../common/EChartBox';
import { TimelineDock } from '../layout/TimelineDock';
import { useIsMobile } from '../../utils/useIsMobile';

interface ComparisonViewProps {
  entities: PensionEntity[];
  currentYear: number;
  onChangeYear: (y: number) => void;
  onJumpToGlobeEntity: (countryId: string, entityId: string) => void;
}

type SortKey = 'aum' | 'privateAlt' | 'overseas' | 'publicEquity';
type ScopeMode = 'top20' | 'top50' | 'country';

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  entities,
  currentYear,
  onChangeYear,
  onJumpToGlobeEntity,
}) => {
  const isMobile = useIsMobile();
  const [scopeMode, setScopeMode] = useState<ScopeMode>('top20');
  const [sponsorFilter, setSponsorFilter] = useState<'ALL' | SponsorType>('ALL');
  const [planFilter, setPlanFilter] = useState<'ALL' | PlanType>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('aum');
  const [show2015Trails, setShow2015Trails] = useState(true);

  const items = useMemo(() => {
    const filtered = entities.filter((e) => {
      if (scopeMode === 'country') {
        if (e.level !== 'country') return false;
      } else {
        if (e.level !== 'institution') return false;
        if (scopeMode === 'top20' && (e.top50Rank ?? 999) > 20) return false;
      }
      if (sponsorFilter !== 'ALL' && e.sponsorType !== sponsorFilter) return false;
      if (planFilter !== 'ALL' && e.planType !== planFilter) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      const sa = getSnapshotForYear(a, currentYear);
      const sb = getSnapshotForYear(b, currentYear);
      if (sortBy === 'aum') return sb.aumUsdBillion - sa.aumUsdBillion;
      if (sortBy === 'privateAlt') return getPrivateAndAltShare(sb) - getPrivateAndAltShare(sa);
      if (sortBy === 'overseas') return getOverseasShare(sb) - getOverseasShare(sa);
      return sb.assetAllocation.publicEquity - sa.assetAllocation.publicEquity;
    });
  }, [entities, scopeMode, sponsorFilter, planFilter, sortBy, currentYear]);

  // Chart 1: 100% Stacked Horizontal Bar of Asset Classes
  const stackedAssetOption = useMemo<echarts.EChartsOption>(() => {
    const reversed = [...items].reverse();
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: '#cbd5e1', fontSize: isMobile ? 10 : 11 },
      },
      grid: { left: isMobile ? 104 : 125, right: isMobile ? 12 : 20, top: isMobile ? 48 : 36, bottom: 24 },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', fontSize: isMobile ? 10 : 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.4)' } },
      },
      yAxis: {
        type: 'category',
        data: reversed.map((e) => `${e.flag} ${e.shortName}`),
        axisLabel: {
          color: '#e2e8f0',
          fontSize: isMobile ? 10 : 11,
          width: isMobile ? 96 : 116,
          overflow: 'truncate',
        },
        axisLine: { lineStyle: { color: '#334155' } },
      },
      series: ASSET_CLASSES.map((ac) => ({
        name: ac.shortCn,
        type: 'bar',
        stack: 'total',
        barWidth: 16,
        itemStyle: { color: ac.color },
        data: reversed.map((e) => getSnapshotForYear(e, currentYear).assetAllocation[ac.key]),
      })),
    };
  }, [items, currentYear, isMobile]);

  // Chart 2: Globalization (Overseas %) vs Private Markets (%) Quadrant Scatter + 2015->Year Trails
  const quadrantOption = useMemo<echarts.EChartsOption>(() => {
    const govModels: GovernanceModel[] = ['TPA', 'ReferencePortfolio', 'SAA', 'LDI'];

    const series: echarts.SeriesOption[] = govModels.map((gm) => {
      const gmItems = items.filter((e) => e.governanceModel === gm);
      return {
        name: GOVERNANCE_META[gm].badgeCn,
        type: 'scatter',
        itemStyle: {
          color: GOVERNANCE_META[gm].color,
          shadowBlur: 12,
          shadowColor: GOVERNANCE_META[gm].color,
        },
        symbolSize: (val: number[]) => Math.max(12, Math.min(44, Math.sqrt(val[2]) * 0.42)),
        label: {
          show: items.length <= 24,
          position: 'top',
          formatter: (p: { data?: unknown }) => {
            const arr = p.data as [number, number, number, string];
            return arr[3];
          },
          color: '#e2e8f0',
          fontSize: 10,
        },
        data: gmItems.map((e) => {
          const snap = getSnapshotForYear(e, currentYear);
          return [
            getOverseasShare(snap),
            getPrivateAndAltShare(snap),
            snap.aumUsdBillion,
            e.shortName,
          ];
        }),
      };
    });

    if (show2015Trails && currentYear > 2015) {
      items.forEach((e) => {
        const s15 = getSnapshotForYear(e, 2015);
        const sNow = getSnapshotForYear(e, currentYear);
        const x15 = getOverseasShare(s15);
        const y15 = getPrivateAndAltShare(s15);
        const xNow = getOverseasShare(sNow);
        const yNow = getPrivateAndAltShare(sNow);
        if (Math.hypot(xNow - x15, yNow - y15) > 1.5) {
          series.push({
            type: 'line',
            silent: true,
            symbol: 'circle',
            symbolSize: 4,
            lineStyle: {
              color: GOVERNANCE_META[e.governanceModel].color,
              width: 1.2,
              type: 'dashed',
              opacity: 0.45,
            },
            itemStyle: { color: GOVERNANCE_META[e.governanceModel].color, opacity: 0.5 },
            data: [
              [x15, y15],
              [xNow, yNow],
            ],
            tooltip: { show: false },
          });
        }
      });
    }

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(10, 18, 34, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.35)',
        textStyle: { color: '#e2e8f0', fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { data?: [number, number, number, string]; seriesName?: string };
          if (!p.data || p.data.length < 4) return '';
          return `<div style="font-weight:600;margin-bottom:4px">${p.data[3]} (${p.seriesName})</div>
            <div>海外跨境配置: <b>${p.data[0].toFixed(1)}%</b></div>
            <div>私募与另类总占比: <b>${p.data[1].toFixed(1)}%</b></div>
            <div>管理规模 AUM: <b>${formatAumUsd(p.data[2])}</b></div>`;
        },
      },
      legend: {
        top: 0,
        textStyle: { color: '#cbd5e1', fontSize: isMobile ? 10 : 11 },
      },
      grid: { left: isMobile ? 42 : 52, right: isMobile ? 44 : 64, top: isMobile ? 46 : 42, bottom: 44 },
      xAxis: {
        name: '海外跨境配置占比 (%)',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { color: '#94a3b8', fontSize: 11 },
        type: 'value',
        min: 0,
        max: 100,
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
        axisLabel: { color: '#94a3b8', formatter: '{value}%' },
      },
      yAxis: {
        name: '私募与另类占比 (%)',
        nameTextStyle: { color: '#94a3b8', fontSize: 11 },
        type: 'value',
        min: 0,
        max: 75,
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
        axisLabel: { color: '#94a3b8', formatter: '{value}%' },
      },
      series,
    };
  }, [items, currentYear, show2015Trails, isMobile]);

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-3 sm:p-4 lg:p-6 pb-safe space-y-4 sm:space-y-5 bg-[#040914]">
      {/* Top Toolbar + Timeline */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-card rounded-xl p-1 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setScopeMode('top20')}
              className={`px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                scopeMode === 'top20'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Top 20 旗舰
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('top50')}
              className={`px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                scopeMode === 'top50'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Top 50 全部
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('country')}
              className={`px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                scopeMode === 'country'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              22大国家市场
            </button>
          </div>

          <select
            value={sponsorFilter}
            onChange={(e) => setSponsorFilter(e.target.value as 'ALL' | SponsorType)}
            className="glass-card rounded-xl px-2.5 py-1.5 text-xs text-slate-100 outline-none cursor-pointer bg-slate-900"
          >
            <option value="ALL">全部发起主体</option>
            <option value="Sovereign">主权基金</option>
            <option value="Public">公共养老</option>
            <option value="Corporate">企业计划</option>
            <option value="Independent">独立/行业</option>
          </select>

          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value as 'ALL' | PlanType)}
            className="glass-card rounded-xl px-2.5 py-1.5 text-xs text-slate-100 outline-none cursor-pointer bg-slate-900"
          >
            <option value="ALL">全部制度类型</option>
            <option value="DB">DB 给付型</option>
            <option value="DC">DC 缴费型</option>
            <option value="Reserve">储备基金</option>
            <option value="Hybrid">混合型</option>
          </select>

          <div className="glass-card rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">排序:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent text-slate-100 outline-none cursor-pointer"
            >
              <option value="aum" className="bg-slate-900">按规模 AUM</option>
              <option value="privateAlt" className="bg-slate-900">按私募与另类占比</option>
              <option value="overseas" className="bg-slate-900">按海外配置占比</option>
              <option value="publicEquity" className="bg-slate-900">按公开股票占比</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShow2015Trails((p) => !p)}
            className={`glass-card rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5 transition cursor-pointer ${
              show2015Trails ? 'text-cyan-200 border-cyan-400/40' : 'text-slate-400'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{show2015Trails ? '已开启 2015→当年迁移虚线' : '显示 2015→当年轨迹'}</span>
          </button>
        </div>

        <div className="w-full xl:w-[560px]">
          <TimelineDock currentYear={currentYear} onChangeYear={onChangeYear} floating={false} />
        </div>
      </div>

      {/* Two Primary Comparative Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                {currentYear} 大类资产配置结构横向对比 (100%堆叠)
              </h3>
              <p className="text-[11px] text-slate-400">
                对比公开股债与私募股权/信贷、基建房地产及对冲多策略的权重差异
              </p>
            </div>
          </div>
          <EChartBox
            option={stackedAssetOption}
            className="w-full"
            style={{
              height:
                items.length > 25
                  ? `${Math.max(460, items.length * 24 + 90)}px`
                  : isMobile
                    ? '360px'
                    : '430px',
            }}
          />
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                治理模式 × 全球化程度 × 另类渗透率四象限图
              </h3>
              <p className="text-[11px] text-slate-400">
                气泡大小代表管理规模(AUM)，虚线箭头指示自 2015 年以来的结构演进方向
              </p>
            </div>
          </div>
          <EChartBox option={quadrantOption} className="w-full h-[350px] sm:h-[430px]" />
        </div>
      </div>

      {/* Entity x Destination Region Heatmap Matrix */}
      <div className="glass-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              {currentYear} 地域投资配置矩阵 (本土配置 vs 五大境外目标区域 %)
            </h3>
            <p className="text-[11px] text-slate-400">
              点击任意行可直接跳转至 3D 地球并查看该国家/机构的跨境飞线网络
            </p>
          </div>
        </div>
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="sticky left-0 z-10 bg-[#0a1324] py-2.5 px-3 font-medium whitespace-nowrap">
                  机构 / 国家
                </th>
                <th className="py-2.5 px-2 font-medium">主体 / 制度</th>
                <th className="py-2.5 px-2 font-medium">治理模式</th>
                <th className="py-2.5 px-2 font-medium text-right">规模 AUM</th>
                {REGIONS.map((r) => (
                  <th key={r.key} className="py-2.5 px-2 font-medium text-right">
                    {r.shortCn}
                  </th>
                ))}
                <th className="py-2.5 px-2 font-medium text-right">私募/另类</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {items.map((e) => {
                const snap = getSnapshotForYear(e, currentYear);
                const gov = GOVERNANCE_META[e.governanceModel];
                return (
                  <tr
                    key={e.id}
                    onClick={() => onJumpToGlobeEntity(e.countryId, e.id)}
                    className="hover:bg-cyan-500/10 transition cursor-pointer"
                  >
                    <td className="sticky left-0 z-10 bg-[#0a1324] py-2 px-3 font-medium text-slate-100 whitespace-nowrap">
                      <span className="mr-1.5">{e.flag}</span>
                      {e.shortName}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          SPONSOR_META[e.sponsorType].bgClass
                        }`}
                      >
                        {SPONSOR_META[e.sponsorType].shortCn} · {e.planType}
                      </span>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${gov.bgClass}`}>
                        {gov.badgeCn}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums text-cyan-300 font-semibold">
                      {formatAumUsd(snap.aumUsdBillion)}
                    </td>
                    {REGIONS.map((r) => {
                      const val = snap.regionalAllocation[r.key];
                      const alpha =
                        r.key === 'domestic'
                          ? Math.min(0.45, val / 220)
                          : Math.min(0.55, val / 90);
                      return (
                        <td
                          key={r.key}
                          className="py-2 px-2 text-right tabular-nums"
                          style={{
                            backgroundColor:
                              r.key === 'domestic'
                                ? `rgba(251, 191, 36, ${alpha.toFixed(2)})`
                                : `rgba(34, 211, 238, ${alpha.toFixed(2)})`,
                          }}
                        >
                          {val.toFixed(1)}%
                        </td>
                      );
                    })}
                    <td className="py-2 px-2 text-right tabular-nums text-violet-300 font-semibold">
                      {getPrivateAndAltShare(snap).toFixed(1)}%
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

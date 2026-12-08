import React, { useMemo } from 'react';
import { ArrowUpRight, ArrowDownRight, Sparkles, Building2, Globe2 } from 'lucide-react';
import type * as echarts from 'echarts';
import { PensionEntity } from '../../types/pension';
import { ASSET_CLASSES, GOVERNANCE_META } from '../../data/assetClasses';
import { OUTBOUND_REGIONS, REGION_MAP } from '../../data/regions';
import {
  YEARS,
  computeGlobalCountryAggregate,
  formatAumUsd,
  getOverseasShare,
  getPrivateAndAltShare,
  getSnapshotForYear,
} from '../../utils/analytics';
import { EChartBox } from '../common/EChartBox';

interface EntityDetailPanelProps {
  entities: PensionEntity[];
  selectedCountryId: string;
  selectedEntity: PensionEntity | null;
  currentYear: number;
  embedded?: boolean;
  onSelectCountryAndEntity: (countryId: string, entityId: string) => void;
  onAfterSelect?: () => void;
}

export const EntityDetailPanel: React.FC<EntityDetailPanelProps> = ({
  entities,
  selectedCountryId,
  selectedEntity,
  currentYear,
  embedded = false,
  onSelectCountryAndEntity,
  onAfterSelect,
}) => {
  const isGlobal = selectedCountryId === 'GLOBAL' || !selectedEntity;

  const globalSummary = useMemo(
    () => computeGlobalCountryAggregate(entities, currentYear),
    [entities, currentYear],
  );

  const flagshipRankings = useMemo(() => {
    return entities
      .filter((e) => e.level === 'institution')
      .map((inst) => ({
        entity: inst,
        snap: getSnapshotForYear(inst, currentYear),
      }))
      .sort((a, b) => b.snap.aumUsdBillion - a.snap.aumUsdBillion)
      .slice(0, 7);
  }, [entities, currentYear]);

  const peerEntitiesInCountry = useMemo(() => {
    if (isGlobal || !selectedEntity) return [];
    return entities.filter((e) => e.countryId === selectedEntity.countryId);
  }, [entities, isGlobal, selectedEntity]);

  const assetDonutOption = useMemo<echarts.EChartsOption>(() => {
    const weights = isGlobal
      ? globalSummary.weightedAssetAllocation
      : getSnapshotForYear(selectedEntity!, currentYear).assetAllocation;

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(10, 18, 34, 0.94)',
        borderColor: 'rgba(56, 189, 248, 0.3)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
        formatter: '{b}: {c}%',
      },
      series: [
        {
          type: 'pie',
          radius: ['52%', '80%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 4, borderColor: '#060d1c', borderWidth: 2 },
          label: { show: false },
          data: ASSET_CLASSES.map((ac) => ({
            name: ac.shortCn,
            value: weights[ac.key],
            itemStyle: { color: ac.color },
          })),
        },
      ],
    };
  }, [isGlobal, globalSummary, selectedEntity, currentYear]);

  const miniTrendOption = useMemo<echarts.EChartsOption>(() => {
    if (isGlobal || !selectedEntity) return {};
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(10, 18, 34, 0.94)',
        borderColor: 'rgba(56, 189, 248, 0.3)',
        textStyle: { color: '#e2e8f0', fontSize: 11 },
      },
      grid: { left: 32, right: 8, top: 10, bottom: 20 },
      xAxis: {
        type: 'category',
        data: YEARS.map(String),
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#64748b', fontSize: 9, interval: 4 },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        splitLine: { lineStyle: { color: 'rgba(51, 65, 85, 0.35)' } },
        axisLabel: { color: '#64748b', fontSize: 9, formatter: '{value}%' },
      },
      series: ASSET_CLASSES.map((ac) => ({
        name: ac.shortCn,
        type: 'line',
        stack: 'total',
        areaStyle: { opacity: 0.72 },
        lineStyle: { width: 1 },
        symbol: 'none',
        itemStyle: { color: ac.color },
        data: YEARS.map((y) => getSnapshotForYear(selectedEntity, y).assetAllocation[ac.key]),
      })),
    };
  }, [isGlobal, selectedEntity]);

  const containerClass = embedded
    ? 'w-full flex-1 min-h-0 flex flex-col overflow-hidden'
    : 'glass-panel rounded-2xl w-80 xl:w-[370px] max-h-full flex flex-col overflow-hidden';

  if (isGlobal) {
    return (
      <aside className={containerClass}>
        <div className="p-4 border-b border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-cyan-300" />
              <h2 className="text-sm font-semibold text-slate-100">全球十大养老金加权总览</h2>
            </div>
            <span className="text-xs tabular-nums px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
              {currentYear}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            覆盖美、日、挪、加、澳、荷、韩、新、中、英十大养老金体系及 14 家旗舰主权/职业基金。
          </p>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-4">
          {/* KPI Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="glass-card rounded-xl p-2.5">
              <div className="text-[10px] text-slate-400">追踪十国总规模 (AUM)</div>
              <div className="text-base font-bold tabular-nums text-cyan-300 mt-0.5">
                {formatAumUsd(globalSummary.totalAumBillion)}
              </div>
              <div className="text-[10px] text-emerald-400 tabular-nums mt-0.5">
                较2015 +{globalSummary.aumGrowthPct.toFixed(1)}%
              </div>
            </div>
            <div className="glass-card rounded-xl p-2.5">
              <div className="text-[10px] text-slate-400">私募与实物另类占比</div>
              <div className="text-base font-bold tabular-nums text-violet-300 mt-0.5">
                {globalSummary.weightedPrivateAltShare.toFixed(1)}%
              </div>
              <div className="text-[10px] text-emerald-400 tabular-nums mt-0.5">
                较2015 {globalSummary.weightedPrivateAltDelta >= 0 ? '+' : ''}
                {globalSummary.weightedPrivateAltDelta.toFixed(1)}pp
              </div>
            </div>
          </div>

          {/* Asset Allocation Donut + Legend */}
          <div className="glass-card rounded-xl p-3">
            <div className="text-xs font-semibold text-slate-200 mb-2">
              {currentYear} 全球加权大类资产结构
            </div>
            <div className="flex items-center gap-3">
              <EChartBox option={assetDonutOption} className="w-28 h-28 shrink-0" />
              <div className="flex-1 space-y-1.5 min-w-0">
                {ASSET_CLASSES.map((ac) => {
                  const val = globalSummary.weightedAssetAllocation[ac.key];
                  const delta = globalSummary.weightedAssetDeltaVs2015[ac.key];
                  return (
                    <div key={ac.key} className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-slate-300 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: ac.color }}
                        />
                        {ac.shortCn}
                      </span>
                      <span className="tabular-nums font-medium text-slate-100 shrink-0">
                        {val.toFixed(1)}%
                        <span
                          className={`ml-1 text-[10px] ${
                            delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {delta >= 0 ? '+' : ''}
                          {delta.toFixed(1)}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Global Regional Distribution */}
          <div className="glass-card rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200">全球养老金地域配置分布</span>
              <span className="text-[10px] text-amber-300 tabular-nums">
                境外 {globalSummary.weightedOverseasShare.toFixed(1)}%
              </span>
            </div>
            <div className="space-y-2">
              {Object.keys(REGION_MAP).map((rk) => {
                const region = REGION_MAP[rk as keyof typeof REGION_MAP];
                const pct = globalSummary.weightedRegionalAllocation[region.key];
                return (
                  <div key={region.key}>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-300">{region.shortCn}</span>
                      <span className="tabular-nums text-slate-100 font-medium">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, pct)}%`, backgroundColor: region.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Flagship Institutions Quick Jump Leaderboard */}
          <div className="glass-card rounded-xl p-3">
            <div className="text-xs font-semibold text-slate-200 mb-2 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-cyan-300" />
              代表性旗舰机构规模榜 (点击飞向该机构)
            </div>
            <div className="space-y-1.5">
              {flagshipRankings.map(({ entity, snap }, i) => (
                <button
                  key={entity.id}
                  type="button"
                  onClick={() => {
                    onSelectCountryAndEntity(entity.countryId, entity.id);
                    onAfterSelect?.();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-500/40 transition text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] tabular-nums text-slate-500 w-3">{i + 1}</span>
                    <span>{entity.flag}</span>
                    <span className="text-[11px] font-medium text-slate-200 truncate">
                      {entity.shortName}
                    </span>
                  </div>
                  <div className="text-right shrink-0 tabular-nums text-[11px]">
                    <span className="text-cyan-300 font-semibold">
                      {formatAumUsd(snap.aumUsdBillion)}
                    </span>
                    <span className="text-slate-500 ml-1.5 text-[10px]">
                      另类 {getPrivateAndAltShare(snap).toFixed(0)}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // Focused Country or Flagship Institution View
  const snap = getSnapshotForYear(selectedEntity, currentYear);
  const base2015 = getSnapshotForYear(selectedEntity, 2015);
  const aumGrowth =
    base2015.aumUsdBillion > 0
      ? ((snap.aumUsdBillion - base2015.aumUsdBillion) / base2015.aumUsdBillion) * 100
      : 0;
  const overseas = getOverseasShare(snap);
  const overseasDelta = overseas - getOverseasShare(base2015);
  const privAlt = getPrivateAndAltShare(snap);
  const privAltDelta = privAlt - getPrivateAndAltShare(base2015);
  const govMeta = GOVERNANCE_META[selectedEntity.governanceModel];

  const focusedContainerClass = embedded
    ? 'w-full flex-1 min-h-0 flex flex-col overflow-hidden'
    : 'glass-panel rounded-2xl w-80 xl:w-[385px] max-h-full flex flex-col overflow-hidden';

  return (
    <aside className={focusedContainerClass}>
      {/* Header & Dual-Layer Switcher */}
      <div className="p-3.5 border-b border-slate-800/80 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xl leading-none">{selectedEntity.flag}</span>
              <h2 className="text-sm font-semibold text-slate-100 truncate">
                {selectedEntity.nameCn}
              </h2>
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${govMeta.bgClass}`}>
                {govMeta.labelCn}
              </span>
              <span className="text-[10px] text-slate-400 truncate">
                {selectedEntity.pillarType}
              </span>
            </div>
          </div>
          <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 shrink-0">
            {currentYear}
          </span>
        </div>

        {/* Country vs Flagships Quick Switcher */}
        <div className="flex items-center gap-1 flex-wrap">
          {peerEntitiesInCountry.map((peer) => {
            const active = peer.id === selectedEntity.id;
            return (
              <button
                key={peer.id}
                type="button"
                onClick={() => onSelectCountryAndEntity(peer.countryId, peer.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-medium transition cursor-pointer border ${
                  active
                    ? 'bg-cyan-500/25 border-cyan-400/55 text-cyan-100'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {peer.level === 'country' ? '国家整体' : peer.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3.5">
        {/* 3 Core KPI Cards */}
        <div className="grid grid-cols-3 gap-2">
          <div className="glass-card rounded-xl p-2">
            <div className="text-[10px] text-slate-400">管理规模</div>
            <div className="text-sm font-bold tabular-nums text-cyan-300 mt-0.5">
              {formatAumUsd(snap.aumUsdBillion)}
            </div>
            <div className="text-[10px] text-emerald-400 tabular-nums">
              {aumGrowth >= 0 ? '+' : ''}
              {aumGrowth.toFixed(0)}% vs15
            </div>
          </div>
          <div className="glass-card rounded-xl p-2">
            <div className="text-[10px] text-slate-400">海外跨境占比</div>
            <div className="text-sm font-bold tabular-nums text-amber-300 mt-0.5">
              {overseas.toFixed(1)}%
            </div>
            <div
              className={`text-[10px] tabular-nums flex items-center ${
                overseasDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {overseasDelta >= 0 ? (
                <ArrowUpRight className="w-3 h-3" />
              ) : (
                <ArrowDownRight className="w-3 h-3" />
              )}
              {overseasDelta >= 0 ? '+' : ''}
              {overseasDelta.toFixed(1)}pp
            </div>
          </div>
          <div className="glass-card rounded-xl p-2">
            <div className="text-[10px] text-slate-400">私募与另类</div>
            <div className="text-sm font-bold tabular-nums text-violet-300 mt-0.5">
              {privAlt.toFixed(1)}%
            </div>
            <div
              className={`text-[10px] tabular-nums flex items-center ${
                privAltDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {privAltDelta >= 0 ? (
                <ArrowUpRight className="w-3 h-3" />
              ) : (
                <ArrowDownRight className="w-3 h-3" />
              )}
              {privAltDelta >= 0 ? '+' : ''}
              {privAltDelta.toFixed(1)}pp
            </div>
          </div>
        </div>

        {/* Asset Class Breakdown */}
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-200">大类资产配置结构</span>
            {snap.returnPct !== undefined && (
              <span className="text-[10px] tabular-nums text-slate-400">
                当年参考回报:{' '}
                <span className={snap.returnPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {snap.returnPct >= 0 ? '+' : ''}
                  {snap.returnPct.toFixed(1)}%
                </span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <EChartBox option={assetDonutOption} className="w-24 h-24 shrink-0" />
            <div className="flex-1 space-y-1 min-w-0">
              {ASSET_CLASSES.map((ac) => {
                const val = snap.assetAllocation[ac.key];
                const delta = val - base2015.assetAllocation[ac.key];
                return (
                  <div key={ac.key} className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 text-slate-300 truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: ac.color }}
                      />
                      {ac.shortCn}
                    </span>
                    <span className="tabular-nums text-slate-100 shrink-0">
                      {val.toFixed(1)}%
                      <span
                        className={`ml-1 text-[10px] ${
                          delta >= 0.1
                            ? 'text-emerald-400'
                            : delta <= -0.1
                              ? 'text-rose-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {delta >= 0 ? '+' : ''}
                        {delta.toFixed(1)}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Regional Allocation Synced with 3D Flight Arcs */}
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-200">
              地域配置走向 (同步地球飞线)
            </span>
            <span className="text-[10px] text-amber-300 tabular-nums">
              本土 {snap.regionalAllocation.domestic.toFixed(1)}%
            </span>
          </div>
          <div className="space-y-1.5">
            {OUTBOUND_REGIONS.map((reg) => {
              const pct = snap.regionalAllocation[reg.key];
              const delta = pct - base2015.regionalAllocation[reg.key];
              const amount = (pct / 100) * snap.aumUsdBillion;
              return (
                <div key={reg.key}>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: reg.color }}
                      />
                      {reg.shortCn}
                    </span>
                    <span className="tabular-nums text-slate-100">
                      {pct.toFixed(1)}%
                      <span className="text-slate-500 text-[10px] mx-1">
                        ({formatAumUsd(amount)})
                      </span>
                      <span
                        className={`text-[10px] ${
                          delta >= 0.1
                            ? 'text-emerald-400'
                            : delta <= -0.1
                              ? 'text-rose-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {delta >= 0 ? '+' : ''}
                        {delta.toFixed(1)}pp
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%`, backgroundColor: reg.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 10-Year Mini Trajectory */}
        <div className="glass-card rounded-xl p-3">
          <div className="text-xs font-semibold text-slate-200 mb-1">2015–2025 资产迁移轨迹</div>
          <EChartBox option={miniTrendOption} className="w-full h-32" />
        </div>

        {/* Institutional Insights */}
        <div className="glass-card rounded-xl p-3">
          <div className="text-xs font-semibold text-cyan-200 mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            核心策略与配置演进洞察
          </div>
          <ul className="space-y-1.5">
            {selectedEntity.keyTrendsCn.map((line, i) => (
              <li key={i} className="text-[11px] leading-relaxed text-slate-300 flex gap-1.5">
                <span className="text-cyan-400 mt-0.5">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
};

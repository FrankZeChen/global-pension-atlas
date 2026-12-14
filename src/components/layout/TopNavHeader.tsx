import React, { useMemo } from 'react';
import { Globe2, Trophy, BarChart3, TrendingUp, Database, Compass, Layers } from 'lucide-react';
import { PensionEntity, PrimaryTab, ViewMode } from '../../types/pension';
import { computeGlobalCountryAggregate, formatAumUsd } from '../../utils/analytics';

interface TopNavHeaderProps {
  primaryTab: PrimaryTab;
  onChangePrimaryTab: (tab: PrimaryTab) => void;
  activeView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  entities: PensionEntity[];
  currentYear: number;
}

const PRIMARY_TABS: Array<{
  id: PrimaryTab;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'panorama',
    label: '全球配置全景',
    shortLabel: '全球全景',
    icon: <Globe2 className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />,
  },
  {
    id: 'methodologies',
    label: '资产配置方法与业绩检验',
    shortLabel: '配置方法',
    icon: <Compass className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />,
  },
  {
    id: 'strategies',
    label: '多资产多策略',
    shortLabel: '多资产策略',
    icon: <Layers className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />,
  },
];

const SUB_TABS: Array<{
  id: ViewMode;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'cockpit',
    label: '3D 全球配置驾驶舱',
    shortLabel: '3D地球',
    icon: <Globe2 className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'top50',
    label: 'Top 50 与资产类型',
    shortLabel: 'Top50',
    icon: <Trophy className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'comparison',
    label: '多维横向对比',
    shortLabel: '对比',
    icon: <BarChart3 className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'trends',
    label: '十年迁移趋势',
    shortLabel: '趋势',
    icon: <TrendingUp className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'workbench',
    label: '数据工作台',
    shortLabel: '数据台',
    icon: <Database className="w-3.5 h-3.5 shrink-0" />,
  },
];

export const TopNavHeader: React.FC<TopNavHeaderProps> = ({
  primaryTab,
  onChangePrimaryTab,
  activeView,
  onChangeView,
  entities,
  currentYear,
}) => {
  const globalStats = useMemo(
    () => computeGlobalCountryAggregate(entities, currentYear),
    [entities, currentYear],
  );

  return (
    <header className="shrink-0 border-b border-slate-800/80 bg-[#050b18]/95 backdrop-blur-xl z-30">
      {/* Row 1: Brand Title + Primary 2-Tab Navigation + Global KPIs */}
      <div className="px-3 py-2 md:py-0 md:h-13 lg:px-6 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
            <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-gradient-to-br from-cyan-400/30 to-blue-600/30 border border-cyan-400/40 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.25)]">
              <Globe2 className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xs sm:text-sm lg:text-base font-semibold tracking-tight text-slate-100 truncate">
                  全球养老金投资配置走向全景图谱
                </h1>
                <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                  2015–2025
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-400 truncate">
                Global Pension Allocation Atlas · 国家宏观与代表性旗舰机构双层追踪
              </p>
            </div>
          </div>

          {/* Mobile Compact Year + Total AUM Pill */}
          <div className="md:hidden shrink-0 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-900/90 border border-slate-800 text-[10px] tabular-nums">
            <span className="text-slate-400">{currentYear}</span>
            <span className="font-semibold text-cyan-300">
              {formatAumUsd(globalStats.totalAumBillion)}
            </span>
          </div>
        </div>

        {/* Center: Primary 3-Tab Navigation */}
        <nav
          aria-label="主标签导航"
          className="grid grid-cols-3 md:flex items-center gap-1 bg-slate-900/90 border border-slate-700/80 rounded-xl p-1"
        >
          {PRIMARY_TABS.map((tab) => {
            const active = primaryTab === tab.id;
            const activeClass =
              tab.id === 'methodologies'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                : tab.id === 'strategies'
                  ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40 shadow-[0_0_12px_rgba(139,92,246,0.22)]'
                  : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.2)]';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangePrimaryTab(tab.id)}
                className={`flex items-center justify-center gap-1 md:gap-1.5 px-1.5 sm:px-2.5 md:px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] md:text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? activeClass
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                {tab.icon}
                <span className="md:hidden">{tab.shortLabel}</span>
                <span className="hidden md:inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Global Year KPI Strip (Desktop XL) */}
        <div className="hidden xl:flex items-center gap-4 text-xs">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400">{currentYear} 覆盖22国总资产</span>
            <span className="tabular-nums font-semibold text-cyan-300">
              {formatAumUsd(globalStats.totalAumBillion)}
            </span>
          </div>
          <div className="h-6 w-px bg-slate-800" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400">全球私募与另类占比</span>
            <span className="tabular-nums font-semibold text-violet-300">
              {globalStats.weightedPrivateAltShare.toFixed(1)}%
              <span className="text-[10px] text-emerald-400 ml-1">
                ({globalStats.weightedPrivateAltDelta >= 0 ? '+' : ''}
                {globalStats.weightedPrivateAltDelta.toFixed(1)}pp)
              </span>
            </span>
          </div>
          <div className="h-6 w-px bg-slate-800" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400">加权海外配置占比</span>
            <span className="tabular-nums font-semibold text-amber-300">
              {globalStats.weightedOverseasShare.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Secondary Sub-Tabs (Visible under Primary Tab 1: 全球配置全景) */}
      {primaryTab === 'panorama' && (
        <div className="border-t border-slate-800/70 bg-[#040914]/90 px-3 py-1.5 lg:px-6 flex items-center justify-between gap-2">
          <nav
            aria-label="全球配置全景子视图"
            className="w-full md:w-auto grid grid-cols-5 md:flex items-center gap-1"
          >
            {SUB_TABS.map((tab) => {
              const active = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeView(tab.id)}
                  className={`flex items-center justify-center gap-1 md:gap-1.5 px-1 md:px-2.5 py-1 rounded-lg text-[10px] md:text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-800/95 text-cyan-200 border border-cyan-500/35'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                  }`}
                >
                  {tab.icon}
                  <span className="md:hidden">{tab.shortLabel}</span>
                  <span className="hidden md:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <span className="hidden lg:inline text-[11px] text-slate-500 whitespace-nowrap">
            含 GPAS 2026 P22 市场走势 & PI 300 Top 50 机构全景
          </span>
        </div>
      )}
    </header>
  );
};

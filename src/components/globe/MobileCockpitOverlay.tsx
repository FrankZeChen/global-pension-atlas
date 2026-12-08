import React, { useMemo, useState } from 'react';
import { ChevronUp, ChevronDown, Globe, RotateCcw } from 'lucide-react';
import { ArcVisualizationMode, PensionEntity } from '../../types/pension';
import {
  computeGlobalCountryAggregate,
  formatAumUsd,
  getOverseasShare,
  getPrivateAndAltShare,
  getSnapshotForYear,
} from '../../utils/analytics';
import { EntityDetailPanel } from './EntityDetailPanel';

interface MobileCockpitOverlayProps {
  entities: PensionEntity[];
  selectedCountryId: string;
  selectedEntity: PensionEntity | null;
  currentYear: number;
  arcMode: ArcVisualizationMode;
  onChangeArcMode: (mode: ArcVisualizationMode) => void;
  onResetCamera: () => void;
  onSelectGlobal: () => void;
  onSelectCountry: (countryId: string) => void;
  onSelectCountryAndEntity: (countryId: string, entityId: string) => void;
}

export const MobileCockpitOverlay: React.FC<MobileCockpitOverlayProps> = ({
  entities,
  selectedCountryId,
  selectedEntity,
  currentYear,
  arcMode,
  onChangeArcMode,
  onResetCamera,
  onSelectGlobal,
  onSelectCountry,
  onSelectCountryAndEntity,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);

  const countries = useMemo(() => {
    return entities
      .filter((e) => e.level === 'country')
      .sort(
        (a, b) =>
          getSnapshotForYear(b, currentYear).aumUsdBillion -
          getSnapshotForYear(a, currentYear).aumUsdBillion,
      );
  }, [entities, currentYear]);

  const peerEntities = useMemo(() => {
    if (selectedCountryId === 'GLOBAL') return [];
    return entities.filter((e) => e.countryId === selectedCountryId);
  }, [entities, selectedCountryId]);

  const globalSummary = useMemo(
    () => computeGlobalCountryAggregate(entities, currentYear),
    [entities, currentYear],
  );

  const isGlobal = selectedCountryId === 'GLOBAL' || !selectedEntity;
  const activeSnap = !isGlobal ? getSnapshotForYear(selectedEntity, currentYear) : null;

  return (
    <>
      {/* Top Mobile Selector Strip + Compact Controls (< 768px) */}
      <div className="pointer-events-none absolute top-2.5 left-0 right-0 z-20 flex md:hidden flex-col gap-1.5 px-2.5">
        {/* Row 1: Global + 10 Countries Horizontal Pill Strip */}
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={onSelectGlobal}
            className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border backdrop-blur-md transition cursor-pointer ${
              isGlobal
                ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100 shadow-sm'
                : 'bg-slate-900/80 border-slate-700/70 text-slate-300'
            }`}
          >
            <Globe className="w-3 h-3 text-cyan-300" />
            <span>全球总览</span>
          </button>

          {countries.map((c) => {
            const active = selectedCountryId === c.countryId;
            return (
              <button
                key={c.countryId}
                type="button"
                onClick={() => onSelectCountry(c.countryId)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border backdrop-blur-md transition cursor-pointer ${
                  active
                    ? 'bg-amber-500/25 border-amber-400/65 text-amber-100 shadow-sm'
                    : 'bg-slate-900/80 border-slate-700/70 text-slate-300'
                }`}
              >
                <span>{c.flag}</span>
                <span>{c.shortName.replace('整体', '')}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Dual-Layer Flagship Sub-Pills + Arc Mode Toggle + Reset */}
        <div className="pointer-events-auto flex items-center justify-between gap-1.5">
          <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {!isGlobal ? (
              peerEntities.map((peer) => {
                const active = selectedEntity?.id === peer.id;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => onSelectCountryAndEntity(peer.countryId, peer.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-medium border backdrop-blur-md transition cursor-pointer ${
                      active
                        ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-100'
                        : 'bg-slate-900/80 border-slate-700/70 text-slate-300'
                    }`}
                  >
                    {peer.level === 'country' ? '国家整体' : peer.shortName}
                  </button>
                );
              })
            ) : (
              <span className="text-[10px] text-slate-300/90 bg-slate-900/75 border border-slate-800 px-2.5 py-1 rounded-full backdrop-blur-md truncate">
                单指拖拽旋转 · 双指缩放
              </span>
            )}
          </div>

          <div className="shrink-0 flex items-center gap-1">
            <div className="glass-panel rounded-full p-0.5 flex items-center text-[10px]">
              <button
                type="button"
                onClick={() => onChangeArcMode('weight')}
                className={`px-2 py-1 rounded-full transition cursor-pointer ${
                  arcMode === 'weight'
                    ? 'bg-cyan-500/25 text-cyan-200 font-medium'
                    : 'text-slate-400'
                }`}
              >
                权重
              </button>
              <button
                type="button"
                onClick={() => onChangeArcMode('delta')}
                className={`px-2 py-1 rounded-full transition cursor-pointer ${
                  arcMode === 'delta'
                    ? 'bg-emerald-500/25 text-emerald-200 font-medium'
                    : 'text-slate-400'
                }`}
              >
                增减
              </button>
            </div>
            <button
              type="button"
              onClick={onResetCamera}
              aria-label="复位地球视角"
              className="glass-panel p-1.5 rounded-full text-slate-300 hover:text-cyan-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Summary Peek Card above Timeline (< 1024px) */}
      <div className="pointer-events-none absolute bottom-[84px] sm:bottom-[88px] left-3 right-3 md:left-auto md:right-4 md:w-80 z-20 flex lg:hidden">
        <div className="pointer-events-auto glass-panel w-full rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-xl">
          <div className="min-w-0">
            {isGlobal ? (
              <>
                <div className="text-xs font-semibold text-slate-100 truncate">
                  🌐 全球十大养老金总览 ({currentYear})
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums truncate mt-0.5">
                  规模{' '}
                  <b className="text-cyan-300">{formatAumUsd(globalSummary.totalAumBillion)}</b> ·
                  另类{' '}
                  <b className="text-violet-300">
                    {globalSummary.weightedPrivateAltShare.toFixed(1)}%
                  </b>{' '}
                  · 海外{' '}
                  <b className="text-amber-300">
                    {globalSummary.weightedOverseasShare.toFixed(1)}%
                  </b>
                </div>
              </>
            ) : (
              <>
                <div className="text-xs font-semibold text-slate-100 truncate">
                  {selectedEntity.flag} {selectedEntity.shortName} ({currentYear})
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums truncate mt-0.5">
                  规模 <b className="text-cyan-300">{formatAumUsd(activeSnap!.aumUsdBillion)}</b> ·
                  海外{' '}
                  <b className="text-amber-300">{getOverseasShare(activeSnap!).toFixed(1)}%</b> ·
                  另类{' '}
                  <b className="text-violet-300">
                    {getPrivateAndAltShare(activeSnap!).toFixed(1)}%
                  </b>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 text-[11px] font-medium cursor-pointer"
          >
            <span>配置详情</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Bottom Sheet Drawer (< 1024px) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="glass-panel rounded-t-2xl max-h-[78dvh] w-full flex flex-col overflow-hidden pb-safe shadow-2xl border-t border-cyan-400/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 border-b border-slate-800/80 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-1 rounded-full bg-slate-600" />
                <span className="text-xs font-semibold text-slate-200">资产与地域配置深度透视</span>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 hover:text-white text-xs cursor-pointer"
              >
                <span>收起</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <EntityDetailPanel
              entities={entities}
              selectedCountryId={selectedCountryId}
              selectedEntity={selectedEntity}
              currentYear={currentYear}
              embedded={true}
              onSelectCountryAndEntity={onSelectCountryAndEntity}
              onAfterSelect={() => setSheetOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
};

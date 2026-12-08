import React, { useMemo, useState } from 'react';
import { Globe, Building2, ChevronRight, Filter } from 'lucide-react';
import { GovernanceModel, PensionEntity } from '../../types/pension';
import { GOVERNANCE_META } from '../../data/assetClasses';
import { formatAumUsd, getOverseasShare, getSnapshotForYear } from '../../utils/analytics';

interface CountrySelectorRailProps {
  entities: PensionEntity[];
  selectedCountryId: string;
  selectedEntityId: string;
  currentYear: number;
  onSelectGlobal: () => void;
  onSelectCountry: (countryId: string) => void;
  onSelectEntity: (entityId: string) => void;
}

type GovFilter = 'ALL' | GovernanceModel;

export const CountrySelectorRail: React.FC<CountrySelectorRailProps> = ({
  entities,
  selectedCountryId,
  selectedEntityId,
  currentYear,
  onSelectGlobal,
  onSelectCountry,
  onSelectEntity,
}) => {
  const [govFilter, setGovFilter] = useState<GovFilter>('ALL');

  const countries = useMemo(() => {
    return entities
      .filter((e) => e.level === 'country')
      .sort(
        (a, b) =>
          getSnapshotForYear(b, currentYear).aumUsdBillion -
          getSnapshotForYear(a, currentYear).aumUsdBillion,
      );
  }, [entities, currentYear]);

  const filteredCountries = useMemo(() => {
    if (govFilter === 'ALL') return countries;
    return countries.filter((c) => {
      if (c.governanceModel === govFilter) return true;
      return entities.some(
        (inst) =>
          inst.level === 'institution' &&
          inst.countryId === c.countryId &&
          inst.governanceModel === govFilter,
      );
    });
  }, [countries, entities, govFilter]);

  return (
    <aside className="glass-panel rounded-2xl w-72 xl:w-80 max-h-full flex flex-col overflow-hidden">
      {/* Global Overview Button */}
      <div className="p-3 border-b border-slate-800/80">
        <button
          type="button"
          onClick={onSelectGlobal}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
            selectedCountryId === 'GLOBAL'
              ? 'bg-gradient-to-r from-cyan-500/25 to-blue-500/20 border border-cyan-400/45 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.18)]'
              : 'bg-slate-900/60 border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-cyan-300 shrink-0" />
            <div>
              <div className="text-xs font-semibold">全球十大养老金总览</div>
              <div className="text-[10px] text-slate-400">宏观加权配置 & 跨境主干网络</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Governance Filter Chips */}
        <div className="mt-2.5 flex items-center gap-1 flex-wrap">
          <Filter className="w-3 h-3 text-slate-500 mr-0.5" />
          {(
            [
              { id: 'ALL', label: '全部' },
              { id: 'TPA', label: 'TPA总组合' },
              { id: 'ReferencePortfolio', label: '参考组合' },
              { id: 'SAA', label: 'SAA' },
              { id: 'LDI', label: 'LDI' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setGovFilter(f.id)}
              className={`px-2 py-0.5 rounded-md text-[10px] transition cursor-pointer border ${
                govFilter === f.id
                  ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                  : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Country + Flagship Institution Dual-Layer List */}
      <div className="flex-1 overflow-y-auto custom-scroll p-2.5 space-y-1.5">
        {filteredCountries.map((country) => {
          const snap = getSnapshotForYear(country, currentYear);
          const overseas = getOverseasShare(snap);
          const isCountrySelected = selectedCountryId === country.countryId;
          const institutions = entities.filter(
            (e) => e.level === 'institution' && e.countryId === country.countryId,
          );

          return (
            <div
              key={country.countryId}
              className={`rounded-xl border transition ${
                isCountrySelected
                  ? 'bg-slate-900/90 border-cyan-400/45 shadow-lg'
                  : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectCountry(country.countryId)}
                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg leading-none">{country.flag}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {country.shortName.replace('整体', '')}
                      <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                        ({institutions.length}家机构)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 tabular-nums">
                      <span>海外 {overseas.toFixed(0)}%</span>
                      <span>·</span>
                      <span>{GOVERNANCE_META[country.governanceModel].badgeCn}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-semibold tabular-nums text-cyan-300">
                    {formatAumUsd(snap.aumUsdBillion)}
                  </div>
                  <div className="text-[10px] text-slate-500 tabular-nums">{currentYear}</div>
                </div>
              </button>

              {/* Expanded Dual-Layer Sub-Pills when Country Selected */}
              {isCountrySelected && (
                <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-800/70 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectEntity(country.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer border ${
                      selectedEntityId === country.id
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    国家整体汇总
                  </button>
                  {institutions.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => onSelectEntity(inst.id)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer border flex items-center gap-1 ${
                        selectedEntityId === inst.id
                          ? 'bg-cyan-500/25 border-cyan-400/55 text-cyan-100'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Building2 className="w-3 h-3 opacity-75" />
                      <span>{inst.shortName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};

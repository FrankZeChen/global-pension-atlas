import React, { useMemo, useState } from 'react';
import { Globe, Trophy, Search, Building2, ChevronRight } from 'lucide-react';
import {
  GlobeLensMode,
  PensionEntity,
  PlanType,
  SponsorType,
} from '../../types/pension';
import { GOVERNANCE_META } from '../../data/assetClasses';
import { PLAN_TYPE_META, SPONSOR_META } from '../../data/pensionTaxonomy';
import { formatAumUsd, getOverseasShare, getSnapshotForYear } from '../../utils/analytics';

interface CountrySelectorRailProps {
  entities: PensionEntity[];
  selectedCountryId: string;
  selectedEntityId: string;
  currentYear: number;
  globeLens: GlobeLensMode;
  sponsorFilter: 'ALL' | SponsorType;
  planFilter: 'ALL' | PlanType;
  onChangeGlobeLens: (lens: GlobeLensMode) => void;
  onChangeSponsorFilter: (s: 'ALL' | SponsorType) => void;
  onChangePlanFilter: (p: 'ALL' | PlanType) => void;
  onSelectGlobal: () => void;
  onSelectCountry: (countryId: string) => void;
  onSelectEntity: (entityId: string) => void;
  onSelectCountryAndEntity: (countryId: string, entityId: string) => void;
}

export const CountrySelectorRail: React.FC<CountrySelectorRailProps> = ({
  entities,
  selectedCountryId,
  selectedEntityId,
  currentYear,
  globeLens,
  sponsorFilter,
  planFilter,
  onChangeGlobeLens,
  onChangeSponsorFilter,
  onChangePlanFilter,
  onSelectGlobal,
  onSelectCountry,
  onSelectEntity,
  onSelectCountryAndEntity,
}) => {
  const [query, setQuery] = useState('');

  const countries = useMemo(() => {
    return entities
      .filter((e) => e.level === 'country')
      .sort(
        (a, b) =>
          getSnapshotForYear(b, currentYear).aumUsdBillion -
          getSnapshotForYear(a, currentYear).aumUsdBillion,
      );
  }, [entities, currentYear]);

  const top50Funds = useMemo(() => {
    return entities
      .filter((e) => e.level === 'institution')
      .sort((a, b) => (a.top50Rank ?? 999) - (b.top50Rank ?? 999));
  }, [entities]);

  const qLower = query.trim().toLowerCase();

  const filteredCountries = useMemo(() => {
    return countries.filter((c) => {
      const peers = top50Funds.filter((f) => f.countryId === c.countryId);
      const typeOk =
        (sponsorFilter === 'ALL' && planFilter === 'ALL') ||
        (sponsorFilter === 'ALL' || c.sponsorType === sponsorFilter) &&
          (planFilter === 'ALL' || c.planType === planFilter) ||
        peers.some(
          (f) =>
            (sponsorFilter === 'ALL' || f.sponsorType === sponsorFilter) &&
            (planFilter === 'ALL' || f.planType === planFilter),
        );
      if (!typeOk) return false;
      if (!qLower) return true;
      return (
        c.nameCn.toLowerCase().includes(qLower) ||
        c.nameEn.toLowerCase().includes(qLower) ||
        c.countryId.toLowerCase().includes(qLower) ||
        peers.some(
          (f) =>
            f.nameCn.toLowerCase().includes(qLower) ||
            f.shortName.toLowerCase().includes(qLower) ||
            f.nameEn.toLowerCase().includes(qLower),
        )
      );
    });
  }, [countries, top50Funds, sponsorFilter, planFilter, qLower]);

  const filteredTop50 = useMemo(() => {
    return top50Funds.filter((f) => {
      if (sponsorFilter !== 'ALL' && f.sponsorType !== sponsorFilter) return false;
      if (planFilter !== 'ALL' && f.planType !== planFilter) return false;
      if (!qLower) return true;
      return (
        f.nameCn.toLowerCase().includes(qLower) ||
        f.shortName.toLowerCase().includes(qLower) ||
        f.nameEn.toLowerCase().includes(qLower) ||
        f.countryNameCn.toLowerCase().includes(qLower) ||
        String(f.top50Rank ?? '') === qLower
      );
    });
  }, [top50Funds, sponsorFilter, planFilter, qLower]);

  return (
    <aside className="glass-panel rounded-2xl w-72 xl:w-80 max-h-full flex flex-col overflow-hidden">
      {/* Global Overview + Dual Lens Switcher */}
      <div className="p-3 border-b border-slate-800/80 space-y-2.5">
        <button
          type="button"
          onClick={onSelectGlobal}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer ${
            selectedCountryId === 'GLOBAL'
              ? 'bg-gradient-to-r from-cyan-500/25 to-blue-500/20 border border-cyan-400/45 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.18)]'
              : 'bg-slate-900/60 border border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">全球宏观与 Top 50 总览</div>
              <div className="text-[10px] text-slate-400 truncate">
                TAI 2026 P22市场 & PI-300 Top50
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Lens Toggle: 22 Markets vs Top 50 Funds */}
        <div className="grid grid-cols-2 gap-1 bg-slate-900/80 border border-slate-800 rounded-xl p-1 text-[11px]">
          <button
            type="button"
            onClick={() => onChangeGlobeLens('countries')}
            className={`flex items-center justify-center gap-1 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              globeLens === 'countries'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>22大市场</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeGlobeLens('top50')}
            className={`flex items-center justify-center gap-1 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              globeLens === 'top50'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>全球 Top 50</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索国家、Top 50 基金或排名..."
            className="w-full bg-slate-950/70 border border-slate-800 focus:border-cyan-500/50 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-500 outline-none"
          />
        </div>

        {/* Sponsor Type Filter Pills */}
        <div className="space-y-1">
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'ALL', label: '全部主体' },
                { id: 'Sovereign', label: '主权' },
                { id: 'Public', label: '公共' },
                { id: 'Corporate', label: '企业' },
                { id: 'Independent', label: '独立' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSponsorFilter(s.id)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] transition cursor-pointer border ${
                  sponsorFilter === s.id
                    ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Plan Type Filter Pills */}
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'ALL', label: '全部制度' },
                { id: 'DB', label: 'DB给付' },
                { id: 'DC', label: 'DC缴费' },
                { id: 'Reserve', label: '储备' },
                { id: 'Hybrid', label: '混合' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onChangePlanFilter(p.id)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] transition cursor-pointer border ${
                  planFilter === p.id
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable List */}
      <div className="flex-1 overflow-y-auto custom-scroll p-2.5 space-y-1.5">
        {globeLens === 'countries'
          ? filteredCountries.map((country) => {
              const snap = getSnapshotForYear(country, currentYear);
              const overseas = getOverseasShare(snap);
              const isCountrySelected = selectedCountryId === country.countryId;
              const institutions = top50Funds.filter(
                (e) =>
                  e.countryId === country.countryId &&
                  (sponsorFilter === 'ALL' || e.sponsorType === sponsorFilter) &&
                  (planFilter === 'ALL' || e.planType === planFilter),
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
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 truncate">
                          <span>{country.shortName}</span>
                          {country.marketGroup === 'P7' && (
                            <span className="px-1 py-0 rounded text-[9px] bg-amber-500/20 text-amber-300 border border-amber-400/35">
                              P7
                            </span>
                          )}
                          {institutions.length > 0 && (
                            <span className="text-[10px] font-normal text-slate-400">
                              · Top50({institutions.length})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 tabular-nums">
                          <span>海外 {overseas.toFixed(0)}%</span>
                          {country.dcSharePct !== undefined && (
                            <>
                              <span>·</span>
                              <span>DC {country.dcSharePct}%</span>
                            </>
                          )}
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

                  {isCountrySelected && (
                    <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-800/70 max-h-36 overflow-y-auto custom-scroll flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectEntity(country.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-medium transition cursor-pointer border ${
                          selectedEntityId === country.id
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        国家整体
                      </button>
                      {institutions.map((inst) => (
                        <button
                          key={inst.id}
                          type="button"
                          onClick={() => onSelectEntity(inst.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-medium transition cursor-pointer border flex items-center gap-1 ${
                            selectedEntityId === inst.id
                              ? 'bg-cyan-500/25 border-cyan-400/55 text-cyan-100'
                              : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Building2 className="w-2.5 h-2.5 opacity-75" />
                          <span>
                            #{inst.top50Rank} {inst.shortName}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          : filteredTop50.map((fund) => {
              const snap = getSnapshotForYear(fund, currentYear);
              const isSelected = selectedEntityId === fund.id && selectedCountryId !== 'GLOBAL';
              return (
                <button
                  key={fund.id}
                  type="button"
                  onClick={() => onSelectCountryAndEntity(fund.countryId, fund.id)}
                  className={`w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900/95 border-amber-400/60 shadow-lg'
                      : 'bg-slate-900/40 border-slate-800/80 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                      #{fund.top50Rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {fund.flag} {fund.shortName}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5 text-[9px]">
                        <span
                          className={`px-1.5 py-0 rounded border ${
                            SPONSOR_META[fund.sponsorType].bgClass
                          }`}
                        >
                          {SPONSOR_META[fund.sponsorType].shortCn}
                        </span>
                        <span
                          className={`px-1.5 py-0 rounded border ${
                            PLAN_TYPE_META[fund.planType].bgClass
                          }`}
                        >
                          {fund.planType}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-semibold text-cyan-300">
                      {formatAumUsd(snap.aumUsdBillion)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      海外 {getOverseasShare(snap).toFixed(0)}%
                    </div>
                  </div>
                </button>
              );
            })}
      </div>
    </aside>
  );
};

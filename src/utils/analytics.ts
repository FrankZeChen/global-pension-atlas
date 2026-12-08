import { ASSET_CLASSES } from '../data/assetClasses';
import { OUTBOUND_REGIONS, REGIONS } from '../data/regions';
import {
  AssetClassKey,
  PensionEntity,
  RegionKey,
  YearlyAllocation,
} from '../types/pension';

export const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025] as const;

export function getSnapshotForYear(entity: PensionEntity, year: number): YearlyAllocation {
  const exact = entity.history.find((h) => h.year === year);
  if (exact) return exact;
  const sorted = [...entity.history].sort((a, b) => a.year - b.year);
  return sorted[sorted.length - 1];
}

export function getPrivateAndAltShare(snapshot: YearlyAllocation): number {
  const { privateEquity, realAssets, alternatives } = snapshot.assetAllocation;
  return Math.round((privateEquity + realAssets + alternatives) * 10) / 10;
}

export function getOverseasShare(snapshot: YearlyAllocation): number {
  return Math.round((100 - snapshot.regionalAllocation.domestic) * 10) / 10;
}

export function formatAumUsd(aumBillion: number): string {
  if (aumBillion >= 1000) {
    return `$${(aumBillion / 1000).toFixed(2)}T`;
  }
  return `$${aumBillion.toFixed(0)}B`;
}

export function formatAumCn(aumBillion: number): string {
  if (aumBillion >= 10000) {
    return `$${(aumBillion / 1000).toFixed(2)}万亿`;
  }
  if (aumBillion >= 1000) {
    return `$${(aumBillion / 1000).toFixed(2)}万亿`;
  }
  return `$${aumBillion.toFixed(0)}亿`.replace('亿', 'B');
}

export interface GlobalMacroSummary {
  totalAumBillion: number;
  totalAum2015Billion: number;
  aumGrowthPct: number;
  weightedAssetAllocation: Record<AssetClassKey, number>;
  weightedAssetDeltaVs2015: Record<AssetClassKey, number>;
  weightedRegionalAllocation: Record<RegionKey, number>;
  weightedOverseasShare: number;
  weightedPrivateAltShare: number;
  weightedPrivateAltDelta: number;
  topCrossBorderCorridors: Array<{
    fromEntity: PensionEntity;
    regionKey: Exclude<RegionKey, 'domestic'>;
    weightPct: number;
    amountUsdBillion: number;
    deltaVs2015: number;
  }>;
}

export function computeGlobalCountryAggregate(
  entities: PensionEntity[],
  year: number,
  subsetOverride?: PensionEntity[],
): GlobalMacroSummary {
  const countries = subsetOverride ?? entities.filter((e) => e.level === 'country');
  let totalAum = 0;
  let totalAum2015 = 0;

  const assetSums = {} as Record<AssetClassKey, number>;
  const assetSums2015 = {} as Record<AssetClassKey, number>;
  for (const a of ASSET_CLASSES) {
    assetSums[a.key] = 0;
    assetSums2015[a.key] = 0;
  }

  const regionSums = {} as Record<RegionKey, number>;
  for (const r of REGIONS) {
    regionSums[r.key] = 0;
  }

  const corridors: GlobalMacroSummary['topCrossBorderCorridors'] = [];

  for (const c of countries) {
    const snap = getSnapshotForYear(c, year);
    const base2015 = getSnapshotForYear(c, 2015);
    totalAum += snap.aumUsdBillion;
    totalAum2015 += base2015.aumUsdBillion;

    for (const a of ASSET_CLASSES) {
      assetSums[a.key] += (snap.assetAllocation[a.key] / 100) * snap.aumUsdBillion;
      assetSums2015[a.key] += (base2015.assetAllocation[a.key] / 100) * base2015.aumUsdBillion;
    }

    for (const r of REGIONS) {
      regionSums[r.key] += (snap.regionalAllocation[r.key] / 100) * snap.aumUsdBillion;
    }

    for (const r of OUTBOUND_REGIONS) {
      const regKey = r.key as Exclude<RegionKey, 'domestic'>;
      const weight = snap.regionalAllocation[regKey];
      const delta = weight - base2015.regionalAllocation[regKey];
      const amount = (weight / 100) * snap.aumUsdBillion;
      if (weight >= 2.0) {
        corridors.push({
          fromEntity: c,
          regionKey: regKey,
          weightPct: weight,
          amountUsdBillion: Math.round(amount * 10) / 10,
          deltaVs2015: Math.round(delta * 10) / 10,
        });
      }
    }
  }

  const weightedAssetAllocation = {} as Record<AssetClassKey, number>;
  const weightedAssetDeltaVs2015 = {} as Record<AssetClassKey, number>;
  for (const a of ASSET_CLASSES) {
    const pctNow = totalAum > 0 ? (assetSums[a.key] / totalAum) * 100 : 0;
    const pct2015 = totalAum2015 > 0 ? (assetSums2015[a.key] / totalAum2015) * 100 : 0;
    weightedAssetAllocation[a.key] = Math.round(pctNow * 10) / 10;
    weightedAssetDeltaVs2015[a.key] = Math.round((pctNow - pct2015) * 10) / 10;
  }

  const weightedRegionalAllocation = {} as Record<RegionKey, number>;
  for (const r of REGIONS) {
    const pctNow = totalAum > 0 ? (regionSums[r.key] / totalAum) * 100 : 0;
    weightedRegionalAllocation[r.key] = Math.round(pctNow * 10) / 10;
  }

  const weightedPrivateAltShare =
    Math.round(
      (weightedAssetAllocation.privateEquity +
        weightedAssetAllocation.realAssets +
        weightedAssetAllocation.alternatives) *
        10,
    ) / 10;

  const weightedPrivateAlt2015 =
    Math.round(
      ((totalAum2015 > 0
        ? ((assetSums2015.privateEquity + assetSums2015.realAssets + assetSums2015.alternatives) /
            totalAum2015) *
          100
        : 0) *
        10),
    ) / 10;

  corridors.sort((a, b) => b.amountUsdBillion - a.amountUsdBillion);

  return {
    totalAumBillion: Math.round(totalAum),
    totalAum2015Billion: Math.round(totalAum2015),
    aumGrowthPct:
      totalAum2015 > 0 ? Math.round(((totalAum - totalAum2015) / totalAum2015) * 1000) / 10 : 0,
    weightedAssetAllocation,
    weightedAssetDeltaVs2015,
    weightedRegionalAllocation,
    weightedOverseasShare: Math.round((100 - weightedRegionalAllocation.domestic) * 10) / 10,
    weightedPrivateAltShare,
    weightedPrivateAltDelta: Math.round((weightedPrivateAltShare - weightedPrivateAlt2015) * 10) / 10,
    topCrossBorderCorridors: corridors.slice(0, 18),
  };
}

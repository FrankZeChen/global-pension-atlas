export type AssetClassKey =
  | 'publicEquity'
  | 'fixedIncome'
  | 'privateEquity'
  | 'realAssets'
  | 'alternatives'
  | 'cash';

export type RegionKey =
  | 'domestic'
  | 'northAmerica'
  | 'europe'
  | 'japan'
  | 'asiaPacExJp'
  | 'emergingMarkets';

export type GovernanceModel = 'TPA' | 'ReferencePortfolio' | 'SAA' | 'LDI';

export type ViewMode = 'cockpit' | 'comparison' | 'trends' | 'workbench';

export type ArcVisualizationMode = 'weight' | 'delta';

export interface YearlyAllocation {
  year: number;
  aumUsdBillion: number;
  returnPct?: number;
  assetAllocation: Record<AssetClassKey, number>;
  regionalAllocation: Record<RegionKey, number>;
}

export interface PensionEntity {
  id: string;
  countryId: string;
  isoNumeric: string;
  level: 'country' | 'institution';
  nameCn: string;
  nameEn: string;
  shortName: string;
  flag: string;
  lat: number;
  lng: number;
  governanceModel: GovernanceModel;
  pillarType: string;
  keyTrendsCn: string[];
  history: YearlyAllocation[];
}

export interface AssetClassMeta {
  key: AssetClassKey;
  labelCn: string;
  shortCn: string;
  labelEn: string;
  color: string;
  isPrivateOrAlt: boolean;
}

export interface RegionMeta {
  key: RegionKey;
  labelCn: string;
  shortCn: string;
  labelEn: string;
  color: string;
  lat: number;
  lng: number;
}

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

export type SponsorType = 'Sovereign' | 'Public' | 'Corporate' | 'Independent';

export type PlanType = 'DB' | 'DC' | 'Reserve' | 'Hybrid';

export type MarketGroup = 'P7' | 'P22' | 'Top50Host';

export type GlobeLensMode = 'countries' | 'top50';

export type ViewMode = 'cockpit' | 'top50' | 'comparison' | 'trends' | 'workbench';

export type PrimaryTab = 'panorama' | 'methodologies' | 'strategies';

export type MethodologyId = 'SAA' | 'ReferencePortfolio' | 'TPA' | 'LDI' | 'LifecycleDC';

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
  countryNameCn: string;
  isoNumeric: string;
  level: 'country' | 'institution';
  top50Rank?: number;
  sponsorType: SponsorType;
  planType: PlanType;
  marketGroup?: MarketGroup;
  dcSharePct?: number;
  gdpSharePct?: number;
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

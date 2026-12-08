import { PensionEntity } from '../types/pension';
import { COUNTRY_MARKETS_DATASET } from './countryMarketsData';
import { TOP_50_FUNDS_DATASET } from './top50FundsData';

export const BENCHMARK_PENSION_DATASET: PensionEntity[] = [
  ...COUNTRY_MARKETS_DATASET,
  ...TOP_50_FUNDS_DATASET,
];

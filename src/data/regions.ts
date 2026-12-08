import { RegionKey, RegionMeta } from '../types/pension';

export const REGIONS: RegionMeta[] = [
  {
    key: 'domestic',
    labelCn: '本土市场配置 (Home Bias)',
    shortCn: '本土市场',
    labelEn: 'Domestic',
    color: '#fbbf24',
    lat: 0,
    lng: 0,
  },
  {
    key: 'northAmerica',
    labelCn: '北美市场 (含美/加)',
    shortCn: '北美',
    labelEn: 'North America',
    color: '#22d3ee',
    lat: 40.71,
    lng: -74.01,
  },
  {
    key: 'europe',
    labelCn: '欧洲发达市场',
    shortCn: '欧洲',
    labelEn: 'Europe',
    color: '#60a5fa',
    lat: 50.11,
    lng: 8.68,
  },
  {
    key: 'japan',
    labelCn: '日本市场',
    shortCn: '日本',
    labelEn: 'Japan',
    color: '#a78bfa',
    lat: 35.68,
    lng: 139.69,
  },
  {
    key: 'asiaPacExJp',
    labelCn: '亚太除日本 (含港/新/澳)',
    shortCn: '亚太(除日)',
    labelEn: 'Asia-Pacific ex-JP',
    color: '#34d399',
    lat: 22.32,
    lng: 114.17,
  },
  {
    key: 'emergingMarkets',
    labelCn: '全球新兴市场 (拉美/印/中东等)',
    shortCn: '新兴市场',
    labelEn: 'Emerging Markets',
    color: '#fb7185',
    lat: -23.55,
    lng: -46.63,
  },
];

export const OUTBOUND_REGIONS: RegionMeta[] = REGIONS.filter((r) => r.key !== 'domestic');

export const REGION_MAP: Record<RegionKey, RegionMeta> = REGIONS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<RegionKey, RegionMeta>,
);

/**
 * Returns non-overlapping destination hub coordinates so an outbound arc
 * from a home country inside that same macro region (e.g. USA -> North America ex-US,
 * or GBR/NLD/NOR -> Continental Europe, or SGP -> Asia-Pac ex-JP) still draws a clean visible arc.
 */
export function getOutboundTargetCoords(
  originCountryId: string,
  regionKey: Exclude<RegionKey, 'domestic'>,
): { lat: number; lng: number; hubNameCn: string } {
  if (regionKey === 'northAmerica') {
    if (originCountryId === 'USA') {
      return { lat: 43.65, lng: -79.38, hubNameCn: '北美(加/墨)' };
    }
    return { lat: 40.71, lng: -74.01, hubNameCn: '北美(纽约)' };
  }
  if (regionKey === 'europe') {
    if (originCountryId === 'GBR' || originCountryId === 'NLD') {
      return { lat: 47.37, lng: 8.54, hubNameCn: '欧洲(苏黎世/欧陆)' };
    }
    if (originCountryId === 'NOR') {
      return { lat: 51.51, lng: -0.13, hubNameCn: '欧洲(伦敦/欧陆)' };
    }
    return { lat: 50.11, lng: 8.68, hubNameCn: '欧洲(法兰克福/伦敦)' };
  }
  if (regionKey === 'japan') {
    return { lat: 35.68, lng: 139.69, hubNameCn: '日本(东京)' };
  }
  if (regionKey === 'asiaPacExJp') {
    if (originCountryId === 'SGP') {
      return { lat: -33.87, lng: 151.21, hubNameCn: '亚太(悉尼/港)' };
    }
    if (originCountryId === 'AUS') {
      return { lat: 1.35, lng: 103.82, hubNameCn: '亚太(新加坡/港)' };
    }
    if (originCountryId === 'CHN') {
      return { lat: 1.35, lng: 103.82, hubNameCn: '亚太(新加坡/港/澳)' };
    }
    return { lat: 22.32, lng: 114.17, hubNameCn: '亚太除日(港/新/澳)' };
  }
  return { lat: -23.55, lng: -46.63, hubNameCn: '新兴市场(拉美/印/非)' };
}

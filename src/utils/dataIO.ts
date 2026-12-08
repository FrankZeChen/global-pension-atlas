import { BENCHMARK_PENSION_DATASET } from '../data/benchmarkDataset';
import {
  AssetClassKey,
  GovernanceModel,
  PensionEntity,
  RegionKey,
  YearlyAllocation,
} from '../types/pension';

export const STORAGE_KEY = 'global_pension_atlas_dataset_v2_gpas2026';

const ASSET_KEYS: AssetClassKey[] = [
  'publicEquity',
  'fixedIncome',
  'privateEquity',
  'realAssets',
  'alternatives',
  'cash',
];

const REGION_KEYS: RegionKey[] = [
  'domestic',
  'northAmerica',
  'europe',
  'japan',
  'asiaPacExJp',
  'emergingMarkets',
];

export function loadStoredDataset(): PensionEntity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return BENCHMARK_PENSION_DATASET;
    const parsed = JSON.parse(raw) as PensionEntity[];
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].history?.length) {
      return parsed;
    }
  } catch {
    // Fallback cleanly to benchmark dataset
  }
  return BENCHMARK_PENSION_DATASET;
}

export function saveDatasetToStorage(entities: PensionEntity[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entities));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetStoredDataset(): PensionEntity[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return BENCHMARK_PENSION_DATASET;
}

export function exportDatasetAsJson(entities: PensionEntity[]): void {
  const blob = new Blob([JSON.stringify(entities, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `global-pension-atlas-${new Date().toISOString().slice(0, 10)}.json`);
}

const CSV_HEADERS = [
  'entityId',
  'countryId',
  'countryNameCn',
  'isoNumeric',
  'level',
  'top50Rank',
  'sponsorType',
  'planType',
  'marketGroup',
  'nameCn',
  'shortName',
  'governanceModel',
  'year',
  'aumUsdBillion',
  'returnPct',
  'publicEquity',
  'fixedIncome',
  'privateEquity',
  'realAssets',
  'alternatives',
  'cash',
  'domestic',
  'northAmerica',
  'europe',
  'japan',
  'asiaPacExJp',
  'emergingMarkets',
];

function escapeCsvCell(val: string | number | undefined): string {
  const s = val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportDatasetAsCsv(entities: PensionEntity[]): void {
  const rows: string[] = [CSV_HEADERS.join(',')];
  for (const e of entities) {
    for (const h of e.history) {
      rows.push(
        [
          e.id,
          e.countryId,
          e.countryNameCn,
          e.isoNumeric,
          e.level,
          e.top50Rank ?? '',
          e.sponsorType,
          e.planType,
          e.marketGroup ?? '',
          e.nameCn,
          e.shortName,
          e.governanceModel,
          h.year,
          h.aumUsdBillion,
          h.returnPct ?? '',
          h.assetAllocation.publicEquity,
          h.assetAllocation.fixedIncome,
          h.assetAllocation.privateEquity,
          h.assetAllocation.realAssets,
          h.assetAllocation.alternatives,
          h.assetAllocation.cash,
          h.regionalAllocation.domestic,
          h.regionalAllocation.northAmerica,
          h.regionalAllocation.europe,
          h.regionalAllocation.japan,
          h.regionalAllocation.asiaPacExJp,
          h.regionalAllocation.emergingMarkets,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }
  // Prepend UTF-8 BOM so Microsoft Excel on Windows opens Chinese text cleanly
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  triggerDownload(blob, `global-pension-atlas-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function downloadCsvTemplate(entities: PensionEntity[]): void {
  const sample = entities.slice(0, 2);
  exportDatasetAsCsv(sample);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function normalizeWeights<K extends string>(
  obj: Record<K, number>,
  keys: K[],
): { normalized: Record<K, number>; wasAdjusted: boolean } {
  let sum = 0;
  const result = { ...obj };
  for (const k of keys) {
    const val = Number.isFinite(result[k]) ? Math.max(0, result[k]) : 0;
    result[k] = val;
    sum += val;
  }
  if (sum <= 0) {
    return { normalized: result, wasAdjusted: false };
  }
  const wasAdjusted = Math.abs(sum - 100) > 0.05;
  if (wasAdjusted || Math.abs(sum - 100) > 0.001) {
    let roundedSum = 0;
    for (const k of keys) {
      result[k] = Math.round(((result[k] / sum) * 100) * 10) / 10;
      roundedSum += result[k];
    }
    const diff = Math.round((100 - roundedSum) * 10) / 10;
    if (Math.abs(diff) > 0) {
      let maxK = keys[0];
      for (const k of keys) {
        if (result[k] > result[maxK]) maxK = k;
      }
      result[maxK] = Math.round((result[maxK] + diff) * 10) / 10;
    }
  }
  return { normalized: result, wasAdjusted };
}

export interface ImportResult {
  ok: boolean;
  entities?: PensionEntity[];
  messageCn: string;
  warningsCn: string[];
}

export function importFromJsonText(text: string): ImportResult {
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { ok: false, messageCn: 'JSON 根节点必须为非空养老金实体数组。', warningsCn: [] };
    }
    const warnings: string[] = [];
    const cleaned: PensionEntity[] = [];

    for (const item of parsed) {
      if (!item.id || !item.countryId || !Array.isArray(item.history) || item.history.length === 0) {
        return {
          ok: false,
          messageCn: `实体 "${item.nameCn || item.id || '未知'}" 缺少 id、countryId 或 history 字段。`,
          warningsCn: [],
        };
      }
      const nextHistory: YearlyAllocation[] = [];
      for (const h of item.history) {
        const assetRes = normalizeWeights(h.assetAllocation, ASSET_KEYS);
        const regRes = normalizeWeights(h.regionalAllocation, REGION_KEYS);
        if (assetRes.wasAdjusted || regRes.wasAdjusted) {
          warnings.push(`${item.shortName || item.id} (${h.year}) 权重总和已自动归一化至 100.0%`);
        }
        nextHistory.push({
          year: Number(h.year),
          aumUsdBillion: Number(h.aumUsdBillion) || 0,
          returnPct: h.returnPct !== undefined ? Number(h.returnPct) : undefined,
          assetAllocation: assetRes.normalized,
          regionalAllocation: regRes.normalized,
        });
      }
      nextHistory.sort((a, b) => a.year - b.year);
      cleaned.push({
        ...item,
        history: nextHistory,
      });
    }

    return {
      ok: true,
      entities: cleaned,
      messageCn: `成功导入 ${cleaned.length} 个国家/机构的完整配置时间序列。`,
      warningsCn: warnings.slice(0, 8),
    };
  } catch (err) {
    return {
      ok: false,
      messageCn: `JSON 解析失败：${err instanceof Error ? err.message : String(err)}`,
      warningsCn: [],
    };
  }
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function importFromCsvText(
  text: string,
  baseEntities: PensionEntity[],
): ImportResult {
  const cleanText = text.replace(/^\uFEFF/, '').trim();
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { ok: false, messageCn: 'CSV 文件为空或缺少数据行。', warningsCn: [] };
  }

  const headers = parseCsvLine(lines[0]);
  const colIdx = (name: string) => headers.indexOf(name);

  const requiredCols = ['entityId', 'year', 'aumUsdBillion', ...ASSET_KEYS, ...REGION_KEYS];
  for (const col of requiredCols) {
    if (colIdx(col) === -1) {
      return {
        ok: false,
        messageCn: `CSV 缺少必要字段列 "${col}"，请使用导出的标准模板格式。`,
        warningsCn: [],
      };
    }
  }

  const cloned: PensionEntity[] = baseEntities.map((e) => ({
    ...e,
    history: e.history.map((h) => ({
      ...h,
      assetAllocation: { ...h.assetAllocation },
      regionalAllocation: { ...h.regionalAllocation },
    })),
  }));

  const entityMap = new Map<string, PensionEntity>();
  for (const e of cloned) entityMap.set(e.id, e);

  const warnings: string[] = [];
  let updatedRows = 0;

  for (let r = 1; r < lines.length; r++) {
    const cells = parseCsvLine(lines[r]);
    const entityId = cells[colIdx('entityId')];
    const year = Number(cells[colIdx('year')]);
    if (!entityId || !Number.isFinite(year)) continue;

    let entity = entityMap.get(entityId);
    if (!entity) {
      // Allow adding a new entity row if minimal metadata is present
      const countryId = colIdx('countryId') !== -1 ? cells[colIdx('countryId')] : 'USA';
      const baseCountry = cloned.find((c) => c.countryId === countryId && c.level === 'country');
      entity = {
        id: entityId,
        countryId,
        countryNameCn:
          colIdx('countryNameCn') !== -1 && cells[colIdx('countryNameCn')]
            ? cells[colIdx('countryNameCn')]
            : baseCountry?.countryNameCn || countryId,
        isoNumeric:
          colIdx('isoNumeric') !== -1 && cells[colIdx('isoNumeric')]
            ? cells[colIdx('isoNumeric')]
            : baseCountry?.isoNumeric || '840',
        level:
          colIdx('level') !== -1 && cells[colIdx('level')] === 'country'
            ? 'country'
            : 'institution',
        top50Rank:
          colIdx('top50Rank') !== -1 && cells[colIdx('top50Rank')]
            ? Number(cells[colIdx('top50Rank')])
            : undefined,
        sponsorType:
          (colIdx('sponsorType') !== -1 && cells[colIdx('sponsorType')]
            ? (cells[colIdx('sponsorType')] as PensionEntity['sponsorType'])
            : undefined) || 'Public',
        planType:
          (colIdx('planType') !== -1 && cells[colIdx('planType')]
            ? (cells[colIdx('planType')] as PensionEntity['planType'])
            : undefined) || 'DB',
        marketGroup:
          colIdx('marketGroup') !== -1 && cells[colIdx('marketGroup')]
            ? (cells[colIdx('marketGroup')] as PensionEntity['marketGroup'])
            : undefined,
        nameCn: colIdx('nameCn') !== -1 && cells[colIdx('nameCn')] ? cells[colIdx('nameCn')] : entityId,
        nameEn: entityId,
        shortName:
          colIdx('shortName') !== -1 && cells[colIdx('shortName')]
            ? cells[colIdx('shortName')]
            : entityId,
        flag: baseCountry?.flag || '🌐',
        lat: baseCountry?.lat ?? 35,
        lng: baseCountry?.lng ?? 100,
        governanceModel:
          ((colIdx('governanceModel') !== -1 ? cells[colIdx('governanceModel')] : 'SAA') as GovernanceModel) ||
          'SAA',
        pillarType: '自定义导入养老金实体',
        keyTrendsCn: ['通过 CSV 数据工作台导入更新配置记录。'],
        history: [],
      };
      cloned.push(entity);
      entityMap.set(entityId, entity);
    }

    const assetRaw = {} as Record<AssetClassKey, number>;
    for (const k of ASSET_KEYS) assetRaw[k] = Number(cells[colIdx(k)]) || 0;

    const regRaw = {} as Record<RegionKey, number>;
    for (const k of REGION_KEYS) regRaw[k] = Number(cells[colIdx(k)]) || 0;

    const assetNorm = normalizeWeights(assetRaw, ASSET_KEYS);
    const regNorm = normalizeWeights(regRaw, REGION_KEYS);
    if (assetNorm.wasAdjusted || regNorm.wasAdjusted) {
      warnings.push(`${entity.shortName} (${year}) 权重总和偏差已自动归一化至 100.0%`);
    }

    const returnCell = colIdx('returnPct') !== -1 ? cells[colIdx('returnPct')] : '';
    const snapshot: YearlyAllocation = {
      year,
      aumUsdBillion: Number(cells[colIdx('aumUsdBillion')]) || 0,
      returnPct: returnCell !== '' ? Number(returnCell) : undefined,
      assetAllocation: assetNorm.normalized,
      regionalAllocation: regNorm.normalized,
    };

    const existingIdx = entity.history.findIndex((h) => h.year === year);
    if (existingIdx >= 0) {
      entity.history[existingIdx] = snapshot;
    } else {
      entity.history.push(snapshot);
      entity.history.sort((a, b) => a.year - b.year);
    }
    updatedRows++;
  }

  return {
    ok: true,
    entities: cloned,
    messageCn: `CSV 导入完成，共更新/写入 ${updatedRows} 条年度配置记录。`,
    warningsCn: warnings.slice(0, 8),
  };
}

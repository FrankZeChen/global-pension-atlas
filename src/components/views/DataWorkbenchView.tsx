import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Save,
} from 'lucide-react';
import { AssetClassKey, PensionEntity, RegionKey } from '../../types/pension';
import { ASSET_CLASSES } from '../../data/assetClasses';
import { REGIONS } from '../../data/regions';
import {
  YEARS,
  getSnapshotForYear,
} from '../../utils/analytics';
import {
  downloadCsvTemplate,
  exportDatasetAsCsv,
  exportDatasetAsJson,
  importFromCsvText,
  importFromJsonText,
} from '../../utils/dataIO';

interface DataWorkbenchViewProps {
  entities: PensionEntity[];
  onUpdateDataset: (nextEntities: PensionEntity[]) => void;
  onResetDataset: () => void;
}

export const DataWorkbenchView: React.FC<DataWorkbenchViewProps> = ({
  entities,
  onUpdateDataset,
  onResetDataset,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
    warnings: string[];
  } | null>(null);

  const [editEntityId, setEditEntityId] = useState<string>(entities[0]?.id || 'CPPIB');
  const [editYear, setEditYear] = useState<number>(2025);

  const activeEntity = useMemo(
    () => entities.find((e) => e.id === editEntityId) || entities[0],
    [entities, editEntityId],
  );
  const activeSnap = useMemo(
    () => getSnapshotForYear(activeEntity, editYear),
    [activeEntity, editYear],
  );

  const [draftAum, setDraftAum] = useState<string>(String(activeSnap.aumUsdBillion));
  const [draftAssets, setDraftAssets] = useState<Record<AssetClassKey, number>>({
    ...activeSnap.assetAllocation,
  });
  const [draftRegions, setDraftRegions] = useState<Record<RegionKey, number>>({
    ...activeSnap.regionalAllocation,
  });

  const syncDraftFromSelection = (entityId: string, year: number) => {
    const ent = entities.find((e) => e.id === entityId) || entities[0];
    const snap = getSnapshotForYear(ent, year);
    setEditEntityId(ent.id);
    setEditYear(year);
    setDraftAum(String(snap.aumUsdBillion));
    setDraftAssets({ ...snap.assetAllocation });
    setDraftRegions({ ...snap.regionalAllocation });
  };

  const assetSum = useMemo(
    () =>
      Math.round(
        Object.values(draftAssets).reduce((acc, v) => acc + (Number(v) || 0), 0) * 10,
      ) / 10,
    [draftAssets],
  );
  const regionSum = useMemo(
    () =>
      Math.round(
        Object.values(draftRegions).reduce((acc, v) => acc + (Number(v) || 0), 0) * 10,
      ) / 10,
    [draftRegions],
  );

  const handleSaveInlineEdit = () => {
    if (Math.abs(assetSum - 100) > 0.2 || Math.abs(regionSum - 100) > 0.2) {
      setStatusMsg({
        ok: false,
        text: `保存失败：大类资产权重合计(${assetSum}%)与地域权重合计(${regionSum}%)均需接近 100.0%。`,
        warnings: [],
      });
      return;
    }

    const next = entities.map((e) => {
      if (e.id !== activeEntity.id) return e;
      return {
        ...e,
        history: e.history.map((h) => {
          if (h.year !== editYear) return h;
          return {
            ...h,
            aumUsdBillion: Math.max(0, Number(draftAum) || h.aumUsdBillion),
            assetAllocation: { ...draftAssets },
            regionalAllocation: { ...draftRegions },
          };
        }),
      };
    });

    onUpdateDataset(next);
    setStatusMsg({
      ok: true,
      text: `已保存 ${activeEntity.shortName} (${editYear}年) 的配置修改，所有 3D 飞线与图表已实时同步！`,
      warnings: [],
    });
  };

  const handleFileUpload = async (file: File) => {
    const text = await file.text();
    const isJson = file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('[');
    const res = isJson ? importFromJsonText(text) : importFromCsvText(text, entities);

    if (res.ok && res.entities) {
      onUpdateDataset(res.entities);
      setStatusMsg({
        ok: true,
        text: res.messageCn,
        warnings: res.warningsCn,
      });
    } else {
      setStatusMsg({
        ok: false,
        text: res.messageCn,
        warnings: res.warningsCn,
      });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scroll p-3 sm:p-4 lg:p-6 pb-safe space-y-4 sm:space-y-5 bg-[#040914]">
      {/* Top Import / Export Action Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              数据导出与离线维护 (JSON / Excel CSV)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              内置基于 OECD Pension Markets in Focus 及各旗舰基金公开年报整理的 2015–2025 基准库。导出 CSV 已自动添加 UTF-8 BOM，可用 Windows Excel 直接无乱码打开编辑。
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => exportDatasetAsJson(entities)}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-100 text-xs font-medium flex items-center gap-2 transition cursor-pointer"
            >
              <FileJson className="w-4 h-4" />
              导出完整 JSON 数据集
            </button>

            <button
              type="button"
              onClick={() => exportDatasetAsCsv(entities)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 text-xs font-medium flex items-center gap-2 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              导出全量 CSV 明细表
            </button>

            <button
              type="button"
              onClick={() => downloadCsvTemplate(entities)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-2 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              下载标准 CSV 导入模板
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-400">
              当前已载入：<b className="text-slate-200">{entities.length}</b> 个国家/机构，共{' '}
              <b className="text-cyan-300">
                {entities.reduce((s, e) => s + e.history.length, 0)}
              </b>{' '}
              条年度快照
            </span>
            <button
              type="button"
              onClick={() => {
                onResetDataset();
                setStatusMsg({
                  ok: true,
                  text: '已恢复至内置 OECD 与旗舰养老金年报基准数据集。',
                  warnings: [],
                });
              }}
              className="text-rose-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              恢复内置基准数据
            </button>
          </div>
        </div>

        {/* Drag & Drop / File Import Box */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              导入更新数据 (.json 或 .csv)
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              导入后自动校对大类资产与地域权重总和(自动归一化微调至 100.0%)，并保存在浏览器本地存储中持久生效。
            </p>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileUpload(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-700 hover:border-cyan-400/60 bg-slate-900/50 rounded-xl p-6 text-center cursor-pointer transition"
          >
            <Upload className="w-7 h-7 text-cyan-400 mx-auto mb-2" />
            <div className="text-xs font-medium text-slate-200">
              点击选择或拖拽 .json / .csv 文件到此处上传更新
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              支持单机构增量 CSV 行覆盖更新，或全量 JSON 结构化替换
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {statusMsg && (
        <div
          className={`rounded-xl px-4 py-3 border text-xs flex items-start gap-2.5 ${
            statusMsg.ok
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {statusMsg.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-medium">{statusMsg.text}</div>
            {statusMsg.warnings.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-[11px] opacity-90">
                {statusMsg.warnings.map((w, idx) => (
                  <li key={idx}>• {w}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Inline Quick Editor */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">在线单期配置快速微调编辑器</h3>
            <p className="text-[11px] text-slate-400">
              选择任意国家或旗舰机构及年份，直接修改其资产/地域权重后点击保存即可实时驱动 3D 飞线变化
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={activeEntity.id}
              onChange={(e) => syncDraftFromSelection(e.target.value, editYear)}
              className="w-full sm:w-auto max-w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 outline-none"
            >
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.flag} {e.nameCn}
                </option>
              ))}
            </select>

            <select
              value={editYear}
              onChange={(e) => syncDraftFromSelection(activeEntity.id, Number(e.target.value))}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 outline-none tabular-nums"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y} 年
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSaveInlineEdit}
              className="px-3.5 py-1.5 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              保存并同步到全站
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* AUM Input */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-semibold text-slate-200">基础规模指标</div>
            <label className="block text-[11px] text-slate-400">
              管理规模 AUM (十亿美元 / USD Billion)
              <input
                type="number"
                step="0.1"
                value={draftAum}
                onChange={(e) => setDraftAum(e.target.value)}
                className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 tabular-nums outline-none focus:border-cyan-400"
              />
            </label>
            <div className="text-[11px] text-slate-400 pt-2">
              <div>所属国家：{activeEntity.countryId}</div>
              <div>治理框架：{activeEntity.governanceModel}</div>
              <div>机构类型：{activeEntity.pillarType}</div>
            </div>
          </div>

          {/* Asset Class Inputs */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-200">大类资产配置 (%)</span>
              <span
                className={`tabular-nums ${
                  Math.abs(assetSum - 100) <= 0.15 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                合计: {assetSum.toFixed(1)}%
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ASSET_CLASSES.map((ac) => (
                <label key={ac.key} className="text-[11px] text-slate-400">
                  <span className="truncate block">{ac.shortCn}</span>
                  <input
                    type="number"
                    step="0.1"
                    value={draftAssets[ac.key]}
                    onChange={(e) =>
                      setDraftAssets((prev) => ({
                        ...prev,
                        [ac.key]: Number(e.target.value),
                      }))
                    }
                    className="mt-0.5 w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 tabular-nums outline-none focus:border-cyan-400"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Regional Inputs */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-200">地域投资流向 (%)</span>
              <span
                className={`tabular-nums ${
                  Math.abs(regionSum - 100) <= 0.15 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                合计: {regionSum.toFixed(1)}%
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {REGIONS.map((reg) => (
                <label key={reg.key} className="text-[11px] text-slate-400">
                  <span className="truncate block">{reg.shortCn}</span>
                  <input
                    type="number"
                    step="0.1"
                    value={draftRegions[reg.key]}
                    onChange={(e) =>
                      setDraftRegions((prev) => ({
                        ...prev,
                        [reg.key]: Number(e.target.value),
                      }))
                    }
                    className="mt-0.5 w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 tabular-nums outline-none focus:border-cyan-400"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

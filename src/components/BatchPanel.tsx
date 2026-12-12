import { useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
  Download,
  FileSpreadsheet,
  FolderArchive,
  Layers,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DotStyle, ErrorCorrectionLevel, QrStyleConfig } from '../types/qr';
import {
  renderQrSvgString,
  renderQrToBlob,
  sanitizeFilename,
  triggerDownloadBlob,
} from '../utils/qrRenderer';
import { QrPreviewImg } from './QrPreviewImg';

interface BatchPanelProps {
  currentGeneratorStyle: QrStyleConfig;
  onNotify: (msg: string) => void;
}

interface BatchItem {
  id: string;
  name: string;
  content: string;
}

type NamingMode = 'auto-name' | 'prefix-index' | 'content-snippet';

export function BatchPanel({ currentGeneratorStyle, onNotify }: BatchPanelProps) {
  const [rawLines, setRawLines] = useState<string>(
    '官網首頁,https://example.com\n產品介紹,https://example.com/products\n聯絡我們,https://example.com/contact'
  );
  const [importedItems, setImportedItems] = useState<BatchItem[] | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [workbookData, setWorkbookData] = useState<XLSX.WorkBook | null>(null);
  const [tableRows, setTableRows] = useState<string[][]>([]);
  const [hasHeaderRow, setHasHeaderRow] = useState(true);
  const [contentColIdx, setContentColIdx] = useState(0);
  const [nameColIdx, setNameColIdx] = useState<number>(-1);

  const [useGeneratorStyle, setUseGeneratorStyle] = useState(true);
  const [batchStyleOverride, setBatchStyleOverride] = useState<QrStyleConfig>({
    ...currentGeneratorStyle,
  });
  const [batchOutputPx, setBatchOutputPx] = useState(512);
  const [namingMode, setNamingMode] = useState<NamingMode>('auto-name');
  const [namePrefix, setNamePrefix] = useState('qrcode');
  const [exportBusy, setExportBusy] = useState(false);
  const [progressText, setProgressText] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeStyle = useGeneratorStyle ? currentGeneratorStyle : batchStyleOverride;

  const parseSheetRows = (wb: XLSX.WorkBook, sheetName: string) => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    const stringRows = rows
      .map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []))
      .filter((r) => r.some((cell) => cell.length > 0));
    setTableRows(stringRows);
    const colCount = stringRows[0]?.length || 0;
    if (colCount >= 2) {
      setNameColIdx(0);
      setContentColIdx(1);
    } else {
      setNameColIdx(-1);
      setContentColIdx(0);
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      let wb: XLSX.WorkBook;
      if (ext === 'csv' || ext === 'txt') {
        const text = await file.text();
        wb = XLSX.read(text, { type: 'string' });
      } else {
        const buf = await file.arrayBuffer();
        wb = XLSX.read(buf, { type: 'array' });
      }
      setWorkbookData(wb);
      setSheetNames(wb.SheetNames);
      const firstSheet = wb.SheetNames[0] || '';
      setSelectedSheet(firstSheet);
      if (firstSheet) {
        parseSheetRows(wb, firstSheet);
        setImportedItems([]);
      }
      onNotify(`已載入檔案：${file.name}`);
    } catch {
      onNotify('檔案解析失敗，請確認為有效的 CSV 或 Excel（.xlsx / .xls）檔案。');
    }
  };

  const itemsFromTable = useMemo<BatchItem[]>(() => {
    if (importedItems === null) return [];
    const dataRows = hasHeaderRow ? tableRows.slice(1) : tableRows;
    return dataRows
      .map((row, idx) => {
        const content = (row[contentColIdx] || '').trim();
        const name = nameColIdx >= 0 ? (row[nameColIdx] || '').trim() : '';
        return {
          id: `tbl-${idx}`,
          name,
          content,
        };
      })
      .filter((it) => it.content.length > 0);
  }, [importedItems, tableRows, hasHeaderRow, contentColIdx, nameColIdx]);

  const itemsFromText = useMemo<BatchItem[]>(() => {
    return rawLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const commaIdx = line.indexOf(',');
        if (commaIdx > 0 && !line.startsWith('http')) {
          return {
            id: `txt-${idx}`,
            name: line.slice(0, commaIdx).trim(),
            content: line.slice(commaIdx + 1).trim(),
          };
        }
        return {
          id: `txt-${idx}`,
          name: '',
          content: line,
        };
      })
      .filter((it) => it.content.length > 0);
  }, [rawLines]);

  const batchItems = importedItems !== null ? itemsFromTable : itemsFromText;

  const resolveFilename = (item: BatchItem, idx: number, used: Set<string>) => {
    const seq = String(idx + 1).padStart(3, '0');
    let base = `${sanitizeFilename(namePrefix, 'qrcode')}-${seq}`;
    if (namingMode === 'auto-name') {
      base = item.name
        ? sanitizeFilename(item.name)
        : `${sanitizeFilename(namePrefix, 'qrcode')}-${seq}`;
    } else if (namingMode === 'content-snippet') {
      const clean = item.content.replace(/^https?:\/\//i, '').slice(0, 28);
      base = `${sanitizeFilename(clean, 'qr')}-${seq}`;
    }
    let finalName = base;
    let dup = 2;
    while (used.has(finalName)) {
      finalName = `${base}_${dup++}`;
    }
    used.add(finalName);
    return finalName;
  };

  const handleBatchZip = async (mode: 'png' | 'svg' | 'both') => {
    if (batchItems.length === 0) {
      onNotify('請先輸入或匯入至少一筆資料');
      return;
    }
    setExportBusy(true);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();

      for (let i = 0; i < batchItems.length; i++) {
        const item = batchItems[i];
        const fname = resolveFilename(item, i, usedNames);
        setProgressText(`正在處理 ${i + 1} / ${batchItems.length}...`);

        if (mode === 'svg' || mode === 'both') {
          const svg = renderQrSvgString(item.content, activeStyle, {
            outputSize: batchOutputPx,
            idPrefix: `batch-${i}`,
          });
          zip.file(`${fname}.svg`, svg);
        }
        if (mode === 'png' || mode === 'both') {
          const pngBlob = await renderQrToBlob(
            item.content,
            activeStyle,
            batchOutputPx,
            'png',
            activeStyle.transparentBg
          );
          zip.file(`${fname}.png`, pngBlob);
        }
      }

      setProgressText('正在壓縮 ZIP...');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerDownloadBlob(
        zipBlob,
        `qrcode-batch-${mode}-${batchItems.length}pcs.zip`
      );
      onNotify(`已完成 ${batchItems.length} 筆 QR Code ZIP 壓縮下載`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '批次匯出失敗');
    } finally {
      setExportBusy(false);
      setProgressText('');
    }
  };

  const handleBatchDirectDownload = async (fmt: 'png' | 'svg') => {
    if (batchItems.length === 0) return;
    if (batchItems.length > 15) {
      onNotify('超過 15 筆建議使用「ZIP 壓縮下載」，避免瀏覽器阻擋連續下載。');
      return;
    }
    setExportBusy(true);
    try {
      const usedNames = new Set<string>();
      for (let i = 0; i < batchItems.length; i++) {
        const item = batchItems[i];
        const fname = resolveFilename(item, i, usedNames);
        setProgressText(`下載中 ${i + 1} / ${batchItems.length}`);
        if (fmt === 'svg') {
          const svg = renderQrSvgString(item.content, activeStyle, {
            outputSize: batchOutputPx,
            idPrefix: `dl-${i}`,
          });
          triggerDownloadBlob(
            new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
            `${fname}.svg`
          );
        } else {
          const blob = await renderQrToBlob(
            item.content,
            activeStyle,
            batchOutputPx,
            'png',
            activeStyle.transparentBg
          );
          triggerDownloadBlob(blob, `${fname}.png`);
        }
        await new Promise((r) => setTimeout(r, 150));
      }
      onNotify(`已逐筆下載 ${batchItems.length} 個 ${fmt.toUpperCase()} 檔案`);
    } finally {
      setExportBusy(false);
      setProgressText('');
    }
  };

  const colHeaders = tableRows[0] || [];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Input & Batch Settings */}
      <div className="space-y-5 lg:col-span-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              批次資料來源
            </h2>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportFile(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                匯入 CSV / Excel
              </button>
              {importedItems !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setImportedItems(null);
                    setWorkbookData(null);
                    setTableRows([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:text-red-600 dark:border-slate-700 dark:text-slate-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  切回手動輸入
                </button>
              )}
            </div>
          </div>

          {importedItems === null ? (
            <div>
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                每行一筆資料；若要同時指定檔名，可使用 <code className="font-mono">名稱,內容</code> 格式。
              </p>
              <textarea
                rows={7}
                value={rawLines}
                onChange={(e) => setRawLines(e.target.value)}
                placeholder={'產品A,https://example.com/a\n產品B,https://example.com/b'}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          ) : (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              {sheetNames.length > 1 && workbookData && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    選擇工作表（Sheet）
                  </label>
                  <select
                    value={selectedSheet}
                    onChange={(e) => {
                      setSelectedSheet(e.target.value);
                      parseSheetRows(workbookData, e.target.value);
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    QR 內容欄位
                  </label>
                  <select
                    value={contentColIdx}
                    onChange={(e) => setContentColIdx(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {colHeaders.map((h, i) => (
                      <option key={i} value={i}>
                        第 {i + 1} 欄 {hasHeaderRow && h ? `(${h})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    檔名欄位（選填）
                  </label>
                  <select
                    value={nameColIdx}
                    onChange={(e) => setNameColIdx(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value={-1}>不使用欄位（自動編號）</option>
                    {colHeaders.map((h, i) => (
                      <option key={i} value={i}>
                        第 {i + 1} 欄 {hasHeaderRow && h ? `(${h})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={hasHeaderRow}
                  onChange={(e) => setHasHeaderRow(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-500 text-brand-500"
                />
                第一列為標題列（略過不產生 QR Code）
              </label>
            </div>
          )}
        </section>

        {/* Batch Style & Naming */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            批次樣式與自動命名
          </h3>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={useGeneratorStyle}
                onChange={(e) => setUseGeneratorStyle(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-brand-500 text-brand-500"
              />
              直接套用目前「產生器」的外觀樣式與 Logo
            </label>

            {!useGeneratorStyle && (
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    前景顏色
                  </label>
                  <input
                    type="color"
                    value={batchStyleOverride.fgColor}
                    onChange={(e) =>
                      setBatchStyleOverride((s) => ({ ...s, fgColor: e.target.value }))
                    }
                    className="h-8 w-full cursor-pointer rounded border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    背景顏色
                  </label>
                  <input
                    type="color"
                    value={batchStyleOverride.bgColor}
                    onChange={(e) =>
                      setBatchStyleOverride((s) => ({ ...s, bgColor: e.target.value }))
                    }
                    className="h-8 w-full cursor-pointer rounded border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    圖案樣式
                  </label>
                  <select
                    value={batchStyleOverride.dotStyle}
                    onChange={(e) =>
                      setBatchStyleOverride((s) => ({
                        ...s,
                        dotStyle: e.target.value as DotStyle,
                      }))
                    }
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="square">方形</option>
                    <option value="rounded">圓角</option>
                    <option value="dots">圓點</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    容錯等級
                  </label>
                  <select
                    value={batchStyleOverride.errorCorrectionLevel}
                    onChange={(e) =>
                      setBatchStyleOverride((s) => ({
                        ...s,
                        errorCorrectionLevel: e.target.value as ErrorCorrectionLevel,
                      }))
                    }
                    className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="L">L (7%)</option>
                    <option value="M">M (15%)</option>
                    <option value="Q">Q (25%)</option>
                    <option value="H">H (30%)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  匯出尺寸
                </label>
                <select
                  value={batchOutputPx}
                  onChange={(e) => setBatchOutputPx(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value={256}>256 × 256 px</option>
                  <option value={512}>512 × 512 px</option>
                  <option value={1024}>1024 × 1024 px</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  自動命名規則
                </label>
                <select
                  value={namingMode}
                  onChange={(e) => setNamingMode(e.target.value as NamingMode)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="auto-name">優先使用指定名稱欄</option>
                  <option value="prefix-index">自訂前綴 + 序號</option>
                  <option value="content-snippet">依內容摘要 + 序號</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                預設檔名前綴
              </label>
              <input
                type="text"
                value={namePrefix}
                onChange={(e) => setNamePrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            {/* Export buttons */}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exportBusy || batchItems.length === 0}
                  onClick={() => handleBatchZip('png')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50 whitespace-nowrap"
                >
                  <FolderArchive className="h-3.5 w-3.5" />
                  ZIP 下載 PNG
                </button>
                <button
                  type="button"
                  disabled={exportBusy || batchItems.length === 0}
                  onClick={() => handleBatchZip('svg')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900"
                >
                  <FolderArchive className="h-3.5 w-3.5" />
                  ZIP 下載 SVG
                </button>
              </div>
              <button
                type="button"
                disabled={exportBusy || batchItems.length === 0}
                onClick={() => handleBatchZip('both')}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Upload className="h-3.5 w-3.5" />
                ZIP 同時打包 PNG + SVG 雙格式
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={exportBusy || batchItems.length === 0}
                  onClick={() => handleBatchDirectDownload('png')}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <Download className="h-3.5 w-3.5" />
                  逐筆下載 PNG
                </button>
                <button
                  type="button"
                  disabled={exportBusy || batchItems.length === 0}
                  onClick={() => handleBatchDirectDownload('svg')}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <Download className="h-3.5 w-3.5" />
                  逐筆下載 SVG
                </button>
              </div>

              {progressText && (
                <div className="text-center font-mono text-xs text-brand-700 dark:text-brand-400">
                  {progressText}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Right: Batch Preview Grid */}
      <div className="lg:col-span-7">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-500 dark:text-brand-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                批次產生預覽
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              共 {batchItems.length} 筆
            </span>
          </div>

          {batchItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-16 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              尚無有效資料。請在左側輸入多筆內容或匯入 CSV / Excel 檔案。
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {batchItems.slice(0, 60).map((item, idx) => {
                const used = new Set<string>();
                const displayName = resolveFilename(item, idx, used);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center rounded-lg border border-slate-200 p-3 text-center dark:border-slate-800"
                  >
                    <div className="mb-2 rounded border border-slate-100 bg-white p-1.5 dark:border-slate-800">
                      <QrPreviewImg
                        payload={item.content}
                        style={activeStyle}
                        displaySize={120}
                        idPrefix={`bp-${idx}`}
                      />
                    </div>
                    <div className="w-full truncate font-mono text-xs font-medium text-slate-900 dark:text-slate-100">
                      {displayName}
                    </div>
                    <div className="mt-0.5 w-full truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.content}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {batchItems.length > 60 && (
            <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
              預覽區顯示前 60 筆；下載 ZIP 時將完整匯出全部 {batchItems.length} 筆。
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { FileDown, Printer } from 'lucide-react';
import type { PrintConfig, QrHistoryRecord, QrStyleConfig } from '../types/qr';
import { renderQrToCanvas } from '../utils/qrRenderer';
import { QrPreviewImg } from './QrPreviewImg';

interface PrintPanelProps {
  currentPayload: string;
  currentTitle: string;
  currentStyle: QrStyleConfig;
  historyRecords: QrHistoryRecord[];
  printConfig: PrintConfig;
  onChangePrintConfig: (patch: Partial<PrintConfig>) => void;
  onNotify: (msg: string) => void;
}

interface PrintSlot {
  id: string;
  title: string;
  payload: string;
  style: QrStyleConfig;
}

export function PrintPanel({
  currentPayload,
  currentTitle,
  currentStyle,
  historyRecords,
  printConfig,
  onChangePrintConfig,
  onNotify,
}: PrintPanelProps) {
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<string[]>([]);
  const [pdfBusy, setPdfBusy] = useState(false);

  const toggleHistoryItem = (id: string) => {
    setSelectedHistoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const slots = useMemo<PrintSlot[]>(() => {
    if (printConfig.mode === 'single') {
      return [
        {
          id: 'single-0',
          title: currentTitle,
          payload: currentPayload,
          style: currentStyle,
        },
      ];
    }

    if (printConfig.source === 'history' && selectedHistoryIds.length > 0) {
      return selectedHistoryIds
        .map((id) => historyRecords.find((r) => r.id === id))
        .filter((r): r is QrHistoryRecord => Boolean(r))
        .map((r) => ({
          id: r.id,
          title: r.title,
          payload: r.rawPayload,
          style: r.style,
        }));
    }

    return Array.from({ length: printConfig.copiesPerPage }, (_, idx) => ({
      id: `copy-${idx}`,
      title: `${currentTitle}`,
      payload: currentPayload,
      style: currentStyle,
    }));
  }, [
    printConfig.mode,
    printConfig.source,
    printConfig.copiesPerPage,
    selectedHistoryIds,
    historyRecords,
    currentTitle,
    currentPayload,
    currentStyle,
  ]);

  const handleBrowserPrint = () => {
    window.print();
  };

  // Renders the A4 sheet at crisp 200 DPI onto an HTML Canvas (native CJK font support!)
  // and embeds it into an exact 210mm x 297mm A4 PDF using jsPDF.
  const handleExportPdf = async () => {
    if (slots.length === 0 || !slots[0].payload) {
      onNotify('請先確認有有效的 QR Code 內容可匯出');
      return;
    }
    setPdfBusy(true);
    try {
      const PX_PER_MM = 7.8; // ~198 DPI crisp print output
      const pageW = Math.round(210 * PX_PER_MM);
      const pageH = Math.round(297 * PX_PER_MM);

      const canvas = document.createElement('canvas');
      canvas.width = pageW;
      canvas.height = pageH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('無法建立 PDF 畫布');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pageW, pageH);

      const marginPx = printConfig.pageMarginMm * PX_PER_MM;
      const gapPx = printConfig.cellGapMm * PX_PER_MM;
      const usableW = pageW - marginPx * 2;
      let cursorY = marginPx;

      if (printConfig.title.trim()) {
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 ${Math.round(7.2 * PX_PER_MM)}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(printConfig.title.trim(), pageW / 2, cursorY + 6 * PX_PER_MM);
        cursorY += 10 * PX_PER_MM;
      }

      if (printConfig.description.trim()) {
        ctx.fillStyle = '#475569';
        ctx.font = `400 ${Math.round(3.8 * PX_PER_MM)}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(printConfig.description.trim(), pageW / 2, cursorY + 3.5 * PX_PER_MM);
        cursorY += 8 * PX_PER_MM;
      }

      const cols = printConfig.mode === 'single' ? 1 : printConfig.columns;
      const cellW = (usableW - gapPx * (cols - 1)) / cols;
      const maxQrPx = Math.min(printConfig.qrSizeMm * PX_PER_MM, cellW - 4 * PX_PER_MM);
      const labelH = printConfig.showItemLabel ? 7 * PX_PER_MM : 0;
      const rowH = maxQrPx + labelH + 4 * PX_PER_MM;

      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = marginPx + col * (cellW + gapPx);
        const y = cursorY + row * (rowH + gapPx);

        if (y + rowH > pageH - marginPx) break;

        const qrCanvas = await renderQrToCanvas(
          slot.payload,
          slot.style,
          Math.max(400, Math.round(maxQrPx * 1.4)),
          false
        );

        const qrX = x + (cellW - maxQrPx) / 2;
        ctx.drawImage(qrCanvas, qrX, y, maxQrPx, maxQrPx);

        if (printConfig.showItemLabel && slot.title) {
          ctx.fillStyle = '#1e293b';
          ctx.font = `500 ${Math.round(3.2 * PX_PER_MM)}px "Plus Jakarta Sans", "Noto Sans TC", sans-serif`;
          ctx.textAlign = 'center';
          const clipped =
            slot.title.length > 26 ? `${slot.title.slice(0, 25)}…` : slot.title;
          ctx.fillText(clipped, x + cellW / 2, y + maxQrPx + 5 * PX_PER_MM);
        }
      }

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
      pdf.save(`qrcode-a4-${Date.now()}.pdf`);
      onNotify('已匯出 A4 列印版 PDF 檔案');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF 匯出失敗');
    } finally {
      setPdfBusy(false);
    }
  };

  const cols = printConfig.mode === 'single' ? 1 : printConfig.columns;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Print & A4 Layout Settings */}
      <div className="no-print space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            A4 列印與 PDF 排版設定
          </h2>

          <div className="space-y-4">
            {/* Mode */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                列印排版模式
              </label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => onChangePrintConfig({ mode: 'single' })}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    printConfig.mode === 'single'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  單張置中列印
                </button>
                <button
                  type="button"
                  onClick={() => onChangePrintConfig({ mode: 'multi' })}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    printConfig.mode === 'multi'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  多張格子排版
                </button>
              </div>
            </div>

            {printConfig.mode === 'multi' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    多張內容來源
                  </label>
                  <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => onChangePrintConfig({ source: 'current' })}
                      className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        printConfig.source === 'current'
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      重複目前 QR Code
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangePrintConfig({ source: 'history' })}
                      className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        printConfig.source === 'history'
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      從歷史紀錄挑選
                    </button>
                  </div>
                </div>

                {printConfig.source === 'current' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        列印張數
                      </label>
                      <select
                        value={printConfig.copiesPerPage}
                        onChange={(e) =>
                          onChangePrintConfig({ copiesPerPage: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        {[2, 4, 6, 8, 9, 12, 16].map((n) => (
                          <option key={n} value={n}>
                            {n} 張
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        每列欄數
                      </label>
                      <select
                        value={printConfig.columns}
                        onChange={(e) =>
                          onChangePrintConfig({ columns: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        {[2, 3, 4].map((c) => (
                          <option key={c} value={c}>
                            {c} 欄
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        勾選歷史紀錄（已選 {selectedHistoryIds.length} 筆）
                      </span>
                      <select
                        value={printConfig.columns}
                        onChange={(e) =>
                          onChangePrintConfig({ columns: Number(e.target.value) })
                        }
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        {[2, 3, 4].map((c) => (
                          <option key={c} value={c}>
                            {c} 欄
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="max-h-36 space-y-1 overflow-auto rounded-lg border border-slate-200 p-2 dark:border-slate-800">
                      {historyRecords.length === 0 ? (
                        <div className="py-3 text-center text-xs text-slate-400">
                          尚無歷史紀錄可選
                        </div>
                      ) : (
                        historyRecords.map((rec) => (
                          <label
                            key={rec.id}
                            className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <input
                              type="checkbox"
                              checked={selectedHistoryIds.includes(rec.id)}
                              onChange={() => toggleHistoryItem(rec.id)}
                              className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-500 text-brand-500"
                            />
                            <span className="truncate">{rec.title}</span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Physical dimensions in mm */}
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <label className="font-medium text-slate-700 dark:text-slate-300">
                  QR Code 列印尺寸
                </label>
                <span className="font-mono tabular-nums text-slate-500">
                  {printConfig.qrSizeMm} mm
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={150}
                step={5}
                value={printConfig.qrSizeMm}
                onChange={(e) =>
                  onChangePrintConfig({ qrSizeMm: Number(e.target.value) })
                }
                className="w-full accent-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    A4 邊距
                  </label>
                  <span className="font-mono tabular-nums text-slate-500">
                    {printConfig.pageMarginMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={30}
                  step={2}
                  value={printConfig.pageMarginMm}
                  onChange={(e) =>
                    onChangePrintConfig({ pageMarginMm: Number(e.target.value) })
                  }
                  className="w-full accent-brand-500"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    格子間距
                  </label>
                  <span className="font-mono tabular-nums text-slate-500">
                    {printConfig.cellGapMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={2}
                  value={printConfig.cellGapMm}
                  onChange={(e) =>
                    onChangePrintConfig({ cellGapMm: Number(e.target.value) })
                  }
                  className="w-full accent-brand-500"
                />
              </div>
            </div>

            {/* Print Title & Description */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                列印頁面標題（選填）
              </label>
              <input
                type="text"
                value={printConfig.title}
                onChange={(e) => onChangePrintConfig({ title: e.target.value })}
                placeholder="例如：門市 Wi-Fi 快速連線"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                列印說明文字（選填）
              </label>
              <input
                type="text"
                value={printConfig.description}
                onChange={(e) => onChangePrintConfig({ description: e.target.value })}
                placeholder="例如：開啟手機相機掃描即可自動開啟網頁"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={printConfig.showItemLabel}
                onChange={(e) =>
                  onChangePrintConfig({ showItemLabel: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-brand-500 text-brand-500"
              />
              在每個 QR Code 下方顯示項目名稱
            </label>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleBrowserPrint}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                <Printer className="h-3.5 w-3.5" />
                立即列印 A4
              </button>
              <button
                type="button"
                disabled={pdfBusy}
                onClick={handleExportPdf}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
              >
                <FileDown className="h-3.5 w-3.5" />
                {pdfBusy ? '產生中...' : '匯出 PDF'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Right: True A4 Sheet Preview (Also targeted by @media print) */}
      <div className="lg:col-span-8">
        <div className="no-print mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>A4 紙張即時排版預覽（210 × 297 mm）</span>
          <span className="font-mono tabular-nums">共 {slots.length} 個項目</span>
        </div>

        <div className="overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-950">
          <div
            className="print-only-sheet mx-auto bg-white text-slate-900 shadow-md"
            style={{
              width: '210mm',
              minHeight: '297mm',
              padding: `${printConfig.pageMarginMm}mm`,
              boxSizing: 'border-box',
            }}
          >
            {(printConfig.title.trim() || printConfig.description.trim()) && (
              <div className="mb-6 text-center">
                {printConfig.title.trim() && (
                  <h1 className="text-xl font-bold text-slate-900">
                    {printConfig.title}
                  </h1>
                )}
                {printConfig.description.trim() && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    {printConfig.description}
                  </p>
                )}
              </div>
            )}

            <div
              className="grid items-start justify-items-center"
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gap: `${printConfig.cellGapMm}mm`,
              }}
            >
              {slots.map((slot, idx) => (
                <div
                  key={`${slot.id}-${idx}`}
                  className="flex flex-col items-center justify-center text-center"
                >
                  <div
                    style={{
                      width: `${printConfig.qrSizeMm}mm`,
                      height: `${printConfig.qrSizeMm}mm`,
                      maxWidth: '100%',
                    }}
                  >
                    <QrPreviewImg
                      payload={slot.payload}
                      style={{ ...slot.style, transparentBg: false }}
                      displaySize={320}
                      transparentBg={false}
                      className="h-full w-full object-contain"
                      idPrefix={`prt-${idx}`}
                    />
                  </div>
                  {printConfig.showItemLabel && slot.title && (
                    <div className="mt-1.5 max-w-full truncate text-[11px] font-medium text-slate-800">
                      {slot.title}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

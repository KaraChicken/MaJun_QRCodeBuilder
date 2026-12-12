import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BookmarkCheck,
  Copy,
  Download,
  X,
} from 'lucide-react';
import type { ExportConfig, QrStyleConfig } from '../types/qr';
import { QrPreviewImg } from './QrPreviewImg';

interface ExportModalProps {
  open: boolean;
  isValid: boolean;
  payload: string;
  style: QrStyleConfig;
  exportConfig: ExportConfig;
  onClose: () => void;
  onChangeExportConfig: (patch: Partial<ExportConfig>) => void;
  onDownload: (format: 'png' | 'jpg' | 'svg') => void;
  onCopyImage: () => void;
  onSaveHistory: () => void;
}

export function ExportModal({
  open,
  isValid,
  payload,
  style,
  exportConfig,
  onClose,
  onChangeExportConfig,
  onDownload,
  onCopyImage,
  onSaveHistory,
}: ExportModalProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const effectiveExportPx = Math.min(
    4096,
    exportConfig.outputSize * exportConfig.resolutionScale
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="export-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.16, ease: 'easeOut' }}
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
        >
          <motion.div
            key="export-modal-panel"
            initial={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 0, y: 24, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.97 }
            }
            transition={{
              duration: prefersReduced ? 0 : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="w-full max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white p-4 shadow-xl sm:max-w-lg sm:rounded-xl sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Handle */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

            {/* Compact Header */}
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`shrink-0 rounded-lg border border-slate-200 p-1 dark:border-slate-700 ${
                    exportConfig.transparentBg && exportConfig.format !== 'jpg'
                      ? 'qr-checkerboard'
                      : 'bg-white'
                  }`}
                >
                  {isValid && payload ? (
                    <QrPreviewImg
                      payload={payload}
                      style={style}
                      displaySize={44}
                      transparentBg={
                        exportConfig.transparentBg && exportConfig.format !== 'jpg'
                      }
                      idPrefix="exp-modal"
                    />
                  ) : (
                    <div className="flex h-[44px] w-[44px] items-center justify-center text-[10px] text-slate-400">
                      無效
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h2
                    id="export-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    下載與匯出
                  </h2>
                  <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {effectiveExportPx} × {effectiveExportPx} px ·{' '}
                    {exportConfig.format.toUpperCase()} ·{' '}
                    {exportConfig.transparentBg && exportConfig.format !== 'jpg'
                      ? '透明背景'
                      : '實色背景'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="關閉下載與匯出視窗"
                className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 sm:min-h-0 sm:min-w-0 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Shared Card Container: 4 Settings in 2 Rows (Left: Filename, Transparent | Right: Size, Scale) */}
            <div className="rounded-xl border border-brand-500/20 bg-white p-3.5 shadow-[0_6px_20px_-6px_rgba(239,126,28,0.22)] sm:p-4 dark:border-brand-500/25 dark:bg-slate-950/70 dark:shadow-[0_6px_20px_-6px_rgba(239,126,28,0.18)]">
              <div className="grid grid-cols-1 gap-x-4 gap-y-3 min-[420px]:grid-cols-2">
                <div className="order-1">
                  <label
                    htmlFor="export-filename-input"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    檔案名稱
                  </label>
                  <input
                    id="export-filename-input"
                    type="text"
                    value={exportConfig.filename}
                    onChange={(e) => onChangeExportConfig({ filename: e.target.value })}
                    placeholder="qrcode"
                    className="h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-brand-500 focus:outline-none sm:h-[38px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="order-2">
                  <label
                    htmlFor="export-size-select"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    輸出尺寸
                  </label>
                  <select
                    id="export-size-select"
                    value={exportConfig.outputSize}
                    onChange={(e) =>
                      onChangeExportConfig({ outputSize: Number(e.target.value) })
                    }
                    className="h-[42px] w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-brand-500 focus:outline-none sm:h-[38px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value={256}>256 px</option>
                    <option value={512}>512 px</option>
                    <option value={1024}>1024 px</option>
                    <option value={2048}>2048 px</option>
                    <option value={4096}>4096 px</option>
                  </select>
                </div>

                <div className="order-3">
                  <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    下載透明背景
                  </span>
                  <label className="flex h-[42px] w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 sm:h-[38px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600">
                    <input
                      type="checkbox"
                      checked={exportConfig.transparentBg}
                      onChange={(e) =>
                        onChangeExportConfig({ transparentBg: e.target.checked })
                      }
                      className="h-4 w-4 shrink-0 rounded border-slate-300 accent-brand-500 text-brand-500"
                    />
                    <span className="truncate">
                      {exportConfig.transparentBg ? '已啟用透明（PNG/SVG）' : '透明背景（PNG/SVG）'}
                    </span>
                  </label>
                </div>

                <div className="order-4">
                  <label
                    htmlFor="export-scale-select"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    解析度倍率
                  </label>
                  <select
                    id="export-scale-select"
                    value={exportConfig.resolutionScale}
                    onChange={(e) =>
                      onChangeExportConfig({ resolutionScale: Number(e.target.value) })
                    }
                    className="h-[42px] w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-brand-500 focus:outline-none sm:h-[38px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value={1}>1× 標準</option>
                    <option value={2}>2× 高解析</option>
                    <option value={3}>3× 超高解析</option>
                    <option value={4}>4× 印刷級</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Streamlined Footer: Secondary Utility Actions + Format Select & Download */}
            <div className="mt-4 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  disabled={!isValid || !payload}
                  onClick={onCopyImage}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap sm:min-h-[38px] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Copy className="h-3.5 w-3.5" />
                  複製圖片
                </button>
                <button
                  type="button"
                  disabled={!isValid || !payload}
                  onClick={onSaveHistory}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap sm:min-h-[38px] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  存至紀錄
                </button>
              </div>

              <div className="flex items-stretch gap-2">
                <select
                  aria-label="選擇下載檔案格式"
                  value={exportConfig.format}
                  onChange={(e) =>
                    onChangeExportConfig({
                      format: e.target.value as ExportConfig['format'],
                    })
                  }
                  className="min-h-[44px] min-w-[110px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-brand-500 focus:outline-none sm:min-h-[38px] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="png">PNG 格式</option>
                  <option value="jpg">JPG 格式</option>
                  <option value="svg">SVG 向量</option>
                </select>
                <button
                  type="button"
                  disabled={!isValid || !payload}
                  onClick={() => onDownload(exportConfig.format)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-500 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap sm:min-h-[38px] sm:flex-none"
                >
                  <Download className="h-3.5 w-3.5" />
                  下載 {exportConfig.format.toUpperCase()}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

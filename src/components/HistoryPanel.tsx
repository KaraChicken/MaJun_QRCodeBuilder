import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDownUp,
  Download,
  Eye,
  Pencil,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { QrHistoryRecord } from '../types/qr';
import { CONTENT_TYPE_META } from '../utils/qrPayload';
import { exportQrFile } from '../utils/qrRenderer';
import { QrPreviewImg } from './QrPreviewImg';

interface HistoryPanelProps {
  records: QrHistoryRecord[];
  loading: boolean;
  onEditRecord: (record: QrHistoryRecord) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function HistoryPanel({
  records,
  loading,
  onEditRecord,
  onToggleFavorite,
  onDeleteRecord,
  onClearAll,
  onNotify,
}: HistoryPanelProps) {
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [detailRecord, setDetailRecord] = useState<QrHistoryRecord | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!detailRecord) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailRecord(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [detailRecord]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((rec) => {
      if (filterMode === 'favorites' && !rec.isFavorite) return false;
      if (!q) return true;
      const typeLabel = CONTENT_TYPE_META[rec.contentType]?.label.toLowerCase() || '';
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.rawPayload.toLowerCase().includes(q) ||
        typeLabel.includes(q)
      );
    });
    list.sort((a, b) =>
      sortOrder === 'newest' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt
    );
    return list;
  }, [records, search, sortOrder, filterMode]);

  const handleRedownload = async (rec: QrHistoryRecord, format: 'png' | 'svg') => {
    try {
      await exportQrFile(rec.rawPayload, rec.style, {
        format,
        outputSize: 1024,
        transparentBg: rec.style.transparentBg,
        filename: rec.title || 'qrcode-history',
      });
      onNotify(`已重新下載 ${format.toUpperCase()} 檔案`);
    } catch {
      onNotify('下載失敗');
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            歷史紀錄與收藏管理
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            資料皆儲存於瀏覽器本機 IndexedDB，免登入即可隨時檢視、重新編輯與下載
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {records.length > 0 &&
            (!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清空全部紀錄
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 dark:border-red-900/60 dark:bg-red-950/40">
                <span className="text-xs text-red-700 dark:text-red-300">
                  確定清空全部 {records.length} 筆？
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded bg-red-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-red-700"
                >
                  確認
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded px-2 py-0.5 text-xs text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  取消
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋標題、內容或類型..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-brand-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              全部 ({records.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('favorites')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                filterMode === 'favorites'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Star className="h-3 w-3" />
              已收藏 ({records.filter((r) => r.isFavorite).length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            {sortOrder === 'newest' ? '最新日期優先' : '最舊日期優先'}
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-14 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {records.length === 0
            ? '尚無歷史紀錄。於產生器下載 QR Code 或點擊「保存紀錄」後將會出現在此處。'
            : '找不到符合條件的歷史紀錄。'}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="flex items-start gap-3.5 rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
            >
              <div className="shrink-0 rounded-lg border border-slate-100 bg-white p-1.5 dark:border-slate-800">
                <QrPreviewImg
                  payload={rec.rawPayload}
                  style={rec.style}
                  displaySize={76}
                  idPrefix={`hist-${rec.id.slice(0, 6)}`}
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {rec.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(rec.id)}
                    aria-label={rec.isFavorite ? '取消收藏' : '加入收藏'}
                    className={`shrink-0 rounded p-1 transition-colors ${
                      rec.isFavorite
                        ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                        : 'text-slate-300 hover:text-amber-500 dark:text-slate-600'
                    }`}
                  >
                    <Star
                      className="h-4 w-4"
                      fill={rec.isFavorite ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{CONTENT_TYPE_META[rec.contentType]?.shortLabel || rec.contentType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatTime(rec.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">容錯 {rec.style.errorCorrectionLevel}</span>
                </div>

                <p className="mt-1 truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {rec.rawPayload}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDetailRecord(rec)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Eye className="h-3 w-3" />
                    詳細
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditRecord(rec)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-brand-700 hover:bg-brand-50 dark:border-slate-700 dark:text-brand-400 dark:hover:bg-brand-950/40"
                  >
                    <Pencil className="h-3 w-3" />
                    重新編輯
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRedownload(rec, 'png')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3 w-3" />
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRedownload(rec, 'svg')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3 w-3" />
                    SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    aria-label="刪除此紀錄"
                    className="ml-auto inline-flex items-center rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {detailRecord && (
          <motion.div
            key="history-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
            onClick={() => setDetailRecord(null)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              key="history-detail-panel"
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
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 sm:hidden dark:bg-slate-700" />

              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                  {detailRecord.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setDetailRecord(null)}
                  aria-label="關閉詳細內容"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:min-h-0 sm:min-w-0 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-4 flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950">
                <QrPreviewImg
                  payload={detailRecord.rawPayload}
                  style={detailRecord.style}
                  displaySize={180}
                  idPrefix="detail-modal"
                />
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-slate-500 dark:text-slate-400">
                  <span>類型：{CONTENT_TYPE_META[detailRecord.contentType]?.label}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    建立於 {formatTime(detailRecord.createdAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    樣式 {detailRecord.style.dotStyle} / 容錯 {detailRecord.style.errorCorrectionLevel}
                  </span>
                </div>

                <div>
                  <div className="mb-1 font-medium text-slate-700 dark:text-slate-300">
                    完整原始編碼內容
                  </div>
                  <pre className="max-h-36 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] break-all whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                    {detailRecord.rawPayload}
                  </pre>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onEditRecord(detailRecord);
                    setDetailRecord(null);
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 sm:min-h-0 sm:w-auto"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  載入到產生器編輯
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

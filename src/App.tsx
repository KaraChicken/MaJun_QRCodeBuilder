import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Moon, Sun } from 'lucide-react';
import { BatchPanel } from './components/BatchPanel';
import { CenterPreviewStage } from './components/CenterPreviewStage';
import { ContentEditor } from './components/ContentEditor';
import { ExportAndTemplatePanel } from './components/ExportAndTemplatePanel';
import { ExportModal } from './components/ExportModal';
import { HistoryPanel } from './components/HistoryPanel';
import { PrintPanel } from './components/PrintPanel';
import { ScannerPanel } from './components/ScannerPanel';
import { StyleCustomizer } from './components/StyleCustomizer';
import type {
  AppWorkspaceTab,
  ContentType,
  ExportConfig,
  PreviewBgMode,
  PrintConfig,
  QrContentData,
  QrHistoryRecord,
  QrStyleConfig,
  QrTemplate,
} from './types/qr';
import {
  clearAllHistoryRecords,
  deleteHistoryRecord,
  getAllHistoryRecords,
  toggleHistoryFavorite,
  upsertHistoryRecord,
} from './utils/historyDb';
import {
  buildQrPayload,
  detectContentType,
  getContentSummaryTitle,
  getDefaultContentData,
  getEmptyContentData,
  validateContent,
} from './utils/qrPayload';
import { analyzeQrQuality, applyAutoFixToStyle } from './utils/qrQuality';
import {
  copyQrImageToClipboard,
  exportQrFile,
  getQrMatrixInfo,
} from './utils/qrRenderer';
import {
  loadCustomTemplates,
  loadThemePreference,
  loadWorkspaceState,
  saveCustomTemplates,
  saveThemePreference,
  saveWorkspaceState,
} from './utils/storage';
import { BUILTIN_TEMPLATES, generateRandomStyle, getDefaultStyle } from './utils/templates';

const DEFAULT_EXPORT_CONFIG: ExportConfig = {
  format: 'png',
  outputSize: 1024,
  resolutionScale: 1,
  transparentBg: false,
  filename: 'qrcode',
};

const DEFAULT_PRINT_CONFIG: PrintConfig = {
  mode: 'single',
  source: 'current',
  copiesPerPage: 6,
  columns: 2,
  qrSizeMm: 65,
  pageMarginMm: 16,
  cellGapMm: 8,
  title: '',
  description: '',
  showItemLabel: true,
};

const NAV_ITEMS: { id: AppWorkspaceTab; label: string }[] = [
  { id: 'generator', label: '產生器' },
  { id: 'scanner', label: '圖片解碼' },
  { id: 'batch', label: '批次產生' },
  { id: 'history', label: '歷史紀錄' },
  { id: 'print', label: '列印排版' },
];

export default function App() {
  const initialSaved = useMemo(() => loadWorkspaceState(), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [activeTab, setActiveTab] = useState<AppWorkspaceTab>('generator');
  const [leftInspectorTab, setLeftInspectorTab] = useState<'content' | 'style'>('content');
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const [contentType, setContentType] = useState<ContentType>(
    initialSaved?.contentType || 'url'
  );
  const [contentData, setContentData] = useState<QrContentData>(() => ({
    ...getDefaultContentData(),
    ...(initialSaved?.contentData || {}),
  }));
  const [style, setStyle] = useState<QrStyleConfig>(() => {
    const base = {
      ...getDefaultStyle(),
      ...(initialSaved?.style || {}),
    };
    try {
      const migrated = localStorage.getItem('qr_studio_qr_fg_brand_v1');
      if (!migrated) {
        localStorage.setItem('qr_studio_qr_fg_brand_v1', '1');
        return { ...base, fgColor: '#ef7e1c' };
      }
    } catch {
      // ignore
    }
    return base;
  });
  const [exportConfig, setExportConfig] = useState<ExportConfig>(() => ({
    ...DEFAULT_EXPORT_CONFIG,
    ...(initialSaved?.exportConfig || {}),
  }));
  const [previewBg, setPreviewBg] = useState<PreviewBgMode>(() => {
    const saved = initialSaved?.previewBg as string | undefined;
    if (!saved || saved === 'brand') return 'white';
    return saved as PreviewBgMode;
  });
  const [printConfig, setPrintConfig] = useState<PrintConfig>(() => ({
    ...DEFAULT_PRINT_CONFIG,
    ...(initialSaved?.printConfig || {}),
  }));

  const [customTemplates, setCustomTemplates] = useState<QrTemplate[]>(() =>
    loadCustomTemplates()
  );
  const [historyRecords, setHistoryRecords] = useState<QrHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2800);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveThemePreference(theme);
  }, [theme]);

  // Persist workspace settings to LocalStorage
  useEffect(() => {
    saveWorkspaceState({
      contentType,
      contentData,
      style,
      exportConfig,
      previewBg,
      printConfig,
    });
  }, [contentType, contentData, style, exportConfig, previewBg, printConfig]);

  // Load IndexedDB history on mount
  useEffect(() => {
    let active = true;
    getAllHistoryRecords()
      .then((rows) => {
        if (active) setHistoryRecords(rows);
      })
      .catch(() => {
        // ignore if IndexedDB unavailable
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const payload = useMemo(
    () => buildQrPayload(contentType, contentData),
    [contentType, contentData]
  );

  const validation = useMemo(
    () => validateContent(contentType, contentData, payload),
    [contentType, contentData, payload]
  );

  const matrixInfo = useMemo(
    () =>
      validation.valid && payload
        ? getQrMatrixInfo(payload, style.errorCorrectionLevel)
        : null,
    [validation.valid, payload, style.errorCorrectionLevel]
  );

  const effectiveExportPx = Math.min(
    4096,
    exportConfig.outputSize * exportConfig.resolutionScale
  );

  const quality = useMemo(
    () =>
      analyzeQrQuality(
        style,
        matrixInfo?.moduleCount || 25,
        effectiveExportPx
      ),
    [style, matrixInfo?.moduleCount, effectiveExportPx]
  );

  const allTemplates = useMemo(
    () => [...BUILTIN_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const summaryTitle = useMemo(
    () => getContentSummaryTitle(contentType, contentData, payload),
    [contentType, contentData, payload]
  );

  const handleSaveToHistory = useCallback(
    async (silent = false) => {
      if (!validation.valid || !payload) {
        if (!silent) notify('請先輸入有效的 QR Code 內容');
        return;
      }
      const now = Date.now();
      const record: QrHistoryRecord = {
        id: `qr-${now}-${Math.random().toString(36).slice(2, 7)}`,
        title: summaryTitle,
        contentType,
        contentData: { ...contentData },
        rawPayload: payload,
        style: { ...style },
        createdAt: now,
        updatedAt: now,
        isFavorite: false,
      };
      try {
        await upsertHistoryRecord(record);
        setHistoryRecords((prev) => [record, ...prev]);
        if (!silent) notify('已保存至本機歷史紀錄');
      } catch {
        if (!silent) notify('無法寫入 IndexedDB 歷史紀錄');
      }
    },
    [validation.valid, payload, summaryTitle, contentType, contentData, style, notify]
  );

  const handleDownload = async (format: 'png' | 'jpg' | 'svg') => {
    if (!validation.valid || !payload) {
      notify('請先輸入有效的 QR Code 內容');
      return;
    }
    try {
      const useTransparent = format === 'jpg' ? false : exportConfig.transparentBg;
      await exportQrFile(payload, style, {
        format,
        outputSize: effectiveExportPx,
        transparentBg: useTransparent,
        filename: exportConfig.filename || 'qrcode',
      });
      if (format === 'jpg' && exportConfig.transparentBg) {
        notify('已下載 JPG（JPG 不支援透明背景，已自動填充底色）');
      } else {
        notify(`已匯出 ${format.toUpperCase()}（${effectiveExportPx}×${effectiveExportPx} px）`);
      }
      // Save record automatically if latest record isn't identical
      const latest = historyRecords[0];
      if (!latest || latest.rawPayload !== payload || JSON.stringify(latest.style) !== JSON.stringify(style)) {
        await handleSaveToHistory(true);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : '匯出失敗');
    }
  };

  const handleCopyImage = async () => {
    if (!validation.valid || !payload) return;
    try {
      await copyQrImageToClipboard(
        payload,
        style,
        effectiveExportPx,
        exportConfig.transparentBg
      );
      notify('已複製 QR Code 圖片至剪貼簿');
    } catch (err) {
      notify(err instanceof Error ? err.message : '複製圖片失敗');
    }
  };

  const handleSaveCustomTemplate = (name: string) => {
    const newTpl: QrTemplate = {
      id: `custom-${Date.now()}`,
      name,
      category: '自訂',
      description: `自訂樣式（${style.dotStyle} · 容錯 ${style.errorCorrectionLevel}）`,
      isBuiltin: false,
      style: { ...style },
      createdAt: Date.now(),
    };
    const next = [newTpl, ...customTemplates];
    setCustomTemplates(next);
    saveCustomTemplates(next);
    notify(`已儲存自訂範本「${name}」`);
  };

  const handleDeleteCustomTemplate = (id: string) => {
    const next = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(next);
    saveCustomTemplates(next);
    notify('已刪除自訂範本');
  };

  const handleImportDecodedToGenerator = (rawText: string) => {
    const detected = detectContentType(rawText);
    if (detected) {
      setContentType(detected.type);
      setContentData((prev) => ({ ...prev, ...detected.patch }));
      notify(`已將掃描結果（${detected.label}）載入產生器`);
    } else {
      setContentType('text');
      setContentData((prev) => ({ ...prev, text: rawText }));
      notify('已將掃描結果載入產生器');
    }
    setActiveTab('generator');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: Brand wordmark — 5 single-line nav links — Primary action */}
      <header className="no-print bg-brand-500 text-white shadow-sm dark:border-b dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('generator');
            }}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 dark:text-slate-100"
          >
            碼匠 QR Studio
          </a>

          <nav
            aria-label="主導覽"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-white font-semibold text-white dark:border-brand-400 dark:text-brand-400'
                      : 'border-transparent text-white/85 hover:text-white dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? '切換深色模式' : '切換淺色模式'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/15 text-white transition-colors hover:bg-white/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setExportModalOpen(true)}
              disabled={!validation.valid || !payload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-brand-500 dark:text-white dark:hover:bg-brand-600"
            >
              <Download className="h-3.5 w-3.5" />
              下載與匯出
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Compact Navigation Strip */}
        <div className="flex gap-1 overflow-x-auto border-t border-white/20 bg-brand-600/35 px-4 py-2 md:hidden dark:border-slate-800 dark:bg-slate-900">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white font-semibold text-brand-700 dark:bg-brand-500 dark:text-white'
                    : 'text-white/90 hover:bg-white/15 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Workspace Container */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {activeTab === 'generator' && (
          <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Content & Appearance Inspector */}
            <div className="space-y-3 lg:col-span-4">
              <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setLeftInspectorTab('content')}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    leftInspectorTab === 'content'
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  01. 內容類型與資料
                </button>
                <button
                  type="button"
                  onClick={() => setLeftInspectorTab('style')}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    leftInspectorTab === 'style'
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  02. 外觀設計與 Logo
                </button>
              </div>

              {leftInspectorTab === 'content' ? (
                <ContentEditor
                  contentType={contentType}
                  contentData={contentData}
                  validation={validation}
                  onChangeType={setContentType}
                  onChangeData={(patch) =>
                    setContentData((prev) => ({ ...prev, ...patch }))
                  }
                  onClearContent={() => {
                    setContentData(getEmptyContentData());
                    notify('已清空全部輸入內容');
                  }}
                  onNotify={notify}
                />
              ) : (
                <StyleCustomizer
                  style={style}
                  onChangeStyle={(patch) =>
                    setStyle((prev) => ({ ...prev, ...patch }))
                  }
                  onResetStyle={() => {
                    setStyle(getDefaultStyle());
                    notify('已重設為預設外觀');
                  }}
                  onRandomStyle={() => {
                    setStyle((prev) => generateRandomStyle(prev));
                    notify('已套用隨機搭配樣式');
                  }}
                  onNotify={notify}
                />
              )}
            </div>

            {/* Center Column: Dominant Live Preview Stage & Quality Checker */}
            <div className="lg:sticky lg:top-5 lg:col-span-4 xl:col-span-5">
              <CenterPreviewStage
                payload={payload}
                isValid={validation.valid}
                style={style}
                matrixInfo={matrixInfo}
                quality={quality}
                previewBg={previewBg}
                onChangePreviewBg={setPreviewBg}
                onAutoFixQuality={() => {
                  setStyle((prev) => applyAutoFixToStyle(prev));
                  notify('已自動調整對比度、留白與容錯等級為安全規範');
                }}
              />
            </div>

            {/* Right Column: Style Templates */}
            <div className="lg:col-span-4 xl:col-span-3">
              <ExportAndTemplatePanel
                templates={allTemplates}
                onApplyTemplate={(tpl) => {
                  setStyle((prev) => ({
                    ...tpl.style,
                    logoDataUrl:
                      prev.logoDataUrl && tpl.category !== 'Logo'
                        ? prev.logoDataUrl
                        : tpl.style.logoDataUrl,
                  }));
                  notify(`已套用範本「${tpl.name}」`);
                }}
                onSaveCustomTemplate={handleSaveCustomTemplate}
                onDeleteCustomTemplate={handleDeleteCustomTemplate}
                onNotify={notify}
              />
            </div>
          </div>
        )}

        {activeTab === 'scanner' && (
          <ScannerPanel
            onImportDecoded={handleImportDecodedToGenerator}
            onNotify={notify}
          />
        )}

        {activeTab === 'batch' && (
          <BatchPanel currentGeneratorStyle={style} onNotify={notify} />
        )}

        {activeTab === 'history' && (
          <HistoryPanel
            records={historyRecords}
            loading={historyLoading}
            onEditRecord={(rec) => {
              setContentType(rec.contentType);
              setContentData({ ...getEmptyContentData(), ...rec.contentData });
              setStyle({ ...getDefaultStyle(), ...rec.style });
              setActiveTab('generator');
              notify(`已載入「${rec.title}」至產生器`);
            }}
            onToggleFavorite={async (id) => {
              const nextVal = await toggleHistoryFavorite(id);
              setHistoryRecords((prev) =>
                prev.map((r) => (r.id === id ? { ...r, isFavorite: nextVal } : r))
              );
              notify(nextVal ? '已加入收藏' : '已取消收藏');
            }}
            onDeleteRecord={async (id) => {
              await deleteHistoryRecord(id);
              setHistoryRecords((prev) => prev.filter((r) => r.id !== id));
              notify('已刪除該筆紀錄');
            }}
            onClearAll={async () => {
              await clearAllHistoryRecords();
              setHistoryRecords([]);
              notify('已清空全部歷史紀錄');
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'print' && (
          <PrintPanel
            currentPayload={payload}
            currentTitle={summaryTitle}
            currentStyle={style}
            historyRecords={historyRecords}
            printConfig={printConfig}
            onChangePrintConfig={(patch) =>
              setPrintConfig((prev) => ({ ...prev, ...patch }))
            }
            onNotify={notify}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print mx-auto max-w-[1440px] border-t border-slate-200 px-4 py-5 text-xs text-slate-500 sm:px-6 dark:border-slate-800 dark:text-slate-400">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>碼匠 QR Studio · 純瀏覽器本機運作，無需帳號與伺服器</span>
          <span>設定儲存於 LocalStorage · 歷史紀錄儲存於 IndexedDB</span>
        </div>
      </footer>

      {/* Export & Download Modal */}
      <ExportModal
        open={exportModalOpen}
        isValid={validation.valid}
        payload={payload}
        style={style}
        exportConfig={exportConfig}
        onClose={() => setExportModalOpen(false)}
        onChangeExportConfig={(patch) =>
          setExportConfig((prev) => ({ ...prev, ...patch }))
        }
        onDownload={handleDownload}
        onCopyImage={handleCopyImage}
        onSaveHistory={() => handleSaveToHistory(false)}
      />

      {/* Non-blocking Toast */}
      {toastMsg && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-100 dark:text-slate-900"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

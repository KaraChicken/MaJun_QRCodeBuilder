import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PreviewBgMode, QualityReport, QrStyleConfig } from '../types/qr';
import type { QrMatrixInfo } from '../utils/qrRenderer';
import { QrPreviewImg } from './QrPreviewImg';

interface CenterPreviewStageProps {
  payload: string;
  isValid: boolean;
  style: QrStyleConfig;
  matrixInfo: QrMatrixInfo | null;
  quality: QualityReport;
  previewBg: PreviewBgMode;
  onChangePreviewBg: (mode: PreviewBgMode) => void;
  onAutoFixQuality: () => void;
}

export function CenterPreviewStage({
  payload,
  isValid,
  style,
  matrixInfo,
  quality,
  previewBg,
  onChangePreviewBg,
  onAutoFixQuality,
}: CenterPreviewStageProps) {
  const [zoom, setZoom] = useState(1);
  const [showRawPayload, setShowRawPayload] = useState(false);

  const stageBgCls =
    previewBg === 'checkerboard'
      ? 'qr-checkerboard'
      : previewBg === 'dark'
        ? 'bg-slate-900'
        : previewBg === 'light'
          ? 'bg-slate-100 dark:bg-slate-800'
          : 'bg-white';

  const scaledDisplaySize = Math.round(style.size * zoom);
  const hasAutoFixable = quality.issues.some((i) => i.canAutoFix);

  return (
    <div className="space-y-4">
      {/* Central Preview Canvas */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            即時預覽舞台
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Preview Background Switcher */}
            <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(
                [
                  { id: 'white', label: '純白' },
                  { id: 'checkerboard', label: '透明格' },
                  { id: 'light', label: '淺灰' },
                  { id: 'dark', label: '深色' },
                ] as { id: PreviewBgMode; label: string }[]
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => onChangePreviewBg(bg.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    previewBg === bg.id
                      ? 'bg-brand-500 font-semibold text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                aria-label="縮小預覽"
                className="rounded-md p-1 text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-1.5 font-mono text-[11px] tabular-nums text-slate-700 hover:text-brand-700 dark:text-slate-200 dark:hover:text-brand-400"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}
                aria-label="放大預覽"
                className="rounded-md p-1 text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Focal Preview Viewport */}
        <div
          className={`flex min-h-[340px] items-center justify-center overflow-auto rounded-xl border border-slate-200 p-6 transition-colors dark:border-slate-800 ${stageBgCls}`}
        >
          {isValid && payload ? (
            <div className="shrink-0 shadow-sm">
              <QrPreviewImg
                payload={payload}
                style={style}
                displaySize={scaledDisplaySize}
                idPrefix="live-main"
              />
            </div>
          ) : (
            <div className="text-center text-xs text-slate-400 dark:text-slate-500">
              請在左側輸入有效內容以即時產生 QR Code
            </div>
          )}
        </div>

        {/* Metadata strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono tabular-nums">
              {style.size}×{style.size} px
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {matrixInfo
                ? `${matrixInfo.moduleCount}×${matrixInfo.moduleCount} 模組 (V${matrixInfo.version})`
                : '未產生'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              容錯 {style.errorCorrectionLevel} ({quality.maxEccPct}%)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowRawPayload((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline whitespace-nowrap shrink-0 dark:text-brand-400"
          >
            {showRawPayload ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> 隱藏內容
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> 檢視原始內容
              </>
            )}
          </button>
        </div>

        {showRawPayload && (
          <pre className="mt-2.5 max-h-28 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] break-all whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            {payload || '（空白）'}
          </pre>
        )}
      </section>

      {/* Quality Check Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {quality.status === 'good' ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <ShieldAlert
                className={`h-4 w-4 ${
                  quality.status === 'risk'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
            )}
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              QR Code 品質檢查
            </h3>
          </div>
          {hasAutoFixable && (
            <button
              type="button"
              onClick={onAutoFixQuality}
              className="inline-flex items-center gap-1 rounded-md bg-brand-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-600 whitespace-nowrap shrink-0"
            >
              <Wrench className="h-3 w-3" />
              一鍵安全修正
            </button>
          )}
        </div>

        <div className="mb-3 grid grid-cols-3 gap-2 border-b border-slate-100 pb-3 text-xs dark:border-slate-800">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">前景/背景對比</div>
            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {quality.contrastRatio.toFixed(1)} : 1
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Logo 遮蔽率</div>
            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {quality.logoAreaPct.toFixed(1)}% / {quality.maxEccPct}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">單模組像素</div>
            <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {quality.modulePixelSize.toFixed(1)} px
            </div>
          </div>
        </div>

        <ul className="space-y-2">
          {quality.issues.map((issue) => (
            <li
              key={issue.id}
              className={`rounded-lg px-3 py-2 text-xs ${
                issue.level === 'error'
                  ? 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                  : issue.level === 'warning'
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                    : issue.level === 'pass'
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'bg-slate-50 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium">
                {issue.level === 'pass' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{issue.title}</span>
              </div>
              <p className="mt-0.5 text-[11px] opacity-90">{issue.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

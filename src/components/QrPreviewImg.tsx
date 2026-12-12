import { useMemo } from 'react';
import type { QrStyleConfig } from '../types/qr';
import { renderQrSvgString } from '../utils/qrRenderer';

interface QrPreviewImgProps {
  payload: string;
  style: QrStyleConfig;
  displaySize?: number;
  transparentBg?: boolean;
  alt?: string;
  className?: string;
  idPrefix?: string;
}

export function QrPreviewImg({
  payload,
  style,
  displaySize,
  transparentBg,
  alt = 'QR Code 預覽',
  className = '',
  idPrefix = 'prev',
}: QrPreviewImgProps) {
  const dataUri = useMemo(() => {
    try {
      const svg = renderQrSvgString(payload, style, {
        outputSize: displaySize ?? style.size,
        transparentBg: transparentBg ?? style.transparentBg,
        idPrefix,
      });
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch {
      return '';
    }
  }, [payload, style, displaySize, transparentBg, idPrefix]);

  if (!dataUri) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 ${className}`}
        style={{ width: displaySize ?? style.size, height: displaySize ?? style.size }}
      >
        無法產生 QR Code（內容過長或格式錯誤）
      </div>
    );
  }

  return (
    <img
      src={dataUri}
      alt={alt}
      referrerPolicy="no-referrer"
      width={displaySize ?? style.size}
      height={displaySize ?? style.size}
      className={`block select-none ${className}`}
    />
  );
}

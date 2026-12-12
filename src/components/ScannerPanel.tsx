import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Check,
  Copy,
  ExternalLink,
  ImageUp,
  Trash2,
  Wand2,
} from 'lucide-react';
import { detectContentType } from '../utils/qrPayload';

interface ScannerPanelProps {
  onImportDecoded: (rawText: string) => void;
  onNotify: (msg: string) => void;
}

function extractUrl(text: string): string | null {
  const trimmed = text.trim();
  if (/^https?:\/\/\S+/i.test(trimmed)) return trimmed;
  if (/^www\.\S+/i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

export function ScannerPanel({ onImportDecoded, onNotify }: ScannerPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [decodedText, setDecodedText] = useState<string>('');
  const [decodedSource, setDecodedSource] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const decodeImageFile = async (file: File) => {
    const url = URL.createObjectURL(file);
    setUploadedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('無法載入圖片'));
        el.src = url;
      });

      const canvas = canvasRef.current || document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('無法建立解碼畫布');

      // Try multiple scales for optimal jsQR detection on high-res or small photos
      const maxDims = [1200, 800, 1800, 500];
      let found: string | null = null;

      for (const maxDim of maxDims) {
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.width = w;
        canvas.height = h;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const result = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (result && result.data) {
          found = result.data;
          break;
        }
      }

      if (found) {
        setDecodedText(found);
        setDecodedSource(`圖片解碼：${file.name || '剪貼簿圖片'}`);
        onNotify('成功從圖片解碼 QR Code');
      } else {
        setDecodedText('');
        setDecodedSource('');
        onNotify('未在圖片中偵測到可辨識的 QR Code，請嘗試裁切或提供更清晰的圖片。');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '圖片解碼失敗');
    }
  };

  const handlePasteImage = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          decodeImageFile(file);
          return;
        }
      }
    }
  };

  const handleCopyDecoded = async () => {
    if (!decodedText) return;
    try {
      await navigator.clipboard.writeText(decodedText);
      setCopied(true);
      onNotify('已複製解碼內容');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('無法存取剪貼簿，請手動選取複製');
    }
  };

  const handleClear = () => {
    if (uploadedPreviewUrl) URL.revokeObjectURL(uploadedPreviewUrl);
    setUploadedPreviewUrl(null);
    setDecodedText('');
    setDecodedSource('');
  };

  const detectedInfo = decodedText ? detectContentType(decodedText) : null;
  const detectedUrl = decodedText ? extractUrl(decodedText) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12" onPaste={handlePasteImage}>
      {/* Left: Image Upload & Drag/Drop Decoder */}
      <div className="lg:col-span-7">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                上傳圖片解碼 QR Code
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                純瀏覽器本機圖片解析，支援拖曳檔案、選擇圖片或直接 Ctrl+V 貼上截圖
              </p>
            </div>

            {uploadedPreviewUrl && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清除圖片
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) decodeImageFile(f);
              e.target.value = '';
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) decodeImageFile(f);
            }}
            className={`flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragActive
                ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30'
                : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/30'
            }`}
          >
            {uploadedPreviewUrl ? (
              <img
                src={uploadedPreviewUrl}
                alt="已上傳待解碼圖片"
                referrerPolicy="no-referrer"
                className="max-h-56 rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-slate-700"
              />
            ) : (
              <ImageUp className="h-10 w-10 text-slate-400" />
            )}

            <div className="text-xs text-slate-600 dark:text-slate-300">
              拖曳含有 QR Code 的圖片到此處、使用 Ctrl+V 貼上截圖，或點擊按鈕選取圖檔
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600"
            >
              <ImageUp className="h-3.5 w-3.5" />
              {uploadedPreviewUrl ? '更換其他圖片' : '選擇圖片檔案'}
            </button>
          </div>

          <canvas ref={canvasRef} className="hidden" />
        </section>
      </div>

      {/* Right: Decoded Output */}
      <div className="lg:col-span-5">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              解碼結果
            </h2>
            {decodedSource && (
              <span className="truncate max-w-[200px] text-xs text-slate-500 dark:text-slate-400">
                {decodedSource}
              </span>
            )}
          </div>

          {!decodedText ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-14 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              尚未解碼任何 QR Code。請在左側上傳圖片檔案或貼上截圖。
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>辨識類型：{detectedInfo?.label || '純文字'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{decodedText.length} 字元</span>
                {detectedUrl && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      已偵測為有效網址
                    </span>
                  </>
                )}
              </div>

              <pre className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs break-all whitespace-pre-wrap text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
                {decodedText}
              </pre>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyDecoded}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? '已複製內容' : '一鍵複製內容'}
                </button>

                {detectedUrl && (
                  <a
                    href={detectedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-600"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    開啟解碼網址
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onImportDecoded(decodedText)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  帶入產生器編輯
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

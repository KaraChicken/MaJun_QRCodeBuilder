import { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Shapes,
  Shuffle,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CornerEyeStyle,
  CornerFrameStyle,
  DotStyle,
  ErrorCorrectionLevel,
  GradientType,
  QrStyleConfig,
} from '../types/qr';
import { readImageFileAsDataUrl } from '../utils/imageFile';
import { SAMPLE_BRAND_LOGO_DATA_URL } from '../utils/templates';

interface StyleCustomizerProps {
  style: QrStyleConfig;
  onChangeStyle: (patch: Partial<QrStyleConfig>) => void;
  onResetStyle: () => void;
  onRandomStyle: () => void;
  onNotify: (msg: string) => void;
}

type StyleTab = 'colors' | 'shapes' | 'media';

export function StyleCustomizer({
  style,
  onChangeStyle,
  onResetStyle,
  onRandomStyle,
  onNotify,
}: StyleCustomizerProps) {
  const [activeTab, setActiveTab] = useState<StyleTab>('colors');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 480);
      onChangeStyle({
        logoDataUrl: dataUrl,
        errorCorrectionLevel:
          style.errorCorrectionLevel === 'L' || style.errorCorrectionLevel === 'M'
            ? 'H'
            : style.errorCorrectionLevel,
      });
      onNotify('Logo 上傳成功，已自動確保高容錯設定');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Logo 讀取失敗');
    }
  };

  const handleUploadBg = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 900);
      onChangeStyle({ bgImageDataUrl: dataUrl });
      onNotify('背景圖片已套用');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '背景圖片讀取失敗');
    }
  };

  const labelCls = 'mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300';
  const segBtn = (active: boolean) =>
    `flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
      active
        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
    }`;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            外觀細節設定
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            調整色彩漸層、模組幾何、Logo 與背景圖片
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomStyle}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Shuffle className="h-3.5 w-3.5 text-brand-500 dark:text-brand-400" />
            隨機
          </button>
          <button
            type="button"
            onClick={onResetStyle}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重設
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setActiveTab('colors')}
          className={segBtn(activeTab === 'colors')}
        >
          <span className="inline-flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5" />
            顏色漸層
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('shapes')}
          className={segBtn(activeTab === 'shapes')}
        >
          <span className="inline-flex items-center gap-1.5">
            <Shapes className="h-3.5 w-3.5" />
            圖案定位角
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('media')}
          className={segBtn(activeTab === 'media')}
        >
          <span className="inline-flex items-center gap-1.5">
            <ImageIcon className="h-3.5 w-3.5" />
            Logo 背景
          </span>
        </button>
      </div>

      {/* TAB 1: Colors & Gradient */}
      {activeTab === 'colors' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div>
              <label className={labelCls}>前景顏色</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={style.fgColor}
                  onChange={(e) => onChangeStyle({ fgColor: e.target.value })}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                />
                <input
                  type="text"
                  value={style.fgColor}
                  onChange={(e) => onChangeStyle({ fgColor: e.target.value })}
                  className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  背景顏色
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={style.transparentBg}
                    onChange={(e) => onChangeStyle({ transparentBg: e.target.checked })}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-500 text-brand-500"
                  />
                  透明
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={style.transparentBg}
                  value={style.bgColor}
                  onChange={(e) => onChangeStyle({ bgColor: e.target.value })}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-slate-200 bg-transparent p-0.5 disabled:opacity-40 dark:border-slate-700"
                />
                <input
                  type="text"
                  disabled={style.transparentBg}
                  value={style.transparentBg ? 'TRANSPARENT' : style.bgColor}
                  onChange={(e) => onChangeStyle({ bgColor: e.target.value })}
                  className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className={labelCls}>漸層顏色設定</label>
            <div className="mb-3 flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
              {(['none', 'linear', 'radial'] as GradientType[]).map((gt) => (
                <button
                  key={gt}
                  type="button"
                  onClick={() => onChangeStyle({ gradientType: gt })}
                  className={segBtn(style.gradientType === gt)}
                >
                  {gt === 'none' ? '單色' : gt === 'linear' ? '線性漸層' : '放射漸層'}
                </button>
              ))}
            </div>

            {style.gradientType !== 'none' && (
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>漸層第二色</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={style.gradientColor2}
                      onChange={(e) => onChangeStyle({ gradientColor2: e.target.value })}
                      className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      value={style.gradientColor2}
                      onChange={(e) => onChangeStyle({ gradientColor2: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs uppercase text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>
                {style.gradientType === 'linear' && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        漸層角度
                      </label>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {style.gradientAngle}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={15}
                      value={style.gradientAngle}
                      onChange={(e) =>
                        onChangeStyle({ gradientAngle: Number(e.target.value) })
                      }
                      className="w-full accent-brand-500"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Shapes, Corner Styles, Size, Margin, ECC */}
      {activeTab === 'shapes' && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className={labelCls}>資料圖案樣式</label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
                {(
                  [
                    { id: 'square', label: '方形' },
                    { id: 'rounded', label: '圓角' },
                    { id: 'dots', label: '圓點' },
                  ] as { id: DotStyle; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ dotStyle: item.id })}
                    className={segBtn(style.dotStyle === item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>定位角外框樣式</label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
                {(
                  [
                    { id: 'square', label: '方形' },
                    { id: 'rounded', label: '圓角' },
                    { id: 'circle', label: '圓形' },
                  ] as { id: CornerFrameStyle; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ cornerFrameStyle: item.id })}
                    className={segBtn(style.cornerFrameStyle === item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>定位角內部樣式</label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
                {(
                  [
                    { id: 'square', label: '方形' },
                    { id: 'rounded', label: '圓角' },
                    { id: 'circle', label: '圓點' },
                  ] as { id: CornerEyeStyle; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeStyle({ cornerEyeStyle: item.id })}
                    className={segBtn(style.cornerEyeStyle === item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  預覽尺寸
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {style.size} px
                </span>
              </div>
              <input
                type="range"
                min={160}
                max={420}
                step={10}
                value={style.size}
                onChange={(e) => onChangeStyle({ size: Number(e.target.value) })}
                className="w-full accent-brand-500"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  四周留白邊距（Quiet Zone）
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {style.margin} 模組
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={style.margin}
                onChange={(e) => onChangeStyle({ margin: Number(e.target.value) })}
                className="w-full accent-brand-500"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className={labelCls}>錯誤修正等級（ECC）</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'L', desc: '7%' },
                  { id: 'M', desc: '15%' },
                  { id: 'Q', desc: '25%' },
                  { id: 'H', desc: '30%' },
                ] as { id: ErrorCorrectionLevel; desc: string }[]
              ).map((lvl) => {
                const active = style.errorCorrectionLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onChangeStyle({ errorCorrectionLevel: lvl.id })}
                    className={`rounded-lg border px-1.5 py-2 text-center transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-400'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300'
                    }`}
                  >
                    <div className="font-mono text-xs font-semibold">{lvl.id}</div>
                    <div className="font-mono text-[11px] opacity-80">{lvl.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Logo & Background Image */}
      {activeTab === 'media' && (
        <div className="space-y-5">
          {/* Center Logo */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                中央品牌 Logo
              </label>
              {style.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => onChangeStyle({ logoDataUrl: null })}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline dark:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                  移除
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleUploadLogo(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                上傳 Logo
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeStyle({
                    logoDataUrl: SAMPLE_BRAND_LOGO_DATA_URL,
                    errorCorrectionLevel: 'H',
                  })
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                示範 Logo
              </button>

              {style.logoDataUrl && (
                <img
                  src={style.logoDataUrl}
                  alt="已上傳 Logo"
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
            </div>

            {style.logoDataUrl && (
              <div className="mt-3.5 space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Logo 大小比例
                    </label>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {Math.round(style.logoSizeRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.12}
                    max={0.34}
                    step={0.01}
                    value={style.logoSizeRatio}
                    onChange={(e) =>
                      onChangeStyle({ logoSizeRatio: Number(e.target.value) })
                    }
                    className="w-full accent-brand-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Logo 圓角設定
                    </label>
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {style.logoRadius}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={2}
                    value={style.logoRadius}
                    onChange={(e) =>
                      onChangeStyle({ logoRadius: Number(e.target.value) })
                    }
                    className="w-full accent-brand-500"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={style.logoPadding}
                    onChange={(e) =>
                      onChangeStyle({ logoPadding: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-brand-500 text-brand-500"
                  />
                  保留白色安全底框（推薦）
                </label>
              </div>
            )}
          </div>

          {/* Background Image */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                背景圖片設定
              </label>
              {style.bgImageDataUrl && (
                <button
                  type="button"
                  onClick={() => onChangeStyle({ bgImageDataUrl: null })}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline dark:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                  清除
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={bgInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handleUploadBg(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => bgInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                上傳背景圖片
              </button>
              {style.bgImageDataUrl && (
                <img
                  src={style.bgImageDataUrl}
                  alt="背景圖片縮圖"
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-md border border-slate-200 object-cover dark:border-slate-700"
                />
              )}
            </div>

            {style.bgImageDataUrl && (
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    背景圖片不透明度
                  </label>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {Math.round(style.bgImageOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.65}
                  step={0.05}
                  value={style.bgImageOpacity}
                  onChange={(e) =>
                    onChangeStyle({ bgImageOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-brand-500"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

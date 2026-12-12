import type { QrStyleConfig, QrTemplate } from '../types/qr';

export function getDefaultStyle(): QrStyleConfig {
  return {
    fgColor: '#ef7e1c',
    bgColor: '#ffffff',
    transparentBg: false,
    gradientType: 'none',
    gradientColor2: '#b45309',
    gradientAngle: 135,
    size: 280,
    margin: 4,
    dotStyle: 'square',
    cornerFrameStyle: 'square',
    cornerEyeStyle: 'square',
    errorCorrectionLevel: 'M',
    logoDataUrl: null,
    logoSizeRatio: 0.22,
    logoRadius: 16,
    logoPadding: true,
    bgImageDataUrl: null,
    bgImageOpacity: 0.18,
  };
}

// Built-in vector mark used only for the Logo template preview when user hasn't uploaded their own
export const SAMPLE_BRAND_LOGO_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="28" fill="#1e3a8a"/>
      <rect x="24" y="24" width="30" height="30" rx="6" fill="#ffffff"/>
      <rect x="66" y="24" width="30" height="30" rx="15" fill="#60a5fa"/>
      <rect x="24" y="66" width="30" height="30" rx="6" fill="#ffffff"/>
      <path d="M66 66h14v14H66zM82 82h14v14H82zM66 82h14v14H66z" fill="#ffffff"/>
    </svg>`
  );

export const BUILTIN_TEMPLATES: QrTemplate[] = [
  {
    id: 'builtin-default',
    name: '品牌暖橘標準',
    category: '預設',
    description: '主題橘 rgb(239, 126, 28) 搭配純白底色與 4 模組留白',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
    },
  },
  {
    id: 'builtin-business-navy',
    name: '商務深海藍',
    category: '商業',
    description: '沉穩深藍圓角模組，適合企業簡報與產品包裝',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#0f294a',
      gradientType: 'linear',
      gradientColor2: '#1d4ed8',
      gradientAngle: 135,
      dotStyle: 'rounded',
      cornerFrameStyle: 'rounded',
      cornerEyeStyle: 'rounded',
      errorCorrectionLevel: 'Q',
    },
  },
  {
    id: 'builtin-business-slate',
    name: '科技石墨灰',
    category: '商業',
    description: '內斂石墨色系搭配圓形定位眼，專業現代質感',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#1e293b',
      bgColor: '#f8fafc',
      dotStyle: 'rounded',
      cornerFrameStyle: 'rounded',
      cornerEyeStyle: 'circle',
      errorCorrectionLevel: 'M',
    },
  },
  {
    id: 'builtin-minimal-stone',
    name: '暖石極簡圓點',
    category: '簡約',
    description: '細緻圓點與柔和暖白紙感底色，適合設計名片',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#292524',
      bgColor: '#fafaf9',
      dotStyle: 'dots',
      cornerFrameStyle: 'circle',
      cornerEyeStyle: 'circle',
      errorCorrectionLevel: 'M',
    },
  },
  {
    id: 'builtin-color-ocean',
    name: '極光靛青漸層',
    category: '彩色',
    description: '深靛藍到青綠線性漸層，兼顧高對比與視覺層次',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#1e1b4b',
      gradientType: 'linear',
      gradientColor2: '#0d9488',
      gradientAngle: 45,
      dotStyle: 'dots',
      cornerFrameStyle: 'rounded',
      cornerEyeStyle: 'circle',
      errorCorrectionLevel: 'Q',
    },
  },
  {
    id: 'builtin-color-sunset',
    name: '日落赭紅漸層',
    category: '彩色',
    description: '深酒紅至暖橙放射漸層，適合活動海報與餐飲菜單',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#7f1d1d',
      gradientType: 'radial',
      gradientColor2: '#c2410c',
      dotStyle: 'rounded',
      cornerFrameStyle: 'rounded',
      cornerEyeStyle: 'rounded',
      errorCorrectionLevel: 'Q',
    },
  },
  {
    id: 'builtin-color-forest',
    name: '翡翠森林綠',
    category: '彩色',
    description: '深墨綠搭配圓角定位框，自然永續品牌首選',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#064e3b',
      gradientType: 'linear',
      gradientColor2: '#047857',
      gradientAngle: 120,
      dotStyle: 'rounded',
      cornerFrameStyle: 'circle',
      cornerEyeStyle: 'circle',
      errorCorrectionLevel: 'M',
    },
  },
  {
    id: 'builtin-logo-brand',
    name: '品牌 Logo 專屬版型',
    category: 'Logo',
    description: '自動開啟 H 級最高容錯與 Logo 安全留白底框',
    isBuiltin: true,
    style: {
      ...getDefaultStyle(),
      fgColor: '#1e3a8a',
      gradientType: 'linear',
      gradientColor2: '#0284c7',
      gradientAngle: 135,
      dotStyle: 'rounded',
      cornerFrameStyle: 'rounded',
      cornerEyeStyle: 'circle',
      errorCorrectionLevel: 'H',
      logoDataUrl: SAMPLE_BRAND_LOGO_DATA_URL,
      logoSizeRatio: 0.22,
      logoRadius: 24,
      logoPadding: true,
    },
  },
];

const RANDOM_PALETTES = [
  { fg: '#0f172a', g2: '#2563eb', bg: '#ffffff' },
  { fg: '#1e1b4b', g2: '#0f766e', bg: '#ffffff' },
  { fg: '#3b0764', g2: '#be185d', bg: '#ffffff' },
  { fg: '#064e3b', g2: '#0284c7', bg: '#f8fafc' },
  { fg: '#7c2d12', g2: '#b91c1c', bg: '#fffbeb' },
  { fg: '#18181b', g2: '#4f46e5', bg: '#ffffff' },
  { fg: '#172554', g2: '#0369a1', bg: '#f8fafc' },
];

export function generateRandomStyle(current: QrStyleConfig): QrStyleConfig {
  const palette = RANDOM_PALETTES[Math.floor(Math.random() * RANDOM_PALETTES.length)];
  const dotStyles = ['square', 'dots', 'rounded'] as const;
  const frameStyles = ['square', 'rounded', 'circle'] as const;
  const eyeStyles = ['square', 'rounded', 'circle'] as const;
  const gradTypes = ['none', 'linear', 'radial'] as const;

  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

  return {
    ...current,
    fgColor: palette.fg,
    bgColor: palette.bg,
    transparentBg: false,
    gradientType: pick(gradTypes),
    gradientColor2: palette.g2,
    gradientAngle: Math.floor(Math.random() * 8) * 45,
    dotStyle: pick(dotStyles),
    cornerFrameStyle: pick(frameStyles),
    cornerEyeStyle: pick(eyeStyles),
    margin: Math.max(3, current.margin),
  };
}

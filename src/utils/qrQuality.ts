import type { ErrorCorrectionLevel, QualityIssue, QualityReport, QrStyleConfig } from '../types/qr';

const ECC_RECOVERY_PCT: Record<ErrorCorrectionLevel, number> = {
  L: 7,
  M: 15,
  Q: 25,
  H: 30,
};

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return { r, g, b };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return { r, g, b };
  }
  return null;
}

function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function analyzeQrQuality(
  style: QrStyleConfig,
  moduleCount: number,
  outputSize: number
): QualityReport {
  const issues: QualityIssue[] = [];
  const bgHex = style.transparentBg ? '#ffffff' : style.bgColor;
  const c1 = getContrastRatio(style.fgColor, bgHex);
  const c2 =
    style.gradientType !== 'none'
      ? getContrastRatio(style.gradientColor2, bgHex)
      : c1;
  const minContrast = Math.min(c1, c2);

  const fgLum1 = relativeLuminance(style.fgColor);
  const fgLum2 =
    style.gradientType !== 'none' ? relativeLuminance(style.gradientColor2) : fgLum1;
  const bgLum = relativeLuminance(bgHex);

  // 1. Inverted color check
  if (!style.transparentBg && (fgLum1 > bgLum || fgLum2 > bgLum)) {
    issues.push({
      id: 'inverted-colors',
      level: 'error',
      title: '前景色比背景色更亮（反相風險）',
      description:
        '多數手機相機與掃描器在「淺色前景配深色背景」時辨識率會大幅下降，建議前景使用深色、背景使用淺色。',
      canAutoFix: true,
    });
  }

  // 2. Contrast check
  if (minContrast < 2.5) {
    issues.push({
      id: 'contrast-critical',
      level: 'error',
      title: `色彩對比度過低（${minContrast.toFixed(1)} : 1）`,
      description: '前景與背景過於接近，掃描器幾乎無法辨識定位角與資料模組，建議提高對比至 4.5:1 以上。',
      canAutoFix: true,
    });
  } else if (minContrast < 4.5) {
    issues.push({
      id: 'contrast-low',
      level: 'warning',
      title: `色彩對比度偏低（${minContrast.toFixed(1)} : 1）`,
      description: '在光線不足或低解析度印刷下可能不易掃描，建議調整為更深的前景或更淺的背景。',
      canAutoFix: true,
    });
  }

  // 3. Quiet zone check
  if (style.margin < 2) {
    issues.push({
      id: 'quiet-zone',
      level: style.margin === 0 ? 'error' : 'warning',
      title: `四周留白邊距不足（目前 ${style.margin} 模組）`,
      description: 'QR Code 規範建議至少保留 2～4 個模組的留白靜區（Quiet Zone），避免緊鄰文字或邊框導致無法對焦。',
      canAutoFix: true,
    });
  }

  // 4. Logo coverage & Error Correction Level check
  const maxEccPct = ECC_RECOVERY_PCT[style.errorCorrectionLevel];
  const logoAreaPct = style.logoDataUrl ? Math.pow(style.logoSizeRatio, 2) * 100 : 0;

  if (style.logoDataUrl) {
    // Practical safe limit is ~70% of theoretical ECC recovery because center also sits over data density
    const safeLimitPct = maxEccPct * 0.72;
    if (style.errorCorrectionLevel === 'L' || style.errorCorrectionLevel === 'M') {
      issues.push({
        id: 'ecc-too-low-for-logo',
        level: 'warning',
        title: `含 Logo 建議提高錯誤修正等級（目前 ${style.errorCorrectionLevel}）`,
        description: `中央 Logo 會遮蔽約 ${logoAreaPct.toFixed(1)}% 的區域，建議將容錯等級設為 Q (25%) 或 H (30%) 以確保掃描成功率。`,
        canAutoFix: true,
      });
    }
    if (logoAreaPct > safeLimitPct) {
      issues.push({
        id: 'logo-too-large',
        level: 'error',
        title: `Logo 遮蔽比例過高（約 ${logoAreaPct.toFixed(1)}%）`,
        description: `已超過 ${style.errorCorrectionLevel} 等級的安全容錯上限（約 ${safeLimitPct.toFixed(1)}%），建議縮小 Logo 比例或切換至 H 等級。`,
        canAutoFix: true,
      });
    }
  }

  // 5. Module size & physical sharpness check
  const totalModules = moduleCount + style.margin * 2;
  const modulePixelSize = totalModules > 0 ? outputSize / totalModules : 0;
  if (style.size < 160 || modulePixelSize < 3.5) {
    issues.push({
      id: 'size-small',
      level: 'warning',
      title: '尺寸或單一模組像素偏小',
      description: `每個資料模組僅約 ${modulePixelSize.toFixed(1)} px，若用於列印或手機掃描可能發生模糊，建議調高輸出尺寸或預覽大小。`,
      canAutoFix: true,
    });
  }

  // 6. Background image interference check
  if (style.bgImageDataUrl && style.bgImageOpacity > 0.35) {
    issues.push({
      id: 'bg-image-opacity',
      level: 'warning',
      title: `背景圖片不透明度偏高（${Math.round(style.bgImageOpacity * 100)}%）`,
      description: '過於明顯的背景圖紋理會干擾掃描器判斷黑白模組，建議將背景圖片透明度降至 25% 以下。',
      canAutoFix: true,
    });
  }

  // 7. Dots + low contrast warning
  if (style.dotStyle === 'dots' && minContrast < 6) {
    issues.push({
      id: 'dots-contrast',
      level: 'info',
      title: '圓點樣式搭配中等對比提醒',
      description: '圓點模組面積較方形小，建議搭配高對比色系並進行實機測試。',
    });
  }

  if (style.transparentBg) {
    issues.push({
      id: 'transparent-bg-note',
      level: 'info',
      title: '已啟用透明背景模式',
      description: '若將透明 QR Code 貼在深色海報或花紋表面上，請務必確認底圖與前景仍有足夠對比。',
    });
  }

  if (issues.filter((i) => i.level === 'error' || i.level === 'warning').length === 0) {
    issues.unshift({
      id: 'all-good',
      level: 'pass',
      title: '掃描品質良好，符合建議規範',
      description: `對比度 ${minContrast.toFixed(1)}:1 · 留白 ${style.margin} 模組 · 容錯等級 ${style.errorCorrectionLevel}（${maxEccPct}%）。`,
    });
  }

  const hasError = issues.some((i) => i.level === 'error');
  const hasWarning = issues.some((i) => i.level === 'warning');

  return {
    status: hasError ? 'risk' : hasWarning ? 'caution' : 'good',
    contrastRatio: minContrast,
    logoAreaPct,
    maxEccPct,
    modulePixelSize,
    issues,
  };
}

export function applyAutoFixToStyle(style: QrStyleConfig): QrStyleConfig {
  const next = { ...style };

  // Fix inverted or low contrast
  const bgHex = next.transparentBg ? '#ffffff' : next.bgColor;
  const fgLum = relativeLuminance(next.fgColor);
  const bgLum = relativeLuminance(bgHex);

  if (!next.transparentBg && fgLum > bgLum) {
    // Swap if fg is lighter than bg
    const tmp = next.fgColor;
    next.fgColor = next.bgColor;
    next.bgColor = tmp;
  }

  if (getContrastRatio(next.fgColor, next.transparentBg ? '#ffffff' : next.bgColor) < 4.5) {
    next.fgColor = '#0f172a';
    if (!next.transparentBg) {
      next.bgColor = '#ffffff';
    }
    if (next.gradientType !== 'none') {
      next.gradientColor2 = '#1e3a8a';
    }
  }

  if (next.gradientType !== 'none') {
    const c2 = getContrastRatio(
      next.gradientColor2,
      next.transparentBg ? '#ffffff' : next.bgColor
    );
    if (c2 < 4.5) {
      next.gradientColor2 = '#1d4ed8';
    }
  }

  // Fix margin
  if (next.margin < 3) {
    next.margin = 4;
  }

  // Fix logo & ECC
  if (next.logoDataUrl) {
    next.errorCorrectionLevel = 'H';
    if (next.logoSizeRatio > 0.24) {
      next.logoSizeRatio = 0.22;
    }
    next.logoPadding = true;
  }

  // Fix preview size
  if (next.size < 240) {
    next.size = 280;
  }

  // Fix background image opacity
  if (next.bgImageDataUrl && next.bgImageOpacity > 0.25) {
    next.bgImageOpacity = 0.2;
  }

  return next;
}

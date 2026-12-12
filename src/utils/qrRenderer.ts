import QRCode from 'qrcode';
import type {
  CornerEyeStyle,
  CornerFrameStyle,
  DotStyle,
  ErrorCorrectionLevel,
  QrStyleConfig,
} from '../types/qr';

export interface QrMatrixInfo {
  moduleCount: number;
  version: number;
}

export function getQrMatrixInfo(
  payload: string,
  errorCorrectionLevel: ErrorCorrectionLevel
): QrMatrixInfo | null {
  if (!payload.trim()) return null;
  try {
    const qr = QRCode.create(payload, { errorCorrectionLevel });
    return {
      moduleCount: qr.modules.size,
      version: qr.version,
    };
  } catch {
    return null;
  }
}

function isFinderModule(row: number, col: number, size: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= size - 7;
  const inBottomLeft = row >= size - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isBehindLogo(
  row: number,
  col: number,
  size: number,
  logoSizeRatio: number
): boolean {
  const logoModules = size * logoSizeRatio;
  const half = logoModules / 2 + 0.45;
  const center = size / 2;
  return (
    col + 0.5 >= center - half &&
    col + 0.5 <= center + half &&
    row + 0.5 >= center - half &&
    row + 0.5 <= center + half
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderFinderFramePath(
  ox: number,
  oy: number,
  m: number,
  style: CornerFrameStyle,
  fillAttr: string
): string {
  const outer = 7 * m;
  const innerOffset = m;
  const inner = 5 * m;

  if (style === 'circle') {
    const cx = ox + outer / 2;
    const cy = oy + outer / 2;
    const rOut = outer / 2;
    const rIn = inner / 2;
    return `<path d="M ${cx - rOut},${cy} a ${rOut},${rOut} 0 1,0 ${outer},0 a ${rOut},${rOut} 0 1,0 -${outer},0 Z M ${cx - rIn},${cy} a ${rIn},${rIn} 0 1,1 ${inner},0 a ${rIn},${rIn} 0 1,1 -${inner},0 Z" fill-rule="evenodd" ${fillAttr} />`;
  }

  if (style === 'rounded') {
    const rOut = m * 1.65;
    const rIn = m * 0.9;
    const ix = ox + innerOffset;
    const iy = oy + innerOffset;
    const outerPath = roundedRectPath(ox, oy, outer, outer, rOut);
    const innerPath = roundedRectPath(ix, iy, inner, inner, rIn, true);
    return `<path d="${outerPath} ${innerPath}" fill-rule="evenodd" ${fillAttr} />`;
  }

  // square
  const ix = ox + innerOffset;
  const iy = oy + innerOffset;
  return `<path d="M ${ox},${oy} h ${outer} v ${outer} h -${outer} Z M ${ix},${iy} v ${inner} h ${inner} v -${inner} Z" fill-rule="evenodd" ${fillAttr} />`;
}

function renderFinderEye(
  ox: number,
  oy: number,
  m: number,
  style: CornerEyeStyle,
  fillAttr: string
): string {
  const ex = ox + 2 * m;
  const ey = oy + 2 * m;
  const size = 3 * m;

  if (style === 'circle') {
    const cx = ex + size / 2;
    const cy = ey + size / 2;
    return `<circle cx="${cx}" cy="${cy}" r="${size / 2}" ${fillAttr} />`;
  }

  if (style === 'rounded') {
    const r = m * 0.8;
    return `<rect x="${ex}" y="${ey}" width="${size}" height="${size}" rx="${r}" ry="${r}" ${fillAttr} />`;
  }

  return `<rect x="${ex}" y="${ey}" width="${size}" height="${size}" ${fillAttr} />`;
}

function roundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  counterClockwise = false
): string {
  const rad = Math.min(r, w / 2, h / 2);
  if (counterClockwise) {
    return [
      `M ${x + rad},${y}`,
      `A ${rad},${rad} 0 0 0 ${x},${y + rad}`,
      `V ${y + h - rad}`,
      `A ${rad},${rad} 0 0 0 ${x + rad},${y + h}`,
      `H ${x + w - rad}`,
      `A ${rad},${rad} 0 0 0 ${x + w},${y + h - rad}`,
      `V ${y + rad}`,
      `A ${rad},${rad} 0 0 0 ${x + w - rad},${y}`,
      `Z`,
    ].join(' ');
  }
  return [
    `M ${x + rad},${y}`,
    `H ${x + w - rad}`,
    `A ${rad},${rad} 0 0 1 ${x + w},${y + rad}`,
    `V ${y + h - rad}`,
    `A ${rad},${rad} 0 0 1 ${x + w - rad},${y + h}`,
    `H ${x + rad}`,
    `A ${rad},${rad} 0 0 1 ${x},${y + h - rad}`,
    `V ${y + rad}`,
    `A ${rad},${rad} 0 0 1 ${x + rad},${y}`,
    `Z`,
  ].join(' ');
}

function renderDataModule(
  x: number,
  y: number,
  m: number,
  dotStyle: DotStyle,
  fillAttr: string
): string {
  if (dotStyle === 'dots') {
    const cx = x + m / 2;
    const cy = y + m / 2;
    const r = m * 0.43;
    return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" ${fillAttr} />`;
  }
  if (dotStyle === 'rounded') {
    const pad = m * 0.06;
    const w = m - pad * 2;
    const r = m * 0.3;
    return `<rect x="${(x + pad).toFixed(2)}" y="${(y + pad).toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${r.toFixed(2)}" ry="${r.toFixed(2)}" ${fillAttr} />`;
  }
  // square (+0.03 anti-seam subpixel overlap avoids hairline cracks when scaled)
  return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(m + 0.04).toFixed(2)}" height="${(m + 0.04).toFixed(2)}" ${fillAttr} />`;
}

export function renderQrSvgString(
  payload: string,
  style: QrStyleConfig,
  options?: {
    outputSize?: number;
    transparentBg?: boolean;
    idPrefix?: string;
  }
): string {
  const safePayload = payload.trim() || 'https://example.com';
  const qr = QRCode.create(safePayload, {
    errorCorrectionLevel: style.errorCorrectionLevel,
  });

  const count = qr.modules.size;
  const margin = Math.max(0, Math.min(10, Math.round(style.margin)));
  const totalModules = count + margin * 2;
  const outputSize = options?.outputSize ?? style.size;
  const transparentBg = options?.transparentBg ?? style.transparentBg;
  const uid = options?.idPrefix || 'qr';

  // Use a clean integer-friendly viewBox
  const vbSize = totalModules * 10;
  const m = 10; // 10 SVG units per module
  const offset = margin * m;

  const defs: string[] = [];

  let fillAttr = `fill="${escapeXml(style.fgColor)}"`;
  if (style.gradientType === 'linear') {
    const angleRad = ((style.gradientAngle % 360) * Math.PI) / 180;
    const x1 = 50 - Math.cos(angleRad) * 50;
    const y1 = 50 - Math.sin(angleRad) * 50;
    const x2 = 50 + Math.cos(angleRad) * 50;
    const y2 = 50 + Math.sin(angleRad) * 50;
    defs.push(
      `<linearGradient id="${uid}-grad" gradientUnits="userSpaceOnUse" x1="${((x1 / 100) * vbSize).toFixed(1)}" y1="${((y1 / 100) * vbSize).toFixed(1)}" x2="${((x2 / 100) * vbSize).toFixed(1)}" y2="${((y2 / 100) * vbSize).toFixed(1)}">
        <stop offset="0%" stop-color="${escapeXml(style.fgColor)}" />
        <stop offset="100%" stop-color="${escapeXml(style.gradientColor2)}" />
      </linearGradient>`
    );
    fillAttr = `fill="url(#${uid}-grad)"`;
  } else if (style.gradientType === 'radial') {
    defs.push(
      `<radialGradient id="${uid}-grad" gradientUnits="userSpaceOnUse" cx="${vbSize / 2}" cy="${vbSize / 2}" r="${vbSize * 0.55}">
        <stop offset="0%" stop-color="${escapeXml(style.fgColor)}" />
        <stop offset="100%" stop-color="${escapeXml(style.gradientColor2)}" />
      </radialGradient>`
    );
    fillAttr = `fill="url(#${uid}-grad)"`;
  }

  const layers: string[] = [];

  // Background fill
  if (!transparentBg) {
    layers.push(
      `<rect x="0" y="0" width="${vbSize}" height="${vbSize}" fill="${escapeXml(style.bgColor)}" />`
    );
  }

  // Optional background image
  if (style.bgImageDataUrl) {
    layers.push(
      `<image href="${escapeXml(style.bgImageDataUrl)}" x="0" y="0" width="${vbSize}" height="${vbSize}" preserveAspectRatio="xMidYMid slice" opacity="${style.bgImageOpacity.toFixed(2)}" />`
    );
  }

  // Data modules
  const dataEls: string[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (!qr.modules.get(row, col)) continue;
      if (isFinderModule(row, col, count)) continue;
      if (style.logoDataUrl && style.logoPadding && isBehindLogo(row, col, count, style.logoSizeRatio)) {
        continue;
      }
      const x = offset + col * m;
      const y = offset + row * m;
      dataEls.push(renderDataModule(x, y, m, style.dotStyle, fillAttr));
    }
  }
  layers.push(`<g>${dataEls.join('')}</g>`);

  // Finder patterns (Top-Left, Top-Right, Bottom-Left)
  const finderOrigins = [
    { row: 0, col: 0 },
    { row: 0, col: count - 7 },
    { row: count - 7, col: 0 },
  ];
  for (const f of finderOrigins) {
    const fx = offset + f.col * m;
    const fy = offset + f.row * m;
    layers.push(renderFinderFramePath(fx, fy, m, style.cornerFrameStyle, fillAttr));
    layers.push(renderFinderEye(fx, fy, m, style.cornerEyeStyle, fillAttr));
  }

  // Center Logo
  if (style.logoDataUrl) {
    const qrInnerSize = count * m;
    const logoSize = qrInnerSize * style.logoSizeRatio;
    const lx = (vbSize - logoSize) / 2;
    const ly = (vbSize - logoSize) / 2;
    const radiusPx = (logoSize * style.logoRadius) / 100;

    if (style.logoPadding) {
      const pad = m * 0.55;
      const plateBg = transparentBg ? '#ffffff' : style.bgColor;
      const plateR = radiusPx + pad * 0.5;
      layers.push(
        `<rect x="${(lx - pad).toFixed(2)}" y="${(ly - pad).toFixed(2)}" width="${(logoSize + pad * 2).toFixed(2)}" height="${(logoSize + pad * 2).toFixed(2)}" rx="${plateR.toFixed(2)}" ry="${plateR.toFixed(2)}" fill="${escapeXml(plateBg)}" />`
      );
    }

    defs.push(
      `<clipPath id="${uid}-logo-clip">
        <rect x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" width="${logoSize.toFixed(2)}" height="${logoSize.toFixed(2)}" rx="${radiusPx.toFixed(2)}" ry="${radiusPx.toFixed(2)}" />
      </clipPath>`
    );

    layers.push(
      `<image href="${escapeXml(style.logoDataUrl)}" x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" width="${logoSize.toFixed(2)}" height="${logoSize.toFixed(2)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${uid}-logo-clip)" />`
    );
  }

  const defsBlock = defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${outputSize}" height="${outputSize}" viewBox="0 0 ${vbSize} ${vbSize}" shape-rendering="geometricPrecision">${defsBlock}${layers.join('')}</svg>`;
}

export async function renderQrToCanvas(
  payload: string,
  style: QrStyleConfig,
  outputPx: number,
  transparentBg: boolean
): Promise<HTMLCanvasElement> {
  const svgString = renderQrSvgString(payload, style, {
    outputSize: outputPx,
    transparentBg,
    idPrefix: `exp-${Math.random().toString(36).slice(2, 8)}`,
  });

  const canvas = document.createElement('canvas');
  canvas.width = outputPx;
  canvas.height = outputPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立 Canvas 繪圖環境');

  if (!transparentBg) {
    ctx.fillStyle = style.bgColor;
    ctx.fillRect(0, 0, outputPx, outputPx);
  }

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('QR Code 圖片轉換失敗'));
      image.src = url;
    });
    ctx.drawImage(img, 0, 0, outputPx, outputPx);
  } finally {
    URL.revokeObjectURL(url);
  }

  return canvas;
}

export async function renderQrToBlob(
  payload: string,
  style: QrStyleConfig,
  outputPx: number,
  format: 'png' | 'jpg',
  transparentBg: boolean
): Promise<Blob> {
  const canvas = await renderQrToCanvas(
    payload,
    style,
    outputPx,
    format === 'jpg' ? false : transparentBg
  );
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('匯出圖檔失敗'));
        else resolve(blob);
      },
      format === 'jpg' ? 'image/jpeg' : 'image/png',
      0.95
    );
  });
}

export function triggerDownloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFilename(name: string, fallback = 'qrcode'): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_');
  return cleaned || fallback;
}

export async function exportQrFile(
  payload: string,
  style: QrStyleConfig,
  options: {
    format: 'png' | 'jpg' | 'svg';
    outputSize: number;
    transparentBg: boolean;
    filename: string;
  }
): Promise<void> {
  const baseName = sanitizeFilename(options.filename);
  if (options.format === 'svg') {
    const svg = renderQrSvgString(payload, style, {
      outputSize: options.outputSize,
      transparentBg: options.transparentBg,
      idPrefix: 'svg-exp',
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownloadBlob(blob, `${baseName}.svg`);
    return;
  }

  const blob = await renderQrToBlob(
    payload,
    style,
    options.outputSize,
    options.format,
    options.transparentBg
  );
  triggerDownloadBlob(blob, `${baseName}.${options.format}`);
}

export async function copyQrImageToClipboard(
  payload: string,
  style: QrStyleConfig,
  outputSize: number,
  transparentBg: boolean
): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('此瀏覽器不支援直接複製圖片到剪貼簿，請改用下載 PNG。');
  }
  const blob = await renderQrToBlob(payload, style, outputSize, 'png', transparentBg);
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

export type ContentType =
  | 'url'
  | 'text'
  | 'phone'
  | 'email'
  | 'wifi'
  | 'vcard'
  | 'sms'
  | 'geo'
  | 'calendar';

export interface QrContentData {
  url: string;
  text: string;
  phone: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEncryption: 'WPA' | 'WEP' | 'nopass';
  wifiHidden: boolean;
  vcardFirstName: string;
  vcardLastName: string;
  vcardOrg: string;
  vcardTitle: string;
  vcardPhone: string;
  vcardEmail: string;
  vcardUrl: string;
  vcardAddress: string;
  smsPhone: string;
  smsMessage: string;
  geoLat: string;
  geoLng: string;
  calTitle: string;
  calStart: string;
  calEnd: string;
  calLocation: string;
  calDescription: string;
}

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';
export type DotStyle = 'square' | 'dots' | 'rounded';
export type CornerFrameStyle = 'square' | 'rounded' | 'circle';
export type CornerEyeStyle = 'square' | 'rounded' | 'circle';
export type GradientType = 'none' | 'linear' | 'radial';

export interface QrStyleConfig {
  fgColor: string;
  bgColor: string;
  transparentBg: boolean;
  gradientType: GradientType;
  gradientColor2: string;
  gradientAngle: number;
  size: number;
  margin: number;
  dotStyle: DotStyle;
  cornerFrameStyle: CornerFrameStyle;
  cornerEyeStyle: CornerEyeStyle;
  errorCorrectionLevel: ErrorCorrectionLevel;
  logoDataUrl: string | null;
  logoSizeRatio: number; // 0.12 to 0.34
  logoRadius: number; // 0 to 50 (%)
  logoPadding: boolean;
  bgImageDataUrl: string | null;
  bgImageOpacity: number; // 0.05 to 0.65
}

export type ExportFormat = 'png' | 'jpg' | 'svg';
export type PreviewBgMode = 'white' | 'checkerboard' | 'light' | 'dark';

export interface ExportConfig {
  format: ExportFormat;
  outputSize: number;
  resolutionScale: number;
  transparentBg: boolean;
  filename: string;
}

export interface QrTemplate {
  id: string;
  name: string;
  category: '預設' | '商業' | '簡約' | '彩色' | 'Logo' | '自訂';
  description: string;
  isBuiltin: boolean;
  style: QrStyleConfig;
  createdAt?: number;
}

export interface QrHistoryRecord {
  id: string;
  title: string;
  contentType: ContentType;
  contentData: QrContentData;
  rawPayload: string;
  style: QrStyleConfig;
  createdAt: number;
  updatedAt: number;
  isFavorite: boolean;
}

export interface QualityIssue {
  id: string;
  level: 'error' | 'warning' | 'info' | 'pass';
  title: string;
  description: string;
  canAutoFix?: boolean;
}

export interface QualityReport {
  status: 'good' | 'caution' | 'risk';
  contrastRatio: number;
  logoAreaPct: number;
  maxEccPct: number;
  modulePixelSize: number;
  issues: QualityIssue[];
}

export interface PrintConfig {
  mode: 'single' | 'multi';
  source: 'current' | 'history';
  copiesPerPage: number;
  columns: number;
  qrSizeMm: number;
  pageMarginMm: number;
  cellGapMm: number;
  title: string;
  description: string;
  showItemLabel: boolean;
}

export type AppWorkspaceTab = 'generator' | 'scanner' | 'batch' | 'history' | 'print';

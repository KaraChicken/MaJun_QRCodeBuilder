import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Contact,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Sparkles,
  Trash2,
  Type,
  Wifi,
} from 'lucide-react';
import type { ContentType, QrContentData } from '../types/qr';
import { CONTENT_TYPE_META, detectContentType } from '../utils/qrPayload';

interface ContentEditorProps {
  contentType: ContentType;
  contentData: QrContentData;
  validation: { valid: boolean; errors: string[]; warnings: string[] };
  onChangeType: (type: ContentType) => void;
  onChangeData: (patch: Partial<QrContentData>) => void;
  onClearContent: () => void;
  onNotify: (msg: string) => void;
}

const TYPE_ICONS: Record<ContentType, typeof Link2> = {
  url: Link2,
  text: Type,
  phone: Phone,
  email: Mail,
  wifi: Wifi,
  vcard: Contact,
  sms: MessageSquare,
  geo: MapPin,
  calendar: Calendar,
};

const CONTENT_TYPES: ContentType[] = [
  'url',
  'text',
  'phone',
  'email',
  'wifi',
  'vcard',
  'sms',
  'geo',
  'calendar',
];

export function ContentEditor({
  contentType,
  contentData,
  validation,
  onChangeType,
  onChangeData,
  onClearContent,
  onNotify,
}: ContentEditorProps) {
  const [showWifiPass, setShowWifiPass] = useState(false);
  const [smartInput, setSmartInput] = useState('');
  const [showSmartDetect, setShowSmartDetect] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);

  const handleSmartDetect = (textToParse: string) => {
    const detected = detectContentType(textToParse);
    if (!detected) {
      onNotify('請先貼上或輸入要偵測的內容。');
      return;
    }
    onChangeType(detected.type);
    onChangeData(detected.patch);
    setShowSmartDetect(false);
    setSmartInput('');
    onNotify(`已自動辨識為「${detected.label}」並填入欄位`);
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      onNotify('此瀏覽器不支援地理定位功能。');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChangeData({
          geoLat: pos.coords.latitude.toFixed(6),
          geoLng: pos.coords.longitude.toFixed(6),
        });
        setGeoLoading(false);
        onNotify('已填入目前裝置座標');
      },
      () => {
        setGeoLoading(false);
        onNotify('無法取得定位權限，請手動輸入經緯度。');
      },
      { timeout: 8000 }
    );
  };

  const inputCls =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-400';
  const labelCls = 'mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300';

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            01. 內容類型與資料設定
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {CONTENT_TYPE_META[contentType].description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSmartDetect((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand-500 dark:text-brand-400" />
            自動偵測內容
          </button>
          <button
            type="button"
            onClick={onClearContent}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-red-600 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空輸入
          </button>
        </div>
      </div>

      {showSmartDetect && (
        <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50/70 p-3.5 dark:border-brand-900/60 dark:bg-brand-950/30">
          <label className="mb-1.5 block text-xs font-medium text-brand-900 dark:text-brand-200">
            貼上網址、Email、電話、座標、WIFI 或 vCard 字串，系統將自動切換對應格式
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={smartInput}
              onChange={(e) => setSmartInput(e.target.value)}
              placeholder="例如：https://...、mailto:...、WIFI:T:WPA;S:... 或 0912345678"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => handleSmartDetect(smartInput)}
              className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600 whitespace-nowrap shrink-0"
            >
              立即辨識填入
            </button>
          </div>
        </div>
      )}

      {/* 9 Content Type Tabs */}
      <div className="mb-5 grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-3">
        {CONTENT_TYPES.map((type) => {
          const Icon = TYPE_ICONS[type];
          const active = contentType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => onChangeType(type)}
              className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950/50 dark:text-brand-400'
                  : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-full">{CONTENT_TYPE_META[type].shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Form Fields per Content Type */}
      <div className="space-y-4">
        {contentType === 'url' && (
          <div>
            <label className={labelCls}>目標網址（URL）</label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={contentData.url}
                onChange={(e) => onChangeData({ url: e.target.value })}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text');
                  if (/^(mailto:|tel:|WIFI:|BEGIN:VCARD|SMSTO:|geo:)/i.test(pasted.trim())) {
                    e.preventDefault();
                    handleSmartDetect(pasted);
                  }
                }}
                placeholder="https://example.com"
                className={`${inputCls} pl-9 font-mono text-xs sm:text-sm`}
              />
            </div>
          </div>
        )}

        {contentType === 'text' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                純文字內容
              </label>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {contentData.text.length} 字元 · {new TextEncoder().encode(contentData.text).length} bytes
              </span>
            </div>
            <textarea
              rows={4}
              value={contentData.text}
              onChange={(e) => onChangeData({ text: e.target.value })}
              placeholder="輸入任意文字、序號、備註或說明內容..."
              className={inputCls}
            />
          </div>
        )}

        {contentType === 'phone' && (
          <div>
            <label className={labelCls}>電話號碼</label>
            <input
              type="tel"
              value={contentData.phone}
              onChange={(e) => onChangeData({ phone: e.target.value })}
              placeholder="+886-2-2345-6789 或 0912345678"
              className={`${inputCls} font-mono`}
            />
          </div>
        )}

        {contentType === 'email' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls}>收件人電子郵件</label>
              <input
                type="email"
                value={contentData.emailTo}
                onChange={(e) => onChangeData({ emailTo: e.target.value })}
                placeholder="contact@company.com"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>郵件主旨（選填）</label>
              <input
                type="text"
                value={contentData.emailSubject}
                onChange={(e) => onChangeData({ emailSubject: e.target.value })}
                placeholder="合作洽詢 / 客服回報"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>預設內容（選填）</label>
              <textarea
                rows={3}
                value={contentData.emailBody}
                onChange={(e) => onChangeData({ emailBody: e.target.value })}
                placeholder="您好，我想了解..."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {contentType === 'wifi' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>網路名稱（SSID）</label>
              <input
                type="text"
                value={contentData.wifiSsid}
                onChange={(e) => onChangeData({ wifiSsid: e.target.value })}
                placeholder="MyOffice_5G"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>加密方式</label>
              <select
                value={contentData.wifiEncryption}
                onChange={(e) =>
                  onChangeData({
                    wifiEncryption: e.target.value as 'WPA' | 'WEP' | 'nopass',
                  })
                }
                className={inputCls}
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">無密碼（公開網路）</option>
              </select>
            </div>
            {contentData.wifiEncryption !== 'nopass' && (
              <div>
                <label className={labelCls}>Wi-Fi 密碼</label>
                <div className="relative">
                  <input
                    type={showWifiPass ? 'text' : 'password'}
                    value={contentData.wifiPassword}
                    onChange={(e) => onChangeData({ wifiPassword: e.target.value })}
                    placeholder="輸入無線網路密碼"
                    className={`${inputCls} pr-10 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowWifiPass((v) => !v)}
                    aria-label="顯示或隱藏密碼"
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showWifiPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={contentData.wifiHidden}
                  onChange={(e) => onChangeData({ wifiHidden: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-500 text-brand-500 focus:ring-brand-500"
                />
                此為隱藏 SSID 網路
              </label>
            </div>
          </div>
        )}

        {contentType === 'vcard' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>姓氏</label>
              <input
                type="text"
                value={contentData.vcardLastName}
                onChange={(e) => onChangeData({ vcardLastName: e.target.value })}
                placeholder="陳"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>名字</label>
              <input
                type="text"
                value={contentData.vcardFirstName}
                onChange={(e) => onChangeData({ vcardFirstName: e.target.value })}
                placeholder="大明"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>公司 / 組織</label>
              <input
                type="text"
                value={contentData.vcardOrg}
                onChange={(e) => onChangeData({ vcardOrg: e.target.value })}
                placeholder="碼匠數位科技有限公司"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>職稱</label>
              <input
                type="text"
                value={contentData.vcardTitle}
                onChange={(e) => onChangeData({ vcardTitle: e.target.value })}
                placeholder="產品設計總監"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>聯絡電話</label>
              <input
                type="tel"
                value={contentData.vcardPhone}
                onChange={(e) => onChangeData({ vcardPhone: e.target.value })}
                placeholder="+886-912-345-678"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>電子郵件</label>
              <input
                type="email"
                value={contentData.vcardEmail}
                onChange={(e) => onChangeData({ vcardEmail: e.target.value })}
                placeholder="name@company.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>個人 / 公司網站</label>
              <input
                type="url"
                value={contentData.vcardUrl}
                onChange={(e) => onChangeData({ vcardUrl: e.target.value })}
                placeholder="https://company.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>地址</label>
              <input
                type="text"
                value={contentData.vcardAddress}
                onChange={(e) => onChangeData({ vcardAddress: e.target.value })}
                placeholder="台北市信義區信義路五段7號"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {contentType === 'sms' && (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>收件電話號碼</label>
              <input
                type="tel"
                value={contentData.smsPhone}
                onChange={(e) => onChangeData({ smsPhone: e.target.value })}
                placeholder="0912345678"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>簡訊預設文字</label>
              <textarea
                rows={3}
                value={contentData.smsMessage}
                onChange={(e) => onChangeData({ smsMessage: e.target.value })}
                placeholder="請輸入簡訊內容..."
                className={inputCls}
              />
            </div>
          </div>
        )}

        {contentType === 'geo' && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>緯度（Latitude）</label>
                <input
                  type="text"
                  value={contentData.geoLat}
                  onChange={(e) => onChangeData({ geoLat: e.target.value })}
                  placeholder="25.033964"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>經度（Longitude）</label>
                <input
                  type="text"
                  value={contentData.geoLng}
                  onChange={(e) => onChangeData({ geoLng: e.target.value })}
                  placeholder="121.564468"
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={geoLoading}
                onClick={handleGetCurrentLocation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <MapPin className="h-3.5 w-3.5 text-brand-500 dark:text-brand-400" />
                {geoLoading ? '取得座標中...' : '取得目前裝置 GPS 座標'}
              </button>
              <button
                type="button"
                onClick={() => onChangeData({ geoLat: '25.033964', geoLng: '121.564468' })}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                範例：台北 101
              </button>
            </div>
          </div>
        )}

        {contentType === 'calendar' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls}>活動名稱</label>
              <input
                type="text"
                value={contentData.calTitle}
                onChange={(e) => onChangeData({ calTitle: e.target.value })}
                placeholder="2026 年度產品發表會"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>開始時間</label>
              <input
                type="datetime-local"
                value={contentData.calStart}
                onChange={(e) => onChangeData({ calStart: e.target.value })}
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <div>
              <label className={labelCls}>結束時間</label>
              <input
                type="datetime-local"
                value={contentData.calEnd}
                onChange={(e) => onChangeData({ calEnd: e.target.value })}
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>活動地點（選填）</label>
              <input
                type="text"
                value={contentData.calLocation}
                onChange={(e) => onChangeData({ calLocation: e.target.value })}
                placeholder="台北國際會議中心 201 會議室"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>活動備註（選填）</label>
              <textarea
                rows={2}
                value={contentData.calDescription}
                onChange={(e) => onChangeData({ calDescription: e.target.value })}
                placeholder="議程說明或注意事項..."
                className={inputCls}
              />
            </div>
          </div>
        )}
      </div>

      {/* Automatic Content Validation Feedback */}
      {(validation.errors.length > 0 || validation.warnings.length > 0) && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          {validation.errors.map((err, i) => (
            <div
              key={`err-${i}`}
              className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
          {validation.warnings.map((warn, i) => (
            <div
              key={`warn-${i}`}
              className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

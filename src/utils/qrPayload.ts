import type { ContentType, QrContentData } from '../types/qr';

export const CONTENT_TYPE_META: Record<
  ContentType,
  { label: string; shortLabel: string; description: string }
> = {
  url: { label: '網址 URL', shortLabel: '網址', description: '網頁連結或線上表單' },
  text: { label: '純文字 Text', shortLabel: '純文字', description: '任意訊息、備忘或代碼' },
  phone: { label: '電話號碼 Phone', shortLabel: '電話', description: '掃描後直接撥打電話' },
  email: { label: '電子郵件 Email', shortLabel: '郵件', description: '預設收件人、主旨與內容' },
  wifi: { label: 'Wi-Fi 無線網路', shortLabel: 'Wi-Fi', description: '免手動輸入密碼快速連線' },
  vcard: { label: '聯絡人 vCard', shortLabel: '聯絡人', description: '電子名片一鍵加入通訊錄' },
  sms: { label: 'SMS 簡訊', shortLabel: '簡訊', description: '預設收件號碼與簡訊內容' },
  geo: { label: '地理位置 GPS', shortLabel: '地理', description: '經緯度座標地圖導航' },
  calendar: { label: '行事曆 Calendar', shortLabel: '行事曆', description: '活動行程加入日曆提醒' },
};

export function getDefaultContentData(): QrContentData {
  const now = new Date();
  const start = new Date(now.getTime() + 60 * 60 * 1000);
  const end = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const toLocalInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  return {
    url: 'https://example.com',
    text: '',
    phone: '',
    emailTo: '',
    emailSubject: '',
    emailBody: '',
    wifiSsid: '',
    wifiPassword: '',
    wifiEncryption: 'WPA',
    wifiHidden: false,
    vcardFirstName: '',
    vcardLastName: '',
    vcardOrg: '',
    vcardTitle: '',
    vcardPhone: '',
    vcardEmail: '',
    vcardUrl: '',
    vcardAddress: '',
    smsPhone: '',
    smsMessage: '',
    geoLat: '25.033964',
    geoLng: '121.564468',
    calTitle: '',
    calStart: toLocalInput(start),
    calEnd: toLocalInput(end),
    calLocation: '',
    calDescription: '',
  };
}

export function getEmptyContentData(): QrContentData {
  return {
    url: '',
    text: '',
    phone: '',
    emailTo: '',
    emailSubject: '',
    emailBody: '',
    wifiSsid: '',
    wifiPassword: '',
    wifiEncryption: 'WPA',
    wifiHidden: false,
    vcardFirstName: '',
    vcardLastName: '',
    vcardOrg: '',
    vcardTitle: '',
    vcardPhone: '',
    vcardEmail: '',
    vcardUrl: '',
    vcardAddress: '',
    smsPhone: '',
    smsMessage: '',
    geoLat: '',
    geoLng: '',
    calTitle: '',
    calStart: '',
    calEnd: '',
    calLocation: '',
    calDescription: '',
  };
}

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:""])/g, '\\$1');
}

function formatIcalDateTime(localDateTime: string): string {
  if (!localDateTime) return '';
  const cleaned = localDateTime.replace(/[-:]/g, '');
  if (cleaned.length === 13) {
    return `${cleaned}00`;
  }
  return cleaned;
}

export function buildQrPayload(type: ContentType, data: QrContentData): string {
  switch (type) {
    case 'url': {
      const trimmed = data.url.trim();
      if (!trimmed) return '';
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    }
    case 'text':
      return data.text;
    case 'phone': {
      const clean = data.phone.trim();
      return clean ? `tel:${clean}` : '';
    }
    case 'email': {
      const to = data.emailTo.trim();
      if (!to) return '';
      const params = new URLSearchParams();
      if (data.emailSubject.trim()) params.set('subject', data.emailSubject.trim());
      if (data.emailBody.trim()) params.set('body', data.emailBody.trim());
      const qs = params.toString();
      return qs ? `mailto:${to}?${qs}` : `mailto:${to}`;
    }
    case 'wifi': {
      const ssid = data.wifiSsid.trim();
      if (!ssid) return '';
      const enc = data.wifiEncryption;
      const pass = enc === 'nopass' ? '' : data.wifiPassword;
      const hidden = data.wifiHidden ? 'true' : 'false';
      return `WIFI:T:${enc};S:${escapeWifiField(ssid)};P:${escapeWifiField(pass)};H:${hidden};;`;
    }
    case 'vcard': {
      const fn = `${data.vcardLastName}${data.vcardFirstName}`.trim();
      const hasAny =
        fn ||
        data.vcardOrg.trim() ||
        data.vcardPhone.trim() ||
        data.vcardEmail.trim() ||
        data.vcardUrl.trim();
      if (!hasAny) return '';
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${data.vcardLastName.trim()};${data.vcardFirstName.trim()};;;`,
        `FN:${fn || data.vcardOrg.trim()}`,
      ];
      if (data.vcardOrg.trim()) lines.push(`ORG:${data.vcardOrg.trim()}`);
      if (data.vcardTitle.trim()) lines.push(`TITLE:${data.vcardTitle.trim()}`);
      if (data.vcardPhone.trim()) lines.push(`TEL;TYPE=CELL:${data.vcardPhone.trim()}`);
      if (data.vcardEmail.trim()) lines.push(`EMAIL:${data.vcardEmail.trim()}`);
      if (data.vcardUrl.trim()) lines.push(`URL:${data.vcardUrl.trim()}`);
      if (data.vcardAddress.trim()) lines.push(`ADR:;;${data.vcardAddress.trim()};;;;`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }
    case 'sms': {
      const phone = data.smsPhone.trim();
      if (!phone) return '';
      return data.smsMessage.trim()
        ? `SMSTO:${phone}:${data.smsMessage.trim()}`
        : `SMSTO:${phone}`;
    }
    case 'geo': {
      const lat = data.geoLat.trim();
      const lng = data.geoLng.trim();
      if (!lat || !lng) return '';
      return `geo:${lat},${lng}`;
    }
    case 'calendar': {
      const title = data.calTitle.trim();
      if (!title) return '';
      const lines = ['BEGIN:VEVENT', `SUMMARY:${title}`];
      const dtStart = formatIcalDateTime(data.calStart);
      const dtEnd = formatIcalDateTime(data.calEnd);
      if (dtStart) lines.push(`DTSTART:${dtStart}`);
      if (dtEnd) lines.push(`DTEND:${dtEnd}`);
      if (data.calLocation.trim()) lines.push(`LOCATION:${data.calLocation.trim()}`);
      if (data.calDescription.trim()) {
        lines.push(`DESCRIPTION:${data.calDescription.trim().replace(/\n/g, '\\n')}`);
      }
      lines.push('END:VEVENT');
      return lines.join('\n');
    }
  }
}

export function validateContent(
  type: ContentType,
  data: QrContentData,
  payload: string
): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!payload.trim()) {
    errors.push('請輸入內容以產生 QR Code。');
    return { valid: false, errors, warnings };
  }

  switch (type) {
    case 'url': {
      const raw = data.url.trim();
      if (!raw.includes('.') && !raw.startsWith('http://localhost')) {
        warnings.push('網址似乎缺少網域後綴（例如 .com 或 .tw）。');
      }
      try {
        new URL(payload);
      } catch {
        errors.push('網址格式不正確，請確認內容無特殊空白或錯誤字元。');
      }
      break;
    }
    case 'phone': {
      if (!/^[+\d\s\-().]{4,24}$/.test(data.phone.trim())) {
        warnings.push('電話號碼建議僅包含數字、+ 號與連字號。');
      }
      break;
    }
    case 'email': {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.emailTo.trim())) {
        errors.push('請輸入有效的電子郵件地址（例如 name@example.com）。');
      }
      break;
    }
    case 'wifi': {
      if (data.wifiEncryption !== 'nopass' && !data.wifiPassword) {
        warnings.push('已選擇加密連線但尚未填寫 Wi-Fi 密碼。');
      }
      if (data.wifiEncryption === 'WPA' && data.wifiPassword && data.wifiPassword.length < 8) {
        warnings.push('WPA/WPA2 密碼通常至少需要 8 個字元。');
      }
      break;
    }
    case 'sms': {
      if (!/^[+\d\s\-().]{3,24}$/.test(data.smsPhone.trim())) {
        warnings.push('請確認簡訊收件電話號碼格式是否正確。');
      }
      break;
    }
    case 'geo': {
      const lat = Number(data.geoLat);
      const lng = Number(data.geoLng);
      if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        errors.push('緯度必須介於 -90 到 90 之間。');
      }
      if (Number.isNaN(lng) || lng < -180 || lng > 180) {
        errors.push('經度必須介於 -180 到 180 之間。');
      }
      break;
    }
    case 'calendar': {
      if (data.calStart && data.calEnd && data.calStart > data.calEnd) {
        warnings.push('結束時間早於開始時間，建議調整活動時間範圍。');
      }
      break;
    }
  }

  const byteLength = new TextEncoder().encode(payload).length;
  if (byteLength > 1200) {
    warnings.push(`內容長度達 ${byteLength} 位元組，模組密度高，建議縮短內容或放大輸出尺寸。`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function detectContentType(
  rawText: string
): { type: ContentType; patch: Partial<QrContentData>; label: string } | null {
  const input = rawText.trim();
  if (!input) return null;

  if (/^WIFI:/i.test(input)) {
    const ssidMatch = input.match(/S:([^;]*)/i);
    const passMatch = input.match(/P:([^;]*)/i);
    const encMatch = input.match(/T:(WPA2?|WEP|nopass)/i);
    const hiddenMatch = input.match(/H:(true|false)/i);
    const encRaw = (encMatch?.[1] || 'WPA').toUpperCase();
    const enc = encRaw === 'NOPASS' ? 'nopass' : encRaw === 'WEP' ? 'WEP' : 'WPA';
    return {
      type: 'wifi',
      label: 'Wi-Fi 無線網路',
      patch: {
        wifiSsid: (ssidMatch?.[1] || '').replace(/\\([\\;,:""])/g, '$1'),
        wifiPassword: (passMatch?.[1] || '').replace(/\\([\\;,:""])/g, '$1'),
        wifiEncryption: enc,
        wifiHidden: hiddenMatch?.[1]?.toLowerCase() === 'true',
      },
    };
  }

  if (/^BEGIN:VCARD/i.test(input)) {
    const fn = input.match(/FN:(.*)/i)?.[1]?.trim() || '';
    const org = input.match(/ORG:(.*)/i)?.[1]?.trim() || '';
    const title = input.match(/TITLE:(.*)/i)?.[1]?.trim() || '';
    const tel = input.match(/TEL[^:]*:(.*)/i)?.[1]?.trim() || '';
    const email = input.match(/EMAIL[^:]*:(.*)/i)?.[1]?.trim() || '';
    const url = input.match(/URL:(.*)/i)?.[1]?.trim() || '';
    return {
      type: 'vcard',
      label: '聯絡人 vCard',
      patch: {
        vcardFirstName: fn,
        vcardLastName: '',
        vcardOrg: org,
        vcardTitle: title,
        vcardPhone: tel,
        vcardEmail: email,
        vcardUrl: url,
      },
    };
  }

  if (/^BEGIN:VEVENT/i.test(input)) {
    const summary = input.match(/SUMMARY:(.*)/i)?.[1]?.trim() || '';
    const location = input.match(/LOCATION:(.*)/i)?.[1]?.trim() || '';
    const description = input.match(/DESCRIPTION:(.*)/i)?.[1]?.trim() || '';
    return {
      type: 'calendar',
      label: '行事曆活動',
      patch: {
        calTitle: summary,
        calLocation: location,
        calDescription: description.replace(/\\n/g, '\n'),
      },
    };
  }

  if (/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.test(input)) {
    const match = input.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i)!;
    return {
      type: 'geo',
      label: '地理位置 GPS',
      patch: { geoLat: match[1], geoLng: match[2] },
    };
  }

  if (/^smsto:/i.test(input)) {
    const rest = input.slice(6);
    const idx = rest.indexOf(':');
    return {
      type: 'sms',
      label: 'SMS 簡訊',
      patch: {
        smsPhone: idx >= 0 ? rest.slice(0, idx) : rest,
        smsMessage: idx >= 0 ? rest.slice(idx + 1) : '',
      },
    };
  }

  if (/^mailto:/i.test(input)) {
    const withoutPrefix = input.slice(7);
    const [addr, queryStr] = withoutPrefix.split('?');
    const params = new URLSearchParams(queryStr || '');
    return {
      type: 'email',
      label: '電子郵件 Email',
      patch: {
        emailTo: addr || '',
        emailSubject: params.get('subject') || '',
        emailBody: params.get('body') || '',
      },
    };
  }

  if (/^tel:/i.test(input)) {
    return {
      type: 'phone',
      label: '電話號碼',
      patch: { phone: input.slice(4).trim() },
    };
  }

  if (/^(https?:\/\/|www\.)/i.test(input)) {
    return {
      type: 'url',
      label: '網址 URL',
      patch: { url: input.startsWith('www.') ? `https://${input}` : input },
    };
  }

  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) {
    return {
      type: 'email',
      label: '電子郵件 Email',
      patch: { emailTo: input },
    };
  }

  if (/^(\+?\d[\d\s\-()]{6,20})$/.test(input)) {
    return {
      type: 'phone',
      label: '電話號碼',
      patch: { phone: input },
    };
  }

  const coordMatch = input.match(/^(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)$/);
  if (coordMatch) {
    return {
      type: 'geo',
      label: '地理位置 GPS',
      patch: { geoLat: coordMatch[1], geoLng: coordMatch[2] },
    };
  }

  return {
    type: 'text',
    label: '純文字',
    patch: { text: input },
  };
}

export function getContentSummaryTitle(
  type: ContentType,
  data: QrContentData,
  payload: string
): string {
  switch (type) {
    case 'url':
      return data.url.trim().replace(/^https?:\/\//i, '') || '網址 QR Code';
    case 'text':
      return data.text.trim().slice(0, 36) || '純文字 QR Code';
    case 'phone':
      return `電話 ${data.phone.trim()}`;
    case 'email':
      return `郵件 ${data.emailTo.trim()}`;
    case 'wifi':
      return `Wi-Fi: ${data.wifiSsid.trim()}`;
    case 'vcard': {
      const name = `${data.vcardLastName}${data.vcardFirstName}`.trim();
      return `名片: ${name || data.vcardOrg || '聯絡人'}`;
    }
    case 'sms':
      return `簡訊 ${data.smsPhone.trim()}`;
    case 'geo':
      return `座標 ${data.geoLat}, ${data.geoLng}`;
    case 'calendar':
      return `活動: ${data.calTitle.trim()}`;
    default:
      return payload.slice(0, 36) || 'QR Code';
  }
}

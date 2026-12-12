import type {
  ContentType,
  ExportConfig,
  PreviewBgMode,
  PrintConfig,
  QrContentData,
  QrStyleConfig,
  QrTemplate,
} from '../types/qr';

const KEYS = {
  THEME: 'qr_studio_theme_v1',
  WORKSPACE: 'qr_studio_workspace_v1',
  CUSTOM_TEMPLATES: 'qr_studio_custom_templates_v1',
};

export interface PersistedWorkspaceState {
  contentType: ContentType;
  contentData: QrContentData;
  style: QrStyleConfig;
  exportConfig: ExportConfig;
  previewBg: PreviewBgMode;
  printConfig: PrintConfig;
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

export function loadWorkspaceState(): Partial<PersistedWorkspaceState> | null {
  try {
    const raw = localStorage.getItem(KEYS.WORKSPACE);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<PersistedWorkspaceState>;
  } catch {
    return null;
  }
}

export function saveWorkspaceState(state: PersistedWorkspaceState): void {
  try {
    localStorage.setItem(KEYS.WORKSPACE, JSON.stringify(state));
  } catch {
    // Handle quota exceeded gracefully if large logo/bg images were embedded
    try {
      const stripped: PersistedWorkspaceState = {
        ...state,
        style: {
          ...state.style,
          logoDataUrl:
            state.style.logoDataUrl && state.style.logoDataUrl.length > 200000
              ? null
              : state.style.logoDataUrl,
          bgImageDataUrl:
            state.style.bgImageDataUrl && state.style.bgImageDataUrl.length > 200000
              ? null
              : state.style.bgImageDataUrl,
        },
      };
      localStorage.setItem(KEYS.WORKSPACE, JSON.stringify(stripped));
    } catch {
      // ignore
    }
  }
}

export function loadCustomTemplates(): QrTemplate[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_TEMPLATES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplates(templates: QrTemplate[]): void {
  try {
    localStorage.setItem(KEYS.CUSTOM_TEMPLATES, JSON.stringify(templates));
  } catch {
    // ignore
  }
}

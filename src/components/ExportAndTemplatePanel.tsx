import { useState } from 'react';
import { BookmarkPlus, Trash2 } from 'lucide-react';
import type { QrTemplate } from '../types/qr';

interface ExportAndTemplatePanelProps {
  templates: QrTemplate[];
  onApplyTemplate: (template: QrTemplate) => void;
  onSaveCustomTemplate: (name: string) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function ExportAndTemplatePanel({
  templates,
  onApplyTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
  onNotify,
}: ExportAndTemplatePanelProps) {
  const [templateCat, setTemplateCat] = useState<string>('全部');
  const [newTplName, setNewTplName] = useState('');

  const categories = ['全部', '預設', '商業', '簡約', '彩色', 'Logo', '自訂'];
  const filteredTemplates =
    templateCat === '全部'
      ? templates
      : templates.filter((t) => t.category === templateCat);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          範本與樣式管理
        </h3>
        <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
          {filteredTemplates.length} 款
        </span>
      </div>

      {/* Save current style */}
      <div className="mb-3 flex gap-1.5">
        <input
          type="text"
          value={newTplName}
          onChange={(e) => setNewTplName(e.target.value)}
          placeholder="輸入自訂樣式名稱..."
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
        <button
          type="button"
          onClick={() => {
            if (!newTplName.trim()) {
              onNotify('請先輸入自訂樣式名稱');
              return;
            }
            onSaveCustomTemplate(newTplName.trim());
            setNewTplName('');
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-900"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          儲存
        </button>
      </div>

      {/* Category Filter */}
      <div className="mb-3 flex flex-wrap gap-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setTemplateCat(cat)}
            className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              templateCat === cat
                ? 'bg-brand-500 font-semibold text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filteredTemplates.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          此分類尚無範本，可在上方儲存目前樣式。
        </div>
      ) : (
        <div className="max-h-[540px] space-y-2 overflow-y-auto pr-0.5">
          {filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 transition-colors hover:border-brand-500 dark:border-slate-800 dark:hover:border-brand-400"
            >
              <button
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <span
                  className="h-7 w-7 shrink-0 rounded-md border border-slate-200 dark:border-slate-700"
                  style={{
                    background:
                      tpl.style.gradientType !== 'none'
                        ? `linear-gradient(135deg, ${tpl.style.fgColor}, ${tpl.style.gradientColor2})`
                        : tpl.style.fgColor,
                  }}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tpl.name}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {tpl.category} · {tpl.description}
                  </div>
                </div>
              </button>
              {!tpl.isBuiltin && (
                <button
                  type="button"
                  onClick={() => onDeleteCustomTemplate(tpl.id)}
                  aria-label={`刪除 ${tpl.name}`}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

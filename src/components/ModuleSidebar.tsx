import { FileCode2, FileText, FolderOpen } from 'lucide-react';
import type { ModuleFile } from '../data/androidModuleFiles';

interface ModuleSidebarProps {
  files: ModuleFile[];
  selectedFileId: string;
  onSelectFile: (fileId: string) => void;
  lang: 'fa' | 'en';
  onToggleLang: (lang: 'fa' | 'en') => void;
  showOnMobile?: boolean;
}

const GROUP_LABELS: Record<ModuleFile['group'], { fa: string; en: string }> = {
  gradle: { fa: 'پیکربندی Gradle و مانیفست', en: 'Gradle & Manifest' },
  api: { fa: 'رابط عمومی (Public API)', en: 'Public API' },
  engine: { fa: 'موتور پردازش تصویر و PDF', en: 'Image & PDF Engine' },
  ui: { fa: 'صفحات Jetpack Compose', en: 'Compose UI Screens' },
  docs: { fa: 'مستندات و نصب', en: 'Documentation' },
};

const GROUP_ORDER: ModuleFile['group'][] = ['api', 'ui', 'engine', 'gradle', 'docs'];

export function ModuleSidebar({
  files,
  selectedFileId,
  onSelectFile,
  lang,
  onToggleLang,
  showOnMobile = false,
}: ModuleSidebarProps) {
  return (
    <aside
      aria-label={lang === 'fa' ? 'فایل‌های ماژول اندروید' : 'Android module files'}
      className={`${
        showOnMobile ? 'flex' : 'hidden lg:flex'
      } w-full flex-col border-b border-slate-200 bg-white lg:w-[272px] lg:shrink-0 lg:border-b-0 lg:border-e`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
          <FolderOpen className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="font-mono" dir="ltr">
            docscanner-compose
          </span>
        </div>
        <span className="text-xs text-slate-500 tabular-nums">
          {files.length} {lang === 'fa' ? 'فایل' : 'files'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {GROUP_ORDER.map((groupKey) => {
          const groupFiles = files.filter((f) => f.group === groupKey);
          if (groupFiles.length === 0) return null;
          return (
            <div key={groupKey}>
              <h2 className="px-2 pb-1.5 text-xs font-semibold text-slate-500">
                {lang === 'fa' ? GROUP_LABELS[groupKey].fa : GROUP_LABELS[groupKey].en}
              </h2>
              <ul className="space-y-0.5">
                {groupFiles.map((file) => {
                  const active = file.id === selectedFileId;
                  return (
                    <li key={file.id}>
                      <button
                        type="button"
                        onClick={() => onSelectFile(file.id)}
                        className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-start text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-50 font-semibold text-emerald-900'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {file.language === 'markdown' ? (
                          <FileText
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <FileCode2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate font-mono" dir="ltr">
                          {file.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-200 p-3">
        <div
          role="group"
          aria-label={lang === 'fa' ? 'زبان رابط کاربری' : 'Interface language'}
          className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => onToggleLang('fa')}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              lang === 'fa'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            فارسی
          </button>
          <button
            type="button"
            onClick={() => onToggleLang('en')}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              lang === 'en'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English
          </button>
        </div>
      </div>
    </aside>
  );
}

import { Download } from 'lucide-react';

export type StudioView = 'simulator' | 'code' | 'guide';

interface TopBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  onDownloadZip: () => void;
  lang: 'fa' | 'en';
}

export function TopBar({ activeView, onSelectView, onDownloadZip, lang }: TopBarProps) {
  const navItems: { id: StudioView; labelFa: string; labelEn: string }[] = [
    { id: 'simulator', labelFa: 'شبیه‌ساز زنده', labelEn: 'Live Simulator' },
    { id: 'code', labelFa: 'سورس ماژول', labelEn: 'Module Source' },
    { id: 'guide', labelFa: 'راهنمای نصب', labelEn: 'Integration Guide' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3 md:gap-8 md:px-6 md:py-3.5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('simulator');
          }}
          className="text-base md:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          DocScanner Compose
        </a>

        <nav
          aria-label={lang === 'fa' ? 'ناوبری اصلی' : 'Primary navigation'}
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 ${
                  isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {lang === 'fa' ? item.labelFa : item.labelEn}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-emerald-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 md:px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 active:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{lang === 'fa' ? 'دانلود ماژول (.zip)' : 'Download Module (.zip)'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile view switcher inside static flow (well under 15% cap) */}
      <nav
        aria-label={lang === 'fa' ? 'ناوبری موبایل' : 'Mobile navigation'}
        className="flex md:hidden items-center justify-around border-t border-slate-100 px-3 py-1.5"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'font-semibold text-emerald-700' : 'text-slate-600'
              }`}
            >
              {lang === 'fa' ? item.labelFa : item.labelEn}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

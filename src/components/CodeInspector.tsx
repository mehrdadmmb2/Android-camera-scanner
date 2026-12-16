import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ModuleFile } from '../data/androidModuleFiles';

interface CodeInspectorProps {
  file: ModuleFile;
  lang: 'fa' | 'en';
}

export function CodeInspector({ file, lang }: CodeInspectorProps) {
  const [copied, setCopied] = useState(false);

  const lines = file.content.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = file.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono text-slate-900 font-semibold" dir="ltr">
              {file.path}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {lines.length} {lang === 'fa' ? 'خط' : 'lines'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {lang === 'fa' ? file.summaryFa : file.summaryEn}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span className="text-emerald-700">
                {lang === 'fa' ? 'کپی شد' : 'Copied'}
              </span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'fa' ? 'کپی فایل' : 'Copy File'}</span>
            </>
          )}
        </button>
      </div>

      <div
        dir="ltr"
        className="max-h-[calc(100vh-230px)] overflow-auto bg-slate-950 p-4 text-[13px] leading-6 text-slate-100"
      >
        <table className="w-full border-collapse font-mono">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className="hover:bg-slate-900/70">
                <td className="w-11 select-none pe-4 text-end text-xs text-slate-500 tabular-nums align-top">
                  {index + 1}
                </td>
                <td className="whitespace-pre text-slate-100">{line || ' '}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

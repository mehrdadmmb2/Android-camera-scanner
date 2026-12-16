import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

interface IntegrationGuideProps {
  lang: 'fa' | 'en';
  onDownloadZip: () => void;
  onOpenFile: (fileId: string) => void;
}

interface SnippetCardProps {
  title: string;
  subtitle: string;
  code: string;
  lang: 'fa' | 'en';
}

function SnippetBlock({ title, subtitle, code, lang }: SnippetCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore fallback error
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span className="text-emerald-700">{lang === 'fa' ? 'کپی شد' : 'Copied'}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'fa' ? 'کپی کد' : 'Copy'}</span>
            </>
          )}
        </button>
      </div>
      <pre
        dir="ltr"
        className="overflow-x-auto bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function IntegrationGuide({ lang, onDownloadZip, onOpenFile }: IntegrationGuideProps) {
  const settingsGradleSnippet = `include(":app")
include(":docscanner-compose")`;

  const appGradleSnippet = `dependencies {
    implementation(project(":docscanner-compose"))
}`;

  const launcherSnippet = `@Composable
fun InvoiceScreen() {
    val context = LocalContext.current

    val scanner = rememberDocScannerLauncher(
        config = DocScannerConfig(
            allowMultiPage = true,
            defaultFilter = DocumentFilter.MAGIC_COLOR,
            outputFormat = OutputFormat.BOTH
        )
    ) { result ->
        result?.pdfFile?.let { pdf ->
            DocScanner.sharePdf(context, pdf)
        }
    }

    Button(onClick = { scanner.launch() }) {
        Text("اسکن مدرک")
    }
}`;

  const sheetSnippet = `@Composable
fun InlineScannerExample() {
    var showScanner by remember { mutableStateOf(false) }

    Button(onClick = { showScanner = true }) {
        Text("باز کردن اسکنر")
    }

    if (showScanner) {
        DocScannerSheet(
            onResult = { result ->
                showScanner = false
                // result.pdfFile -> فایل PDF نهایی
                // result.imageFiles -> لیست عکس‌های ادیت‌شده
            },
            onDismiss = { showScanner = false }
        )
    }
}`;

  const apiRows = [
    {
      api: 'rememberDocScannerLauncher(config, onResult)',
      descFa: 'ساده‌ترین راه برای اجرای اسکنر از هر دکمه Compose بدون درگیری با مجوزها یا اکتیویتی.',
      descEn: 'Easiest one-line launcher from any Composable button with zero boilerplate.',
      fileId: 'doc-scanner',
    },
    {
      api: 'DocScannerSheet(config, onResult, onDismiss)',
      descFa: 'نمایش تمام‌صفحه اسکنر به عنوان دیالوگ مستقیم داخل درخت Compose فعلی شما.',
      descEn: 'Drop-in full-screen Compose Dialog inside your existing screen hierarchy.',
      fileId: 'doc-scanner',
    },
    {
      api: 'DocScanner.sharePdf(context, pdfFile)',
      descFa: 'باز کردن منوی اشتراک‌گذاری اندروید (واتساپ، تلگرام، ایمیل) با FileProvider امن.',
      descEn: 'Launches Android system share sheet via isolated FileProvider URI.',
      fileId: 'share-utils',
    },
    {
      api: 'DocScanner.shareImages(context, imageFiles)',
      descFa: 'ارسال هم‌زمان یک یا چند عکس اسکن‌شده با ACTION_SEND_MULTIPLE.',
      descEn: 'Shares one or multiple scanned JPEG pages via ACTION_SEND_MULTIPLE.',
      fileId: 'share-utils',
    },
    {
      api: 'DocScanner.savePdfToDownloads(context, pdfFile)',
      descFa: 'ذخیره مستقیم فایل PDF خروجی در پوشه Downloads/DocScanner گوشی.',
      descEn: 'Saves exported PDF cleanly to MediaStore Downloads/DocScanner.',
      fileId: 'share-utils',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="max-w-2xl">
          <h1 className="text-xl font-bold text-slate-900">
            {lang === 'fa'
              ? 'افزودن ماژول docscanner-compose به پروژه اندروید'
              : 'Add docscanner-compose to your Android project'}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-600">
            {lang === 'fa'
              ? 'این ماژول بدون نیاز به OpenCV بومی نوشته شده و با CameraX، Jetpack Compose Material 3 و PdfDocument استاندارد اندروید کار می‌کند. کافی است پوشه ماژول را در روت پروژه کپی کنید.'
              : 'Built purely on CameraX, Jetpack Compose Material 3, and native Android Matrix/PdfDocument with zero native OpenCV bloat. Extract the module into your project root and add two lines to Gradle.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{lang === 'fa' ? 'دانلود پکیج ماژول (.zip)' : 'Download Module (.zip)'}</span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SnippetBlock
          title={lang === 'fa' ? '۰۱. معرفی در settings.gradle.kts' : '01. Include in settings.gradle.kts'}
          subtitle={
            lang === 'fa'
              ? 'پس از استخراج پوشه docscanner-compose کنار پوشه app'
              : 'After placing docscanner-compose next to your app folder'
          }
          code={settingsGradleSnippet}
          lang={lang}
        />

        <SnippetBlock
          title={lang === 'fa' ? '۰۲. افزودن به app/build.gradle.kts' : '02. Add to app/build.gradle.kts'}
          subtitle={
            lang === 'fa'
              ? 'فقط یک خط در بخش dependencies ماژول app'
              : 'Single dependency line inside your app module'
          }
          code={appGradleSnippet}
          lang={lang}
        />

        <SnippetBlock
          title={
            lang === 'fa'
              ? '۰۳. استفاده سریع با Launcher (پیشنهادی)'
              : '03. Quick Launch with rememberDocScannerLauncher'
          }
          subtitle={
            lang === 'fa'
              ? 'دریافت فوری فایل PDF و عکس‌ها + اشتراک‌گذاری با یک خط'
              : 'Receive PDF + JPEG files and share immediately'
          }
          code={launcherSnippet}
          lang={lang}
        />

        <SnippetBlock
          title={
            lang === 'fa'
              ? '۰۴. یا نمایش مستقیم با DocScannerSheet'
              : '04. Or Drop-in DocScannerSheet Composable'
          }
          subtitle={
            lang === 'fa'
              ? 'مناسب برای نمایش داخل هر صفحه Compose بدون نیاز به تغییر ناوبری'
              : 'Renders full-screen scanner dialog directly in Compose'
          }
          code={sheetSnippet}
          lang={lang}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            {lang === 'fa' ? 'مرجع توابع اصلی کتابخانه' : 'Public API Reference'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3 text-start">{lang === 'fa' ? 'متد / کامپوزابل' : 'API'}</th>
                <th className="px-5 py-3 text-start">{lang === 'fa' ? 'کاربرد' : 'Description'}</th>
                <th className="px-5 py-3 text-end">{lang === 'fa' ? 'فایل' : 'Source'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {apiRows.map((row) => (
                <tr key={row.api} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono text-xs text-slate-900" dir="ltr">
                    {row.api}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {lang === 'fa' ? row.descFa : row.descEn}
                  </td>
                  <td className="px-5 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => onOpenFile(row.fileId)}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'fa' ? 'مشاهده کد' : 'View Source'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

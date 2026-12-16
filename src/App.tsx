import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, FileCode2 } from 'lucide-react';
import { CodeInspector } from './components/CodeInspector';
import { IntegrationGuide } from './components/IntegrationGuide';
import { ModuleSidebar } from './components/ModuleSidebar';
import {
  PhoneScannerSimulator,
  type SimulatedPage,
  type SimulatorStage,
} from './components/PhoneScannerSimulator';
import { TopBar, type StudioView } from './components/TopBar';
import { ANDROID_MODULE_FILES } from './data/androidModuleFiles';
import { buildZipArchive } from './utils/zipBuilder';

const STAGE_KOTLIN_MAP: Record<
  SimulatorStage,
  {
    fileId: string;
    titleFa: string;
    titleEn: string;
    descFa: string;
    descEn: string;
    snippet: string;
  }
> = {
  capture: {
    fileId: 'camera-screen',
    titleFa: 'CameraCaptureScreen.kt — ثبت تصویر با CameraX و گالری',
    titleEn: 'CameraCaptureScreen.kt — CameraX & Gallery Import',
    descFa:
      'مجوز دوربین را خودکار مدیریت می‌کند، راهنمای کادر و فلاش دارد و اجازه انتخاب مستقیم عکس از گالری را با PickVisualMedia می‌دهد.',
    descEn:
      'Handles runtime CAMERA permission, flash torch, alignment guide, and PickVisualMedia gallery import.',
    snippet: `val scanner = rememberDocScannerLauncher(
    config = DocScannerConfig(
        allowMultiPage = true,
        defaultFilter = DocumentFilter.MAGIC_COLOR,
        enableGalleryImport = true
    )
) { result ->
    result?.pdfFile?.let { pdf -> DocScanner.sharePdf(context, pdf) }
}

Button(onClick = { scanner.launch() }) {
    Text("Scan Document")
}`,
  },
  crop: {
    fileId: 'perspective-transformer',
    titleFa: 'PerspectiveCropScreen.kt — اصلاح زاویه و برش ۴ گوشه',
    titleEn: 'PerspectiveCropScreen.kt — 4-Corner Perspective Warp',
    descFa:
      'مختصات ۴ گوشه مدرک را به صورت خودکار تشخیص می‌دهد و با Android Matrix.setPolyToPoly بدون نیاز به OpenCV تصویر کج را صاف می‌کند.',
    descEn:
      'Detects document corners automatically and rectifies skewed photos with native Matrix.setPolyToPoly.',
    snippet: `val warpedBitmap = PerspectiveTransformer.warpPerspective(
    source = sampledBitmap,
    quad = finalQuad, // TL, TR, BR, BL normalized [0..1]
    rotationDegrees = rotationDeg,
    maxDimensionPx = config.maxOutputDimensionPx
)`,
  },
  edit: {
    fileId: 'filter-engine',
    titleFa: 'DocumentFilterEngine.kt — فیلترهای شبیه CamScanner',
    titleEn: 'DocumentFilterEngine.kt — CamScanner Filter Pipeline',
    descFa:
      'فیلترهای Magic Color، سیاه‌وسفید مدرک، خاکستری و شفاف‌سازی به همراه تنظیم روشنایی، کنتراست و چرخش ۹۰ درجه را روی Bitmap اعمال می‌کند.',
    descEn:
      'Applies Magic Color, B&W binarization, Grayscale, Sharpen, brightness, contrast, and rotation.',
    snippet: `val enhanced = DocumentFilterEngine.applyAdjustments(
    source = warpedBitmap,
    filter = DocumentFilter.MAGIC_COLOR,
    brightness = 0.0f,
    contrast = 1.15f,
    rotationDegrees = 0
)`,
  },
  review: {
    fileId: 'pdf-generator',
    titleFa: 'PdfGenerator.kt & ShareUtils.kt — خروجی PDF، عکس و ارسال',
    titleEn: 'PdfGenerator.kt & ShareUtils.kt — Multi-Page PDF & Share',
    descFa:
      'صفحات اسکن‌شده را با android.graphics.pdf.PdfDocument به PDF استاندارد A4 تبدیل کرده و از طریق FileProvider امن به هر اپلیکیشنی ارسال می‌کند.',
    descEn:
      'Builds multi-page A4 PDFs with native PdfDocument and shares PDF or JPEGs securely via FileProvider.',
    snippet: `val pdfFile = PdfGenerator.createPdfFromImageFiles(
    imageFiles = scannedPages.map { it.processedImageFile },
    outputFile = File(cacheDir, "Scan_Document.pdf")
)

// اشتراک‌گذاری مستقیم در واتساپ، تلگرام و ایمیل
DocScanner.sharePdf(context, pdfFile)`,
  },
};

export default function App() {
  const [lang, setLang] = useState<'fa' | 'en'>('fa');
  const [activeView, setActiveView] = useState<StudioView>('simulator');
  const [selectedFileId, setSelectedFileId] = useState<string>('doc-scanner');
  const [simStage, setSimStage] = useState<SimulatorStage>('capture');
  const [scannedPages, setScannedPages] = useState<SimulatedPage[]>([]);
  const [copiedQuickSnippet, setCopiedQuickSnippet] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  }, [lang]);

  const selectedFile =
    ANDROID_MODULE_FILES.find((f) => f.id === selectedFileId) ?? ANDROID_MODULE_FILES[0];

  const handleSelectFile = (fileId: string) => {
    setSelectedFileId(fileId);
    setActiveView('code');
  };

  const handleDownloadModuleZip = () => {
    const zipBytes = buildZipArchive(
      ANDROID_MODULE_FILES.map((file) => ({
        path: file.path,
        content: file.content,
      }))
    );
    const zipBuffer = zipBytes.buffer.slice(
      zipBytes.byteOffset,
      zipBytes.byteOffset + zipBytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([zipBuffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'docscanner-compose.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const stageInfo = STAGE_KOTLIN_MAP[simStage];

  const handleCopyStageSnippet = async () => {
    try {
      await navigator.clipboard.writeText(stageInfo.snippet);
      setCopiedQuickSnippet(true);
      window.setTimeout(() => setCopiedQuickSnippet(false), 1800);
    } catch {
      // Ignore clipboard permission fallback
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-hidden">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onDownloadZip={handleDownloadModuleZip}
        lang={lang}
      />

      <div className="flex flex-1 flex-col lg:flex-row min-w-0">
        <ModuleSidebar
          files={ANDROID_MODULE_FILES}
          selectedFileId={selectedFileId}
          onSelectFile={handleSelectFile}
          lang={lang}
          onToggleLang={setLang}
          showOnMobile={activeView === 'code'}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-5 lg:p-8">
          {activeView === 'simulator' && (
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="max-w-2xl">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
                    {lang === 'fa'
                      ? 'کتابخانه اسکنر مدارک Jetpack Compose'
                      : 'Jetpack Compose Document Scanner Module'}
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600 leading-6">
                    {lang === 'fa'
                      ? 'جریان کامل اسکن، برش پرسپکتیو، فیلترهای شبیه CamScanner، خروجی PDF/عکس و اشتراک‌گذاری را همین‌جا تست کنید و کل ماژول آماده اندروید را یک‌جا دانلود نمایید.'
                      : 'Test the 4-stage CamScanner workflow live—perspective warp, document filters, multi-page PDF export & share—and download the ready-to-drop-in Gradle library module.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
                  <span>Min SDK 24</span>
                  <span aria-hidden="true">·</span>
                  <span>Compose BOM 2025</span>
                  <span aria-hidden="true">·</span>
                  <span>CameraX 1.4</span>
                </div>
              </div>

              <div className="grid gap-8 lg:grid-cols-[400px_1fr] items-start">
                {/* Interactive Mobile Simulator */}
                <div className="min-w-0">
                  <PhoneScannerSimulator
                    lang={lang}
                    stage={simStage}
                    onStageChange={setSimStage}
                    pages={scannedPages}
                    onPagesChange={setScannedPages}
                    onInspectFile={handleSelectFile}
                  />
                </div>

                {/* Stage-synced Kotlin Context & Quick Integration Panel */}
                <div className="min-w-0 space-y-5">
                  <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-slate-900">
                          {lang === 'fa' ? stageInfo.titleFa : stageInfo.titleEn}
                        </h2>
                        <p className="mt-1 text-xs text-slate-600 leading-5">
                          {lang === 'fa' ? stageInfo.descFa : stageInfo.descEn}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyStageSnippet}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {copiedQuickSnippet ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                              <span className="text-emerald-700">
                                {lang === 'fa' ? 'کپی شد' : 'Copied'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{lang === 'fa' ? 'کپی کد' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectFile(stageInfo.fileId)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FileCode2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span>{lang === 'fa' ? 'مشاهده کل فایل' : 'Open Full File'}</span>
                        </button>
                      </div>
                    </div>

                    <div dir="ltr" className="bg-slate-950 p-4">
                      <pre className="overflow-x-auto font-mono text-xs leading-6 text-slate-100">
                        <code>{stageInfo.snippet}</code>
                      </pre>
                    </div>
                  </section>

                  {/* Quick Architectural Overview Grid */}
                  <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">
                        {lang === 'fa' ? 'نحوه کار ماژول در پروژه شما' : 'How it plugs into your app'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('guide')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        <span>{lang === 'fa' ? 'راهنمای کامل نصب' : 'Full Setup Guide'}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                        <div className="font-semibold text-slate-900">
                          {lang === 'fa' ? '۱. اضافه به Gradle' : '1. Drop-in Gradle'}
                        </div>
                        <p className="mt-1 text-slate-600 leading-5">
                          {lang === 'fa'
                            ? 'بدون نیاز به کتابخانه بومی OpenCV؛ حجم APK کم و سازگار با تمام معماری‌ها.'
                            : 'Pure AndroidX, CameraX & Matrix APIs—zero native .so bloat.'}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                        <div className="font-semibold text-slate-900">
                          {lang === 'fa' ? '۲. فراخوانی ۳ خطی' : '2. 3-Line Launcher'}
                        </div>
                        <p className="mt-1 text-slate-600 leading-5">
                          {lang === 'fa'
                            ? 'با rememberDocScannerLauncher یا DocScannerSheet از هر صفحه کامپوز اجرا کنید.'
                            : 'Call rememberDocScannerLauncher or DocScannerSheet from any Composable.'}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                        <div className="font-semibold text-slate-900">
                          {lang === 'fa' ? '۳. خروجی PDF و ارسال' : '3. PDF, JPEG & Share'}
                        </div>
                        <p className="mt-1 text-slate-600 leading-5">
                          {lang === 'fa'
                            ? 'خروجی هم‌زمان pdfFile و imageFiles همراه با متدهای آماده اشتراک‌گذاری و ذخیره.'
                            : 'Returns ready File/Uri outputs plus built-in share & save helpers.'}
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {activeView === 'code' && (
            <div className="mx-auto max-w-6xl">
              <CodeInspector file={selectedFile} lang={lang} />
            </div>
          )}

          {activeView === 'guide' && (
            <div className="mx-auto max-w-6xl">
              <IntegrationGuide
                lang={lang}
                onDownloadZip={handleDownloadModuleZip}
                onOpenFile={handleSelectFile}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

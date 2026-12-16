import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Crop,
  Download,
  FileImage,
  FileText,
  ImagePlus,
  Maximize2,
  Plus,
  RotateCw,
  Share2,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { SAMPLE_DOCUMENTS } from '../data/androidModuleFiles';
import {
  applyDocumentFilterPixels,
  detectDocumentQuadHeuristic,
  estimateWarpedDimensions,
  warpPerspectivePixels,
  type DocumentFilterType,
  type Point2D,
  type QuadCorners,
} from '../utils/imageProcessing';
import { base64ToUint8Array, buildPdfFromJpegs } from '../utils/pdfBuilder';

export type SimulatorStage = 'capture' | 'crop' | 'edit' | 'review';

export interface SimulatedPage {
  id: string;
  rawUrl: string;
  quad: QuadCorners;
  filter: DocumentFilterType;
  brightness: number;
  contrast: number;
  rotationDeg: number;
  processedDataUrl: string;
  widthPx: number;
  heightPx: number;
}

interface PhoneScannerSimulatorProps {
  lang: 'fa' | 'en';
  stage: SimulatorStage;
  onStageChange: (stage: SimulatorStage) => void;
  pages: SimulatedPage[];
  onPagesChange: (pages: SimulatedPage[]) => void;
  onInspectFile: (fileId: string) => void;
}

interface LoadedImageBuffer {
  url: string;
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}

const FILTER_OPTIONS: { id: DocumentFilterType; labelFa: string; labelEn: string }[] = [
  { id: 'original', labelFa: 'اصلی', labelEn: 'Original' },
  { id: 'magic_color', labelFa: 'رنگ جادویی', labelEn: 'Magic Color' },
  { id: 'bw_document', labelFa: 'سیاه‌وسفید', labelEn: 'B&W Doc' },
  { id: 'grayscale', labelFa: 'خاکستری', labelEn: 'Grayscale' },
  { id: 'sharpen', labelFa: 'شفاف‌سازی', labelEn: 'Sharpen' },
];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PhoneScannerSimulator({
  lang,
  stage,
  onStageChange,
  pages,
  onPagesChange,
  onInspectFile,
}: PhoneScannerSimulatorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [rawUrl, setRawUrl] = useState<string>(SAMPLE_DOCUMENTS[0].imageUrl);
  const [loadedBuffer, setLoadedBuffer] = useState<LoadedImageBuffer | null>(null);
  const [quad, setQuad] = useState<QuadCorners>([
    ...SAMPLE_DOCUMENTS[0].defaultQuad.map((p) => ({ ...p })),
  ] as QuadCorners);
  const [activeHandle, setActiveHandle] = useState<number | null>(null);
  const [cropRotation, setCropRotation] = useState<number>(0);

  // Warped base pixels before filter
  const [warpedBase, setWarpedBase] = useState<{
    rgba: Uint8ClampedArray;
    width: number;
    height: number;
  } | null>(null);

  const [filter, setFilter] = useState<DocumentFilterType>('magic_color');
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(10);
  const [editRotation, setEditRotation] = useState<number>(0);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sharePreviewOpen, setSharePreviewOpen] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load image URL into offscreen canvas RGBA buffer for real perspective warp
  const loadSourceImage = useCallback(
    (url: string, presetQuad?: readonly Point2D[]) => {
      setLoadError(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxDim = 760;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(64, Math.round(img.naturalWidth * scale));
        const h = Math.max(64, Math.round(img.naturalHeight * scale));
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const buf: LoadedImageBuffer = {
          url,
          width: w,
          height: h,
          rgba: imageData.data,
        };
        setLoadedBuffer(buf);
        setRawUrl(url);
        setCropRotation(0);

        if (presetQuad && presetQuad.length === 4) {
          setQuad([
            { ...presetQuad[0] },
            { ...presetQuad[1] },
            { ...presetQuad[2] },
            { ...presetQuad[3] },
          ]);
        } else {
          setQuad(detectDocumentQuadHeuristic(imageData.data, w, h));
        }
      };
      img.onerror = () => {
        setLoadError(
          lang === 'fa' ? 'خطا در بارگذاری تصویر انتخاب‌شده.' : 'Failed to load selected image.'
        );
      };
      img.src = url;
    },
    [lang]
  );

  useEffect(() => {
    loadSourceImage(SAMPLE_DOCUMENTS[0].imageUrl, SAMPLE_DOCUMENTS[0].defaultQuad);
  }, [loadSourceImage]);

  const showTempStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3200);
  };

  const handleSelectSample = (sampleId: string) => {
    const sample = SAMPLE_DOCUMENTS.find((s) => s.id === sampleId);
    if (!sample) return;
    setEditingPageId(null);
    loadSourceImage(sample.imageUrl, sample.defaultQuad);
    onStageChange('crop');
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingPageId(null);
        loadSourceImage(reader.result);
        onStageChange('crop');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Dragging 4 corners in crop stage
  const updateCornerFromPointer = (clientX: number, clientY: number, handleIdx: number) => {
    const box = cropBoxRef.current;
    if (!box || !loadedBuffer) return;
    const rect = box.getBoundingClientRect();
    const boxAspect = rect.width / rect.height;
    const imgAspect = loadedBuffer.width / loadedBuffer.height;

    let drawnW = rect.width;
    let drawnH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (imgAspect > boxAspect) {
      drawnH = rect.width / imgAspect;
      offsetY = (rect.height - drawnH) / 2;
    } else {
      drawnW = rect.height * imgAspect;
      offsetX = (rect.width - drawnW) / 2;
    }

    const nx = Math.max(0.02, Math.min(0.98, (clientX - rect.left - offsetX) / drawnW));
    const ny = Math.max(0.02, Math.min(0.98, (clientY - rect.top - offsetY) / drawnH));

    setQuad((prev) => {
      const next: QuadCorners = [
        { ...prev[0] },
        { ...prev[1] },
        { ...prev[2] },
        { ...prev[3] },
      ];
      next[handleIdx] = { x: nx, y: ny };
      return next;
    });
  };

  const handleConfirmCrop = () => {
    if (!loadedBuffer) return;
    const { width, height } = estimateWarpedDimensions(
      quad,
      loadedBuffer.width,
      loadedBuffer.height,
      720
    );
    const warpedRgba = warpPerspectivePixels(
      loadedBuffer.rgba,
      loadedBuffer.width,
      loadedBuffer.height,
      quad,
      width,
      height
    );
    setWarpedBase({ rgba: warpedRgba, width, height });
    setEditRotation(cropRotation);
    setFilter('magic_color');
    setBrightness(0);
    setContrast(10);
    onStageChange('edit');
  };

  // Render live edited preview onto editCanvasRef
  useEffect(() => {
    if (stage !== 'edit' || !warpedBase || !editCanvasRef.current) return;
    const filteredRgba = applyDocumentFilterPixels(
      warpedBase.rgba,
      warpedBase.width,
      warpedBase.height,
      { filter, brightness, contrast }
    );

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = warpedBase.width;
    tempCanvas.height = warpedBase.height;
    const tCtx = tempCanvas.getContext('2d');
    if (!tCtx) return;
    const imgData = new ImageData(
      new Uint8ClampedArray(filteredRgba),
      warpedBase.width,
      warpedBase.height
    );
    tCtx.putImageData(imgData, 0, 0);

    const normRot = ((editRotation % 360) + 360) % 360;
    const swap = normRot === 90 || normRot === 270;
    const outW = swap ? warpedBase.height : warpedBase.width;
    const outH = swap ? warpedBase.width : warpedBase.height;

    const canvas = editCanvasRef.current;
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate((normRot * Math.PI) / 180);
    ctx.drawImage(tempCanvas, -warpedBase.width / 2, -warpedBase.height / 2);
    ctx.restore();
  }, [stage, warpedBase, filter, brightness, contrast, editRotation]);

  const handleConfirmEdit = () => {
    const canvas = editCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const newPage: SimulatedPage = {
      id: editingPageId ?? `page-${Date.now()}`,
      rawUrl,
      quad: quad.map((p) => ({ ...p })) as QuadCorners,
      filter,
      brightness,
      contrast,
      rotationDeg: editRotation,
      processedDataUrl: dataUrl,
      widthPx: canvas.width,
      heightPx: canvas.height,
    };

    const existingIdx = pages.findIndex((p) => p.id === newPage.id);
    if (existingIdx >= 0) {
      const updated = [...pages];
      updated[existingIdx] = newPage;
      onPagesChange(updated);
    } else {
      onPagesChange([...pages, newPage]);
    }
    setEditingPageId(null);
    onStageChange('review');
  };

  const handleExportPdf = () => {
    if (pages.length === 0) return;
    const pdfBytes = buildPdfFromJpegs(
      pages.map((p) => ({
        jpegBytes: base64ToUint8Array(p.processedDataUrl),
        widthPx: p.widthPx,
        heightPx: p.heightPx,
      }))
    );
    const pdfBuffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
    triggerDownload(blob, `DocScanner_${pages.length}pages.pdf`);
    showTempStatus(
      lang === 'fa'
        ? `فایل PDF (${pages.length} صفحه) آماده و دانلود شد.`
        : `Exported ${pages.length}-page PDF.`
    );
  };

  const handleExportImages = () => {
    if (pages.length === 0) return;
    pages.forEach((p, idx) => {
      const bytes = base64ToUint8Array(p.processedDataUrl);
      const imgBuffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      const blob = new Blob([imgBuffer], { type: 'image/jpeg' });
      triggerDownload(blob, `DocScanner_Page_${idx + 1}.jpg`);
    });
    showTempStatus(
      lang === 'fa'
        ? `${pages.length} تصویر JPEG دانلود شد.`
        : `Downloaded ${pages.length} JPEG image(s).`
    );
  };

  const handleShare = async () => {
    if (pages.length === 0) return;
    const pdfBytes = buildPdfFromJpegs(
      pages.map((p) => ({
        jpegBytes: base64ToUint8Array(p.processedDataUrl),
        widthPx: p.widthPx,
        heightPx: p.heightPx,
      }))
    );
    const pdfBuffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteOffset + pdfBytes.byteLength
    ) as ArrayBuffer;
    const file = new File([pdfBuffer], `DocScanner_${pages.length}pages.pdf`, {
      type: 'application/pdf',
    });

    if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: 'DocScanner Compose Document',
          files: [file],
        });
        showTempStatus(lang === 'fa' ? 'فایل به اشتراک گذاشته شد.' : 'Shared successfully.');
        return;
      } catch {
        // User cancelled or browser blocked; fall back to share sheet preview
      }
    }
    setSharePreviewOpen(true);
  };

  // Compute displayed image bounds inside cropBoxRef for crisp SVG polygon alignment
  const getCropImageBox = () => {
    if (!loadedBuffer) return { leftPct: 0, topPct: 0, widthPct: 100, heightPct: 100 };
    const boxW = 332;
    const boxH = 440;
    const boxAspect = boxW / boxH;
    const imgAspect = loadedBuffer.width / loadedBuffer.height;
    let w = boxW;
    let h = boxH;
    let x = 0;
    let y = 0;
    if (imgAspect > boxAspect) {
      h = boxW / imgAspect;
      y = (boxH - h) / 2;
    } else {
      w = boxH * imgAspect;
      x = (boxW - w) / 2;
    }
    return {
      leftPct: (x / boxW) * 100,
      topPct: (y / boxH) * 100,
      widthPct: (w / boxW) * 100,
      heightPct: (h / boxH) * 100,
    };
  };

  const cropBox = getCropImageBox();

  return (
    <div className="flex flex-col items-center">
      {/* Hidden file input for real user image uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadFile}
        className="sr-only"
        aria-label={lang === 'fa' ? 'آپلود تصویر مدرک' : 'Upload document photo'}
      />

      {/* Simulated Android Phone Viewport (fixed LTR inside device frame to match Android Compose UI) */}
      <div
        dir="ltr"
        data-testid="android-phone-simulator"
        data-stage={stage}
        className="w-full max-w-[376px] overflow-hidden rounded-[28px] border-[6px] border-slate-900 bg-slate-950 shadow-lg"
      >
        {/* Status Bar */}
        <div className="flex items-center justify-between bg-slate-950 px-5 py-2 text-[11px] font-medium text-slate-300">
          <span className="tabular-nums">09:41</span>
          <span className="font-mono text-[10px] text-slate-400">DocScannerSheet</span>
          <span className="tabular-nums">100%</span>
        </div>

        {/* Screen Body */}
        <div className="relative flex h-[560px] flex-col bg-slate-950 text-white">
          {loadError && (
            <div className="bg-red-900/90 px-4 py-2 text-xs text-red-100">{loadError}</div>
          )}

          {/* STAGE 1: CAPTURE */}
          {stage === 'capture' && (
            <div className="flex flex-1 flex-col justify-between">
              <div
                dir={lang === 'fa' ? 'rtl' : 'ltr'}
                className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80"
              >
                <span className="text-sm font-semibold">
                  {lang === 'fa' ? 'اسکن مدرک (CameraX)' : 'Scan Document (CameraX)'}
                </span>
                {pages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onStageChange('review')}
                    className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer tabular-nums"
                  >
                    {lang === 'fa' ? `صفحات (${pages.length})` : `Pages (${pages.length})`}
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <p className="text-xs text-slate-300" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
                  {lang === 'fa'
                    ? 'یک نمونه مدرک زاویه‌دار انتخاب کنید یا عکس دلخواه خود را آپلود کنید:'
                    : 'Pick a sample angled document or upload your own photo:'}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {SAMPLE_DOCUMENTS.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleSelectSample(doc.id)}
                      className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-start transition-colors hover:border-emerald-500/70 hover:bg-slate-900 cursor-pointer"
                    >
                      <img
                        src={doc.imageUrl}
                        alt={lang === 'fa' ? doc.titleFa : doc.titleEn}
                        referrerPolicy="no-referrer"
                        className="h-14 w-11 rounded-md object-cover bg-slate-800 shrink-0"
                      />
                      <div className="min-w-0 flex-1" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
                        <div className="text-xs font-semibold text-white truncate">
                          {lang === 'fa' ? doc.titleFa : doc.titleEn}
                        </div>
                        <div className="mt-0.5 text-[11px] text-emerald-400">
                          {lang === 'fa' ? 'شروع اسکن و اصلاح زاویه' : 'Scan & perspective crop'}
                        </div>
                      </div>
                      <Camera className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-800 bg-slate-900/80 p-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {lang === 'fa'
                      ? 'آپلود عکس مدرک از دستگاه شما'
                      : 'Import Photo from Device'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: PERSPECTIVE CROP */}
          {stage === 'crop' && (
            <div className="flex flex-1 flex-col justify-between bg-slate-900">
              <div className="flex items-center justify-between px-3 py-2.5 bg-slate-950 border-b border-slate-800">
                <button
                  type="button"
                  onClick={() => onStageChange('capture')}
                  aria-label={lang === 'fa' ? 'بازگشت به دوربین' : 'Back to capture'}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold">
                  {lang === 'fa' ? 'تنظیم ۴ گوشه مدرک' : 'Adjust 4 Corners'}
                </span>
                <button
                  type="button"
                  onClick={handleConfirmCrop}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  {lang === 'fa' ? 'مرحله بعد' : 'Next'}
                </button>
              </div>

              {/* Interactive Canvas Area */}
              <div className="relative flex-1 flex items-center justify-center p-4 select-none">
                <div
                  ref={cropBoxRef}
                  className="relative w-[332px] h-[440px] touch-none"
                  onPointerMove={(e) => {
                    if (activeHandle !== null) {
                      updateCornerFromPointer(e.clientX, e.clientY, activeHandle);
                    }
                  }}
                  onPointerUp={() => setActiveHandle(null)}
                  onPointerCancel={() => setActiveHandle(null)}
                >
                  <img
                    src={rawUrl}
                    alt={lang === 'fa' ? 'تصویر خام مدرک' : 'Raw document preview'}
                    referrerPolicy="no-referrer"
                    style={{ transform: `rotate(${cropRotation}deg)` }}
                    className="h-full w-full object-contain pointer-events-none transition-transform duration-150"
                  />

                  {/* SVG Quad Overlay */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <polygon
                      points={quad
                        .map(
                          (p) =>
                            `${cropBox.leftPct + p.x * cropBox.widthPct},${
                              cropBox.topPct + p.y * cropBox.heightPct
                            }`
                        )
                        .join(' ')}
                      fill="rgba(16, 185, 129, 0.16)"
                      stroke="#10B981"
                      strokeWidth="0.7"
                    />
                  </svg>

                  {/* 4 Draggable Corner Handles */}
                  {quad.map((pt, idx) => {
                    const left = cropBox.leftPct + pt.x * cropBox.widthPct;
                    const top = cropBox.topPct + pt.y * cropBox.heightPct;
                    const isActive = activeHandle === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Corner ${idx + 1}`}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          setActiveHandle(idx);
                        }}
                        style={{
                          left: `${left}%`,
                          top: `${top}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center cursor-grab active:cursor-grabbing focus-visible:outline-none"
                      >
                        <span
                          className={`block rounded-full border-2 border-emerald-500 transition-transform ${
                            isActive
                              ? 'h-6 w-6 bg-emerald-300 scale-110'
                              : 'h-4 w-4 bg-white'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Crop Bottom Toolbar */}
              <div className="grid grid-cols-3 border-t border-slate-800 bg-slate-950 px-2 py-2.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    if (!loadedBuffer) return;
                    setQuad(
                      detectDocumentQuadHeuristic(
                        loadedBuffer.rgba,
                        loadedBuffer.width,
                        loadedBuffer.height
                      )
                    );
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-emerald-400 hover:bg-slate-900 cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'fa' ? 'تشخیص خودکار' : 'Auto Detect'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuad([
                      { x: 0.02, y: 0.02 },
                      { x: 0.98, y: 0.02 },
                      { x: 0.98, y: 0.98 },
                      { x: 0.02, y: 0.98 },
                    ])
                  }
                  className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-slate-200 hover:bg-slate-900 cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'fa' ? 'تمام کادر' : 'Full Frame'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCropRotation((r) => (r + 90) % 360)}
                  className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-slate-200 hover:bg-slate-900 cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'fa' ? 'چرخش ۹۰°' : 'Rotate 90°'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STAGE 3: EDIT & FILTER */}
          {stage === 'edit' && (
            <div className="flex flex-1 flex-col justify-between bg-slate-900">
              <div className="flex items-center justify-between px-3 py-2.5 bg-slate-950 border-b border-slate-800">
                <button
                  type="button"
                  onClick={() => onStageChange('crop')}
                  aria-label={lang === 'fa' ? 'بازگشت به برش' : 'Back to crop'}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold">
                  {lang === 'fa' ? 'ویرایش و فیلتر مدرک' : 'Enhance & Filter'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={lang === 'fa' ? 'چرخش ۹۰ درجه' : 'Rotate 90 degrees'}
                    onClick={() => setEditRotation((r) => (r + 90) % 360)}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmEdit}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'fa' ? 'تایید' : 'Done'}</span>
                  </button>
                </div>
              </div>

              {/* Processed Canvas Output */}
              <div className="flex-1 flex items-center justify-center overflow-hidden p-4 bg-slate-900">
                <canvas
                  ref={editCanvasRef}
                  data-testid="processed-document-canvas"
                  className="max-h-[325px] max-w-full rounded-md shadow-md bg-white"
                />
              </div>

              {/* Sliders & Filter Strip */}
              <div
                dir={lang === 'fa' ? 'rtl' : 'ltr'}
                className="border-t border-slate-800 bg-slate-950 px-3.5 py-3 space-y-2.5"
              >
                <div className="grid grid-cols-[64px_1fr_32px] items-center gap-2 text-[11px]">
                  <label htmlFor="sim-brightness" className="text-slate-300">
                    {lang === 'fa' ? 'روشنایی' : 'Brightness'}
                  </label>
                  <input
                    id="sim-brightness"
                    type="range"
                    min={-30}
                    max={30}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="accent-emerald-500 cursor-pointer"
                  />
                  <span className="text-end text-slate-400 tabular-nums">{brightness}</span>
                </div>

                <div className="grid grid-cols-[64px_1fr_32px] items-center gap-2 text-[11px]">
                  <label htmlFor="sim-contrast" className="text-slate-300">
                    {lang === 'fa' ? 'کنتراست' : 'Contrast'}
                  </label>
                  <input
                    id="sim-contrast"
                    type="range"
                    min={-25}
                    max={40}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="accent-emerald-500 cursor-pointer"
                  />
                  <span className="text-end text-slate-400 tabular-nums">{contrast}</span>
                </div>

                <div className="grid grid-cols-5 gap-1 pt-1">
                  {FILTER_OPTIONS.map((opt) => {
                    const selected = opt.id === filter;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilter(opt.id)}
                        className={`rounded-lg border px-1 py-1.5 text-[10px] font-medium truncate cursor-pointer transition-colors ${
                          selected
                            ? 'border-emerald-400 bg-emerald-600 text-white'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {lang === 'fa' ? opt.labelFa : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: MULTI-PAGE REVIEW, EXPORT & SHARE */}
          {stage === 'review' && (
            <div className="flex flex-1 flex-col justify-between bg-slate-50 text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3.5 py-2.5">
                <span className="text-xs font-bold tabular-nums">
                  {lang === 'fa'
                    ? `صفحات اسکن‌شده (${pages.length})`
                    : `Scanned Pages (${pages.length})`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPageId(null);
                    onStageChange('capture');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'fa' ? 'افزودن صفحه' : 'Add Page'}</span>
                </button>
              </div>

              {statusMessage && (
                <div
                  role="status"
                  className="bg-emerald-600 px-3 py-1.5 text-center text-[11px] font-medium text-white"
                >
                  {statusMessage}
                </div>
              )}

              {/* Scanned Pages Grid */}
              <div className="flex-1 overflow-y-auto p-3">
                {pages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center p-6">
                    <FileText className="h-8 w-8 text-slate-300" aria-hidden="true" />
                    <p className="mt-2 text-xs text-slate-500">
                      {lang === 'fa'
                        ? 'هنوز صفحه‌ای اسکن نشده است.'
                        : 'No scanned pages yet.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => onStageChange('capture')}
                      className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      {lang === 'fa' ? 'اسکن اولین صفحه' : 'Scan First Page'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {pages.map((p, idx) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 bg-white p-2 flex flex-col"
                      >
                        <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-slate-100">
                          <img
                            src={p.processedDataUrl}
                            alt={`Scanned page ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-contain"
                          />
                          <span className="absolute top-1.5 left-1.5 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                            {idx + 1}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                          <span>
                            {p.widthPx}×{p.heightPx}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {idx > 0 && (
                              <button
                                type="button"
                                aria-label={`Move page ${idx + 1} up`}
                                onClick={() => {
                                  const next = [...pages];
                                  const tmp = next[idx - 1];
                                  next[idx - 1] = next[idx];
                                  next[idx] = tmp;
                                  onPagesChange(next);
                                }}
                                className="rounded p-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={`Re-crop page ${idx + 1}`}
                              onClick={() => {
                                setEditingPageId(p.id);
                                loadSourceImage(p.rawUrl, p.quad);
                                onStageChange('crop');
                              }}
                              className="rounded p-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <Crop className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete page ${idx + 1}`}
                              onClick={() => {
                                const next = pages.filter((item) => item.id !== p.id);
                                onPagesChange(next);
                                if (next.length === 0) onStageChange('capture');
                              }}
                              className="rounded p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Export PDF / Image + Share Controls */}
              <div className="border-t border-slate-200 bg-white p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={pages.length === 0}
                    onClick={handleExportPdf}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'fa' ? 'خروجی PDF' : 'Export PDF'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pages.length === 0}
                    onClick={handleExportImages}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'fa' ? 'خروجی عکس' : 'Export JPEG'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={pages.length === 0}
                  onClick={handleShare}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === 'fa' ? 'اشتراک‌گذاری (Share Intent)' : 'Share Document'}
                  </span>
                </button>
              </div>

              {/* Fallback Share Sheet Overlay */}
              {sharePreviewOpen && (
                <div
                  role="dialog"
                  aria-label={lang === 'fa' ? 'پیش‌نمایش اشتراک‌گذاری' : 'Share preview'}
                  className="absolute inset-0 z-20 flex flex-col justify-end bg-black/50"
                >
                  <div
                    dir={lang === 'fa' ? 'rtl' : 'ltr'}
                    className="rounded-t-2xl bg-white p-4 text-slate-900 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold">
                        {lang === 'fa' ? 'شبیه‌سازی Share Sheet اندروید' : 'Android Share Sheet'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setSharePreviewOpen(false)}
                        className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        {lang === 'fa' ? 'بستن' : 'Close'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 leading-5">
                      {lang === 'fa'
                        ? `در دستگاه اندروید، متد DocScanner.sharePdf فایل PDF (${pages.length} صفحه) را از طریق FileProvider امن به واتساپ، تلگرام و ایمیل ارسال می‌کند.`
                        : `On Android, DocScanner.sharePdf sends this ${pages.length}-page PDF securely via FileProvider to WhatsApp, Telegram, or Email.`}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleExportPdf();
                          setSharePreviewOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'fa' ? 'دانلود PDF' : 'Download PDF'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSharePreviewOpen(false);
                          onInspectFile('share-utils');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{lang === 'fa' ? 'کد ShareUtils.kt' : 'View ShareUtils.kt'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stage Stepper Indicator below phone */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-xs text-slate-600">
        {(
          [
            { id: 'capture', fa: '۱. دوربین', en: '1. Capture' },
            { id: 'crop', fa: '۲. برش پرسپکتیو', en: '2. Crop' },
            { id: 'edit', fa: '۳. فیلتر و ادیت', en: '3. Edit' },
            { id: 'review', fa: '۴. خروجی و ارسال', en: '4. Export' },
          ] as const
        ).map((s, idx) => {
          const isCurrent = s.id === stage;
          const canJump =
            s.id === 'capture' ||
            (s.id === 'crop' && loadedBuffer !== null) ||
            (s.id === 'edit' && warpedBase !== null) ||
            (s.id === 'review' && pages.length > 0);
          return (
            <span key={s.id} className="flex items-center gap-2">
              {idx > 0 && <ArrowRight className="h-3 w-3 text-slate-400 rtl:rotate-180" />}
              <button
                type="button"
                disabled={!canJump}
                onClick={() => canJump && onStageChange(s.id)}
                className={`whitespace-nowrap cursor-pointer disabled:cursor-default disabled:opacity-45 ${
                  isCurrent ? 'font-bold text-emerald-700' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'fa' ? s.fa : s.en}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}

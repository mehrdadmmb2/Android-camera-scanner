export interface ModuleFile {
  id: string;
  path: string;
  name: string;
  group: 'gradle' | 'api' | 'engine' | 'ui' | 'docs';
  language: 'kotlin' | 'xml' | 'markdown';
  summaryFa: string;
  summaryEn: string;
  content: string;
}

export const MODULE_CORE_FILES: ModuleFile[] = [
  {
    id: 'build-gradle',
    path: 'docscanner-compose/build.gradle.kts',
    name: 'build.gradle.kts',
    group: 'gradle',
    language: 'kotlin',
    summaryFa: 'تنظیمات گریدل ماژول اندروید با Compose، CameraX و ExifInterface',
    summaryEn: 'Android Library Gradle script with Compose Material3, CameraX & ExifInterface',
    content: `plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.docscanner.compose"
    compileSdk = 35

    defaultConfig {
        minSdk = 24
        consumerProguardFiles("consumer-rules.pro")
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.01.01")
    implementation(composeBom)

    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")

    // Jetpack Compose Material 3 & Icons
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    // CameraX for reliable document capture
    val cameraXVersion = "1.4.1"
    implementation("androidx.camera:camera-core:$cameraXVersion")
    implementation("androidx.camera:camera-camera2:$cameraXVersion")
    implementation("androidx.camera:camera-lifecycle:$cameraXVersion")
    implementation("androidx.camera:camera-view:$cameraXVersion")

    // EXIF orientation & Coroutines
    implementation("androidx.exifinterface:exifinterface:1.3.7")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
`,
  },
  {
    id: 'manifest',
    path: 'docscanner-compose/src/main/AndroidManifest.xml',
    name: 'AndroidManifest.xml',
    group: 'gradle',
    language: 'xml',
    summaryFa: 'مجوز دوربین، اکتیویتی اسکنر و FileProvider اختصاصی بدون تداخل با پروژه شما',
    summaryEn: 'Camera permission, DocScannerActivity & isolated FileProvider authority',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature
        android:name="android.hardware.camera"
        android:required="false" />

    <uses-permission android:name="android.permission.CAMERA" />

    <application>
        <activity
            android:name=".DocScannerActivity"
            android:exported="false"
            android:screenOrientation="portrait"
            android:theme="@android:style/Theme.Material.Light.NoActionBar" />

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.docscanner.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/docscanner_file_paths" />
        </provider>
    </application>

</manifest>
`,
  },
  {
    id: 'file-paths',
    path: 'docscanner-compose/src/main/res/xml/docscanner_file_paths.xml',
    name: 'docscanner_file_paths.xml',
    group: 'gradle',
    language: 'xml',
    summaryFa: 'مسیرهای مجاز برای اشتراک‌گذاری فایل PDF و عکس با اپلیکیشن‌های دیگر',
    summaryEn: 'FileProvider paths enabling zero-config sharing for PDFs and images',
    content: `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <cache-path
        name="docscanner_cache"
        path="docscanner/" />
    <files-path
        name="docscanner_files"
        path="docscanner/" />
</paths>
`,
  },
  {
    id: 'config',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/DocScannerConfig.kt',
    name: 'DocScannerConfig.kt',
    group: 'api',
    language: 'kotlin',
    summaryFa: 'تنظیمات ساده کتابخانه (اسکن چندصفحه‌ای، فیلتر پیش‌فرض، خروجی PDF/عکس و بومی‌سازی)',
    summaryEn: 'Configuration options, filter presets, output modes, and localized strings',
    content: `package com.docscanner.compose

enum class DocumentFilter(val labelFa: String, val labelEn: String) {
    ORIGINAL("اصلی", "Original"),
    MAGIC_COLOR("رنگ جادویی", "Magic Color"),
    BLACK_AND_WHITE("سیاه‌وسفید", "B&W Doc"),
    GRAYSCALE("خاکستری", "Grayscale"),
    SHARPEN("شفاف‌سازی", "Sharpen")
}

enum class OutputFormat {
    PDF,
    IMAGES,
    BOTH
}

data class DocScannerConfig(
    val allowMultiPage: Boolean = true,
    val maxPages: Int = 25,
    val defaultFilter: DocumentFilter = DocumentFilter.MAGIC_COLOR,
    val outputFormat: OutputFormat = OutputFormat.BOTH,
    val jpegQuality: Int = 92,
    val maxOutputDimensionPx: Int = 2048,
    val pdfFileNamePrefix: String = "Scan",
    val enableGalleryImport: Boolean = true,
    val enableShareButton: Boolean = true,
    val enableSaveToDevice: Boolean = true,
    val strings: DocScannerStrings = DocScannerStrings.Persian
)

data class DocScannerStrings(
    val captureTitle: String,
    val cropTitle: String,
    val editTitle: String,
    val reviewTitle: String,
    val autoDetect: String,
    val fullFrame: String,
    val rotate: String,
    val nextStep: String,
    val addPage: String,
    val exportPdf: String,
    val exportImages: String,
    val share: String,
    val saveToDevice: String,
    val done: String,
    val cancel: String,
    val cameraPermissionTitle: String,
    val cameraPermissionRationale: String,
    val grantPermission: String,
    val importFromGallery: String,
    val brightness: String,
    val contrast: String
) {
    companion object {
        val Persian = DocScannerStrings(
            captureTitle = "اسکن مدرک",
            cropTitle = "تنظیم لبه‌های مدرک",
            editTitle = "ویرایش و فیلتر",
            reviewTitle = "صفحات اسکن‌شده",
            autoDetect = "تشخیص خودکار",
            fullFrame = "تمام کادر",
            rotate = "چرخش",
            nextStep = "مرحله بعد",
            addPage = "افزودن صفحه",
            exportPdf = "خروجی PDF",
            exportImages = "خروجی عکس",
            share = "اشتراک‌گذاری",
            saveToDevice = "ذخیره در دستگاه",
            done = "تایید و خروجی",
            cancel = "انصراف",
            cameraPermissionTitle = "دسترسی به دوربین",
            cameraPermissionRationale = "برای اسکن مدارک با دوربین، دسترسی به دوربین را تایید کنید یا از گالری انتخاب نمایید.",
            grantPermission = "تایید دسترسی دوربین",
            importFromGallery = "انتخاب از گالری",
            brightness = "روشنایی",
            contrast = "کنتراست"
        )

        val English = DocScannerStrings(
            captureTitle = "Scan Document",
            cropTitle = "Adjust Corners",
            editTitle = "Enhance & Filter",
            reviewTitle = "Scanned Pages",
            autoDetect = "Auto Detect",
            fullFrame = "Full Frame",
            rotate = "Rotate",
            nextStep = "Next",
            addPage = "Add Page",
            exportPdf = "Export PDF",
            exportImages = "Export Images",
            share = "Share",
            saveToDevice = "Save to Device",
            done = "Done",
            cancel = "Cancel",
            cameraPermissionTitle = "Camera Permission",
            cameraPermissionRationale = "Allow camera access to scan documents, or import an existing photo from your gallery.",
            grantPermission = "Allow Camera",
            importFromGallery = "Gallery",
            brightness = "Brightness",
            contrast = "Contrast"
        )
    }
}
`,
  },
  {
    id: 'scan-result',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/ScanResult.kt',
    name: 'ScanResult.kt',
    group: 'api',
    language: 'kotlin',
    summaryFa: 'مدل داده نتیجه اسکن شامل فایل PDF، لیست عکس‌ها و مختصات صفحات',
    summaryEn: 'Result data models: ScannedPage, ScanResult, and NormalizedQuad',
    content: `package com.docscanner.compose

import android.net.Uri
import java.io.File

data class NormalizedPoint(
    val x: Float,
    val y: Float
)

data class NormalizedQuad(
    val topLeft: NormalizedPoint = NormalizedPoint(0.08f, 0.08f),
    val topRight: NormalizedPoint = NormalizedPoint(0.92f, 0.08f),
    val bottomRight: NormalizedPoint = NormalizedPoint(0.92f, 0.92f),
    val bottomLeft: NormalizedPoint = NormalizedPoint(0.08f, 0.92f)
) {
    fun asList(): List<NormalizedPoint> = listOf(topLeft, topRight, bottomRight, bottomLeft)

    companion object {
        val FullFrame = NormalizedQuad(
            topLeft = NormalizedPoint(0.02f, 0.02f),
            topRight = NormalizedPoint(0.98f, 0.02f),
            bottomRight = NormalizedPoint(0.98f, 0.98f),
            bottomLeft = NormalizedPoint(0.02f, 0.98f)
        )
    }
}

data class ScannedPage(
    val id: String,
    val rawImageFile: File,
    val processedImageFile: File,
    val processedUri: Uri,
    val quad: NormalizedQuad,
    val filter: DocumentFilter,
    val brightness: Float = 0f,
    val contrast: Float = 1f,
    val rotationDegrees: Int = 0
)

data class ScanResult(
    val pages: List<ScannedPage>,
    val imageFiles: List<File>,
    val imageUris: List<Uri>,
    val pdfFile: File?,
    val pdfUri: Uri?
)
`,
  },
  {
    id: 'doc-scanner',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/DocScanner.kt',
    name: 'DocScanner.kt',
    group: 'api',
    language: 'kotlin',
    summaryFa: 'نقطه ورود اصلی کتابخانه: استفاده فقط با ۳ خط کد از طریق DocScannerSheet یا Launcher',
    summaryEn: 'Public API entrypoint: DocScannerSheet, rememberDocScannerLauncher, and share helpers',
    content: `package com.docscanner.compose

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.FileProvider
import com.docscanner.compose.engine.DocumentFilterEngine
import com.docscanner.compose.engine.PdfGenerator
import com.docscanner.compose.engine.PerspectiveTransformer
import com.docscanner.compose.engine.ShareUtils
import com.docscanner.compose.ui.CameraCaptureScreen
import com.docscanner.compose.ui.DocumentEditorScreen
import com.docscanner.compose.ui.MultiPageReviewScreen
import com.docscanner.compose.ui.PerspectiveCropScreen
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.util.UUID

/**
 * Easy-to-use Jetpack Compose Document Scanner library entrypoint.
 *
 * Quick usage inside any Composable:
 * \`\`\`kotlin
 * val scanner = rememberDocScannerLauncher { result ->
 *     result?.pdfFile?.let { pdf -> DocScanner.sharePdf(context, pdf) }
 * }
 * Button(onClick = { scanner.launch() }) { Text("اسکن مدرک") }
 * \`\`\`
 */
object DocScanner {

    fun sharePdf(context: Context, pdfFile: File, chooserTitle: String = "ارسال فایل PDF") {
        ShareUtils.shareFile(context, pdfFile, "application/pdf", chooserTitle)
    }

    fun shareImage(context: Context, imageFile: File, chooserTitle: String = "ارسال تصویر") {
        ShareUtils.shareFile(context, imageFile, "image/jpeg", chooserTitle)
    }

    fun shareImages(context: Context, imageFiles: List<File>, chooserTitle: String = "ارسال تصاویر") {
        ShareUtils.shareMultipleFiles(context, imageFiles, "image/jpeg", chooserTitle)
    }

    fun saveImageToGallery(context: Context, imageFile: File, displayName: String? = null): Uri? {
        return ShareUtils.saveImageToGallery(context, imageFile, displayName)
    }

    fun savePdfToDownloads(context: Context, pdfFile: File, displayName: String? = null): Uri? {
        return ShareUtils.savePdfToDownloads(context, pdfFile, displayName)
    }

    suspend fun exportPdf(context: Context, imageFiles: List<File>, outputFile: File): File {
        return PdfGenerator.createPdfFromImageFiles(imageFiles, outputFile)
    }

    internal fun fileToUri(context: Context, file: File): Uri {
        return FileProvider.getUriForFile(
            context,
            "\${context.packageName}.docscanner.fileprovider",
            file
        )
    }
}

class DocScannerLauncher internal constructor(
    private val launchBlock: () -> Unit
) {
    fun launch() = launchBlock()
}

private object DocScannerBridge {
    var pendingConfig: DocScannerConfig = DocScannerConfig()
    var pendingCallback: ((ScanResult?) -> Unit)? = null
}

@Composable
fun rememberDocScannerLauncher(
    config: DocScannerConfig = DocScannerConfig(),
    onResult: (ScanResult?) -> Unit
): DocScannerLauncher {
    val context = LocalContext.current
    val activityLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { activityResult ->
        if (activityResult.resultCode != Activity.RESULT_OK) {
            DocScannerBridge.pendingCallback?.invoke(null)
            DocScannerBridge.pendingCallback = null
        }
    }

    return remember(config, onResult) {
        DocScannerLauncher {
            DocScannerBridge.pendingConfig = config
            DocScannerBridge.pendingCallback = onResult
            val intent = Intent(context, DocScannerActivity::class.java)
            activityLauncher.launch(intent)
        }
    }
}

class DocScannerActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val config = DocScannerBridge.pendingConfig
        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    DocScannerScreen(
                        config = config,
                        onResult = { result ->
                            setResult(Activity.RESULT_OK)
                            DocScannerBridge.pendingCallback?.invoke(result)
                            DocScannerBridge.pendingCallback = null
                            finish()
                        },
                        onDismiss = {
                            setResult(Activity.RESULT_CANCELED)
                            DocScannerBridge.pendingCallback?.invoke(null)
                            DocScannerBridge.pendingCallback = null
                            finish()
                        }
                    )
                }
            }
        }
    }
}

@Composable
fun DocScannerSheet(
    config: DocScannerConfig = DocScannerConfig(),
    onResult: (ScanResult) -> Unit,
    onDismiss: () -> Unit
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnBackPress = true,
            dismissOnClickOutside = false
        )
    ) {
        Surface(modifier = Modifier.fillMaxSize()) {
            DocScannerScreen(
                config = config,
                onResult = onResult,
                onDismiss = onDismiss
            )
        }
    }
}

private sealed interface ScannerStage {
    data object Capture : ScannerStage
    data class Crop(val rawFile: File, val initialQuad: NormalizedQuad) : ScannerStage
    data class Edit(
        val rawFile: File,
        val quad: NormalizedQuad,
        val warpedFile: File,
        val editingPageId: String? = null
    ) : ScannerStage
    data object Review : ScannerStage
}

@Composable
fun DocScannerScreen(
    config: DocScannerConfig = DocScannerConfig(),
    onResult: (ScanResult) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val workDir = remember {
        File(context.cacheDir, "docscanner/\${UUID.randomUUID()}").apply { mkdirs() }
    }

    var stage by remember { mutableStateOf<ScannerStage>(ScannerStage.Capture) }
    val scannedPages = remember { mutableStateListOf<ScannedPage>() }
    var isProcessing by remember { mutableStateOf(false) }

    fun finishWithExport(exportPdf: Boolean, exportImages: Boolean) {
        if (scannedPages.isEmpty() || isProcessing) return
        scope.launch {
            isProcessing = true
            try {
                val imageFiles = scannedPages.map { it.processedImageFile }
                val imageUris = scannedPages.map { it.processedUri }
                var pdfFile: File? = null
                var pdfUri: Uri? = null

                if (exportPdf) {
                    val outPdf = File(
                        workDir,
                        "\${config.pdfFileNamePrefix}_\${System.currentTimeMillis()}.pdf"
                    )
                    pdfFile = PdfGenerator.createPdfFromImageFiles(imageFiles, outPdf)
                    pdfUri = DocScanner.fileToUri(context, pdfFile)
                }

                onResult(
                    ScanResult(
                        pages = scannedPages.toList(),
                        imageFiles = if (exportImages) imageFiles else emptyList(),
                        imageUris = if (exportImages) imageUris else emptyList(),
                        pdfFile = pdfFile,
                        pdfUri = pdfUri
                    )
                )
            } finally {
                isProcessing = false
            }
        }
    }

    when (val current = stage) {
        ScannerStage.Capture -> {
            CameraCaptureScreen(
                config = config,
                workDir = workDir,
                pageCount = scannedPages.size,
                onImageCaptured = { rawFile ->
                    scope.launch {
                        isProcessing = true
                        val quad = withContext(Dispatchers.Default) {
                            val bmp = PerspectiveTransformer.decodeSampledBitmap(rawFile, 720)
                            val detected = if (bmp != null) {
                                PerspectiveTransformer.autoDetectQuad(bmp)
                            } else {
                                NormalizedQuad()
                            }
                            bmp?.recycle()
                            detected
                        }
                        isProcessing = false
                        stage = ScannerStage.Crop(rawFile = rawFile, initialQuad = quad)
                    }
                },
                onOpenReview = if (scannedPages.isNotEmpty()) {
                    { stage = ScannerStage.Review }
                } else null,
                onCancel = {
                    if (scannedPages.isNotEmpty()) {
                        stage = ScannerStage.Review
                    } else {
                        onDismiss()
                    }
                }
            )
        }

        is ScannerStage.Crop -> {
            PerspectiveCropScreen(
                config = config,
                rawImageFile = current.rawFile,
                initialQuad = current.initialQuad,
                onBack = { stage = ScannerStage.Capture },
                onConfirmCrop = { finalQuad, rotationDeg ->
                    scope.launch {
                        isProcessing = true
                        val warpedFile = withContext(Dispatchers.IO) {
                            val srcBmp = PerspectiveTransformer.decodeSampledBitmap(
                                current.rawFile,
                                config.maxOutputDimensionPx
                            ) ?: return@withContext current.rawFile

                            val warped = PerspectiveTransformer.warpPerspective(
                                source = srcBmp,
                                quad = finalQuad,
                                rotationDegrees = rotationDeg,
                                maxDimensionPx = config.maxOutputDimensionPx
                            )
                            if (srcBmp != warped) srcBmp.recycle()

                            val outFile = File(workDir, "warped_\${System.currentTimeMillis()}.jpg")
                            FileOutputStream(outFile).use { fos ->
                                warped.compress(Bitmap.CompressFormat.JPEG, 95, fos)
                            }
                            warped.recycle()
                            outFile
                        }
                        isProcessing = false
                        stage = ScannerStage.Edit(
                            rawFile = current.rawFile,
                            quad = finalQuad,
                            warpedFile = warpedFile
                        )
                    }
                }
            )
        }

        is ScannerStage.Edit -> {
            DocumentEditorScreen(
                config = config,
                warpedFile = current.warpedFile,
                initialFilter = config.defaultFilter,
                onBack = { stage = ScannerStage.Crop(current.rawFile, current.quad) },
                onConfirmEdit = { filter, brightness, contrast, rotationDeg, processedBitmap ->
                    scope.launch {
                        isProcessing = true
                        val savedFile = withContext(Dispatchers.IO) {
                            val outFile = File(workDir, "page_\${System.currentTimeMillis()}.jpg")
                            FileOutputStream(outFile).use { fos ->
                                processedBitmap.compress(
                                    Bitmap.CompressFormat.JPEG,
                                    config.jpegQuality,
                                    fos
                                )
                            }
                            outFile
                        }
                        val page = ScannedPage(
                            id = current.editingPageId ?: UUID.randomUUID().toString(),
                            rawImageFile = current.rawFile,
                            processedImageFile = savedFile,
                            processedUri = DocScanner.fileToUri(context, savedFile),
                            quad = current.quad,
                            filter = filter,
                            brightness = brightness,
                            contrast = contrast,
                            rotationDegrees = rotationDeg
                        )
                        val existingIdx = scannedPages.indexOfFirst { it.id == page.id }
                        if (existingIdx >= 0) {
                            scannedPages[existingIdx] = page
                        } else {
                            scannedPages.add(page)
                        }
                        isProcessing = false
                        if (!config.allowMultiPage) {
                            finishWithExport(
                                exportPdf = config.outputFormat != OutputFormat.IMAGES,
                                exportImages = config.outputFormat != OutputFormat.PDF
                            )
                        } else {
                            stage = ScannerStage.Review
                        }
                    }
                }
            )
        }

        ScannerStage.Review -> {
            MultiPageReviewScreen(
                config = config,
                pages = scannedPages,
                workDir = workDir,
                isBusy = isProcessing,
                onAddPage = { stage = ScannerStage.Capture },
                onEditPage = { page ->
                    stage = ScannerStage.Crop(
                        rawFile = page.rawImageFile,
                        initialQuad = page.quad
                    )
                },
                onDeletePage = { page ->
                    scannedPages.removeAll { it.id == page.id }
                    if (scannedPages.isEmpty()) {
                        stage = ScannerStage.Capture
                    }
                },
                onMovePage = { from, to ->
                    if (from in scannedPages.indices && to in scannedPages.indices) {
                        val item = scannedPages.removeAt(from)
                        scannedPages.add(to, item)
                    }
                },
                onFinish = { exportPdf, exportImages ->
                    finishWithExport(exportPdf = exportPdf, exportImages = exportImages)
                },
                onDismiss = onDismiss
            )
        }
    }

    LaunchedEffect(Unit) {
        // Pre-warm filter engine lookup tables if needed
        DocumentFilterEngine.warmUp()
    }
}
`,
  },
  {
    id: 'perspective-transformer',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/engine/PerspectiveTransformer.kt',
    name: 'PerspectiveTransformer.kt',
    group: 'engine',
    language: 'kotlin',
    summaryFa: 'تبدیل پرسپکتیو ۴ نقطه با Android Matrix.setPolyToPoly و تشخیص خودکار لبه‌ها',
    summaryEn: '4-point perspective correction using Matrix.setPolyToPoly, EXIF fix & edge detector',
    content: `package com.docscanner.compose.engine

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import androidx.exifinterface.media.ExifInterface
import com.docscanner.compose.NormalizedPoint
import com.docscanner.compose.NormalizedQuad
import java.io.File
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object PerspectiveTransformer {

    fun decodeSampledBitmap(file: File, maxDimensionPx: Int): Bitmap? {
        val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.absolutePath, boundsOpts)
        if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) return null

        var inSampleSize = 1
        while (
            boundsOpts.outWidth / inSampleSize > maxDimensionPx * 2 ||
            boundsOpts.outHeight / inSampleSize > maxDimensionPx * 2
        ) {
            inSampleSize *= 2
        }

        val decodeOpts = BitmapFactory.Options().apply {
            this.inSampleSize = inSampleSize
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val raw = BitmapFactory.decodeFile(file.absolutePath, decodeOpts) ?: return null
        val exifRotated = applyExifOrientation(file, raw)
        return scaleDownIfNeeded(exifRotated, maxDimensionPx)
    }

    private fun applyExifOrientation(file: File, bitmap: Bitmap): Bitmap {
        val exif = runCatching { ExifInterface(file.absolutePath) }.getOrNull() ?: return bitmap
        val orientation = exif.getAttributeInt(
            ExifInterface.TAG_ORIENTATION,
            ExifInterface.ORIENTATION_NORMAL
        )
        val matrix = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
            ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
            ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
            else -> return bitmap
        }
        val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        if (rotated != bitmap) bitmap.recycle()
        return rotated
    }

    private fun scaleDownIfNeeded(bitmap: Bitmap, maxDim: Int): Bitmap {
        val longest = max(bitmap.width, bitmap.height)
        if (longest <= maxDim) return bitmap
        val ratio = maxDim.toFloat() / longest.toFloat()
        val w = (bitmap.width * ratio).roundToInt().coerceAtLeast(1)
        val h = (bitmap.height * ratio).roundToInt().coerceAtLeast(1)
        val scaled = Bitmap.createScaledBitmap(bitmap, w, h, true)
        if (scaled != bitmap) bitmap.recycle()
        return scaled
    }

    fun warpPerspective(
        source: Bitmap,
        quad: NormalizedQuad,
        rotationDegrees: Int = 0,
        maxDimensionPx: Int = 2048
    ): Bitmap {
        val sw = source.width.toFloat()
        val sh = source.height.toFloat()

        val tlX = quad.topLeft.x * sw
        val tlY = quad.topLeft.y * sh
        val trX = quad.topRight.x * sw
        val trY = quad.topRight.y * sh
        val brX = quad.bottomRight.x * sw
        val brY = quad.bottomRight.y * sh
        val blX = quad.bottomLeft.x * sw
        val blY = quad.bottomLeft.y * sh

        val topWidth = hypot(trX - tlX, trY - tlY)
        val bottomWidth = hypot(brX - blX, brY - blY)
        val leftHeight = hypot(blX - tlX, blY - tlY)
        val rightHeight = hypot(brX - trX, brY - trY)

        var dstW = ((topWidth + bottomWidth) / 2f).roundToInt().coerceAtLeast(200)
        var dstH = ((leftHeight + rightHeight) / 2f).roundToInt().coerceAtLeast(200)

        val scale = min(1f, maxDimensionPx.toFloat() / max(dstW, dstH).toFloat())
        dstW = (dstW * scale).roundToInt().coerceAtLeast(100)
        dstH = (dstH * scale).roundToInt().coerceAtLeast(100)

        val srcPoints = floatArrayOf(
            tlX, tlY,
            trX, trY,
            brX, brY,
            blX, blY
        )
        val dstPoints = floatArrayOf(
            0f, 0f,
            dstW.toFloat(), 0f,
            dstW.toFloat(), dstH.toFloat(),
            0f, dstH.toFloat()
        )

        val matrix = Matrix()
        matrix.setPolyToPoly(srcPoints, 0, dstPoints, 0, 4)

        val output = Bitmap.createBitmap(dstW, dstH, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(output)
        canvas.drawColor(Color.WHITE)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        canvas.drawBitmap(source, matrix, paint)

        val normalizedRot = ((rotationDegrees % 360) + 360) % 360
        if (normalizedRot == 0) return output

        val rotMatrix = Matrix().apply { postRotate(normalizedRot.toFloat()) }
        val rotated = Bitmap.createBitmap(output, 0, 0, output.width, output.height, rotMatrix, true)
        output.recycle()
        return rotated
    }

    /**
     * Lightweight, zero-native-dependency document corner detector.
     * Samples luminance on a downscaled grid to locate paper boundaries against darker surfaces.
     */
    fun autoDetectQuad(bitmap: Bitmap): NormalizedQuad {
        val thumbW = 160
        val thumbH = ((bitmap.height.toFloat() / bitmap.width.toFloat()) * thumbW)
            .roundToInt()
            .coerceIn(80, 240)
        val thumb = Bitmap.createScaledBitmap(bitmap, thumbW, thumbH, true)
        val pixels = IntArray(thumbW * thumbH)
        thumb.getPixels(pixels, 0, thumbW, 0, 0, thumbW, thumbH)
        if (thumb != bitmap) thumb.recycle()

        var lumaSum = 0L
        for (c in pixels) {
            val r = (c shr 16) and 0xFF
            val g = (c shr 8) and 0xFF
            val b = c and 0xFF
            lumaSum += (299 * r + 587 * g + 114 * b) / 1000
        }
        val avgLuma = (lumaSum / pixels.size).toInt()
        val threshold = max(135, min(200, avgLuma + 22))

        fun isPaper(x: Int, y: Int): Boolean {
            val c = pixels[y * thumbW + x]
            val r = (c shr 16) and 0xFF
            val g = (c shr 8) and 0xFF
            val b = c and 0xFF
            val luma = (299 * r + 587 * g + 114 * b) / 1000
            return luma >= threshold
        }

        var minX = thumbW
        var minY = thumbH
        var maxX = 0
        var maxY = 0
        var count = 0

        for (y in 2 until thumbH - 2 step 2) {
            for (x in 2 until thumbW - 2 step 2) {
                if (isPaper(x, y)) {
                    count++
                    if (x < minX) minX = x
                    if (x > maxX) maxX = x
                    if (y < minY) minY = y
                    if (y > maxY) maxY = y
                }
            }
        }

        if (count < 25 || (maxX - minX) < thumbW * 0.2f || (maxY - minY) < thumbH * 0.2f) {
            return NormalizedQuad()
        }

        fun nearestCorner(targetX: Int, targetY: Int): NormalizedPoint {
            var bestX = minX
            var bestY = minY
            var bestDist = Float.MAX_VALUE
            for (y in minY..maxY step 2) {
                for (x in minX..maxX step 2) {
                    if (isPaper(x, y)) {
                        val d = hypot((x - targetX).toFloat(), (y - targetY).toFloat())
                        if (d < bestDist) {
                            bestDist = d
                            bestX = x
                            bestY = y
                        }
                    }
                }
            }
            return NormalizedPoint(
                x = (bestX.toFloat() / thumbW).coerceIn(0.02f, 0.98f),
                y = (bestY.toFloat() / thumbH).coerceIn(0.02f, 0.98f)
            )
        }

        return NormalizedQuad(
            topLeft = nearestCorner(0, 0),
            topRight = nearestCorner(thumbW, 0),
            bottomRight = nearestCorner(thumbW, thumbH),
            bottomLeft = nearestCorner(0, thumbH)
        )
    }
}
`,
  },
  {
    id: 'filter-engine',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/engine/DocumentFilterEngine.kt',
    name: 'DocumentFilterEngine.kt',
    group: 'engine',
    language: 'kotlin',
    summaryFa: 'موتور اعمال فیلترهای شبیه CamScanner (Magic Color، سیاه‌وسفید، کنتراست، روشنایی، چرخش)',
    summaryEn: 'CamScanner-style ColorMatrix & pixel enhancement engine (Magic Color, B&W, Sharpen)',
    content: `package com.docscanner.compose.engine

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import com.docscanner.compose.DocumentFilter
import kotlin.math.roundToInt

object DocumentFilterEngine {

    fun warmUp() {
        // Reserved for future LUT initialization
    }

    fun applyAdjustments(
        source: Bitmap,
        filter: DocumentFilter,
        brightness: Float = 0f, // -0.5f to +0.5f
        contrast: Float = 1f,   // 0.5f to 2.0f
        rotationDegrees: Int = 0
    ): Bitmap {
        val working = when (filter) {
            DocumentFilter.ORIGINAL -> applyColorMatrix(source, brightness, contrast, saturation = 1f)
            DocumentFilter.GRAYSCALE -> applyColorMatrix(source, brightness, contrast, saturation = 0f)
            DocumentFilter.MAGIC_COLOR -> applyMagicColor(source, brightness, contrast)
            DocumentFilter.BLACK_AND_WHITE -> applyDocumentBinarization(source, brightness, contrast)
            DocumentFilter.SHARPEN -> applySharpenFilter(source, brightness, contrast)
        }

        val normalizedRot = ((rotationDegrees % 360) + 360) % 360
        if (normalizedRot == 0) return working

        val rotMatrix = Matrix().apply { postRotate(normalizedRot.toFloat()) }
        val rotated = Bitmap.createBitmap(working, 0, 0, working.width, working.height, rotMatrix, true)
        if (rotated != working) working.recycle()
        return rotated
    }

    private fun applyColorMatrix(
        source: Bitmap,
        brightness: Float,
        contrast: Float,
        saturation: Float
    ): Bitmap {
        val out = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(out)
        val cm = ColorMatrix()

        if (saturation != 1f) {
            val satMatrix = ColorMatrix().apply { setSaturation(saturation) }
            cm.postConcat(satMatrix)
        }

        val translate = (-0.5f * contrast + 0.5f + brightness) * 255f
        val toneMatrix = ColorMatrix(
            floatArrayOf(
                contrast, 0f, 0f, 0f, translate,
                0f, contrast, 0f, 0f, translate,
                0f, 0f, contrast, 0f, translate,
                0f, 0f, 0f, 1f, 0f
            )
        )
        cm.postConcat(toneMatrix)

        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            colorFilter = ColorMatrixColorFilter(cm)
        }
        canvas.drawBitmap(source, 0f, 0f, paint)
        return out
    }

    private fun applyMagicColor(source: Bitmap, brightness: Float, contrast: Float): Bitmap {
        val w = source.width
        val h = source.height
        val pixels = IntArray(w * h)
        source.getPixels(pixels, 0, w, 0, 0, w, h)

        val bOffset = brightness * 200f
        for (i in pixels.indices) {
            val c = pixels[i]
            var r = (c shr 16) and 0xFF
            var g = (c shr 8) and 0xFF
            var b = c and 0xFF

            val luma = 0.299f * r + 0.587f * g + 0.114f * b
            val gain = if (luma > 135f) 1.24f else 0.86f
            val lift = if (luma > 160f) 18f else -10f
            val mean = (r + g + b) / 3f
            val sat = 1.22f

            r = (((mean + (r - mean) * sat) * gain + lift + bOffset - 128f) * contrast + 128f)
                .roundToInt().coerceIn(0, 255)
            g = (((mean + (g - mean) * sat) * gain + lift + bOffset - 128f) * contrast + 128f)
                .roundToInt().coerceIn(0, 255)
            b = (((mean + (b - mean) * sat) * gain + lift + bOffset - 128f) * contrast + 128f)
                .roundToInt().coerceIn(0, 255)

            pixels[i] = (0xFF shl 24) or (r shl 16) or (g shl 8) or b
        }

        return Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply {
            setPixels(pixels, 0, w, 0, 0, w, h)
        }
    }

    private fun applyDocumentBinarization(source: Bitmap, brightness: Float, contrast: Float): Bitmap {
        val w = source.width
        val h = source.height
        val pixels = IntArray(w * h)
        source.getPixels(pixels, 0, w, 0, 0, w, h)

        val bOffset = brightness * 180f
        for (i in pixels.indices) {
            val c = pixels[i]
            val r = (c shr 16) and 0xFF
            val g = (c shr 8) and 0xFF
            val b = c and 0xFF
            val gray = 0.299f * r + 0.587f * g + 0.114f * b
            val bw = ((((gray - 138f) * 3.8f + 128f + bOffset - 128f) * contrast) + 128f)
                .roundToInt().coerceIn(0, 255)
            pixels[i] = (0xFF shl 24) or (bw shl 16) or (bw shl 8) or bw
        }

        return Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply {
            setPixels(pixels, 0, w, 0, 0, w, h)
        }
    }

    private fun applySharpenFilter(source: Bitmap, brightness: Float, contrast: Float): Bitmap {
        val base = applyColorMatrix(source, brightness, contrast, saturation = 1.05f)
        val w = base.width
        val h = base.height
        if (w < 3 || h < 3) return base

        val src = IntArray(w * h)
        val dst = IntArray(w * h)
        base.getPixels(src, 0, w, 0, 0, w, h)
        src.copyInto(dst)

        for (y in 1 until h - 1) {
            val rowOffset = y * w
            for (x in 1 until w - 1) {
                val idx = rowOffset + x
                val c = src[idx]
                val u = src[idx - w]
                val d = src[idx + w]
                val l = src[idx - 1]
                val r = src[idx + 1]

                val nr = (5 * ((c shr 16) and 0xFF) - ((u shr 16) and 0xFF) - ((d shr 16) and 0xFF) - ((l shr 16) and 0xFF) - ((r shr 16) and 0xFF)).coerceIn(0, 255)
                val ng = (5 * ((c shr 8) and 0xFF) - ((u shr 8) and 0xFF) - ((d shr 8) and 0xFF) - ((l shr 8) and 0xFF) - ((r shr 8) and 0xFF)).coerceIn(0, 255)
                val nb = (5 * (c and 0xFF) - (u and 0xFF) - (d and 0xFF) - (l and 0xFF) - (r and 0xFF)).coerceIn(0, 255)

                dst[idx] = (0xFF shl 24) or (nr shl 16) or (ng shl 8) or nb
            }
        }

        base.setPixels(dst, 0, w, 0, 0, w, h)
        return base
    }
}
`,
  },
  {
    id: 'pdf-generator',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/engine/PdfGenerator.kt',
    name: 'PdfGenerator.kt',
    group: 'engine',
    language: 'kotlin',
    summaryFa: 'ساخت فایل PDF چندصفحه‌ای استاندارد در سایز A4 با اندروید PdfDocument',
    summaryEn: 'Multi-page A4 PDF generator using native android.graphics.pdf.PdfDocument',
    content: `package com.docscanner.compose.engine

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.pdf.PdfDocument
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import kotlin.math.min

object PdfGenerator {

    private const val A4_WIDTH_PT = 595
    private const val A4_HEIGHT_PT = 842
    private const val PAGE_MARGIN_PT = 16f

    suspend fun createPdfFromImageFiles(
        imageFiles: List<File>,
        outputFile: File
    ): File = withContext(Dispatchers.IO) {
        require(imageFiles.isNotEmpty()) { "At least one scanned image is required to build PDF." }

        val pdf = PdfDocument()
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

        try {
            imageFiles.forEachIndexed { index, file ->
                val bitmap = BitmapFactory.decodeFile(file.absolutePath) ?: return@forEachIndexed
                val isLandscape = bitmap.width > bitmap.height
                val pageW = if (isLandscape) A4_HEIGHT_PT else A4_WIDTH_PT
                val pageH = if (isLandscape) A4_WIDTH_PT else A4_HEIGHT_PT

                val pageInfo = PdfDocument.PageInfo.Builder(pageW, pageH, index + 1).create()
                val page = pdf.startPage(pageInfo)
                val canvas = page.canvas
                canvas.drawColor(Color.WHITE)

                val availW = pageW - PAGE_MARGIN_PT * 2f
                val availH = pageH - PAGE_MARGIN_PT * 2f
                val scale = min(availW / bitmap.width.toFloat(), availH / bitmap.height.toFloat())
                val drawW = bitmap.width * scale
                val drawH = bitmap.height * scale
                val left = (pageW - drawW) / 2f
                val top = (pageH - drawH) / 2f

                canvas.drawBitmap(
                    bitmap,
                    null,
                    RectF(left, top, left + drawW, top + drawH),
                    paint
                )
                pdf.finishPage(page)
                bitmap.recycle()
            }

            outputFile.parentFile?.mkdirs()
            FileOutputStream(outputFile).use { fos ->
                pdf.writeTo(fos)
            }
        } finally {
            pdf.close()
        }

        outputFile
    }
}
`,
  },
  {
    id: 'share-utils',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/engine/ShareUtils.kt',
    name: 'ShareUtils.kt',
    group: 'engine',
    language: 'kotlin',
    summaryFa: 'اشتراک‌گذاری PDF/عکس در واتساپ، تلگرام، ایمیل و ذخیره در گالری یا Downloads',
    summaryEn: 'Intent sharing via FileProvider and saving to MediaStore Gallery / Downloads',
    content: `package com.docscanner.compose.engine

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileInputStream

object ShareUtils {

    private fun authority(context: Context): String = "\${context.packageName}.docscanner.fileprovider"

    fun shareFile(
        context: Context,
        file: File,
        mimeType: String,
        chooserTitle: String
    ) {
        val uri = FileProvider.getUriForFile(context, authority(context), file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(intent, chooserTitle).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
    }

    fun shareMultipleFiles(
        context: Context,
        files: List<File>,
        mimeType: String,
        chooserTitle: String
    ) {
        if (files.isEmpty()) return
        if (files.size == 1) {
            shareFile(context, files.first(), mimeType, chooserTitle)
            return
        }
        val uris = ArrayList<Uri>(files.map { FileProvider.getUriForFile(context, authority(context), it) })
        val intent = Intent(Intent.ACTION_SEND_MULTIPLE).apply {
            type = mimeType
            putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(intent, chooserTitle).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
    }

    fun saveImageToGallery(context: Context, imageFile: File, displayName: String? = null): Uri? {
        val name = displayName ?: "Scan_\${System.currentTimeMillis()}.jpg"
        val resolver = context.contentResolver
        val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, name)
            put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/DocScanner")
                put(MediaStore.Images.Media.IS_PENDING, 1)
            }
        }

        val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values) ?: return null
        resolver.openOutputStream(uri)?.use { out ->
            FileInputStream(imageFile).use { input -> input.copyTo(out) }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            values.clear()
            values.put(MediaStore.Images.Media.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
        }
        return uri
    }

    fun savePdfToDownloads(context: Context, pdfFile: File, displayName: String? = null): Uri? {
        val name = displayName ?: "Scan_\${System.currentTimeMillis()}.pdf"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = context.contentResolver
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, name)
                put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/DocScanner")
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return null
            resolver.openOutputStream(uri)?.use { out ->
                FileInputStream(pdfFile).use { input -> input.copyTo(out) }
            }
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
            return uri
        } else {
            @Suppress("DEPRECATION")
            val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            dir.mkdirs()
            val target = File(dir, name)
            pdfFile.copyTo(target, overwrite = true)
            return Uri.fromFile(target)
        }
    }
}
`,
  },
];

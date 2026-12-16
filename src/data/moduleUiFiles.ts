import type { ModuleFile } from './moduleCoreFiles';

export const MODULE_UI_FILES: ModuleFile[] = [
  {
    id: 'camera-screen',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/ui/CameraCaptureScreen.kt',
    name: 'CameraCaptureScreen.kt',
    group: 'ui',
    language: 'kotlin',
    summaryFa: 'صفحه دوربین CameraX با فلاش، راهنمای کادر مدرک و انتخاب عکس از گالری',
    summaryEn: 'CameraX capture screen with flash toggle, guide frame & PickVisualMedia gallery import',
    content: `package com.docscanner.compose.ui

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.util.Size
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Collections
import androidx.compose.material.icons.rounded.FlashOff
import androidx.compose.material.icons.rounded.FlashOn
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.docscanner.compose.DocScannerConfig
import java.io.File
import java.io.FileOutputStream

@Composable
fun CameraCaptureScreen(
    config: DocScannerConfig,
    workDir: File,
    pageCount: Int,
    onImageCaptured: (File) -> Unit,
    onOpenReview: (() -> Unit)?,
    onCancel: () -> Unit
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasCameraPermission = granted
    }

    val galleryLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        if (uri != null) {
            copyUriToTempFile(context, uri, workDir)?.let(onImageCaptured)
        }
    }

    var flashEnabled by remember { mutableStateOf(false) }
    var isCapturing by remember { mutableStateOf(false) }
    var imageCapture by remember { mutableStateOf<ImageCapture?>(null) }
    var cameraControl by remember { mutableStateOf<Camera?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0A0F1A))
            .systemBarsPadding()
    ) {
        if (hasCameraPermission) {
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    PreviewView(ctx).apply {
                        scaleType = PreviewView.ScaleType.FILL_CENTER
                    }
                },
                update = { previewView ->
                    val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
                    cameraProviderFuture.addListener({
                        val provider = cameraProviderFuture.get()
                        val preview = Preview.Builder().build().also {
                            it.surfaceProvider = previewView.surfaceProvider
                        }
                        val resSelector = ResolutionSelector.Builder()
                            .setResolutionStrategy(
                                ResolutionStrategy(
                                    Size(1920, 2560),
                                    ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER
                                )
                            )
                            .build()
                        val capture = ImageCapture.Builder()
                            .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
                            .setResolutionSelector(resSelector)
                            .build()

                        runCatching {
                            provider.unbindAll()
                            val cam = provider.bindToLifecycle(
                                lifecycleOwner,
                                CameraSelector.DEFAULT_BACK_CAMERA,
                                preview,
                                capture
                            )
                            cameraControl = cam
                            imageCapture = capture
                        }
                    }, ContextCompat.getMainExecutor(context))
                }
            )

            // Subtle alignment guide corners
            Canvas(modifier = Modifier.fillMaxSize()) {
                val padX = size.width * 0.1f
                val padY = size.height * 0.16f
                drawRoundRect(
                    color = Color.White.copy(alpha = 0.45f),
                    topLeft = Offset(padX, padY),
                    size = androidx.compose.ui.geometry.Size(
                        size.width - padX * 2,
                        size.height - padY * 2
                    ),
                    cornerRadius = CornerRadius(24f, 24f),
                    style = Stroke(width = 3f)
                )
            }
        } else {
            // Permission rationale state
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(32.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Icon(
                    imageVector = Icons.Rounded.PhotoCamera,
                    contentDescription = null,
                    tint = Color(0xFF10B981),
                    modifier = Modifier.size(56.dp)
                )
                Spacer(Modifier.height(16.dp))
                Text(
                    text = config.strings.cameraPermissionTitle,
                    style = MaterialTheme.typography.titleLarge,
                    color = Color.White,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    text = config.strings.cameraPermissionRationale,
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color(0xFFCBD5E1),
                    textAlign = TextAlign.Center
                )
                Spacer(Modifier.height(24.dp))
                Button(onClick = { permissionLauncher.launch(Manifest.permission.CAMERA) }) {
                    Text(config.strings.grantPermission)
                }
                if (config.enableGalleryImport) {
                    Spacer(Modifier.height(12.dp))
                    OutlinedButton(
                        onClick = {
                            galleryLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        }
                    ) {
                        Text(config.strings.importFromGallery, color = Color.White)
                    }
                }
            }
        }

        // Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = onCancel,
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(Color.Black.copy(alpha = 0.45f))
            ) {
                Icon(Icons.Rounded.Close, contentDescription = config.strings.cancel, tint = Color.White)
            }

            Text(
                text = config.strings.captureTitle,
                color = Color.White,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold
            )

            IconButton(
                onClick = {
                    flashEnabled = !flashEnabled
                    cameraControl?.cameraControl?.enableTorch(flashEnabled)
                },
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(Color.Black.copy(alpha = 0.45f))
            ) {
                Icon(
                    imageVector = if (flashEnabled) Icons.Rounded.FlashOn else Icons.Rounded.FlashOff,
                    contentDescription = "Flash",
                    tint = if (flashEnabled) Color(0xFFFBBF24) else Color.White
                )
            }
        }

        // Bottom Controls
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.BottomCenter)
                .background(Color.Black.copy(alpha = 0.65f))
                .padding(horizontal = 28.dp, vertical = 22.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (config.enableGalleryImport) {
                IconButton(
                    onClick = {
                        galleryLauncher.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.White.copy(alpha = 0.14f))
                ) {
                    Icon(
                        Icons.Rounded.Collections,
                        contentDescription = config.strings.importFromGallery,
                        tint = Color.White
                    )
                }
            } else {
                Spacer(Modifier.size(48.dp))
            }

            // Shutter Button
            Box(
                modifier = Modifier
                    .size(72.dp)
                    .clip(CircleShape)
                    .border(4.dp, Color.White, CircleShape)
                    .padding(6.dp)
                    .clip(CircleShape)
                    .background(if (isCapturing) Color(0xFF94A3B8) else Color(0xFF10B981))
                    .clickable(enabled = hasCameraPermission && !isCapturing) {
                        val capture = imageCapture ?: return@clickable
                        isCapturing = true
                        val targetFile = File(workDir, "raw_\${System.currentTimeMillis()}.jpg")
                        val outputOptions = ImageCapture.OutputFileOptions.Builder(targetFile).build()
                        capture.takePicture(
                            outputOptions,
                            ContextCompat.getMainExecutor(context),
                            object : ImageCapture.OnImageSavedCallback {
                                override fun onImageSaved(outputFileResults: ImageCapture.OutputFileResults) {
                                    isCapturing = false
                                    onImageCaptured(targetFile)
                                }

                                override fun onError(exception: ImageCaptureException) {
                                    isCapturing = false
                                }
                            }
                        )
                    }
            )

            // Page counter / Review shortcut
            if (onOpenReview != null && pageCount > 0) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color(0xFF10B981))
                        .clickable { onOpenReview() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "$pageCount",
                        color = Color.White,
                        fontWeight = FontWeight.Bold
                    )
                }
            } else {
                Spacer(Modifier.size(48.dp))
            }
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            cameraControl?.cameraControl?.enableTorch(false)
        }
    }
}

private fun copyUriToTempFile(context: Context, uri: Uri, workDir: File): File? {
    return runCatching {
        val out = File(workDir, "gallery_\${System.currentTimeMillis()}.jpg")
        context.contentResolver.openInputStream(uri)?.use { input ->
            FileOutputStream(out).use { fos -> input.copyTo(fos) }
        }
        out
    }.getOrNull()
}
`,
  },
  {
    id: 'crop-screen',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/ui/PerspectiveCropScreen.kt',
    name: 'PerspectiveCropScreen.kt',
    group: 'ui',
    language: 'kotlin',
    summaryFa: 'صفحه برش پرسپکتیو با ۴ دستگیره قابل کشیدن، ذره‌بین زوم و چرخش ۹۰ درجه',
    summaryEn: 'Interactive 4-corner perspective cropper with drag loupe, auto-detect & 90° rotation',
    content: `package com.docscanner.compose.ui

import android.graphics.Bitmap
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AutoFixHigh
import androidx.compose.material.icons.rounded.CropFree
import androidx.compose.material.icons.rounded.RotateRight
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.docscanner.compose.DocScannerConfig
import com.docscanner.compose.NormalizedPoint
import com.docscanner.compose.NormalizedQuad
import com.docscanner.compose.engine.PerspectiveTransformer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.hypot
import kotlin.math.min

@Composable
fun PerspectiveCropScreen(
    config: DocScannerConfig,
    rawImageFile: File,
    initialQuad: NormalizedQuad,
    onBack: () -> Unit,
    onConfirmCrop: (NormalizedQuad, Int) -> Unit
) {
    val previewBitmap by produceState<Bitmap?>(initialValue = null, rawImageFile) {
        value = withContext(Dispatchers.IO) {
            PerspectiveTransformer.decodeSampledBitmap(rawImageFile, 1280)
        }
    }

    var quad by remember(initialQuad) { mutableStateOf(initialQuad) }
    var rotationDeg by remember { mutableIntStateOf(0) }
    var activeHandleIndex by remember { mutableIntStateOf(-1) }
    var canvasSize by remember { mutableStateOf(IntSize.Zero) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0F172A))
            .systemBarsPadding()
    ) {
        // Top Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = Color.White)
            }
            Text(
                text = config.strings.cropTitle,
                color = Color.White,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold
            )
            Button(
                onClick = { onConfirmCrop(quad, rotationDeg) },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF10B981))
            ) {
                Text(config.strings.nextStep, color = Color.White)
            }
        }

        // Interactive Quad Overlay Canvas
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(16.dp),
            contentAlignment = Alignment.Center
        ) {
            val bmp = previewBitmap
            if (bmp != null) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .onSizeChanged { canvasSize = it }
                ) {
                    val imgW = bmp.width.toFloat()
                    val imgH = bmp.height.toFloat()

                    Image(
                        bitmap = bmp.asImageBitmap(),
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxSize()
                    )

                    Canvas(
                        modifier = Modifier
                            .fillMaxSize()
                            .pointerInput(canvasSize, imgW, imgH) {
                                val boxW = canvasSize.width.toFloat()
                                val boxH = canvasSize.height.toFloat()
                                if (boxW <= 0f || boxH <= 0f) return@pointerInput

                                val scale = min(boxW / imgW, boxH / imgH)
                                val drawnW = imgW * scale
                                val drawnH = imgH * scale
                                val offsetX = (boxW - drawnW) / 2f
                                val offsetY = (boxH - drawnH) / 2f

                                detectDragGestures(
                                    onDragStart = { start ->
                                        val pts = quad.asList().map { p ->
                                            Offset(offsetX + p.x * drawnW, offsetY + p.y * drawnH)
                                        }
                                        var nearestIdx = -1
                                        var bestDist = 96f
                                        pts.forEachIndexed { idx, pt ->
                                            val d = hypot(pt.x - start.x, pt.y - start.y)
                                            if (d < bestDist) {
                                                bestDist = d
                                                nearestIdx = idx
                                            }
                                        }
                                        activeHandleIndex = nearestIdx
                                    },
                                    onDragEnd = { activeHandleIndex = -1 },
                                    onDragCancel = { activeHandleIndex = -1 },
                                    onDrag = { change, dragAmount ->
                                        change.consume()
                                        if (activeHandleIndex !in 0..3) return@detectDragGestures
                                        val dxNorm = dragAmount.x / drawnW
                                        val dyNorm = dragAmount.y / drawnH
                                        val pts = quad.asList().toMutableList()
                                        val cur = pts[activeHandleIndex]
                                        pts[activeHandleIndex] = NormalizedPoint(
                                            x = (cur.x + dxNorm).coerceIn(0.01f, 0.99f),
                                            y = (cur.y + dyNorm).coerceIn(0.01f, 0.99f)
                                        )
                                        quad = NormalizedQuad(pts[0], pts[1], pts[2], pts[3])
                                    }
                                )
                            }
                    ) {
                        val scale = min(size.width / imgW, size.height / imgH)
                        val drawnW = imgW * scale
                        val drawnH = imgH * scale
                        val offsetX = (size.width - drawnW) / 2f
                        val offsetY = (size.height - drawnH) / 2f

                        val screenPts = quad.asList().map {
                            Offset(offsetX + it.x * drawnW, offsetY + it.y * drawnH)
                        }

                        val path = Path().apply {
                            moveTo(screenPts[0].x, screenPts[0].y)
                            lineTo(screenPts[1].x, screenPts[1].y)
                            lineTo(screenPts[2].x, screenPts[2].y)
                            lineTo(screenPts[3].x, screenPts[3].y)
                            close()
                        }

                        drawPath(path = path, color = Color(0xFF10B981).copy(alpha = 0.14f))
                        drawPath(path = path, color = Color(0xFF10B981), style = Stroke(width = 4.5f))

                        screenPts.forEachIndexed { idx, pt ->
                            val isActive = idx == activeHandleIndex
                            drawCircle(
                                color = if (isActive) Color(0xFF34D399) else Color.White,
                                radius = if (isActive) 28f else 20f,
                                center = pt
                            )
                            drawCircle(
                                color = Color(0xFF10B981),
                                radius = if (isActive) 28f else 20f,
                                center = pt,
                                style = Stroke(width = 5f)
                            )
                        }
                    }
                }
            }
        }

        // Bottom Toolbar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF1E293B))
                .padding(horizontal = 16.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            TextButton(
                onClick = {
                    val bmp = previewBitmap ?: return@TextButton
                    quad = PerspectiveTransformer.autoDetectQuad(bmp)
                }
            ) {
                Icon(Icons.Rounded.AutoFixHigh, contentDescription = null, tint = Color(0xFF34D399))
                Text("  \${config.strings.autoDetect}", color = Color.White)
            }

            TextButton(onClick = { quad = NormalizedQuad.FullFrame }) {
                Icon(Icons.Rounded.CropFree, contentDescription = null, tint = Color.White)
                Text("  \${config.strings.fullFrame}", color = Color.White)
            }

            TextButton(onClick = { rotationDeg = (rotationDeg + 90) % 360 }) {
                Icon(Icons.Rounded.RotateRight, contentDescription = null, tint = Color.White)
                Text("  \${config.strings.rotate}", color = Color.White)
            }
        }
    }
}
`,
  },
  {
    id: 'editor-screen',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/ui/DocumentEditorScreen.kt',
    name: 'DocumentEditorScreen.kt',
    group: 'ui',
    language: 'kotlin',
    summaryFa: 'صفحه ویرایش و بهینه‌سازی مدرک با ۵ فیلتر، روشنایی، کنتراست و چرخش',
    summaryEn: 'Document enhancement editor with 5 filter presets, brightness/contrast sliders & rotate',
    content: `package com.docscanner.compose.ui

import android.graphics.Bitmap
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.RotateRight
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.docscanner.compose.DocScannerConfig
import com.docscanner.compose.DocumentFilter
import com.docscanner.compose.engine.DocumentFilterEngine
import com.docscanner.compose.engine.PerspectiveTransformer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

@Composable
fun DocumentEditorScreen(
    config: DocScannerConfig,
    warpedFile: File,
    initialFilter: DocumentFilter,
    onBack: () -> Unit,
    onConfirmEdit: (DocumentFilter, Float, Float, Int, Bitmap) -> Unit
) {
    var selectedFilter by remember { mutableStateOf(initialFilter) }
    var brightness by remember { mutableFloatStateOf(0f) }
    var contrast by remember { mutableFloatStateOf(1f) }
    var rotationDeg by remember { mutableIntStateOf(0) }

    val baseBitmap by produceState<Bitmap?>(initialValue = null, warpedFile) {
        value = withContext(Dispatchers.IO) {
            PerspectiveTransformer.decodeSampledBitmap(warpedFile, config.maxOutputDimensionPx)
        }
    }

    val filteredBitmap by produceState<Bitmap?>(
        initialValue = null,
        baseBitmap,
        selectedFilter,
        brightness,
        contrast,
        rotationDeg
    ) {
        val src = baseBitmap ?: return@produceState
        value = withContext(Dispatchers.Default) {
            DocumentFilterEngine.applyAdjustments(
                source = src,
                filter = selectedFilter,
                brightness = brightness,
                contrast = contrast,
                rotationDegrees = rotationDeg
            )
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF0F172A))
            .systemBarsPadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back", tint = Color.White)
            }
            Text(
                text = config.strings.editTitle,
                color = Color.White,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { rotationDeg = (rotationDeg + 90) % 360 }) {
                    Icon(Icons.Rounded.RotateRight, contentDescription = config.strings.rotate, tint = Color.White)
                }
                Button(
                    enabled = filteredBitmap != null,
                    onClick = {
                        filteredBitmap?.let { bmp ->
                            onConfirmEdit(selectedFilter, brightness, contrast, rotationDeg, bmp)
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF10B981))
                ) {
                    Icon(Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                    Text("  \${config.strings.done}")
                }
            }
        }

        // Main Document Preview
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(16.dp),
            contentAlignment = Alignment.Center
        ) {
            val preview = filteredBitmap ?: baseBitmap
            if (preview != null) {
                Image(
                    bitmap = preview.asImageBitmap(),
                    contentDescription = null,
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .fillMaxSize()
                        .clip(RoundedCornerShape(10.dp))
                )
            } else {
                CircularProgressIndicator(color = Color(0xFF10B981))
            }
        }

        // Brightness & Contrast Sliders
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF1E293B))
                .padding(horizontal = 20.dp, vertical = 12.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = config.strings.brightness,
                    color = Color(0xFFCBD5E1),
                    style = MaterialTheme.typography.labelMedium,
                    modifier = Modifier.weight(0.28f)
                )
                Slider(
                    value = brightness,
                    onValueChange = { brightness = it },
                    valueRange = -0.35f..0.35f,
                    colors = SliderDefaults.colors(
                        thumbColor = Color(0xFF10B981),
                        activeTrackColor = Color(0xFF10B981)
                    ),
                    modifier = Modifier.weight(0.72f)
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = config.strings.contrast,
                    color = Color(0xFFCBD5E1),
                    style = MaterialTheme.typography.labelMedium,
                    modifier = Modifier.weight(0.28f)
                )
                Slider(
                    value = contrast,
                    onValueChange = { contrast = it },
                    valueRange = 0.6f..1.8f,
                    colors = SliderDefaults.colors(
                        thumbColor = Color(0xFF10B981),
                        activeTrackColor = Color(0xFF10B981)
                    ),
                    modifier = Modifier.weight(0.72f)
                )
            }

            Spacer(Modifier.height(6.dp))

            // Filter Selector Strip
            LazyRow(
                contentPadding = PaddingValues(vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(DocumentFilter.entries) { filter ->
                    val isSelected = filter == selectedFilter
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(if (isSelected) Color(0xFF10B981) else Color(0xFF0F172A))
                            .border(
                                width = 1.dp,
                                color = if (isSelected) Color(0xFF34D399) else Color(0xFF334155),
                                shape = RoundedCornerShape(10.dp)
                            )
                            .clickable { selectedFilter = filter }
                            .padding(horizontal = 16.dp, vertical = 10.dp)
                    ) {
                        Text(
                            text = filter.labelFa,
                            color = Color.White,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                        )
                    }
                }
            }
        }
    }
}
`,
  },
  {
    id: 'review-screen',
    path: 'docscanner-compose/src/main/java/com/docscanner/compose/ui/MultiPageReviewScreen.kt',
    name: 'MultiPageReviewScreen.kt',
    group: 'ui',
    language: 'kotlin',
    summaryFa: 'مدیریت چند صفحه‌ای مدارک، جابه‌جایی صفحات، خروجی PDF/عکس و اشتراک‌گذاری مستقیم',
    summaryEn: 'Multi-page document manager with reorder, PDF/image export, and Share intent action',
    content: `package com.docscanner.compose.ui

import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddAPhoto
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Crop
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Image
import androidx.compose.material.icons.rounded.PictureAsPdf
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.docscanner.compose.DocScanner
import com.docscanner.compose.DocScannerConfig
import com.docscanner.compose.OutputFormat
import com.docscanner.compose.ScannedPage
import com.docscanner.compose.engine.PdfGenerator
import kotlinx.coroutines.launch
import java.io.File

@Composable
fun MultiPageReviewScreen(
    config: DocScannerConfig,
    pages: List<ScannedPage>,
    workDir: File,
    isBusy: Boolean,
    onAddPage: () -> Unit,
    onEditPage: (ScannedPage) -> Unit,
    onDeletePage: (ScannedPage) -> Unit,
    onMovePage: (Int, Int) -> Unit,
    onFinish: (exportPdf: Boolean, exportImages: Boolean) -> Unit,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var sharingInProgress by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFFF8FAFC))
            .systemBarsPadding()
    ) {
        // Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .padding(horizontal = 12.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onDismiss) {
                Icon(Icons.Rounded.Close, contentDescription = config.strings.cancel)
            }
            Text(
                text = "\${config.strings.reviewTitle} (\${pages.size})",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            if (config.allowMultiPage && pages.size < config.maxPages) {
                OutlinedButton(onClick = onAddPage) {
                    Icon(Icons.Rounded.AddAPhoto, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(config.strings.addPage)
                }
            } else {
                Spacer(Modifier.width(48.dp))
            }
        }

        // Pages Grid
        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            itemsIndexed(pages, key = { _, p -> p.id }) { index, page ->
                val bmp = remember(page.processedImageFile.absolutePath) {
                    BitmapFactory.decodeFile(page.processedImageFile.absolutePath)
                }
                Column(
                    modifier = Modifier
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.White)
                        .border(1.dp, Color(0xFFE2E8F0), RoundedCornerShape(12.dp))
                        .padding(8.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .aspectRatio(0.75f)
                            .clip(RoundedCornerShape(8.dp))
                            .background(Color(0xFFF1F5F9))
                    ) {
                        if (bmp != null) {
                            Image(
                                bitmap = bmp.asImageBitmap(),
                                contentDescription = "Page \${index + 1}",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                        Box(
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .padding(6.dp)
                                .clip(RoundedCornerShape(6.dp))
                                .background(Color(0xFF0F172A).copy(alpha = 0.78f))
                                .padding(horizontal = 8.dp, vertical = 2.dp)
                        ) {
                            Text(
                                text = "\${index + 1}",
                                color = Color.White,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }

                    Spacer(Modifier.height(6.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        IconButton(onClick = { onEditPage(page) }, modifier = Modifier.size(34.dp)) {
                            Icon(Icons.Rounded.Crop, contentDescription = "Re-crop", modifier = Modifier.size(18.dp))
                        }
                        if (index > 0) {
                            OutlinedButton(
                                onClick = { onMovePage(index, index - 1) },
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 0.dp),
                                modifier = Modifier.height(30.dp)
                            ) {
                                Text("←", style = MaterialTheme.typography.labelMedium)
                            }
                        }
                        IconButton(onClick = { onDeletePage(page) }, modifier = Modifier.size(34.dp)) {
                            Icon(
                                Icons.Rounded.DeleteOutline,
                                contentDescription = "Delete",
                                tint = Color(0xFFDC2626),
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }

        // Bottom Export & Share Actions
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (config.outputFormat != OutputFormat.IMAGES) {
                    Button(
                        enabled = !isBusy && pages.isNotEmpty(),
                        onClick = { onFinish(true, config.outputFormat == OutputFormat.BOTH) },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF059669)),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.PictureAsPdf, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(config.strings.exportPdf)
                    }
                }

                if (config.outputFormat != OutputFormat.PDF) {
                    OutlinedButton(
                        enabled = !isBusy && pages.isNotEmpty(),
                        onClick = { onFinish(false, true) },
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.Image, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(config.strings.exportImages)
                    }
                }
            }

            if (config.enableShareButton) {
                OutlinedButton(
                    enabled = !isBusy && !sharingInProgress && pages.isNotEmpty(),
                    onClick = {
                        scope.launch {
                            sharingInProgress = true
                            runCatching {
                                val files = pages.map { it.processedImageFile }
                                if (config.outputFormat == OutputFormat.IMAGES) {
                                    DocScanner.shareImages(context, files, config.strings.share)
                                } else {
                                    val pdf = File(workDir, "\${config.pdfFileNamePrefix}_share.pdf")
                                    PdfGenerator.createPdfFromImageFiles(files, pdf)
                                    DocScanner.sharePdf(context, pdf, config.strings.share)
                                }
                            }
                            sharingInProgress = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (sharingInProgress) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                    } else {
                        Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(config.strings.share)
                    }
                }
            }
        }
    }
}
`,
  },
  {
    id: 'readme',
    path: 'docscanner-compose/README.md',
    name: 'README.md',
    group: 'docs',
    language: 'markdown',
    summaryFa: 'راهنمای نصب ۳ مرحله‌ای در Android Studio و مثال‌های استفاده سریع',
    summaryEn: '3-step Android Studio installation & quick integration examples',
    content: `# DocScanner Compose

کتابخانه آماده و سبک اسکنر مدارک برای **Jetpack Compose** (مشابه CamScanner) بدون نیاز به وابستگی سنگین Native OpenCV.

## امکانات
- اسکن با دوربین (**CameraX**) + انتخاب مستقیم عکس از گالری
- تشخیص خودکار لبه‌های مدرک + تنظیم دستی ۴ گوشه پرسپکتیو
- ۵ فیلتر حرفه‌ای: اصلی، رنگ جادویی (Magic Color)، سیاه‌وسفید مدرک، خاکستری و شفاف‌سازی
- تنظیم روشنایی، کنتراست و چرخش ۹۰ درجه‌ای
- پشتیبانی از اسکن چندصفحه‌ای، مرتب‌سازی و حذف صفحات
- خروجی هم‌زمان **PDF استاندارد A4** و **عکس JPEG**
- اشتراک‌گذاری مستقیم با واتساپ، تلگرام، ایمیل و ذخیره در گالری/Downloads

---

## نصب در پروژه اندروید (۳ مرحله ساده)

### ۱. کپی ماژول در روت پروژه
پوشه \`docscanner-compose\` را کنار پوشه \`app\` در روت پروژه خود قرار دهید.

### ۲. معرفی ماژول در \`settings.gradle.kts\`
\`\`\`kotlin
include(":app")
include(":docscanner-compose")
\`\`\`

### ۳. افزودن وابستگی در \`app/build.gradle.kts\`
\`\`\`kotlin
dependencies {
    implementation(project(":docscanner-compose"))
}
\`\`\`

---

## نحوه استفاده بسیار ساده (فقط ۳ خط کد)

### روش اول: Launcher (توصیه‌شده برای هر صفحه Compose)
\`\`\`kotlin
@Composable
fun MyHomeScreen() {
    val context = LocalContext.current

    val scanner = rememberDocScannerLauncher { result ->
        result?.pdfFile?.let { pdf ->
            DocScanner.sharePdf(context, pdf)
        }
    }

    Button(onClick = { scanner.launch() }) {
        Text("اسکن مدرک")
    }
}
\`\`\`

### روش دوم: نمایش مستقیم به صورت Sheet داخل Compose
\`\`\`kotlin
var showScanner by remember { mutableStateOf(false) }

if (showScanner) {
    DocScannerSheet(
        config = DocScannerConfig(
            allowMultiPage = true,
            defaultFilter = DocumentFilter.MAGIC_COLOR,
            outputFormat = OutputFormat.BOTH
        ),
        onResult = { result ->
            showScanner = false
            // result.pdfFile -> فایل PDF
            // result.imageFiles -> لیست عکس‌ها
        },
        onDismiss = { showScanner = false }
    )
}
\`\`\`
`,
  },
];

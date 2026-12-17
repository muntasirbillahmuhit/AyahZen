package com.example.ui.screens

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.view.Display
import android.view.Surface
import android.view.WindowManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.data.AyahZenUiState
import com.example.data.CompassMath
import com.example.data.GeoLocationResult
import com.example.data.LocationHelper
import com.example.data.LocationSource
import com.example.data.PrayerCalculator
import com.example.data.UserSettings
import com.example.ui.designsystem.*
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography
import java.util.Locale
import java.util.TimeZone
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.math.sin

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun QiblaScreen(
    uiState: AyahZenUiState,
    onUpdateSettings: (UserSettings) -> Unit,
    onOpenSettings: () -> Unit,
    onGpsLocationReceived: ((GeoLocationResult) -> Unit)? = null
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val tokens = AyahZenThemeTokens.colors
    val textMeasurer = rememberTextMeasurer()

    val hasCoordinates = uiState.settings.hasCoordinates
    var smoothedMagneticHeading by remember { mutableFloatStateOf(0f) }
    var continuousDialRotation by remember { mutableFloatStateOf(0f) }
    var continuousNeedleRotation by remember {
        mutableFloatStateOf(if (hasCoordinates) uiState.qiblaBearing.toFloat() else 0f)
    }
    var tiltX by remember { mutableFloatStateOf(0f) }
    var tiltY by remember { mutableFloatStateOf(0f) }
    var isTiltedSteeply by remember { mutableStateOf(false) }
    var hasSensor by remember { mutableStateOf(true) }
    var hasSensorReading by remember { mutableStateOf(false) }
    var isAligned by remember { mutableStateOf(false) }
    var sensorAccuracy by remember { mutableIntStateOf(SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM) }
    var altitudeMeters by remember { mutableDoubleStateOf(uiState.altitudeMeters) }

    LaunchedEffect(uiState.altitudeMeters) {
        if (uiState.altitudeMeters != 0.0 || !hasCoordinates) {
            altitudeMeters = uiState.altitudeMeters
        }
    }

    var isFetchingGps by remember { mutableStateOf(false) }
    var gpsStatus by remember {
        mutableStateOf(
            when {
                hasCoordinates && uiState.settings.locationSource == LocationSource.MANUAL -> "MANUAL LOCATION"
                LocationHelper.hasLocationPermission(context) -> "GPS READY"
                else -> "TAP SYNC GPS"
            }
        )
    }
    var showCalibrationDialog by remember { mutableStateOf(false) }

    val latestSettings by rememberUpdatedState(uiState.settings)
    val latestOnGps by rememberUpdatedState(onGpsLocationReceived)

    fun triggerGpsSync() {
        isFetchingGps = true
        gpsStatus = "ACQUIRING FIX..."
        LocationHelper.fetchDeviceLocation(context) { result ->
            isFetchingGps = false
            if (result != null) {
                altitudeMeters = result.altitudeMeters
                val callback = latestOnGps
                if (callback != null) {
                    callback(result)
                } else {
                    onUpdateSettings(
                        latestSettings.copy(
                            location = result.label,
                            latitude = result.latitude,
                            longitude = result.longitude,
                            hasCoordinates = true,
                            locationSource = LocationSource.AUTO_GPS,
                            timezone = TimeZone.getDefault().id
                        )
                    )
                }
                gpsStatus = if (result.accuracyMeters > 0f) {
                    "GPS LOCK • ±${result.accuracyMeters.roundToInt()}M"
                } else {
                    "GPS SYNCHRONIZED"
                }
            } else {
                gpsStatus = if (latestSettings.hasCoordinates) {
                    "USING SAVED LOCATION"
                } else {
                    "NO GPS FIX"
                }
            }
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) {
            triggerGpsSync()
        } else {
            gpsStatus = if (latestSettings.hasCoordinates) {
                "USING SAVED LOCATION"
            } else {
                "PERMISSION DENIED"
            }
        }
    }

    fun requestOrSyncGps() {
        if (LocationHelper.hasLocationPermission(context)) {
            triggerGpsSync()
        } else {
            permissionLauncher.launch(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                )
            )
        }
    }

    // Automatically refresh geolocation on entry only when AUTO_GPS is active and permission is granted
    LaunchedEffect(Unit) {
        if (latestSettings.locationSource == LocationSource.AUTO_GPS &&
            LocationHelper.hasLocationPermission(context)
        ) {
            triggerGpsSync()
        }
    }

    // Lifecycle-aware hardware sensor registration with fallback chain:
    // 1. TYPE_ROTATION_VECTOR (gyro + accel + mag)
    // 2. TYPE_GEOMAGNETIC_ROTATION_VECTOR (accel + mag, for gyro-less devices)
    // 3. TYPE_ACCELEROMETER + TYPE_MAGNETIC_FIELD
    DisposableEffect(context, lifecycleOwner) {
        val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        val rotationSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        val geoRotationSensor = if (rotationSensor == null) {
            sensorManager?.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR)
        } else null
        val accelSensor = if (rotationSensor == null && geoRotationSensor == null) {
            sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        } else null
        val magnetSensor = if (rotationSensor == null && geoRotationSensor == null) {
            sensorManager?.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
        } else null

        val hasUsableSensors = sensorManager != null && (
            rotationSensor != null ||
                geoRotationSensor != null ||
                (accelSensor != null && magnetSensor != null)
            )

        if (!hasUsableSensors || sensorManager == null) {
            hasSensor = false
            onDispose { }
        } else {
            hasSensor = true
            val displayRef = resolveDisplay(context)
            val rotMatrix = FloatArray(9)
            val inclinationMatrix = FloatArray(9)
            val accelReading = FloatArray(3)
            val magnetReading = FloatArray(3)
            var hasAccel = false
            var hasMagnet = false
            var isRegistered = false
            val lowPassAlpha = 0.25f

            val listener = object : SensorEventListener {
                override fun onSensorChanged(event: SensorEvent) {
                    var hasMatrix = false
                    when (event.sensor.type) {
                        Sensor.TYPE_ROTATION_VECTOR,
                        Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR -> {
                            runCatching {
                                SensorManager.getRotationMatrixFromVector(rotMatrix, event.values)
                                hasMatrix = true
                            }
                            if (event.sensor.type == Sensor.TYPE_ROTATION_VECTOR &&
                                event.values.size >= 5 &&
                                event.values[4] >= 0f
                            ) {
                                val errRad = event.values[4]
                                sensorAccuracy = when {
                                    errRad <= 0.18f -> SensorManager.SENSOR_STATUS_ACCURACY_HIGH
                                    errRad <= 0.40f -> SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM
                                    else -> SensorManager.SENSOR_STATUS_ACCURACY_LOW
                                }
                            } else if (event.accuracy >= SensorManager.SENSOR_STATUS_UNRELIABLE) {
                                sensorAccuracy = event.accuracy
                            }
                        }
                        Sensor.TYPE_ACCELEROMETER -> {
                            if (!hasAccel) {
                                System.arraycopy(event.values, 0, accelReading, 0, 3)
                                hasAccel = true
                            } else {
                                for (i in 0..2) {
                                    accelReading[i] += lowPassAlpha * (event.values[i] - accelReading[i])
                                }
                            }
                        }
                        Sensor.TYPE_MAGNETIC_FIELD -> {
                            if (!hasMagnet) {
                                System.arraycopy(event.values, 0, magnetReading, 0, 3)
                                hasMagnet = true
                            } else {
                                for (i in 0..2) {
                                    magnetReading[i] += lowPassAlpha * (event.values[i] - magnetReading[i])
                                }
                            }
                            if (event.accuracy >= SensorManager.SENSOR_STATUS_UNRELIABLE) {
                                sensorAccuracy = event.accuracy
                            }
                        }
                    }

                    if (!hasMatrix && rotationSensor == null && geoRotationSensor == null && hasAccel && hasMagnet) {
                        hasMatrix = SensorManager.getRotationMatrix(
                            rotMatrix,
                            inclinationMatrix,
                            accelReading,
                            magnetReading
                        )
                    }

                    if (hasMatrix) {
                        val displayRotation = runCatching { displayRef?.rotation }.getOrNull()
                            ?: Surface.ROTATION_0
                        val orientation = CompassMath.extractOrientation(rotMatrix, displayRotation)
                        smoothedMagneticHeading = if (!hasSensorReading) {
                            hasSensorReading = true
                            orientation.azimuthDegrees
                        } else {
                            CompassMath.smoothHeadingDegrees(
                                currentDeg = smoothedMagneticHeading,
                                targetDeg = orientation.azimuthDegrees
                            )
                        }
                        tiltX += 0.22f * (orientation.tiltX - tiltX)
                        tiltY += 0.22f * (orientation.tiltY - tiltY)
                        isTiltedSteeply = orientation.isTiltedSteeply
                    }
                }

                override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
                    val type = sensor?.type ?: return
                    if (type == Sensor.TYPE_MAGNETIC_FIELD ||
                        type == Sensor.TYPE_ROTATION_VECTOR ||
                        type == Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR
                    ) {
                        sensorAccuracy = accuracy
                    }
                }
            }

            fun register() {
                if (isRegistered) return
                when {
                    rotationSensor != null -> {
                        sensorManager.registerListener(listener, rotationSensor, SensorManager.SENSOR_DELAY_UI)
                    }
                    geoRotationSensor != null -> {
                        sensorManager.registerListener(listener, geoRotationSensor, SensorManager.SENSOR_DELAY_UI)
                    }
                    else -> {
                        sensorManager.registerListener(listener, accelSensor, SensorManager.SENSOR_DELAY_UI)
                        sensorManager.registerListener(listener, magnetSensor, SensorManager.SENSOR_DELAY_UI)
                    }
                }
                isRegistered = true
            }

            fun unregister() {
                if (!isRegistered) return
                sensorManager.unregisterListener(listener)
                isRegistered = false
            }

            val observer = LifecycleEventObserver { _, event ->
                when (event) {
                    Lifecycle.Event.ON_RESUME -> register()
                    Lifecycle.Event.ON_PAUSE -> unregister()
                    else -> Unit
                }
            }
            lifecycleOwner.lifecycle.addObserver(observer)
            if (lifecycleOwner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                register()
            }

            onDispose {
                lifecycleOwner.lifecycle.removeObserver(observer)
                unregister()
            }
        }
    }

    val declination = remember(hasCoordinates, uiState.settings.latitude, uiState.settings.longitude, altitudeMeters) {
        if (!hasCoordinates) {
            0f
        } else {
            CompassMath.getMagneticDeclination(
                latitude = uiState.settings.latitude,
                longitude = uiState.settings.longitude,
                altitudeMeters = altitudeMeters
            )
        }
    }

    val trueHeading = ((smoothedMagneticHeading + declination) % 360f + 360f) % 360f
    val qiblaBearing = uiState.qiblaBearing.toFloat()
    val relativeDelta = CompassMath.relativeQiblaDelta(qiblaBearing, trueHeading)
    val isAtKaaba = hasCoordinates && uiState.kaabaDistanceKm == 0

    // Maintain continuous unwrapped angles so dial & needle never spin backwards across 0°/360°
    LaunchedEffect(trueHeading, qiblaBearing, hasSensor, hasSensorReading, hasCoordinates) {
        val activeHeading = hasSensor && hasSensorReading
        val dialTarget = if (activeHeading) ((-trueHeading % 360f) + 360f) % 360f else 0f
        val needleTarget = when {
            !hasCoordinates -> 0f
            activeHeading -> (((qiblaBearing - trueHeading) % 360f) + 360f) % 360f
            else -> qiblaBearing
        }
        continuousDialRotation = CompassMath.unwrapAngle(continuousDialRotation, dialTarget)
        continuousNeedleRotation = CompassMath.unwrapAngle(continuousNeedleRotation, needleTarget)
    }

    // Trigger subtle one-shot vibration only when transitioning into Qibla alignment with valid coordinates
    LaunchedEffect(relativeDelta, hasSensor, hasSensorReading, hasCoordinates, isAtKaaba) {
        val nextAligned = if (isAtKaaba) {
            false
        } else {
            CompassMath.updateAlignmentState(
                currentlyAligned = isAligned,
                relativeDeltaDeg = relativeDelta,
                hasSensorReading = hasCoordinates && hasSensor && hasSensorReading
            )
        }
        if (nextAligned != isAligned) {
            isAligned = nextAligned
            if (nextAligned) {
                LocationHelper.triggerSubtleQiblaVibration(context)
            }
        }
    }

    val animatedDialRotation by animateFloatAsState(
        targetValue = continuousDialRotation,
        animationSpec = tween(durationMillis = 140, easing = FastOutSlowInEasing),
        label = "dialRotation"
    )
    val animatedNeedleRotation by animateFloatAsState(
        targetValue = continuousNeedleRotation,
        animationSpec = tween(durationMillis = 140, easing = FastOutSlowInEasing),
        label = "needleRotation"
    )

    val cardinal = PrayerCalculator.getCompassCardinal(uiState.qiblaBearing)
    val needsCalibration = hasSensor &&
        hasSensorReading &&
        sensorAccuracy <= SensorManager.SENSOR_STATUS_ACCURACY_LOW
    val accuracyLabel = when {
        !hasSensor -> "NO MAGNETOMETER"
        !hasSensorReading -> "SENSOR STANDBY"
        sensorAccuracy == SensorManager.SENSOR_STATUS_ACCURACY_HIGH -> "HIGH PRECISION"
        sensorAccuracy == SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM -> "MEDIUM PRECISION"
        else -> "LOW • CALIBRATE"
    }

    val guidanceText = when {
        !hasCoordinates -> "SET LOCATION FOR QIBLA"
        isAtKaaba -> "AT MASJID AL-HARAM"
        !hasSensor -> "FACE ${qiblaBearing.roundToInt()}° $cardinal"
        !hasSensorReading -> "DETECTING HEADING..."
        isAligned -> "ALIGNED WITH KAABA"
        relativeDelta > 0f -> "TURN RIGHT ${abs(relativeDelta).roundToInt()}°"
        else -> "TURN LEFT ${abs(relativeDelta).roundToInt()}°"
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .testTag("qibla_screen")
    ) {
        AyahZenTopBar(
            title = "Qibla Radar",
            subtitle = if (hasCoordinates) {
                "GEOLOCATION // ${uiState.settings.location}"
            } else {
                "GEOLOCATION // SET LOCATION"
            },
            trailingAction = {
                AyahZenButton(
                    text = if (isFetchingGps) "Syncing" else "Sync GPS",
                    onClick = { requestOrSyncGps() },
                    style = AyahZenButtonStyle.OUTLINED,
                    leadingIcon = AyahZenIcons.Gps,
                    enabled = !isFetchingGps,
                    testTag = "qibla_sync_gps_button"
                )
            }
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Directional Guidance & Sensor Status Badges (wraps cleanly on narrow screens)
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                verticalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterVertically)
            ) {
                Box(
                    modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                    contentAlignment = Alignment.Center
                ) {
                    DotMatrixBadge(
                        text = guidanceText,
                        accentRed = isAligned || !hasSensor || !hasCoordinates
                    )
                }
                Box(
                    modifier = Modifier
                        .defaultMinSize(minHeight = 48.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .clickable(enabled = hasSensor) { showCalibrationDialog = true },
                    contentAlignment = Alignment.Center
                ) {
                    DotMatrixBadge(
                        text = accuracyLabel,
                        accentRed = needsCalibration
                    )
                }
                if (hasSensor && hasSensorReading && isTiltedSteeply) {
                    Box(
                        modifier = Modifier.defaultMinSize(minHeight = 48.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        DotMatrixBadge(text = "HOLD FLAT")
                    }
                }
            }

            // Minimalist Nothing OS Compass Radar
            BoxWithConstraints(
                modifier = Modifier.fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                val dialSize = (maxWidth).coerceIn(240.dp, 308.dp)
                val primaryLine = MaterialTheme.colorScheme.onBackground
                val subtleLine = tokens.borderSubtle
                val mutedText = tokens.textMuted
                val red = tokens.signalRed
                val surfaceBg = MaterialTheme.colorScheme.surface
                val cardinalStyle = MaterialTheme.typography.labelMedium.copy(
                    fontWeight = FontWeight.Bold,
                    fontSize = 12.sp
                )
                val measuredCardinals = remember(textMeasurer, cardinalStyle, red, mutedText) {
                    listOf("N" to 0f, "E" to 90f, "S" to 180f, "W" to 270f).map { (label, angle) ->
                        angle to textMeasurer.measure(
                            text = label,
                            style = cardinalStyle.copy(color = if (label == "N") red else mutedText)
                        )
                    }
                }
                val needlePath = remember { Path() }

                Box(
                    modifier = Modifier
                        .size(dialSize)
                        .clip(CircleShape)
                        .background(surfaceBg)
                        .border(
                            width = if (isAligned) 2.dp else 1.dp,
                            color = if (isAligned) red else tokens.borderStrong,
                            shape = CircleShape
                        )
                        .testTag("qibla_compass_dial"),
                    contentAlignment = Alignment.Center
                ) {
                    Canvas(modifier = Modifier.fillMaxSize().padding(18.dp)) {
                        val center = Offset(size.width / 2f, size.height / 2f)
                        val radius = size.minDimension / 2f

                        // Subtle alignment rim halo when facing Kaaba
                        if (isAligned) {
                            drawCircle(
                                color = red.copy(alpha = 0.14f),
                                radius = radius,
                                center = center,
                                style = Stroke(width = 10.dp.toPx())
                            )
                        }

                        // Concentric radar rings
                        drawCircle(color = subtleLine, radius = radius, center = center, style = Stroke(1.dp.toPx()))
                        drawCircle(color = subtleLine, radius = radius * 0.72f, center = center, style = Stroke(1.dp.toPx()))
                        drawCircle(color = subtleLine, radius = radius * 0.38f, center = center, style = Stroke(1.dp.toPx()))

                        // Static top lubber line (device forward index)
                        drawLine(
                            color = if (isAligned) red else primaryLine.copy(alpha = 0.7f),
                            start = Offset(center.x, center.y - radius - 5.dp.toPx()),
                            end = Offset(center.x, center.y - radius + 8.dp.toPx()),
                            strokeWidth = 2.4.dp.toPx(),
                            cap = StrokeCap.Round
                        )

                        // Rotating compass rose (ticks + upright N/E/S/W markers)
                        rotate(animatedDialRotation, pivot = center) {
                            for (deg in 0 until 360 step 5) {
                                val isMajor = deg % 30 == 0
                                val isMid = deg % 15 == 0
                                val rad = deg * PI.toFloat() / 180f
                                val startR = radius * when {
                                    isMajor -> 0.85f
                                    isMid -> 0.89f
                                    else -> 0.93f
                                }
                                val endR = radius * 0.98f
                                drawLine(
                                    color = when {
                                        deg == 0 -> red
                                        isMajor -> primaryLine
                                        else -> mutedText.copy(alpha = 0.45f)
                                    },
                                    start = Offset(center.x + startR * sin(rad), center.y - startR * cos(rad)),
                                    end = Offset(center.x + endR * sin(rad), center.y - endR * cos(rad)),
                                    strokeWidth = if (isMajor) 2.dp.toPx() else 1.dp.toPx(),
                                    cap = StrokeCap.Round
                                )
                            }

                            measuredCardinals.forEach { (angleDeg, measured) ->
                                val rad = angleDeg * PI.toFloat() / 180f
                                val labelRadius = radius * 0.73f
                                val lx = center.x + labelRadius * sin(rad)
                                val ly = center.y - labelRadius * cos(rad)
                                // Counter-rotate each cardinal label around its center so it remains upright
                                rotate(-animatedDialRotation, pivot = Offset(lx, ly)) {
                                    drawText(
                                        textLayoutResult = measured,
                                        topLeft = Offset(
                                            lx - measured.size.width / 2f,
                                            ly - measured.size.height / 2f
                                        )
                                    )
                                }
                            }
                        }

                        // Signal Red Qibla Needle + Kaaba marker (hidden when location is unset so 0° never misleads)
                        if (hasCoordinates && !isAtKaaba) {
                            rotate(animatedNeedleRotation, pivot = center) {
                                val tipY = center.y - radius * 0.64f
                                needlePath.reset()
                                needlePath.moveTo(center.x, tipY)
                                needlePath.lineTo(center.x - 8.dp.toPx(), center.y - 14.dp.toPx())
                                needlePath.lineTo(center.x, center.y - 24.dp.toPx())
                                needlePath.lineTo(center.x + 8.dp.toPx(), center.y - 14.dp.toPx())
                                needlePath.close()
                                drawPath(path = needlePath, color = red)

                                drawLine(
                                    color = red,
                                    start = center,
                                    end = Offset(center.x, tipY + 6.dp.toPx()),
                                    strokeWidth = 2.5.dp.toPx(),
                                    cap = StrokeCap.Round
                                )

                                // Kaaba geometric square marker with Kiswah accent stripe
                                val boxSize = 14.dp.toPx()
                                val boxLeft = center.x - boxSize / 2f
                                val boxTop = center.y - radius * 0.85f - boxSize / 2f
                                drawRect(
                                    color = surfaceBg,
                                    topLeft = Offset(boxLeft, boxTop),
                                    size = Size(boxSize, boxSize)
                                )
                                drawRect(
                                    color = if (isAligned) red else primaryLine,
                                    topLeft = Offset(boxLeft, boxTop),
                                    size = Size(boxSize, boxSize),
                                    style = Stroke(width = 1.8.dp.toPx())
                                )
                                drawLine(
                                    color = red,
                                    start = Offset(boxLeft + 2.dp.toPx(), boxTop + boxSize * 0.34f),
                                    end = Offset(boxLeft + boxSize - 2.dp.toPx(), boxTop + boxSize * 0.34f),
                                    strokeWidth = 1.6.dp.toPx()
                                )
                            }
                        }

                        // Center spirit-level bubble ring & pivot
                        val levelRadius = radius * 0.14f
                        drawCircle(
                            color = subtleLine,
                            radius = levelRadius,
                            center = center,
                            style = Stroke(1.dp.toPx())
                        )
                        if (hasSensor && hasSensorReading) {
                            val rawMag = hypot(tiltX.toDouble(), tiltY.toDouble()).toFloat()
                            val clampedMag = rawMag.coerceAtMost(1f)
                            val scale = if (rawMag > 1e-4f) clampedMag / rawMag else 0f
                            val bubbleOffset = Offset(
                                center.x + tiltX * scale * levelRadius * 0.78f,
                                center.y + tiltY * scale * levelRadius * 0.78f
                            )
                            drawCircle(
                                color = if (isTiltedSteeply) mutedText.copy(alpha = 0.55f) else red.copy(alpha = 0.35f),
                                radius = 4.dp.toPx(),
                                center = bubbleOffset
                            )
                        }
                        drawCircle(color = primaryLine, radius = 5.dp.toPx(), center = center)
                        drawCircle(color = red, radius = 2.5.dp.toPx(), center = center)
                    }
                }
            }

            if (!hasCoordinates) {
                AyahZenCard(
                    onClick = onOpenSettings,
                    accentBorder = true,
                    cornerRadius = 16.dp,
                    contentPadding = PaddingValues(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .defaultMinSize(minHeight = 48.dp)
                        .testTag("qibla_location_prompt_card")
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Icon(
                            imageVector = AyahZenIcons.Location,
                            contentDescription = "Set location",
                            tint = tokens.signalRed,
                            modifier = Modifier.size(20.dp)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Location required for Qibla needle",
                                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = "Tap Sync GPS above or open Location Setup to enter your city or coordinates.",
                                style = MaterialTheme.typography.bodySmall,
                                color = tokens.textMuted
                            )
                        }
                        Icon(
                            imageVector = AyahZenIcons.ChevronRight,
                            contentDescription = "Open location setup",
                            tint = tokens.textMuted,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }

            // Telemetry Grid
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                AyahZenCard(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "QIBLA BEARING",
                        style = AyahZenTypography.dotLabel,
                        color = tokens.textMuted
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = when {
                            !hasCoordinates -> "--°"
                            isAtKaaba -> "KAABA"
                            else -> "${qiblaBearing.roundToInt()}° $cardinal"
                        },
                        style = AyahZenTypography.dotDisplayMedium.copy(fontSize = 24.sp),
                        color = MaterialTheme.colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                AyahZenCard(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "TRUE HEADING",
                        style = AyahZenTypography.dotLabel,
                        color = tokens.textMuted
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = if (hasSensor && hasSensorReading) {
                            "${trueHeading.roundToInt()}° ${PrayerCalculator.getCompassCardinal(trueHeading.toDouble())}"
                        } else {
                            "--°"
                        },
                        style = AyahZenTypography.dotDisplayMedium.copy(fontSize = 24.sp),
                        color = if (isAligned) tokens.signalRed else MaterialTheme.colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                AyahZenCard(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "KAABA DISTANCE",
                        style = AyahZenTypography.dotLabel,
                        color = tokens.textMuted
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (hasCoordinates) {
                            String.format(Locale.US, "%,d KM", uiState.kaabaDistanceKm)
                        } else {
                            "-- KM"
                        },
                        style = AyahZenTypography.monoLarge.copy(fontSize = 18.sp),
                        color = MaterialTheme.colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                AyahZenCard(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "MAG DECLINATION",
                        style = AyahZenTypography.dotLabel,
                        color = tokens.textMuted
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (hasCoordinates) String.format(Locale.US, "%+.1f°", declination) else "--°",
                        style = AyahZenTypography.monoLarge.copy(fontSize = 18.sp),
                        color = MaterialTheme.colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            // Geolocation & Calibration Card
            AyahZenCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "TELEMETRY // GEOLOCATION",
                        style = AyahZenTypography.dotLabel,
                        color = tokens.textMuted,
                        modifier = Modifier.weight(1f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = gpsStatus,
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.signalRed,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = if (hasCoordinates) {
                        val altSuffix = if (altitudeMeters > 1.0) " • ${altitudeMeters.roundToInt()}m" else ""
                        "${uiState.settings.location} (${String.format(Locale.US, "%.4f", uiState.settings.latitude)}°, ${String.format(Locale.US, "%.4f", uiState.settings.longitude)}°)$altSuffix"
                    } else {
                        "Location not set • Tap Sync GPS or Location Setup"
                    },
                    style = AyahZenTypography.monoTabular,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    AyahZenButton(
                        text = "Calibrate",
                        onClick = { showCalibrationDialog = true },
                        style = AyahZenButtonStyle.OUTLINED,
                        modifier = Modifier.weight(1f),
                        testTag = "qibla_calibrate_button"
                    )
                    AyahZenButton(
                        text = "Location Setup",
                        onClick = onOpenSettings,
                        style = AyahZenButtonStyle.PRIMARY,
                        leadingIcon = AyahZenIcons.Location,
                        modifier = Modifier.weight(1f),
                        testTag = "qibla_location_setup_button"
                    )
                }
            }
        }
    }

    if (showCalibrationDialog) {
        AyahZenDialog(
            title = "Compass Calibration",
            subtitle = "MAGNETOMETER ACCURACY",
            onDismissRequest = { showCalibrationDialog = false }
        ) {
            Text(
                text = "1. Hold your device flat and away from magnetic cases, laptops, speakers, or metal surfaces.",
                style = MaterialTheme.typography.bodyMedium
            )
            Text(
                text = "2. Rotate your phone in a slow figure-eight (∞) motion three times to recalibrate all three magnetometer axes.",
                style = MaterialTheme.typography.bodyMedium
            )
            Text(
                text = if (hasCoordinates) {
                    "3. True North declination (${String.format(Locale.US, "%+.1f°", declination)}) is automatically applied from your active geolocation."
                } else {
                    "3. Set your location so True North magnetic declination and your exact Qibla bearing can be calculated."
                },
                style = MaterialTheme.typography.bodyMedium,
                color = tokens.textMuted
            )
        }
    }
}

@Suppress("DEPRECATION")
private fun resolveDisplay(context: Context): Display? {
    var current: Context? = context
    while (current is ContextWrapper) {
        val activity = current as? Activity
        if (activity != null) {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                runCatching { activity.display }.getOrNull()
            } else {
                activity.windowManager?.defaultDisplay
            }
        }
        current = current.baseContext
    }
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        runCatching { context.display }.getOrNull()
    } else {
        (context.getSystemService(Context.WINDOW_SERVICE) as? WindowManager)?.defaultDisplay
    }
}

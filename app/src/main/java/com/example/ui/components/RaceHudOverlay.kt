package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.engine.GameEngine
import com.example.engine.TrackGeometry
import com.example.model.ControlButtonId
import com.example.model.HudSettings
import com.example.model.ItemType
import com.example.model.PlayerInputState
import com.example.model.ProjectedTarget
import com.example.model.RaceFinishData
import com.example.model.RaceHudSnapshot
import com.example.ui.theme.Exo2Family
import com.example.ui.theme.InterFamily
import com.example.ui.theme.NeonAmber
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonCyanMuted
import com.example.ui.theme.NeonCyanSoft
import com.example.ui.theme.NeonLime
import com.example.ui.theme.NeonMagenta
import com.example.ui.theme.NeonRed
import com.example.ui.theme.NeonText
import com.example.ui.theme.PanelDark
import java.util.Calendar
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.math.sin

@Composable
fun RaceHudOverlay(
    engine: GameEngine,
    snapshot: RaceHudSnapshot,
    settings: HudSettings,
    editingLayout: Boolean,
    backConfirmAsked: Boolean,
    onInputUpdate: ((PlayerInputState) -> PlayerInputState) -> Unit,
    onSlotTap: (ItemType) -> Unit,
    onToggleView: () -> Unit,
    onToggleRear: (Boolean) -> Unit,
    onScaleSpeedo: (Int) -> Unit,
    onToggleMute: () -> Unit,
    onToggleInfo: () -> Unit,
    onToggleJoystick: () -> Unit,
    onToggleEdit: () -> Unit,
    onBackClick: () -> Unit,
    onToggleMapMode: () -> Unit,
    onToggleTopDownMap: () -> Unit,
    onSettingsUpdate: (HudSettings) -> Unit,
    onResetSettings: () -> Unit,
    onRestart: () -> Unit,
    onExitRace: () -> Unit,
    isOnline: Boolean,
    modifier: Modifier = Modifier
) {
    BoxWithConstraints(
        modifier = modifier
            .fillMaxSize()
            .safeDrawingPadding()
    ) {
        val density = LocalDensity.current
        val wPx = with(density) { maxWidth.toPx() }
        val hPx = with(density) { maxHeight.toPx() }
        val isPortrait = maxHeight > maxWidth

        // Hurt red radial vignette
        if (snapshot.hurtAlpha > 0.01f) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                drawRect(
                    brush = Brush.radialGradient(
                        colors = listOf(Color.Transparent, Color(0xFFFF143C).copy(alpha = snapshot.hurtAlpha)),
                        center = Offset(size.width * 0.5f, size.height * 0.5f),
                        radius = hypot(size.width, size.height) * 0.55f
                    )
                )
            }
        }

        // Lock-On Reticle + target brackets + dossier panel
        if (!snapshot.rearView && !editingLayout) {
            val viewTune = if (snapshot.cameraView.isThirdPerson) settings.view3 else settings.view1
            val reticleHueColor = Color.hsl(settings.reticleHue.coerceIn(0f, 359f), 1f, 0.65f)
            val reticleColor = if (snapshot.lockState == "lock") Color(0xFFFF2233) else reticleHueColor
            val rx = wPx * (0.5f + viewTune.reticleOffsetX / 100f)
            val ry = hPx * (viewTune.reticleOffsetYPct / 100f)
            val rad = 34f * (viewTune.reticleSizePct / 100f) * density.density * 0.8f

            Box(modifier = Modifier.fillMaxSize()) {
                ReticlePreviewCanvas(
                    color = reticleColor,
                    radiusPx = rad,
                    alpha = if (snapshot.lockState == "lock") 0.55f else 0.72f,
                    modifier = Modifier
                        .size(160.dp)
                        .offset {
                            IntOffset(
                                (rx - with(density) { 80.dp.toPx() }).roundToInt(),
                                (ry - with(density) { 80.dp.toPx() }).roundToInt()
                            )
                        }
                )
                snapshot.lockedTarget?.let { target ->
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val s = target.screenHeight * 0.5f
                        for (sx in floatArrayOf(-1f, 1f)) {
                            for (sy in floatArrayOf(-1f, 1f)) {
                                val bx = target.screenX + sx * s
                                val by = target.screenY + sy * s
                                drawLine(reticleColor, Offset(bx, by - sy * 14f), Offset(bx, by), strokeWidth = 3f)
                                drawLine(reticleColor, Offset(bx - sx * 14f, by), Offset(bx, by), strokeWidth = 3f)
                            }
                        }
                    }
                    if (settings.showTargetInfo) {
                        TargetDossierCard(
                            target = target,
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .padding(start = 10.dp, top = 76.dp)
                        )
                    }
                }
            }
        }

        // Rear view riders text list
        if (snapshot.rearView) {
            Column(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 64.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    "ПОГЛЯД НАЗАД",
                    color = NeonLime,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    style = TextStyle(shadow = Shadow(Color.Black, blurRadius = 6f))
                )
                if (snapshot.rearRiders.isEmpty()) {
                    Text("позаду нікого", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                } else {
                    snapshot.rearRiders.forEach { (name, dist) ->
                        Text(
                            "$name — позаду $dist м",
                            color = Color.White,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold,
                            style = TextStyle(shadow = Shadow(Color.Black, blurRadius = 6f))
                        )
                    }
                }
            }
        }

        // Center battle/pickup toast message
        if (snapshot.messageAlpha > 0.01f && snapshot.message.isNotEmpty()) {
            Box(
                modifier = Modifier
                    .align(Alignment.Center)
                    .offset(y = (-64).dp)
                    .alpha(snapshot.messageAlpha)
                    .background(Color(0xBB06021A), RoundedCornerShape(10.dp))
                    .border(1.dp, NeonCyan.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 6.dp)
            ) {
                Text(
                    text = snapshot.message,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    textAlign = TextAlign.Center
                )
            }
        }

        // Holographic Speedometer Panel (hidden during initial start countdown)
        if (!snapshot.gateClosed || editingLayout) {
            val scaleSteps = if (snapshot.cameraView.isThirdPerson) settings.speedoScaleTp else settings.speedoScaleFp
            val baseW = if (isPortrait) maxWidth * 0.78f else maxHeight * 0.56f
            val factor = 0.65f + scaleSteps * 0.16f
            HoloSpeedometerPanel(
                engine = engine,
                snapshot = snapshot,
                modifier = Modifier
                    .align(if (snapshot.cameraView.isThirdPerson) Alignment.TopCenter else Alignment.BottomCenter)
                    .padding(
                        top = if (snapshot.cameraView.isThirdPerson) 58.dp else 0.dp,
                        bottom = if (snapshot.cameraView.isThirdPerson) 0.dp else 72.dp
                    )
                    .width((baseW * factor).coerceIn(210.dp, maxWidth * 0.94f))
                    .rotate(if (!snapshot.cameraView.isThirdPerson) Math.toDegrees(snapshot.playerAngleRad.toDouble()).toFloat() else 0f),
                onToggleCenterMap = onToggleMapMode,
                onToggleTopDown = onToggleTopDownMap
            )
        }

        // Kyber Starting Lights Board
        if (!editingLayout) {
            KyberLightsBoard(
                state = snapshot.lights,
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = if (snapshot.lights.docked) 4.dp else 28.dp)
            )
        }

        // Top HUD Controls Row
        Row(
            modifier = Modifier
                .align(Alignment.TopStart)
                .padding(start = 10.dp, top = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            CyberHudIconButton(
                text = if (backConfirmAsked) "Вийти?" else "‹",
                onClick = onBackClick,
                borderColor = if (backConfirmAsked) NeonMagenta else NeonCyan,
                wide = backConfirmAsked,
                testTag = "race_back_button"
            )
            // Race Pill: Place & Lap
            Row(
                modifier = Modifier
                    .clip(CyberClipShape)
                    .background(Brush.linearGradient(listOf(Color(0xE60A1650), Color(0xE62A0A50))))
                    .border(1.5.dp, NeonCyan, CyberClipShape)
                    .padding(horizontal = 14.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("МІСЦЕ", color = NeonCyanMuted, fontSize = 9.sp, letterSpacing = 1.5.sp, fontWeight = FontWeight.Bold)
                    Text("${snapshot.place}/${snapshot.totalRacers}", color = NeonLime, fontFamily = Exo2Family, fontStyle = FontStyle.Italic, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("КОЛО", color = NeonCyanMuted, fontSize = 9.sp, letterSpacing = 1.5.sp, fontWeight = FontWeight.Bold)
                    Text("${snapshot.lap}/${snapshot.totalLaps}", color = NeonLime, fontFamily = Exo2Family, fontStyle = FontStyle.Italic, fontSize = 16.sp, fontWeight = FontWeight.ExtraBold)
                }
            }
        }

        // Right HUD Stack (Sound, Gear, Info, Joy Toggle)
        Column(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(end = 10.dp, top = 8.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
            horizontalAlignment = Alignment.End
        ) {
            CyberHudIconButton(
                text = if (settings.soundMuted) "🔇" else "🔊",
                onClick = onToggleMute,
                borderColor = if (settings.soundMuted) NeonMagenta else NeonCyan,
                testTag = "race_sound_button"
            )
            CyberHudIconButton(
                text = "⚙",
                onClick = onToggleEdit,
                borderColor = if (editingLayout) NeonMagenta else NeonCyan,
                testTag = "race_settings_button"
            )
            CyberHudIconButton(
                text = "ⓘ",
                onClick = onToggleInfo,
                alpha = if (settings.showTargetInfo) 1f else 0.4f,
                testTag = "race_info_button"
            )
            CyberHudIconButton(
                text = "🕹",
                onClick = onToggleJoystick,
                borderColor = if (settings.useJoystick) NeonLime else NeonCyan,
                testTag = "race_joystick_toggle"
            )
        }

        // Ping readout at bottom center
        snapshot.pingMs?.let { ping ->
            Text(
                text = "пінг $ping мс",
                color = NeonCyanMuted,
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 2.dp)
            )
        }

        // Touch Controls Layer (Steering / Joystick, Pedals, Weapons, Slots, View, Rear, Speedo Zoom)
        RaceTouchControlsLayer(
            settings = settings,
            snapshot = snapshot,
            onInputUpdate = onInputUpdate,
            onSlotTap = onSlotTap,
            onToggleView = onToggleView,
            onToggleRear = onToggleRear,
            onScaleSpeedo = onScaleSpeedo,
            editingLayout = editingLayout
        )

        // In-game Layout & Settings Editor Overlay
        if (editingLayout) {
            InGameEditorPanel(
                settings = settings,
                isThirdPerson = snapshot.cameraView.isThirdPerson,
                onUpdate = onSettingsUpdate,
                onScaleSpeedo = onScaleSpeedo,
                onToggleView = onToggleView,
                onReset = onResetSettings,
                onDone = onToggleEdit,
                modifier = Modifier.align(Alignment.Center)
            )
        }

        // Finish Overlay
        snapshot.finishData?.let { fd ->
            RaceFinishOverlay(
                data = fd,
                isOnline = isOnline,
                onRestart = onRestart,
                onExit = onExitRace
            )
        }
    }
}

@Composable
private fun TargetDossierCard(target: ProjectedTarget, modifier: Modifier = Modifier) {
    val batColor = when {
        target.battery > 50 -> Color(0xFF4DFFB0)
        target.battery > 20 -> Color(0xFFFFD23C)
        else -> Color(0xFFFF3B4A)
    }
    Column(
        modifier = modifier
            .width(190.dp)
            .background(Color(0x5528A0FF), RoundedCornerShape(14.dp))
            .border(1.5.dp, Color(0xFF4DF0FF), RoundedCornerShape(14.dp))
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Image(
                painter = painterResource(id = R.drawable.ic_holo_avatar),
                contentDescription = "Target hologram",
                modifier = Modifier
                    .size(44.dp)
                    .border(1.dp, NeonCyan, RoundedCornerShape(8.dp))
                    .padding(2.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(target.name, color = NeonText, fontSize = 13.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                Text("${target.distanceM} м · ${target.battery}%", color = batColor, fontSize = 14.sp, fontWeight = FontWeight.ExtraBold)
                // Battery segmented bar
                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                    repeat(8) { i ->
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(6.dp)
                                .background(
                                    if (i < ceil(target.battery / 12.5).toInt()) batColor else Color.White.copy(alpha = 0.16f),
                                    RoundedCornerShape(2.dp)
                                )
                        )
                    }
                }
            }
        }
        if (target.items.isNotEmpty()) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                target.items.take(3).forEach { it ->
                    val left = (35f - it.ageSec).coerceAtLeast(0f).toInt()
                    val res = itemDrawable(it.type)
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Image(painterResource(res), contentDescription = it.type.displayName, modifier = Modifier.size(24.dp))
                        Text("${left}с", color = if (left > 10) NeonCyanSoft else NeonAmber, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun HoloSpeedometerPanel(
    engine: GameEngine,
    snapshot: RaceHudSnapshot,
    modifier: Modifier = Modifier,
    onToggleCenterMap: () -> Unit,
    onToggleTopDown: () -> Unit
) {
    val cal = remember(snapshot.raceTimeSec.toInt()) { Calendar.getInstance() }
    val clockStr = remember(cal.get(Calendar.MINUTE)) {
        "%d:%02d".format(cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE))
    }
    Box(
        modifier = modifier
            .pointerInput(Unit) {
                detectTapGestures { offset ->
                    val fx = offset.x / size.width
                    val fy = offset.y / size.height
                    if (fy in 0.5f..0.95f && (fx in 0.36f..0.45f || fx in 0.55f..0.63f)) {
                        onToggleCenterMap()
                    } else if (fx > 0.58f && fy < 0.72f) {
                        onToggleTopDown()
                    } else if (snapshot.centerMapMode && fx in 0.43f..0.57f) {
                        onToggleTopDown()
                    }
                }
            }
    ) {
        Image(
            painter = painterResource(id = R.drawable.img_panel),
            contentDescription = "Speedometer panel",
            contentScale = ContentScale.FillWidth,
            modifier = Modifier.fillMaxWidth()
        )
        Canvas(
            modifier = Modifier.matchParentSize()
        ) {
            val sx = size.width / 1760f
            val sy = size.height / 880f
            val cx = 437f * sx
            val cy = 489f * sy
            val r = 184f * sx

            // Speed gauge arc (0..370 km/h)
            val sweepMax = 282f
            val speedRatio = (snapshot.speedKmh / 370f).coerceIn(0f, 1f)
            drawArc(
                color = Color(0xFF041535),
                startAngle = 90f,
                sweepAngle = sweepMax,
                useCenter = false,
                topLeft = Offset(cx - r, cy - r),
                size = Size(r * 2f, r * 2f),
                style = Stroke(width = 30f * sx)
            )
            drawArc(
                color = if (snapshot.nitroActive) Color(0xFFC8F6FF) else Color(0xFF19D8FF),
                startAngle = 90f,
                sweepAngle = sweepMax * speedRatio,
                useCenter = false,
                topLeft = Offset(cx - r, cy - r),
                size = Size(r * 2f, r * 2f),
                style = Stroke(width = 30f * sx, cap = StrokeCap.Butt)
            )
            // Center dark circle
            drawCircle(Color(0xFF020B22), r * 0.87f, Offset(cx, cy))

            // Battery bars
            val bx = 925f * sx
            val by = 295f * sy
            for (i in 0 until 5) {
                val barCol = if (i < ceil(snapshot.battery * 5f - 0.01f).toInt()) Color(0xFF19D8FF) else Color(0xFF12305C)
                drawRect(
                    color = barCol,
                    topLeft = Offset(bx + i * 23f * sx, by),
                    size = Size(16f * sx, 38f * sy)
                )
            }

            // Minimap inside right panel slot
            val mx = 1135f * sx
            val my = 415f * sy
            val mw = 460f * sx
            val mh = 215f * sy
            drawRect(Color(0xEE04163A), Offset(mx, my), Size(mw, mh))
            val trk = engine.track
            if (snapshot.topDownMap) {
                val k = minOf(mw / trk.spanW, mh / trk.spanH) * 0.88f
                val mcx = mx + mw * 0.5f
                val mcy = my + mh * 0.5f
                val path = Path()
                for (i in 0 until TrackGeometry.N step 20) {
                    val px = mcx + (trk.px[i] - trk.centerX) * k
                    val py = mcy + (trk.pz[i] - trk.centerZ) * k
                    if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
                }
                path.close()
                drawPath(path, Color(0xFF35D0FF), style = Stroke(width = 3f))
                engine.bots.forEach { b ->
                    val px = mcx + (b.x - trk.centerX) * k
                    val py = mcy + (b.z - trk.centerZ) * k
                    drawCircle(if (b.battery > 0f) Color(0xFFFF1744) else Color.Gray, 5f, Offset(px, py))
                }
                val qx = mcx + (engine.playerX - trk.centerX) * k
                val qy = mcy + (engine.playerZ - trk.centerZ) * k
                drawCircle(NeonLime, 6f, Offset(qx, qy))
            } else {
                // Perspective forward road ribbon
                val fx = -sin(engine.playerHeading)
                val fz = -cos(engine.playerHeading)
                val rvx = cos(engine.playerHeading)
                val rvz = -sin(engine.playerHeading)
                val mcx = mx + mw * 0.5f
                val hz = my + mh * 0.1f
                val K = 150f
                val path = Path()
                var started = false
                for (step in -4..140 step 4) {
                    val idx = ((engine.playerTrackIdx + step) % TrackGeometry.N + TrackGeometry.N) % TrackGeometry.N
                    val dx = trk.px[idx] - engine.playerX
                    val dz = trk.pz[idx] - engine.playerZ
                    val fwd = dx * fx + dz * fz
                    if (fwd < -15f || fwd > 900f) { started = false; continue }
                    val q = K / (fwd + K)
                    val sxp = mcx + (dx * rvx + dz * rvz) * q * sx * 1.9f
                    val syp = hz + mh * 0.85f * q
                    if (!started) { path.moveTo(sxp, syp); started = true } else path.lineTo(sxp, syp)
                }
                drawPath(path, Color(0xFF35D0FF), style = Stroke(width = 6f * sx))
                drawCircle(NeonLime, 6f * sx.coerceAtLeast(3f), Offset(mcx, my + mh * 0.84f))
            }
        }

        // Crisp Compose overlay text over gauge slots
        Row(
            modifier = Modifier
                .matchParentSize()
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(
                modifier = Modifier
                    .weight(0.45f)
                    .padding(top = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = "${snapshot.speedKmh.roundToInt()}",
                    fontFamily = Exo2Family,
                    fontStyle = FontStyle.Italic,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 26.sp,
                    color = Color.White
                )
                Text("km/h", color = Color(0xFF35D8FF), fontSize = 9.sp, fontWeight = FontWeight.Bold)
            }
            Column(
                modifier = Modifier.weight(0.32f),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                Text(
                    text = "${ceil(snapshot.battery * 100f).toInt()}%",
                    color = Color.White,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = when {
                        snapshot.battery <= 0f -> "СІЛА"
                        snapshot.nitroActive -> "NITRO"
                        else -> "COMFORT"
                    },
                    color = if (snapshot.nitroActive) NeonCyanSoft else Color.White,
                    fontSize = 8.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(clockStr, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                Text("ЗБИТО: ${snapshot.kills}", color = NeonLime, fontSize = 9.sp, fontWeight = FontWeight.Bold)
            }
            Column(
                modifier = Modifier.weight(0.33f),
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                val turnStr = when (snapshot.nextTurnDir) {
                    -1 -> "↰ ${snapshot.nextTurnMeters}м"
                    1 -> "↱ ${snapshot.nextTurnMeters}м"
                    else -> "↑ прямо"
                }
                Text(turnStr, color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Spacer(modifier = Modifier.height(18.dp))
                Text(
                    "${"%.1f".format(snapshot.distToFinishKm)} km · ${engine.formatTime(snapshot.lapTimeSec)}",
                    color = NeonCyanSoft,
                    fontSize = 8.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}

@Composable
private fun RaceTouchControlsLayer(
    settings: HudSettings,
    snapshot: RaceHudSnapshot,
    onInputUpdate: ((PlayerInputState) -> PlayerInputState) -> Unit,
    onSlotTap: (ItemType) -> Unit,
    onToggleView: () -> Unit,
    onToggleRear: (Boolean) -> Unit,
    onScaleSpeedo: (Int) -> Unit,
    editingLayout: Boolean
) {
    Box(modifier = Modifier.fillMaxSize()) {
        // LEFT STEERING: Arrows OR Virtual Joystick
        if (settings.useJoystick) {
            VirtualJoystickControl(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 18.dp, bottom = 18.dp),
                onMove = { jx, jy ->
                    onInputUpdate { it.copy(joyX = jx, joyY = jy) }
                }
            )
        } else {
            Row(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 14.dp, bottom = 18.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                SpriteHoldButton(
                    resId = R.drawable.btn_left,
                    contentDesc = "Steer left",
                    sizeDp = 76.dp,
                    testTag = "btn_left",
                    onPressedChange = { down -> onInputUpdate { it.copy(left = down) } }
                )
                SpriteHoldButton(
                    resId = R.drawable.btn_right,
                    contentDesc = "Steer right",
                    sizeDp = 76.dp,
                    testTag = "btn_right",
                    onPressedChange = { down -> onInputUpdate { it.copy(right = down) } }
                )
            }
        }

        // Camera View, Rear View, and Speedo Scale controls on lower-left column
        Row(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(start = 14.dp, bottom = if (settings.useJoystick) 156.dp else 104.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            CyberHudIconButton(text = if (snapshot.cameraView.isThirdPerson) "ВИД 3" else "ВИД 1", wide = true, onClick = onToggleView, testTag = "btn_view")
            Box(
                modifier = Modifier
                    .height(48.dp)
                    .widthIn(min = 66.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color(0xBB0A0530))
                    .border(1.8.dp, if (snapshot.rearView) NeonMagenta else NeonCyan, RoundedCornerShape(12.dp))
                    .pointerInput(Unit) {
                        detectTapGestures(
                            onPress = {
                                onToggleRear(true)
                                tryAwaitRelease()
                                onToggleRear(false)
                            }
                        )
                    }
                    .padding(horizontal = 10.dp),
                contentAlignment = Alignment.Center
            ) {
                Text("ЗАД", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
            Row(
                modifier = Modifier
                    .height(48.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color(0xBB0A0530))
                    .border(1.8.dp, NeonCyan, RoundedCornerShape(12.dp)),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(width = 48.dp, height = 48.dp)
                        .clickable { onScaleSpeedo(-1) },
                    contentAlignment = Alignment.Center
                ) { Text("−", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold) }
                Box(modifier = Modifier.width(1.dp).fillMaxHeight().background(NeonCyan))
                Box(
                    modifier = Modifier
                        .size(width = 48.dp, height = 48.dp)
                        .clickable { onScaleSpeedo(1) },
                    contentAlignment = Alignment.Center
                ) { Text("+", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold) }
            }
        }

        // Bottom Center Pickup Slots (visible only when owned or during edit mode)
        val slotItems = listOf(
            ItemType.ROCKET to R.drawable.ic_item_rocket,
            ItemType.SHIELD to R.drawable.ic_item_shield,
            ItemType.OIL to R.drawable.ic_item_oil,
            ItemType.LASER to R.drawable.ic_item_laser,
            ItemType.NITRO to R.drawable.btn_nitro
        )
        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 18.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            slotItems.forEach { (item, res) ->
                val left = snapshot.inventory[item] ?: 0f
                if (editingLayout || left > 0f) {
                    val active = (item == ItemType.ROCKET && snapshot.selectedWeapon == 1) ||
                        (item == ItemType.LASER && snapshot.selectedWeapon == 4) ||
                        (item == ItemType.SHIELD && snapshot.shieldActive)
                    Box(
                        modifier = Modifier
                            .size(56.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color(0x880A0530))
                            .border(2.dp, if (active) NeonMagenta else NeonCyan.copy(alpha = 0.7f), RoundedCornerShape(12.dp))
                            .pointerInput(item) {
                                detectTapGestures(
                                    onPress = {
                                        onSlotTap(item)
                                        if (item == ItemType.ROCKET || item == ItemType.LASER) {
                                            onInputUpdate { it.copy(fire = true) }
                                            tryAwaitRelease()
                                            onInputUpdate { it.copy(fire = false) }
                                        } else if (item == ItemType.NITRO) {
                                            onInputUpdate { it.copy(nitro = true) }
                                            tryAwaitRelease()
                                            onInputUpdate { it.copy(nitro = false) }
                                        }
                                    }
                                )
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Image(painterResource(res), contentDescription = item.displayName, modifier = Modifier.size(44.dp))
                        if (left > 0f) {
                            Text(
                                text = "${ceil(left).toInt()}",
                                color = Color.White,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.ExtraBold,
                                style = TextStyle(shadow = Shadow(Color.Black, blurRadius = 6f)),
                                modifier = Modifier.align(Alignment.BottomEnd).padding(2.dp)
                            )
                        }
                    }
                }
            }
        }

        // Right Pedal Stack: Fire, Nitro, Gas, Brake
        Column(
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(end = 12.dp, bottom = 14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
            horizontalAlignment = Alignment.End
        ) {
            SpriteHoldButton(
                resId = R.drawable.btn_fire,
                contentDesc = "Fire weapon",
                sizeDp = 64.dp,
                testTag = "btn_fire",
                onPressedChange = { down -> onInputUpdate { it.copy(fire = down) } }
            )
            SpriteHoldButton(
                resId = R.drawable.btn_nitro,
                contentDesc = "Nitro boost",
                sizeDp = 60.dp,
                testTag = "btn_nitro",
                onPressedChange = { down -> onInputUpdate { it.copy(nitro = down) } }
            )
            SpriteHoldButton(
                resId = R.drawable.btn_up,
                contentDesc = "Gas throttle",
                sizeDp = 66.dp,
                testTag = "btn_gas",
                onPressedChange = { down -> onInputUpdate { it.copy(gas = down) } }
            )
            SpriteHoldButton(
                resId = R.drawable.btn_brake,
                contentDesc = "Brake",
                sizeDp = 56.dp,
                testTag = "btn_brake",
                onPressedChange = { down -> onInputUpdate { it.copy(brake = down) } }
            )
        }
    }
}

@Composable
private fun SpriteHoldButton(
    resId: Int,
    contentDesc: String,
    sizeDp: androidx.compose.ui.unit.Dp,
    testTag: String,
    onPressedChange: (Boolean) -> Unit
) {
    var pressed by remember { mutableStateOf(false) }
    Box(
        modifier = Modifier
            .testTag(testTag)
            .size(width = sizeDp * 1.25f, height = sizeDp.coerceAtLeast(48.dp))
            .alpha(if (pressed) 1f else 0.86f)
            .pointerInput(Unit) {
                awaitPointerEventScope {
                    var wasDown = false
                    while (true) {
                        val event = awaitPointerEvent(PointerEventPass.Main)
                        val down = event.changes.any { it.pressed }
                        if (down != wasDown) {
                            wasDown = down
                            pressed = down
                            onPressedChange(down)
                        }
                    }
                }
            },
        contentAlignment = Alignment.Center
    ) {
        Image(
            painter = painterResource(id = resId),
            contentDescription = contentDesc,
            contentScale = ContentScale.Fit,
            modifier = Modifier
                .fillMaxSize()
                .alpha(if (pressed) 1f else 0.9f)
        )
    }
}

@Composable
private fun VirtualJoystickControl(
    modifier: Modifier = Modifier,
    onMove: (Float, Float) -> Unit
) {
    var knobX by remember { mutableFloatStateOf(0f) }
    var knobY by remember { mutableFloatStateOf(0f) }
    val maxR = 46f

    Box(
        modifier = modifier
            .size(124.dp)
            .pointerInput(Unit) {
                detectDragGestures(
                    onDragStart = { },
                    onDragEnd = {
                        knobX = 0f; knobY = 0f
                        onMove(0f, 0f)
                    },
                    onDragCancel = {
                        knobX = 0f; knobY = 0f
                        onMove(0f, 0f)
                    },
                    onDrag = { change, dragAmount ->
                        change.consume()
                        knobX = (knobX + dragAmount.x).coerceIn(-maxR, maxR)
                        knobY = (knobY + dragAmount.y).coerceIn(-maxR, maxR)
                        onMove(knobX / maxR, -knobY / maxR)
                    }
                )
            },
        contentAlignment = Alignment.Center
    ) {
        Image(
            painter = painterResource(id = R.drawable.btn_base),
            contentDescription = "Joystick base",
            modifier = Modifier.fillMaxSize()
        )
        Image(
            painter = painterResource(id = R.drawable.btn_thumb),
            contentDescription = "Joystick thumb",
            modifier = Modifier
                .size(54.dp)
                .offset { IntOffset(knobX.roundToInt(), knobY.roundToInt()) }
        )
    }
}

@Composable
private fun InGameEditorPanel(
    settings: HudSettings,
    isThirdPerson: Boolean,
    onUpdate: (HudSettings) -> Unit,
    onScaleSpeedo: (Int) -> Unit,
    onToggleView: () -> Unit,
    onReset: () -> Unit,
    onDone: () -> Unit,
    modifier: Modifier = Modifier
) {
    var mini by remember { mutableStateOf(false) }
    val viewTune = if (isThirdPerson) settings.view3 else settings.view1
    val updateView: (com.example.model.ViewTuning) -> Unit = { vt ->
        onUpdate(if (isThirdPerson) settings.copy(view3 = vt) else settings.copy(view1 = vt))
    }

    Box(
        modifier = modifier
            .widthIn(max = 350.dp)
            .fillMaxWidth(0.92f)
            .clip(RoundedCornerShape(14.dp))
            .border(1.5.dp, NeonCyan, RoundedCornerShape(14.dp))
            .background(Color(0xEE08041E))
    ) {
        if (!mini) {
            HoneycombCanvas(
                timeSec = (System.currentTimeMillis() % 100000L) / 1000f,
                modifier = Modifier.matchParentSize()
            )
        }
        Column {
            // Draggable-style header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF0A1650))
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text("✥ Налаштування", color = NeonCyanSoft, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, modifier = Modifier.weight(1f))
                CyberHudIconButton(text = if (mini) "▢" else "▁", onClick = { mini = !mini })
                CyberHudIconButton(text = "✓", onClick = onDone, borderColor = NeonLime)
            }
            if (!mini) {
                Column(
                    modifier = Modifier
                        .height(340.dp)
                        .verticalScroll(rememberScrollState())
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        CyberButton(text = "👁 Вид", onClick = onToggleView, minWidth = 100.dp, compact = true, modifier = Modifier.weight(1f))
                        CyberHudIconButton(text = "−", onClick = { onScaleSpeedo(-1) })
                        CyberHudIconButton(text = "+", onClick = { onScaleSpeedo(1) })
                    }
                    CyberStepperRow("Приціл: розмір (%)", viewTune.reticleSizePct, 40f, 250f, 5f, { updateView(viewTune.copy(reticleSizePct = it)) })
                    CyberStepperRow("Приціл: ліво/право", viewTune.reticleOffsetX, -40f, 40f, 2f, { updateView(viewTune.copy(reticleOffsetX = it)) })
                    CyberStepperRow("Приціл: висота (%)", viewTune.reticleOffsetYPct, 15f, 80f, 2f, { updateView(viewTune.copy(reticleOffsetYPct = it)) })
                    CyberStepperRow("Колір прицілу", settings.reticleHue, 0f, 359f, 10f, { onUpdate(settings.copy(reticleHue = it)) }, isHue = true)
                    CyberStepperRow("Чутливість", settings.sensitivity, 30f, 300f, 10f, { onUpdate(settings.copy(sensitivity = it)) })
                    CyberStepperRow("Гучність (%)", settings.soundVolume.toFloat(), 0f, 100f, 5f, { onUpdate(settings.copy(soundVolume = it.roundToInt())) })
                    CyberStepperRow("Захоплення, с", settings.lockTime, 0.2f, 2f, 0.1f, { onUpdate(settings.copy(lockTime = it)) })
                    CyberStepperRow("Зрив: дальність", settings.lockBreak, 30f, 150f, 5f, { onUpdate(settings.copy(lockBreak = it)) })
                    CyberStepperRow("Зрив: ривок", settings.lockDodge, 150f, 800f, 20f, { onUpdate(settings.copy(lockDodge = it)) })
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        CyberButton(text = "Скидання", onClick = onReset, minWidth = 100.dp, compact = true, modifier = Modifier.weight(1f))
                        CyberButton(text = "Готово", onClick = onDone, minWidth = 100.dp, compact = true, modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun RaceFinishOverlay(
    data: RaceFinishData,
    isOnline: Boolean,
    onRestart: () -> Unit,
    onExit: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xD904021A)),
        contentAlignment = Alignment.Center
    ) {
        CyberPanel(modifier = Modifier.widthIn(min = 280.dp, max = 360.dp)) {
            NeonTitleText(
                text = if (data.place == 1) "🏆 ПЕРЕМОГА!" else "🏁 ФІНІШ",
                fontSizeSp = 30f
            )
            Text("Місце: ${data.place} з ${data.total}", color = NeonText, fontSize = 22.sp, fontWeight = FontWeight.Bold)
            val m = (data.timeSec / 60f).toInt()
            val s = data.timeSec - m * 60f
            Text("Кіл: ${data.laps} · час $m:${"%04.1f".format(s)}", color = NeonCyanSoft, fontSize = 16.sp)
            Text("Збито суперників: ${data.kills}", color = NeonLime, fontSize = 15.sp, fontWeight = FontWeight.Bold)
            if (!isOnline) {
                CyberButton(text = "🔁 Заново", onClick = onRestart, testTag = "finish_restart_button")
            }
            CyberButton(text = "🚪 Вийти", onClick = onExit, testTag = "finish_exit_button")
        }
    }
}

private fun itemDrawable(type: ItemType): Int = when (type) {
    ItemType.ROCKET -> R.drawable.ic_item_rocket
    ItemType.SHIELD -> R.drawable.ic_item_shield
    ItemType.OIL -> R.drawable.ic_item_oil
    ItemType.LASER -> R.drawable.ic_item_laser
    ItemType.NITRO -> R.drawable.btn_nitro
    ItemType.BATTERY -> R.drawable.ic_item_energy
}

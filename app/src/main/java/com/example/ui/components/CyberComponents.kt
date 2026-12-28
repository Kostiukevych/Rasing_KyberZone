package com.example.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.shape.GenericShape
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.model.LightsState
import com.example.ui.theme.Exo2Family
import com.example.ui.theme.InterFamily
import com.example.ui.theme.NeonAmber
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonCyanMuted
import com.example.ui.theme.NeonCyanSoft
import com.example.ui.theme.NeonGreen
import com.example.ui.theme.NeonLime
import com.example.ui.theme.NeonMagenta
import com.example.ui.theme.NeonRed
import com.example.ui.theme.NeonText
import com.example.ui.theme.NeonViolet
import com.example.ui.theme.NeonVioletSoft
import com.example.ui.theme.PanelDark
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin

val CyberClipShape = GenericShape { size, _ ->
    val cutL = 14f * (size.width / 240f).coerceIn(0.6f, 1.4f)
    val cutR = 20f * (size.width / 240f).coerceIn(0.6f, 1.4f)
    moveTo(cutL, 0f)
    lineTo(size.width, 0f)
    lineTo(size.width, size.height * 0.55f)
    lineTo(size.width - cutR, size.height)
    lineTo(0f, size.height)
    lineTo(0f, size.height * 0.45f)
    close()
}

@Composable
fun CyberButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    selected: Boolean = false,
    enabled: Boolean = true,
    minWidth: Dp = 240.dp,
    compact: Boolean = false,
    testTag: String? = null
) {
    val inf = rememberInfiniteTransition(label = "shimmer")
    val phase by inf.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(3000, easing = LinearEasing), RepeatMode.Restart),
        label = "shimmerPhase"
    )
    val borderColor = if (selected) NeonMagenta else NeonCyan
    val baseModifier = modifier
        .let { if (testTag != null) it.testTag(testTag) else it }
        .widthIn(min = minWidth)
        .heightIn(min = 48.dp)
        .alpha(if (enabled) 1f else 0.42f)
        .clip(CyberClipShape)
        .drawBehind {
            val shift = -phase * size.width * 2f
            val brush = Brush.linearGradient(
                colorStops = arrayOf(
                    0.0f to NeonCyan.copy(alpha = 0.22f),
                    0.35f to NeonViolet.copy(alpha = 0.30f),
                    0.50f to Color.White.copy(alpha = if (selected) 0.40f else 0.32f),
                    0.65f to NeonViolet.copy(alpha = 0.30f),
                    1.0f to NeonCyan.copy(alpha = 0.22f)
                ),
                start = Offset(shift, 0f),
                end = Offset(shift + size.width * 3f, 0f)
            )
            drawRect(Color(0xBB070A2A))
            drawRect(brush)
            // Clipped neon outline
            val cutL = 14f * (size.width / 240f).coerceIn(0.6f, 1.4f)
            val cutR = 20f * (size.width / 240f).coerceIn(0.6f, 1.4f)
            val p = Path().apply {
                moveTo(cutL, 0f)
                lineTo(size.width, 0f)
                lineTo(size.width, size.height * 0.55f)
                lineTo(size.width - cutR, size.height)
                lineTo(0f, size.height)
                lineTo(0f, size.height * 0.45f)
                close()
            }
            drawPath(p, color = borderColor, style = Stroke(width = if (selected) 5f else 3.5f))
        }
        .clickable(
            enabled = enabled,
            interactionSource = remember { MutableInteractionSource() },
            indication = ripple(color = borderColor),
            onClick = onClick
        )
        .padding(horizontal = if (compact) 16.dp else 26.dp, vertical = if (compact) 10.dp else 13.dp)

    Box(modifier = baseModifier, contentAlignment = Alignment.Center) {
        Text(
            text = text.uppercase(),
            style = TextStyle(
                fontFamily = InterFamily,
                fontWeight = FontWeight.Bold,
                fontSize = if (compact) 13.sp else 15.sp,
                letterSpacing = 1.6.sp,
                color = NeonText,
                shadow = Shadow(color = borderColor, blurRadius = 12f)
            ),
            textAlign = TextAlign.Center,
            maxLines = 2
        )
    }
}

@Composable
fun CyberPanel(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    Column(
        modifier = modifier
            .background(PanelDark, RoundedCornerShape(14.dp))
            .border(1.2.dp, NeonCyan.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
            .padding(14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        content()
    }
}

@Composable
fun NeonTitleText(
    text: String,
    modifier: Modifier = Modifier,
    fontSizeSp: Float = 32f,
    limeStroke: Boolean = false
) {
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        if (limeStroke) {
            Text(
                text = text,
                style = TextStyle(
                    fontFamily = Exo2Family,
                    fontWeight = FontWeight.ExtraBold,
                    fontStyle = FontStyle.Italic,
                    fontSize = fontSizeSp.sp,
                    letterSpacing = 2.sp,
                    color = NeonLime,
                    drawStyle = Stroke(width = 4.5f),
                    shadow = Shadow(color = NeonLime, blurRadius = 10f)
                ),
                textAlign = TextAlign.Center
            )
        }
        Text(
            text = text,
            style = TextStyle(
                fontFamily = Exo2Family,
                fontWeight = FontWeight.ExtraBold,
                fontStyle = FontStyle.Italic,
                fontSize = fontSizeSp.sp,
                letterSpacing = 2.sp,
                color = if (limeStroke) NeonVioletSoft else NeonText,
                shadow = Shadow(color = if (limeStroke) NeonViolet else NeonCyan, blurRadius = 24f)
            ),
            textAlign = TextAlign.Center
        )
    }
}

@Composable
fun CyberHudIconButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    borderColor: Color = NeonCyan,
    wide: Boolean = false,
    alpha: Float = 1f,
    testTag: String? = null
) {
    Box(
        modifier = modifier
            .let { if (testTag != null) it.testTag(testTag) else it }
            .height(48.dp)
            .widthIn(min = if (wide) 92.dp else 48.dp)
            .alpha(alpha)
            .clip(RoundedCornerShape(12.dp))
            .background(Color(0xBB0A0530))
            .border(1.8.dp, borderColor, RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = if (wide) 10.dp else 0.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            color = Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = if (wide) 14.sp else 20.sp
        )
    }
}

@Composable
fun HoneycombCanvas(timeSec: Float, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        var rIdx = 0
        var y = 0f
        while (y < h + 20f) {
            var px = if (rIdx % 2 == 1) 14f else 0f
            while (px < w + 20f) {
                val v = ((0.5 + 0.5 * sin(px * 0.03 + y * 0.025 - timeSec * 3.0)).pow(3.0)).toFloat()
                val hue = 190f + 90f * (0.5f + 0.5f * sin(px * 0.01f + timeSec))
                val col = Color.hsl(hue, 1f, 0.65f)
                val path = Path()
                for (i in 0 until 6) {
                    val a = i * PI.toFloat() / 3f + PI.toFloat() / 6f
                    val hx = px + 14f * cos(a)
                    val hy = y + 14f * sin(a)
                    if (i == 0) path.moveTo(hx, hy) else path.lineTo(hx, hy)
                }
                path.close()
                drawPath(path, color = col.copy(alpha = v * 0.22f))
                drawPath(path, color = col.copy(alpha = 0.12f + v * 0.55f), style = Stroke(width = 1.4f))
                px += 28f
            }
            y += 24f
            rIdx++
        }
    }
}

@Composable
fun CyberStepperRow(
    label: String,
    value: Float,
    min: Float,
    max: Float,
    step: Float,
    onChange: (Float) -> Unit,
    isHue: Boolean = false
) {
    Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(text = label, color = NeonText, fontSize = 12.sp, fontWeight = FontWeight.Medium)
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            CyberHudIconButton(text = "−", onClick = { onChange((value - step).coerceIn(min, max)) })
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(24.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(
                        if (isHue) Brush.horizontalGradient(
                            listOf(
                                Color.Red, Color.Yellow, Color.Green, Color.Cyan, Color.Blue, Color.Magenta, Color.Red
                            )
                        ) else Brush.horizontalGradient(listOf(Color(0xFF0A0530), Color(0xFF0A0530)))
                    )
                    .border(1.dp, NeonCyan.copy(alpha = 0.7f), RoundedCornerShape(10.dp)),
                contentAlignment = Alignment.Center
            ) {
                if (!isHue) {
                    val pct = ((value - min) / (max - min).coerceAtLeast(0.001f)).coerceIn(0f, 1f)
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(pct)
                            .height(24.dp)
                            .align(Alignment.CenterStart)
                            .background(Brush.horizontalGradient(listOf(NeonCyan, NeonViolet)))
                    )
                }
                Text(
                    text = if (step < 1f) "%.1f".format(value) else value.roundToInt().toString(),
                    color = Color.White,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    style = TextStyle(shadow = Shadow(Color.Black, blurRadius = 4f))
                )
            }
            CyberHudIconButton(text = "+", onClick = { onChange((value + step).coerceIn(min, max)) })
        }
    }
}

/**
 * Floating holographic starting lights board matching assets/js/kyber_lights.js.
 * Uses the original kyber_lights.webp image, 5 sequenced red/amber lamps, glowing green GO! row,
 * thruster jet glows, and docks smoothly at the top after GO.
 */
@Composable
fun KyberLightsBoard(
    state: LightsState,
    modifier: Modifier = Modifier
) {
    if (!state.active) return
    val inf = rememberInfiniteTransition(label = "jets")
    val jetPulse by inf.animateFloat(
        initialValue = 0f,
        targetValue = 6.283f,
        animationSpec = infiniteRepeatable(tween(900, easing = LinearEasing), RepeatMode.Restart),
        label = "jetPulse"
    )
    val bob = sin(state.elapsedSec * 1.9f) * if (state.docked) 3f else 7f
    val boardWidth = if (state.docked) 190.dp else 330.dp
    val aspect = 755f / 2083f
    val boardHeight = boardWidth * aspect

    Column(
        modifier = modifier
            .offset(y = bob.dp)
            .alpha(state.alpha.coerceIn(0f, 1f)),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Box(modifier = Modifier.width(boardWidth).height(boardHeight)) {
            Image(
                painter = painterResource(id = R.drawable.img_kyber_lights),
                contentDescription = "Starting lights",
                contentScale = ContentScale.FillBounds,
                modifier = Modifier.fillMaxSize()
            )
            // Overlay lamps & thruster jet glow
            Canvas(modifier = Modifier.fillMaxSize()) {
                val iw = 2083f
                val ih = 755f
                val sx = size.width / iw
                val sy = size.height / ih
                val lampX = floatArrayOf(636f, 839f, 1040f, 1242f, 1442f)
                val rowY = floatArrayOf(314f, 506f)
                val topColors = arrayOf(NeonRed, NeonRed, NeonRed, NeonAmber, NeonAmber)

                // Reactive thruster plumes under board
                for (jx in floatArrayOf(0.142f, 0.83f)) {
                    val cx = size.width * jx
                    val cy = size.height * 0.99f
                    val r = size.width * (0.055f + 0.012f * sin(jetPulse * 4f + jx * 10f))
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(Color(0xFF90F0FF), Color(0x8835D6FF), Color.Transparent),
                            center = Offset(cx, cy),
                            radius = r * 1.7f
                        ),
                        center = Offset(cx, cy),
                        radius = r * 1.7f,
                        blendMode = BlendMode.Plus
                    )
                }

                for (row in 0..1) {
                    for (i in 0 until 5) {
                        val cx = lampX[i] * sx
                        val cy = rowY[row] * sy
                        val on = if (row == 1) state.goShown else (!state.goShown && i < state.litCount)
                        val r = 82f * sx
                        if (!on) {
                            drawCircle(Color(0xD80A0F1F), radius = r, center = Offset(cx, cy))
                            drawCircle(Color(0x662D374B), radius = r * 0.5f, center = Offset(cx, cy))
                        } else {
                            val col = if (row == 1) NeonGreen else topColors[i]
                            drawCircle(
                                brush = Brush.radialGradient(
                                    colors = listOf(Color.White, col, col.copy(alpha = 0.45f), Color.Transparent),
                                    center = Offset(cx, cy),
                                    radius = r * 1.9f
                                ),
                                radius = r * 1.9f,
                                center = Offset(cx, cy),
                                blendMode = BlendMode.Plus
                            )
                        }
                    }
                }
            }
        }
        if (state.goShown && !state.docked) {
            Text(
                text = "GO!",
                style = TextStyle(
                    fontFamily = Exo2Family,
                    fontWeight = FontWeight.ExtraBold,
                    fontStyle = FontStyle.Italic,
                    fontSize = 42.sp,
                    color = Color(0xFFD9FFD0),
                    shadow = Shadow(color = NeonGreen, blurRadius = 26f)
                )
            )
        }
    }
}

/**
 * Animated rotating target lock reticle matching assets/js/lockon.js.
 */
@Composable
fun ReticlePreviewCanvas(
    color: Color,
    radiusPx: Float,
    alpha: Float,
    modifier: Modifier = Modifier
) {
    val inf = rememberInfiniteTransition(label = "reticleSpin")
    val t by inf.animateFloat(
        initialValue = 0f,
        targetValue = 100f,
        animationSpec = infiniteRepeatable(tween(100000, easing = LinearEasing), RepeatMode.Restart),
        label = "t"
    )
    Canvas(modifier = modifier.alpha(alpha)) {
        val cx = size.width * 0.5f
        val cy = size.height * 0.5f
        val r = radiusPx
        rotate(degrees = t * 14f, pivot = Offset(cx, cy)) {
            drawArc(color.copy(alpha = 0.28f), 0f, 75f, false, Offset(cx - r * 1.34f, cy - r * 1.34f), Size(r * 2.68f, r * 2.68f), style = Stroke(r * 0.14f))
            drawArc(color.copy(alpha = 0.28f), 100f, 95f, false, Offset(cx - r * 1.34f, cy - r * 1.34f), Size(r * 2.68f, r * 2.68f), style = Stroke(r * 0.14f))
            drawArc(color.copy(alpha = 0.28f), 220f, 100f, false, Offset(cx - r * 1.34f, cy - r * 1.34f), Size(r * 2.68f, r * 2.68f), style = Stroke(r * 0.14f))
        }
        rotate(degrees = -t * 32f, pivot = Offset(cx, cy)) {
            drawArc(color.copy(alpha = 0.8f), -145f, 125f, false, Offset(cx - r * 1.15f, cy - r * 1.15f), Size(r * 2.3f, r * 2.3f), style = Stroke(r * 0.1f, cap = StrokeCap.Round))
            drawArc(color.copy(alpha = 0.8f), 25f, 115f, false, Offset(cx - r * 1.15f, cy - r * 1.15f), Size(r * 2.3f, r * 2.3f), style = Stroke(r * 0.1f, cap = StrokeCap.Round))
        }
        rotate(degrees = t * 55f, pivot = Offset(cx, cy)) {
            drawCircle(color.copy(alpha = 0.5f), r * 0.86f, Offset(cx, cy), style = Stroke(1.2f))
        }
        // Crosshair ticks
        val l0 = r * 0.22f
        val l1 = r * 0.6f
        drawLine(color, Offset(cx - l1, cy), Offset(cx - l0, cy), 2f)
        drawLine(color, Offset(cx + l0, cy), Offset(cx + l1, cy), 2f)
        drawLine(color, Offset(cx, cy - l1), Offset(cx, cy - l0), 2f)
        drawLine(color, Offset(cx, cy + l0), Offset(cx, cy + l1), 2f)
        // Center triangle
        val tri = Path().apply {
            moveTo(cx, cy - 5f)
            lineTo(cx + 4f, cy + 4f)
            lineTo(cx - 4f, cy + 4f)
            close()
        }
        drawPath(tri, color)
    }
}

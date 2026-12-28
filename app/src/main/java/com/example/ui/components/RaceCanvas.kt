package com.example.ui.components

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import com.example.engine.CityBuilding
import com.example.engine.GameEngine
import com.example.engine.TrackGeometry
import com.example.model.BotEntity
import com.example.model.CityDensity
import com.example.model.DroneVision
import com.example.model.HeroType
import com.example.model.ItemType
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.sin

/**
 * High-FPS native 3D perspective projection Canvas renderer for Neon Race.
 * Draws the cosmic SpaceSky, cyber city skyscrapers/billboards/fountains, banked neon track,
 * checkered start gantry, glowing hex fences, oil slicks, floating holographic pickups,
 * 3D hoverbikes with thrusters & shield dome, projectiles/explosions, warp lines, and drone overlay.
 */
@Composable
fun RaceCanvas(
    engine: GameEngine,
    frameTick: Long,
    cityDensity: CityDensity,
    rearView: Boolean,
    modifier: Modifier = Modifier
) {
    val labelPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            setShadowLayer(6f, 0f, 0f, android.graphics.Color.BLACK)
        }
    }

    Canvas(modifier = modifier) {
        // Subscribe to per-frame tick without extra allocations
        val tick = frameTick
        if (tick < 0L) return@Canvas

        val w = size.width
        val h = size.height
        val cam = engine.computeCamera(rear = rearView && !engine.isDroneMode)
        val t = engine.simTime

        // 1. Space Sky & cosmic gradient
        drawSpaceSky(w, h, cam, engine, t)

        // 2. Cyber City Buildings (sorted far-to-near)
        val buildings = engine.track.buildingsFor(cityDensity)
        if (buildings.isNotEmpty()) {
            drawCityBuildings(w, h, cam, engine, buildings, t)
        }

        // 3. Banked Neon Track + Hex Fences + Start/Finish Gantry
        drawTrackAndFences(w, h, cam, engine, t)

        // 4. Oil puddles on track
        drawOilPuddles(w, h, cam, engine)

        // 5. Holographic floating pickups
        drawPickups(w, h, cam, engine, t)

        // 6. Bot hoverbikes (and remote player)
        drawBots(w, h, cam, engine, t, labelPaint)

        // 7. Player bike (in 3rd person view, not rear view, not drone)
        if (engine.cameraView.isThirdPerson && !rearView && !engine.isDroneMode) {
            drawPlayerBike(w, h, cam, engine, t)
        }

        // 8. Active projectiles (rockets, laser beams, blasts)
        drawShots(w, h, cam, engine)

        // 9. Warp speed lines & Nitro blue vignette
        if (!engine.isDroneMode) {
            drawSpeedLines(w, h, engine, t)
        } else {
            drawDroneWorldOverlay(w, h, cam, engine, t, labelPaint)
        }

        // 10. Drone vision filter tint
        if (engine.isDroneMode) {
            when (engine.droneVision) {
                DroneVision.NIGHT -> drawRect(Color(0x4400FF55), blendMode = BlendMode.Modulate)
                DroneVision.THERMAL -> drawRect(Color(0x33FF5500), blendMode = BlendMode.Plus)
                DroneVision.NORMAL -> Unit
            }
        }
    }
}

private fun DrawScope.drawSpaceSky(
    w: Float,
    h: Float,
    cam: GameEngine.CameraFrame,
    engine: GameEngine,
    t: Float
) {
    drawRect(
        brush = Brush.verticalGradient(
            colorStops = arrayOf(
                0.0f to Color(0xFF030112),
                0.42f to Color(0xFF0E0532),
                0.62f to Color(0xFF1A0845),
                1.0f to Color(0xFF050218)
            )
        )
    )
    // Glowing nebula horizon band
    val horizonY = (h * 0.5f + cam.pitch * h * 0.55f).coerceIn(h * 0.1f, h * 0.9f)
    drawRect(
        brush = Brush.verticalGradient(
            colors = listOf(Color.Transparent, Color(0x55B026FF), Color(0x4400EEFF), Color.Transparent),
            startY = horizonY - h * 0.18f,
            endY = horizonY + h * 0.18f
        ),
        topLeft = Offset(0f, horizonY - h * 0.18f),
        size = Size(w, h * 0.36f),
        blendMode = BlendMode.Plus
    )

    // Twinkling stars projected on infinite sky dome
    for (s in engine.track.stars) {
        val wx = cam.x + s.x * 900f
        val wy = cam.y + s.y * 900f
        val wz = cam.z + s.z * 900f
        val p = engine.projectWorldPoint(wx, wy, wz, cam, w, h) ?: continue
        if (p.first < -10f || p.first > w + 10f || p.second < -10f || p.second > h * 0.85f) continue
        val tw = 0.55f + 0.45f * sin(t * 2.2f + s.twinkleOffset)
        drawCircle(
            color = Color(s.colorArgb).copy(alpha = tw),
            radius = s.size,
            center = Offset(p.first, p.second)
        )
    }

    // Cosmic ring planet on horizon
    val planetPos = engine.projectWorldPoint(cam.x - 320f, cam.y + 190f, cam.z - 800f, cam, w, h)
    if (planetPos != null) {
        val pr = (h * 0.085f)
        val cx = planetPos.first
        val cy = planetPos.second
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color(0xFF9DF6FF), Color(0xFF4B1CA8), Color(0xFF0A032A)),
                center = Offset(cx - pr * 0.25f, cy - pr * 0.25f),
                radius = pr * 1.3f
            ),
            radius = pr,
            center = Offset(cx, cy),
            alpha = 0.72f
        )
        drawOval(
            color = Color(0xAA00EEFF),
            topLeft = Offset(cx - pr * 1.7f, cy - pr * 0.28f),
            size = Size(pr * 3.4f, pr * 0.56f),
            style = Stroke(width = 3.5f)
        )
    }
}

private fun DrawScope.drawCityBuildings(
    w: Float,
    h: Float,
    cam: GameEngine.CameraFrame,
    engine: GameEngine,
    buildings: List<CityBuilding>,
    t: Float
) {
    val palette = arrayOf(
        Color(0xFF00EEFF),
        Color(0xFFB026FF),
        Color(0xFFFF44DD),
        Color(0xFF3388FF)
    )
    // Filter within view range & draw simple 3D neon monoliths
    for (b in buildings) {
        val dx = b.x - cam.x
        val dz = b.z - cam.z
        val dist2 = dx * dx + dz * dz
        if (dist2 > 1400f * 1400f || dist2 < 45f * 45f) continue
        val pBase = engine.projectWorldPoint(b.x, 0f, b.z, cam, w, h) ?: continue
        val pTop = engine.projectWorldPoint(b.x, b.height, b.z, cam, w, h) ?: continue
        val dist = pBase.third
        val fog = (1f - dist / 1400f).coerceIn(0.12f, 1f)
        val halfScreenW = (b.width * 0.5f * (h * 0.55f) / dist).coerceIn(3f, w * 0.22f)
        val topY = pTop.second
        val botY = pBase.second
        if (pBase.first + halfScreenW < -40f || pBase.first - halfScreenW > w + 40f) continue
        val neon = palette[b.colorIndex % palette.size].copy(alpha = fog * 0.78f)
        val bodyCol = Color(0xFF0B0E2C).copy(alpha = fog * 0.92f)

        if (b.isFountain) {
            val hNow = (botY - topY).coerceAtLeast(8f)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xAA4DF0FF), Color(0x44B026FF), Color.Transparent),
                    center = Offset(pBase.first, botY - hNow * 0.45f),
                    radius = halfScreenW * 1.4f
                ),
                center = Offset(pBase.first, botY - hNow * 0.45f),
                radius = halfScreenW * 1.4f,
                blendMode = BlendMode.Plus
            )
            // Vertical holo beam
            drawLine(
                color = Color(0xFF7FF6FF).copy(alpha = fog * (0.5f + 0.3f * sin(t * 4f + b.x))),
                start = Offset(pBase.first, botY),
                end = Offset(pBase.first, topY),
                strokeWidth = (halfScreenW * 0.3f).coerceAtLeast(2f)
            )
        } else {
            val rectH = (botY - topY).coerceAtLeast(4f)
            drawRect(
                color = bodyCol,
                topLeft = Offset(pBase.first - halfScreenW, topY),
                size = Size(halfScreenW * 2f, rectH)
            )
            // Glowing neon trim border
            drawRect(
                color = neon,
                topLeft = Offset(pBase.first - halfScreenW, topY),
                size = Size(halfScreenW * 2f, rectH),
                style = Stroke(width = if (b.isBillboard) 3f else 1.5f)
            )
            if (b.isBillboard && rectH > 14f) {
                drawRect(
                    color = neon.copy(alpha = fog * 0.32f),
                    topLeft = Offset(pBase.first - halfScreenW * 0.8f, topY + rectH * 0.1f),
                    size = Size(halfScreenW * 1.6f, rectH * 0.42f)
                )
            } else if (rectH > 22f) {
                // Lit skyscraper window stripes
                val rows = ((rectH / 16f).toInt()).coerceIn(2, 7)
                for (r in 1..rows) {
                    val wy = topY + rectH * (r.toFloat() / (rows + 1))
                    drawLine(
                        color = neon.copy(alpha = fog * 0.35f),
                        start = Offset(pBase.first - halfScreenW * 0.72f, wy),
                        end = Offset(pBase.first + halfScreenW * 0.72f, wy),
                        strokeWidth = 1.6f
                    )
                }
            }
        }
    }
}

private fun DrawScope.drawTrackAndFences(
    w: Float,
    h: Float,
    cam: GameEngine.CameraFrame,
    engine: GameEngine,
    t: Float
) {
    val trk = engine.track
    val n = TrackGeometry.N
    val baseIdx = if (engine.isDroneMode) trk.nearestIndex(cam.x, cam.z) else engine.playerTrackIdx
    val step = 3
    val aheadCount = 140 // covers ~400-500m ahead smoothly
    val behindCount = 16
    val halfW = TrackGeometry.HALF_WIDTH
    val fenceOff = TrackGeometry.FENCE_OFFSET

    // Draw far to near
    val indices = mutableListOf<Int>()
    for (k in aheadCount downTo -behindCount step step) {
        indices.add(((baseIdx + k) % n + n) % n)
    }

    val quadPath = Path()
    val fencePath = Path()
    val startIdx = trk.startIndex

    for (m in 0 until indices.size - 1) {
        val i0 = indices[m]
        val i1 = indices[m + 1]
        val fog = (1f - (m.toFloat() / indices.size) * 0f)
        val distSeg = hypot(trk.px[i1] - cam.x, trk.pz[i1] - cam.z)
        val vis = (1f - distSeg / 900f).coerceIn(0.08f, 1f)

        val l0x = trk.px[i0] + trk.nx[i0] * halfW
        val l0z = trk.pz[i0] + trk.nz[i0] * halfW
        val l0y = trk.lift[i0] - trk.bank[i0] * halfW
        val r0x = trk.px[i0] - trk.nx[i0] * halfW
        val r0z = trk.pz[i0] - trk.nz[i0] * halfW
        val r0y = trk.lift[i0] + trk.bank[i0] * halfW

        val l1x = trk.px[i1] + trk.nx[i1] * halfW
        val l1z = trk.pz[i1] + trk.nz[i1] * halfW
        val l1y = trk.lift[i1] - trk.bank[i1] * halfW
        val r1x = trk.px[i1] - trk.nx[i1] * halfW
        val r1z = trk.pz[i1] - trk.nz[i1] * halfW
        val r1y = trk.lift[i1] + trk.bank[i1] * halfW

        val pL0 = engine.projectWorldPoint(l0x, l0y, l0z, cam, w, h) ?: continue
        val pR0 = engine.projectWorldPoint(r0x, r0y, r0z, cam, w, h) ?: continue
        val pL1 = engine.projectWorldPoint(l1x, l1y, l1z, cam, w, h) ?: continue
        val pR1 = engine.projectWorldPoint(r1x, r1y, r1z, cam, w, h) ?: continue

        // Asphalt surface alternating subtly for crisp motion perception
        val stripe = (i0 / step) % 2 == 0
        val roadCol = if (stripe) Color(0xFF1F2750) else Color(0xFF283160)
        quadPath.reset()
        quadPath.moveTo(pL0.first, pL0.second)
        quadPath.lineTo(pR0.first, pR0.second)
        quadPath.lineTo(pR1.first, pR1.second)
        quadPath.lineTo(pL1.first, pL1.second)
        quadPath.close()
        drawPath(quadPath, color = roadCol.copy(alpha = 0.96f))

        // Checkered Start/Finish line near startIndex
        val distToStart = min(abs(i0 - startIdx), n - abs(i0 - startIdx))
        if (distToStart <= step) {
            val cols = 10
            for (c in 0 until cols) {
                if (c % 2 == 0) {
                    val u0 = c.toFloat() / cols
                    val u1 = (c + 1f) / cols
                    val x0l = pL0.first + (pR0.first - pL0.first) * u0
                    val y0l = pL0.second + (pR0.second - pL0.second) * u0
                    val x0r = pL0.first + (pR0.first - pL0.first) * u1
                    val y0r = pL0.second + (pR0.second - pL0.second) * u1
                    val x1r = pL1.first + (pR1.first - pL1.first) * u1
                    val y1r = pL1.second + (pR1.second - pL1.second) * u1
                    val x1l = pL1.first + (pR1.first - pL1.first) * u0
                    val y1l = pL1.second + (pR1.second - pL1.second) * u0
                    quadPath.reset()
                    quadPath.moveTo(x0l, y0l); quadPath.lineTo(x0r, y0r); quadPath.lineTo(x1r, y1r); quadPath.lineTo(x1l, y1l); quadPath.close()
                    drawPath(quadPath, color = Color.White.copy(alpha = 0.92f))
                }
            }
        }

        // Neon road edges: magenta left, cyan right (matching track.js!)
        val edgeW = (4.5f * vis).coerceAtLeast(1.4f)
        drawLine(Color(0xFFFF3DF2).copy(alpha = vis), Offset(pL0.first, pL0.second), Offset(pL1.first, pL1.second), strokeWidth = edgeW)
        drawLine(Color(0xFF35E6FF).copy(alpha = vis), Offset(pR0.first, pR0.second), Offset(pR1.first, pR1.second), strokeWidth = edgeW)

        // Lane divider lines
        if (stripe) {
            val c0x = (pL0.first + pR0.first) * 0.5f
            val c0y = (pL0.second + pR0.second) * 0.5f
            val c1x = (pL1.first + pR1.first) * 0.5f
            val c1y = (pL1.second + pR1.second) * 0.5f
            drawLine(Color(0xCCFF3DF2).copy(alpha = vis * 0.85f), Offset(c0x, c0y), Offset(c1x, c1y), strokeWidth = (2.4f * vis).coerceAtLeast(1f))

            for (f in floatArrayOf(0.25f, 0.75f)) {
                drawLine(
                    color = Color(0xAA35E6FF).copy(alpha = vis * 0.7f),
                    start = Offset(pL0.first + (pR0.first - pL0.first) * f, pL0.second + (pR0.second - pL0.second) * f),
                    end = Offset(pL1.first + (pR1.first - pL1.first) * f, pL1.second + (pR1.second - pL1.second) * f),
                    strokeWidth = (1.8f * vis).coerceAtLeast(0.8f)
                )
            }
        }

        // Translucent glowing hex-grid barrier fences on both sides
        for (sideSign in intArrayOf(-1, 1)) {
            val o = sideSign * fenceOff
            val fh = TrackGeometry.FENCE_HEIGHT * (1f + 2.2f * abs(trk.bank[i0]))
            val fx0 = trk.px[i0] + trk.nx[i0] * o
            val fz0 = trk.pz[i0] + trk.nz[i0] * o
            val fy0 = trk.lift[i0] - trk.bank[i0] * o
            val fx1 = trk.px[i1] + trk.nx[i1] * o
            val fz1 = trk.pz[i1] + trk.nz[i1] * o
            val fy1 = trk.lift[i1] - trk.bank[i1] * o
            val b0 = engine.projectWorldPoint(fx0, fy0, fz0, cam, w, h) ?: continue
            val t0 = engine.projectWorldPoint(fx0, fy0 + fh, fz0, cam, w, h) ?: continue
            val b1 = engine.projectWorldPoint(fx1, fy1, fz1, cam, w, h) ?: continue
            val t1 = engine.projectWorldPoint(fx1, fy1 + fh, fz1, cam, w, h) ?: continue

            val wave = 0.5f + 0.5f * sin(i0 * 0.04f + t * 1.4f)
            val fCol = Color(
                red = 0.1f + 0.65f * wave,
                green = 0.72f - 0.42f * wave,
                blue = 1f,
                alpha = vis * 0.28f
            )
            fencePath.reset()
            fencePath.moveTo(b0.first, b0.second)
            fencePath.lineTo(t0.first, t0.second)
            fencePath.lineTo(t1.first, t1.second)
            fencePath.lineTo(b1.first, b1.second)
            fencePath.close()
            drawPath(fencePath, color = fCol, blendMode = BlendMode.Plus)
            drawLine(
                color = fCol.copy(alpha = vis * 0.9f),
                start = Offset(t0.first, t0.second),
                end = Offset(t1.first, t1.second),
                strokeWidth = (2.6f * vis).coerceAtLeast(1f)
            )
        }

        // Start/Finish glowing cyber arch gantry
        if (distToStart <= step) {
            val archH = 14f
            val glB = engine.projectWorldPoint(l0x, l0y, l0z, cam, w, h)
            val grB = engine.projectWorldPoint(r0x, r0y, r0z, cam, w, h)
            val glT = engine.projectWorldPoint(l0x, l0y + archH, l0z, cam, w, h)
            val grT = engine.projectWorldPoint(r0x, r0y + archH, r0z, cam, w, h)
            if (glB != null && grB != null && glT != null && grT != null) {
                val gw = (10f * vis).coerceAtLeast(3f)
                drawLine(Color(0xFF00EEFF), Offset(glB.first, glB.second), Offset(glT.first, glT.second), strokeWidth = gw)
                drawLine(Color(0xFF00EEFF), Offset(grB.first, grB.second), Offset(grT.first, grT.second), strokeWidth = gw)
                drawLine(Color(0xFFFF3DF2), Offset(glT.first, glT.second), Offset(grT.first, grT.second), strokeWidth = gw * 1.4f)
            }
        }
        if (fog < 0f) break
    }
}

private fun DrawScope.drawOilPuddles(w: Float, h: Float, cam: GameEngine.CameraFrame, engine: GameEngine) {
    for (o in engine.oilPuddles) {
        val p = engine.projectWorldPoint(o.x, o.y + 0.1f, o.z, cam, w, h) ?: continue
        val r = (3.4f * h * 0.5f / p.third).coerceIn(4f, 90f)
        drawOval(
            color = Color(0xCC0A0814),
            topLeft = Offset(p.first - r, p.second - r * 0.35f),
            size = Size(r * 2f, r * 0.7f)
        )
        drawOval(
            color = Color(0x88FFBB22),
            topLeft = Offset(p.first - r * 0.85f, p.second - r * 0.25f),
            size = Size(r * 1.7f, r * 0.5f),
            style = Stroke(width = 2f)
        )
    }
}

private fun DrawScope.drawPickups(w: Float, h: Float, cam: GameEngine.CameraFrame, engine: GameEngine, t: Float) {
    for (it in engine.pickups) {
        if (it.respawnTimer > 0f) continue
        val dist = hypot(it.x - cam.x, it.z - cam.z)
        if (dist > 340f) continue
        val bob = sin(t * 3.2f + it.s) * 0.45f
        val p = engine.projectWorldPoint(it.x, it.y + 2.0f + bob, it.z, cam, w, h) ?: continue
        val sz = (2.1f * h * 0.55f / p.third).coerceIn(6f, 68f)
        val col = Color(it.type.dotColor)

        // Holographic glow aura
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(col.copy(alpha = 0.8f), col.copy(alpha = 0.25f), Color.Transparent),
                center = Offset(p.first, p.second),
                radius = sz * 1.35f
            ),
            radius = sz * 1.35f,
            center = Offset(p.first, p.second),
            blendMode = BlendMode.Plus
        )
        // Rotating diamond / holocube outline
        val rot = t * 1.8f + it.id
        val pts = Array(4) { k ->
            val a = rot + k * PI.toFloat() / 2f
            Offset(p.first + cos(a) * sz * 0.65f, p.second + sin(a) * sz * 0.65f)
        }
        val path = Path().apply {
            moveTo(pts[0].x, pts[0].y)
            lineTo(pts[1].x, pts[1].y)
            lineTo(pts[2].x, pts[2].y)
            lineTo(pts[3].x, pts[3].y)
            close()
        }
        drawPath(path, color = col.copy(alpha = 0.35f))
        drawPath(path, color = Color.White.copy(alpha = 0.9f), style = Stroke(width = (2.2f).coerceAtLeast(1f)))
    }
}

private fun DrawScope.drawBots(
    w: Float,
    h: Float,
    cam: GameEngine.CameraFrame,
    engine: GameEngine,
    t: Float,
    labelPaint: Paint
) {
    // Depth sort far-to-near
    val sorted = engine.bots.mapNotNull { b ->
        val p = engine.projectWorldPoint(b.x, b.y + 0.9f, b.z, cam, w, h) ?: return@mapNotNull null
        Pair(b, p)
    }.sortedByDescending { it.second.third }

    for ((b, p) in sorted) {
        val scale = (h * 0.62f / p.third).coerceIn(0.18f, 3.2f)
        val primary = if (b.hero == HeroType.BLUE) Color(0xFF00EEFF) else Color(0xFFB026FF)
        val dead = b.battery <= 0f
        drawHoverBikeSprite(
            cx = p.first,
            cy = p.second,
            scale = scale,
            primary = if (dead) Color(0xFF556070) else primary,
            lean = b.crashRoll + b.bankAngle * 0.4f,
            nitroActive = !dead && b.speedKmh > 250f,
            shieldActive = false,
            t = t + b.id
        )

        // Lime name tag above bot
        if (p.third < 240f && !engine.isDroneMode) {
            val tagText = if (b.battery > 0f) "${b.name} · ${hypot(b.x - engine.playerX, b.z - engine.playerZ).toInt()} м"
            else "${b.name} — розряджений"
            labelPaint.textSize = (24f * (0.65f + (scale * 0.35f).coerceAtMost(0.6f))).coerceIn(18f, 32f)
            labelPaint.color = android.graphics.Color.parseColor("#7FFF00")
            drawContext.canvas.nativeCanvas.drawText(
                tagText,
                p.first,
                p.second - 28f * scale - 10f,
                labelPaint
            )
        }
    }
}

private fun DrawScope.drawPlayerBike(
    w: Float,
    h: Float,
    cam: GameEngine.CameraFrame,
    engine: GameEngine,
    t: Float
) {
    val p = engine.projectWorldPoint(engine.playerX, engine.playerY + 0.95f, engine.playerZ, cam, w, h) ?: return
    val scale = (h * 0.7f / p.third).coerceIn(0.8f, 2.8f)
    val primary = if (engine.activeHero == HeroType.BLUE) Color(0xFF00EEFF) else Color(0xFFB026FF)
    drawHoverBikeSprite(
        cx = p.first,
        cy = p.second,
        scale = scale,
        primary = primary,
        lean = engine.playerLean * 0.65f + engine.playerCrashRoll,
        nitroActive = engine.nitroOn,
        shieldActive = engine.shieldOn,
        t = t
    )
}

private fun DrawScope.drawHoverBikeSprite(
    cx: Float,
    cy: Float,
    scale: Float,
    primary: Color,
    lean: Float,
    nitroActive: Boolean,
    shieldActive: Boolean,
    t: Float
) {
    val s = 26f * scale
    val tiltX = sin(lean) * s * 0.5f

    // Ground shadow / hover glow
    drawOval(
        brush = Brush.radialGradient(
            colors = listOf(primary.copy(alpha = 0.55f), Color.Transparent),
            center = Offset(cx, cy + s * 0.78f),
            radius = s * 1.45f
        ),
        topLeft = Offset(cx - s * 1.4f, cy + s * 0.5f),
        size = Size(s * 2.8f, s * 0.6f),
        blendMode = BlendMode.Plus
    )

    // Bike chassis silhouette
    val chassis = Path().apply {
        moveTo(cx + tiltX * 0.4f, cy - s * 0.9f) // rider helmet top
        lineTo(cx + s * 0.45f + tiltX * 0.25f, cy - s * 0.25f)
        lineTo(cx + s * 0.75f, cy + s * 0.55f)
        lineTo(cx, cy + s * 0.72f)
        lineTo(cx - s * 0.75f, cy + s * 0.55f)
        lineTo(cx - s * 0.45f + tiltX * 0.25f, cy - s * 0.25f)
        close()
    }
    drawPath(chassis, Color(0xEE10183A))
    drawPath(chassis, primary, style = Stroke(width = (2.4f * scale).coerceAtLeast(1.4f)))

    // Rear wheel neon arc
    drawOval(
        color = primary.copy(alpha = 0.85f),
        topLeft = Offset(cx - s * 0.24f, cy + s * 0.08f),
        size = Size(s * 0.48f, s * 0.62f),
        style = Stroke(width = (3.2f * scale).coerceAtLeast(1.6f))
    )

    // Rider helmet & visor glow
    drawCircle(
        color = Color(0xFF1A2248),
        radius = s * 0.28f,
        center = Offset(cx + tiltX * 0.5f, cy - s * 0.65f)
    )
    drawCircle(
        color = primary,
        radius = s * 0.28f,
        center = Offset(cx + tiltX * 0.5f, cy - s * 0.65f),
        style = Stroke(width = (2f * scale).coerceAtLeast(1.2f))
    )

    // Twin levitating hover thrusters with blue/violet plasma flames
    val flameLen = if (nitroActive) s * (0.85f + 0.2f * sin(t * 45f)) else s * (0.34f + 0.08f * sin(t * 25f))
    for (side in floatArrayOf(-1f, 1f)) {
        val px = cx + side * s * 0.78f
        val py = cy + s * 0.26f
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color.White, if (nitroActive) Color(0xFF66EEFF) else primary, Color.Transparent),
                center = Offset(px, py),
                radius = flameLen
            ),
            radius = flameLen,
            center = Offset(px, py),
            blendMode = BlendMode.Plus
        )
        drawCircle(Color(0xFF0A1438), s * 0.17f, Offset(px, py))
        drawCircle(primary, s * 0.17f, Offset(px, py), style = Stroke(width = 2f))
    }

    // Active hex energy shield dome
    if (shieldActive) {
        val sr = s * 1.6f
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(Color.Transparent, Color(0x44AA66FF), Color(0x8800EEFF)),
                center = Offset(cx, cy),
                radius = sr
            ),
            radius = sr,
            center = Offset(cx, cy),
            blendMode = BlendMode.Plus
        )
        drawCircle(Color(0xCC7FF6FF), sr, Offset(cx, cy), style = Stroke(width = 2.5f))
    }
}

private fun DrawScope.drawShots(w: Float, h: Float, cam: GameEngine.CameraFrame, engine: GameEngine) {
    for (s in engine.shots) {
        if (s.blastTimer >= 0f) {
            val bp = engine.projectWorldPoint(s.endX, s.endY, s.endZ, cam, w, h) ?: continue
            val u = (s.blastTimer / 0.35f).coerceIn(0f, 1f)
            val r = (18f + 95f * u) * (40f / bp.third.coerceAtLeast(10f)).coerceIn(0.4f, 2f)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color.White.copy(alpha = 1f - u), Color(0xFFFF8822).copy(alpha = (1f - u) * 0.8f), Color.Transparent),
                    center = Offset(bp.first, bp.second),
                    radius = r
                ),
                radius = r,
                center = Offset(bp.first, bp.second),
                blendMode = BlendMode.Plus
            )
            continue
        }
        val pStart = engine.projectWorldPoint(s.startX, s.startY, s.startZ, cam, w, h)
        val pCur = engine.projectWorldPoint(s.curX, s.curY, s.curZ, cam, w, h)
        val pEnd = engine.projectWorldPoint(s.endX, s.endY, s.endZ, cam, w, h)
        if (!s.isRocket && pStart != null && pEnd != null) {
            drawLine(Color(0x6600EEFF), Offset(pStart.first, pStart.second), Offset(pEnd.first, pEnd.second), strokeWidth = 14f, cap = StrokeCap.Round, blendMode = BlendMode.Plus)
            drawLine(Color(0xFFFFFFFF), Offset(pStart.first, pStart.second), Offset(pEnd.first, pEnd.second), strokeWidth = 4f, cap = StrokeCap.Round)
        } else if (s.isRocket && pCur != null) {
            val r = (14f * (45f / pCur.third.coerceAtLeast(10f))).coerceIn(4f, 34f)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color.White, Color(0xFF35D8FF), Color(0x55FF44CC), Color.Transparent),
                    center = Offset(pCur.first, pCur.second),
                    radius = r * 2.2f
                ),
                radius = r * 2.2f,
                center = Offset(pCur.first, pCur.second),
                blendMode = BlendMode.Plus
            )
        }
    }
}

private fun DrawScope.drawSpeedLines(w: Float, h: Float, engine: GameEngine, t: Float) {
    val sf = ((abs(engine.playerSpeedMs) / GameEngine.VN - 0.28f) / 0.72f).coerceIn(0f, 1f)
    val vg = engine.nitroVisualK
    if (sf < 0.02f && vg < 0.02f) return

    val cx = w * 0.5f
    val cy = h * 0.47f
    val rm = hypot(cx, cy)

    if (vg > 0.02f) {
        drawRect(
            brush = Brush.radialGradient(
                colors = listOf(Color.Transparent, Color(0xFF3C96FF).copy(alpha = 0.36f * vg)),
                center = Offset(cx, cy),
                radius = rm
            )
        )
    }

    for (i in 0 until 32) {
        val a = i * 2.399f
        val speedW = 0.7f + (i % 5) * 0.22f
        val u = (t * (0.9f + sf * 1.6f + vg * 1.2f) * speedW + i * 0.13f) % 1f
        val r0 = rm * (0.28f + u * 0.78f)
        val ln = rm * (0.04f + 0.18f * sf + 0.12f * vg) * u
        val al = ((0.08f + 0.45f * u) * (0.2f + 0.8f * sf + 0.3f * vg)).coerceIn(0f, 0.65f)
        val col = if (vg > 0.3f) Color(0xFFAADCFF).copy(alpha = al) else Color.White.copy(alpha = al)
        drawLine(
            color = col,
            start = Offset(cx + cos(a) * r0, cy + sin(a) * r0),
            end = Offset(cx + cos(a) * (r0 + ln), cy + sin(a) * (r0 + ln)),
            strokeWidth = 1.2f + u * 2.2f,
            cap = StrokeCap.Round
        )
    }
}

private fun DrawScope.drawDroneWorldOverlay(
    w: Float,
    h: Float,
    cam: GameEngine.CameraFrame,
    engine: GameEngine,
    t: Float,
    labelPaint: Paint
) {
    if (engine.droneHudHidden) return
    val cx = w * 0.5f
    val cy = h * 0.5f
    val u = min(w * 0.22f, h * 0.20f)
    val neon = Color(0xFF2BE8FF)

    // Vignette
    drawRect(
        brush = Brush.radialGradient(
            colors = listOf(Color.Transparent, Color(0xBB031A3C)),
            center = Offset(cx, cy),
            radius = hypot(cx, cy)
        )
    )
    // Drone scan targeting rings
    drawCircle(neon.copy(alpha = 0.28f), u * 0.82f, Offset(cx, cy), style = Stroke(u * 0.12f))
    drawCircle(neon.copy(alpha = 0.8f), u * 0.82f, Offset(cx, cy), style = Stroke(2f))
    drawCircle(neon.copy(alpha = 0.6f), u * 0.62f, Offset(cx, cy), style = Stroke(1.5f))

    // Expanding ground radar ring pulse
    if (engine.droneScanWaveR > 0f) {
        val segs = 24
        val r = engine.droneScanWaveR
        for (i in 0 until segs) {
            val a0 = i * 2f * PI.toFloat() / segs
            val a1 = (i + 1) * 2f * PI.toFloat() / segs
            val p0 = engine.projectWorldPoint(engine.droneX + cos(a0) * r, 2f, engine.droneZ + sin(a0) * r, cam, w, h)
            val p1 = engine.projectWorldPoint(engine.droneX + cos(a1) * r, 2f, engine.droneZ + sin(a1) * r, cam, w, h)
            if (p0 != null && p1 != null) {
                val al = (1f - r / engine.droneTelemetry.scanRangeM).coerceIn(0f, 1f)
                drawLine(neon.copy(alpha = al * 0.7f), Offset(p0.first, p0.second), Offset(p1.first, p1.second), strokeWidth = 3f)
            }
        }
    }

    // Target bounding boxes on bots
    if (engine.droneScanActive) {
        engine.bots.forEachIndexed { i, b ->
            val pBot = engine.projectWorldPoint(b.x, b.y, b.z, cam, w, h) ?: return@forEachIndexed
            val pTop = engine.projectWorldPoint(b.x, b.y + 2.4f, b.z, cam, w, h) ?: return@forEachIndexed
            val d = hypot(b.x - engine.droneX, b.z - engine.droneZ)
            if (d > engine.droneTelemetry.scanRangeM) return@forEachIndexed
            val isLock = engine.droneLockedBotIdx == i
            val col = if (isLock) Color(0xFFFF3D7F) else Color(0xFFFF5AD0)
            val half = ((pBot.second - pTop.second) * 0.55f).coerceIn(14f, 90f)
            drawRect(
                color = col,
                topLeft = Offset(pBot.first - half, pTop.second),
                size = Size(half * 2f, (pBot.second - pTop.second).coerceAtLeast(16f)),
                style = Stroke(width = if (isLock) 4f else 2f)
            )
            labelPaint.textSize = 24f
            labelPaint.color = if (isLock) android.graphics.Color.parseColor("#FF3D7F") else android.graphics.Color.parseColor("#8FF8FF")
            drawContext.canvas.nativeCanvas.drawText(
                "${if (isLock) "◆ " else ""}${b.name} · ${d.toInt()} м",
                pBot.first,
                pTop.second - 8f,
                labelPaint
            )
        }
    }
    if (t < -1f) return
}

package com.example.engine

import com.example.model.CityDensity
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan
import kotlin.random.Random

data class Vec3(val x: Float, val y: Float, val z: Float)

data class CityBuilding(
    val x: Float,
    val z: Float,
    val width: Float,
    val depth: Float,
    val height: Float,
    val colorIndex: Int,
    val isBillboard: Boolean = false,
    val isFountain: Boolean = false,
    val yaw: Float = 0f
)

data class StarPoint(
    val x: Float,
    val y: Float,
    val z: Float,
    val size: Float,
    val colorArgb: Int,
    val twinkleOffset: Float
)

/**
 * Exact port of game/assets/js/track.js:
 * - Closed centripetal Catmull-Rom spline with the original 18 control points
 * - Banked roadway (W=24m half-width), hex-grid fences, elevation lift
 * - Spatial hash grid lookup for fast closest-point & lateral offset queries
 * - Procedural cyber city skyline buildings, neon billboards, holographic fountains
 * - Space starfield dome
 */
class TrackGeometry {
    companion object {
        const val N = 2000 // high precision smooth loop while ultra-fast on mobile CPU
        const val HALF_WIDTH = 24f
        const val FENCE_OFFSET = 26f
        const val FENCE_HEIGHT = 1.6f
        const val BANK_MAX = 0.9f
        const val KW = 1.6f // world stretch factor from game.js

        private val RAW_POINTS = arrayOf(
            floatArrayOf(-1800f, 1100f),
            floatArrayOf(-600f, 1150f),
            floatArrayOf(900f, 1100f),
            floatArrayOf(2100f, 900f),
            floatArrayOf(2800f, 300f),
            floatArrayOf(2700f, -500f),
            floatArrayOf(1900f, -900f),
            floatArrayOf(1350f, -1450f),
            floatArrayOf(1700f, -2150f),
            floatArrayOf(1100f, -2650f),
            floatArrayOf(100f, -2500f),
            floatArrayOf(-300f, -1800f),
            floatArrayOf(-900f, -1300f),
            floatArrayOf(-1800f, -1700f),
            floatArrayOf(-2700f, -1400f),
            floatArrayOf(-3000f, -500f),
            floatArrayOf(-2950f, 250f),
            floatArrayOf(-2600f, 850f)
        )
    }

    val px = FloatArray(N)
    val pz = FloatArray(N)
    val nx = FloatArray(N) // left normal X
    val nz = FloatArray(N) // left normal Z
    val tx = FloatArray(N) // forward tangent X
    val tz = FloatArray(N) // forward tangent Z
    val heading = FloatArray(N)
    val bank = FloatArray(N)
    val lift = FloatArray(N)
    val totalLength: Float
    val ds: Float
    val startIndex: Int

    // Bounding box for top-down minimap
    val minX: Float
    val maxX: Float
    val minZ: Float
    val maxZ: Float
    val centerX: Float
    val centerZ: Float
    val spanW: Float
    val spanH: Float

    private val gridCell = 250f
    private val spatialGrid = HashMap<Long, MutableList<Int>>()

    val sparseBuildings = mutableListOf<CityBuilding>()
    val denseBuildings = mutableListOf<CityBuilding>()
    val stars = mutableListOf<StarPoint>()

    init {
        val ctrl = RAW_POINTS.map { Pair(it[0] * 0.85f, it[1] * 0.85f) }
        val denseSamples = N * 3
        val sx = FloatArray(denseSamples)
        val sz = FloatArray(denseSamples)
        val cumLen = FloatArray(denseSamples + 1)

        for (i in 0 until denseSamples) {
            val tTotal = (i.toFloat() / denseSamples) * ctrl.size
            val seg = floor(tTotal).toInt() % ctrl.size
            val u = tTotal - floor(tTotal)
            val p0 = ctrl[(seg - 1 + ctrl.size) % ctrl.size]
            val p1 = ctrl[seg]
            val p2 = ctrl[(seg + 1) % ctrl.size]
            val p3 = ctrl[(seg + 2) % ctrl.size]
            val pt = catmullRom(p0, p1, p2, p3, u)
            sx[i] = pt.first
            sz[i] = pt.second
            if (i > 0) {
                cumLen[i] = cumLen[i - 1] + hypot(sx[i] - sx[i - 1], sz[i] - sz[i - 1])
            }
        }
        totalLength = cumLen[denseSamples - 1] + hypot(sx[0] - sx[denseSamples - 1], sz[0] - sz[denseSamples - 1])
        cumLen[denseSamples] = totalLength
        ds = totalLength / N

        // Resample to N evenly spaced points
        var cursor = 0
        for (i in 0 until N) {
            val target = i * ds
            while (cursor < denseSamples - 1 && cumLen[cursor + 1] < target) cursor++
            val l0 = cumLen[cursor]
            val l1 = cumLen[cursor + 1]
            val f = if (l1 > l0) (target - l0) / (l1 - l0) else 0f
            val next = (cursor + 1) % denseSamples
            px[i] = sx[cursor] + (sx[next] - sx[cursor]) * f
            pz[i] = sz[cursor] + (sz[next] - sz[cursor]) * f
        }

        var loX = Float.MAX_VALUE
        var hiX = -Float.MAX_VALUE
        var loZ = Float.MAX_VALUE
        var hiZ = -Float.MAX_VALUE

        for (i in 0 until N) {
            val a = (i + N - 1) % N
            val b = (i + 1) % N
            val ddx = px[b] - px[a]
            val ddz = pz[b] - pz[a]
            val len = hypot(ddx, ddz).coerceAtLeast(1e-4f)
            tx[i] = ddx / len
            tz[i] = ddz / len
            nx[i] = tz[i]
            nz[i] = -tx[i]
            heading[i] = atan2(-tx[i], -tz[i])

            if (px[i] < loX) loX = px[i]
            if (px[i] > hiX) hiX = px[i]
            if (pz[i] < loZ) loZ = pz[i]
            if (pz[i] > hiZ) hiZ = pz[i]

            val key = cellKey(floor(px[i] / gridCell).toInt(), floor(pz[i] / gridCell).toInt())
            spatialGrid.getOrPut(key) { mutableListOf() }.add(i)
        }

        minX = loX; maxX = hiX; minZ = loZ; maxZ = hiZ
        centerX = (loX + hiX) * 0.5f
        centerZ = (loZ + hiZ) * 0.5f
        spanW = (hiX - loX).coerceAtLeast(1f)
        spanH = (hiZ - loZ).coerceAtLeast(1f)

        // Compute smooth banking
        var bk = FloatArray(N)
        for (i in 0 until N) {
            val d = heading[(i + 1) % N] - heading[(i + N - 1) % N]
            val w = atan2(sin(d), cos(d))
            bk[i] = (w / (2f * ds) * 900f).coerceIn(-BANK_MAX, BANK_MAX)
        }
        repeat(3) {
            val out = FloatArray(N)
            for (i in 0 until N) {
                var sum = 0f
                for (k in -12..12) sum += bk[(i + k + N) % N]
                out[i] = sum / 25f
            }
            bk = out
        }
        for (i in 0 until N) {
            bank[i] = tan(atan(bk[i]) / 3f)
            lift[i] = 1.6f + abs(bank[i]) * (HALF_WIDTH + 2f)
        }

        // Start gantry near the exact layout coord from game/index.html (-1538.49, 933.52)
        startIndex = nearestIndex(-1538.49f, 933.52f).coerceAtLeast(0)

        buildCity()
        buildStars()
    }

    private fun catmullRom(
        p0: Pair<Float, Float>,
        p1: Pair<Float, Float>,
        p2: Pair<Float, Float>,
        p3: Pair<Float, Float>,
        t: Float
    ): Pair<Float, Float> {
        val t2 = t * t
        val t3 = t2 * t
        val x = 0.5f * ((2f * p1.first) + (-p0.first + p2.first) * t +
            (2f * p0.first - 5f * p1.first + 4f * p2.first - p3.first) * t2 +
            (-p0.first + 3f * p1.first - 3f * p2.first + p3.first) * t3)
        val z = 0.5f * ((2f * p1.second) + (-p0.second + p2.second) * t +
            (2f * p0.second - 5f * p1.second + 4f * p2.second - p3.second) * t2 +
            (-p0.second + 3f * p1.second - 3f * p2.second + p3.second) * t3)
        return Pair(x, z)
    }

    private fun cellKey(cx: Int, cz: Int): Long = (cx.toLong() shl 32) xor (cz.toLong() and 0xffffffffL)

    fun nearestIndex(x: Float, z: Float): Int {
        var bestDist = Float.MAX_VALUE
        var bestIdx = 0
        val cx = floor(x / gridCell).toInt()
        val cz = floor(z / gridCell).toInt()
        for (i in -1..1) {
            for (j in -1..1) {
                val list = spatialGrid[cellKey(cx + i, cz + j)] ?: continue
                for (k in list) {
                    val dx = px[k] - x
                    val dz = pz[k] - z
                    val d2 = dx * dx + dz * dz
                    if (d2 < bestDist) {
                        bestDist = d2
                        bestIdx = k
                    }
                }
            }
        }
        if (bestDist == Float.MAX_VALUE) {
            for (k in 0 until N step 4) {
                val dx = px[k] - x
                val dz = pz[k] - z
                val d2 = dx * dx + dz * dz
                if (d2 < bestDist) {
                    bestDist = d2
                    bestIdx = k
                }
            }
        }
        return bestIdx
    }

    fun nearestDistance(x: Float, z: Float): Float {
        val i = nearestIndex(x, z)
        return hypot(px[i] - x, pz[i] - z)
    }

    fun lateral(x: Float, z: Float, idx: Int): Float = (x - px[idx]) * nx[idx] + (z - pz[idx]) * nz[idx]

    fun elevationAt(x: Float, z: Float, idx: Int): Float {
        val l = lateral(x, z, idx).coerceIn(-FENCE_OFFSET, FENCE_OFFSET)
        return lift[idx] - bank[idx] * l
    }

    fun sampleAtS(sRaw: Float, side: Float): Triple<Float, Float, Float> {
        val sMod = ((sRaw % totalLength) + totalLength) % totalLength
        val fIdx = sMod / ds
        val i0 = floor(fIdx).toInt() % N
        val i1 = (i0 + 1) % N
        val frac = fIdx - floor(fIdx)
        val cx = px[i0] + (px[i1] - px[i0]) * frac
        val cz = pz[i0] + (pz[i1] - pz[i0]) * frac
        val tnx = nx[i0] + (nx[i1] - nx[i0]) * frac
        val tnz = nz[i0] + (nz[i1] - nz[i0]) * frac
        val lft = lift[i0] + (lift[i1] - lift[i0]) * frac
        val bnk = bank[i0] + (bank[i1] - bank[i0]) * frac
        val wx = cx + tnx * side
        val wz = cz + tnz * side
        val wy = lft - bnk * side.coerceIn(-FENCE_OFFSET, FENCE_OFFSET)
        return Triple(wx, wy, wz)
    }

    fun indexAtS(sRaw: Float): Int {
        val sMod = ((sRaw % totalLength) + totalLength) % totalLength
        return (floor(sMod / ds).toInt() % N + N) % N
    }

    fun yawAtS(sRaw: Float): Float = heading[indexAtS(sRaw)]
    fun bankAngleAtS(sRaw: Float): Float = atan(bank[indexAtS(sRaw)])

    fun gapOf(a: Float, b: Float): Float {
        val raw = ((b - a) % totalLength + totalLength * 1.5f) % totalLength - totalLength * 0.5f
        return raw
    }

    fun relativeIndex(idx: Int): Int = ((idx - startIndex) % N + N) % N

    /**
     * Returns (direction: -1 left, 0 straight, +1 right; meters ahead).
     */
    fun nextTurn(ci: Int): Pair<Int, Int> {
        val maxStep = N / 3
        val step = 6
        var k = 12
        while (k < maxStep) {
            val h1 = heading[(ci + k) % N]
            val h2 = heading[(ci + k + 32) % N]
            val d = h2 - h1
            val a = atan2(sin(d), cos(d))
            if (abs(a) > 0.42f) {
                val meters = (k * ds / KW).toInt()
                return Pair(if (a > 0f) -1 else 1, meters)
            }
            k += step
        }
        return Pair(0, 0)
    }

    fun buildingsFor(density: CityDensity): List<CityBuilding> = when (density) {
        CityDensity.OFF -> emptyList()
        CityDensity.SPARSE -> sparseBuildings
        CityDensity.DENSE -> denseBuildings
    }

    private fun buildCity() {
        val rng = Random(42079)
        var counter = 0
        for (i in 0 until N step 16) {
            for (sideSign in intArrayOf(-1, 1)) {
                val dist = 85f + rng.nextFloat() * 115f
                val bx = px[i] + nx[i] * sideSign * dist
                val bz = pz[i] + nz[i] * sideSign * dist
                if (nearestDistance(bx, bz) < 58f) continue

                val isBillboard = counter % 11 == 0
                val isFountain = counter % 19 == 0
                val w = if (isBillboard) 18f else 22f + rng.nextFloat() * 28f
                val d = if (isBillboard) 4f else 22f + rng.nextFloat() * 28f
                val h = if (isFountain) 22f else if (isBillboard) 28f else 35f + rng.nextFloat().pow(1.4f) * 155f
                val b = CityBuilding(
                    x = bx,
                    z = bz,
                    width = w,
                    depth = d,
                    height = h,
                    colorIndex = rng.nextInt(4),
                    isBillboard = isBillboard,
                    isFountain = isFountain,
                    yaw = heading[i]
                )
                denseBuildings.add(b)
                if (counter % 3 == 0 || isBillboard || isFountain) {
                    sparseBuildings.add(b)
                }
                counter++
            }
        }
    }

    private fun buildStars() {
        val rng = Random(1337)
        val palette = intArrayOf(
            0xFFFFFFFF.toInt(),
            0xFF9CEFFF.toInt(),
            0xFFD9A6FF.toInt(),
            0xFF7FFF99.toInt(),
            0xFFFF9CF0.toInt()
        )
        for (i in 0 until 220) {
            val theta = rng.nextFloat() * 2f * PI.toFloat()
            val phi = (rng.nextFloat() * 0.46f + 0.03f) * PI.toFloat()
            stars.add(
                StarPoint(
                    x = cos(theta) * cos(phi),
                    y = sin(phi),
                    z = sin(theta) * cos(phi),
                    size = 1.2f + rng.nextFloat() * 2.4f,
                    colorArgb = palette[rng.nextInt(palette.size)],
                    twinkleOffset = rng.nextFloat() * 6.28f
                )
            )
        }
    }
}

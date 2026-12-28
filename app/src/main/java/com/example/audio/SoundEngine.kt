package com.example.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.random.Random

/**
 * Procedural audio synthesizer matching game.js + kyber_lights.js WebAudio sounds:
 * - Continuous hoverbike electric motor whine (scales up to 3000 Hz under nitro)
 * - Wind rush & drift tire screech noise
 * - One-shot SFX: start lights red beep, GO! chime, rocket whoosh, laser zap,
 *   explosion boom, shield block, oil skid sweep, pickup chime.
 */
class SoundEngine {
    private val sampleRate = 22050
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var synthJob: Job? = null
    private var track: AudioTrack? = null

    @Volatile var muted: Boolean = false
    @Volatile var volume: Float = 1.0f

    // Continuous engine parameters
    @Volatile var engineActive: Boolean = false
    @Volatile var speedMs: Float = 0f
    @Volatile var throttle: Float = 0f
    @Volatile var nitroOn: Boolean = false
    @Volatile var slip: Float = 0f
    @Volatile var droneMode: Boolean = false

    private data class OneShot(
        val samples: FloatArray,
        var pos: Int = 0
    )

    private val lock = Any()
    private val activeShots = mutableListOf<OneShot>()

    // Pre-computed buffers for crisp low-latency SFX
    private val redBeepBuf: FloatArray by lazy { makeLightBeep(0.22f, 740f, 0.6f) }
    private val goBeepBuf: FloatArray by lazy { makeLightBeep(1.0f, 1480f, 0.9f) }
    private val boomBuf: FloatArray by lazy { makeSweep(140f, 38f, 0.5f, 0.55f, wave = 0) }
    private val rocketBuf: FloatArray by lazy { makeNoiseSweep(0.45f, 0.35f) }
    private val laserBuf: FloatArray by lazy { makeLaserZap() }
    private val pickupBuf: FloatArray by lazy { makeBlipSeq(floatArrayOf(700f, 1050f, 1600f), 0.06f, 0.12f, 0.22f) }
    private val shieldBlockBuf: FloatArray by lazy { makeBlipSeq(floatArrayOf(1400f, 900f, 1700f), 0.05f, 0.11f, 0.20f) }
    private val shieldOnBuf: FloatArray by lazy { makeSweep(200f, 1400f, 0.45f, 0.22f, wave = 1) }
    private val oilBuf: FloatArray by lazy { makeSweep(900f, 180f, 0.65f, 0.22f, wave = 2) }
    private val nitroLockBuf: FloatArray by lazy { makeBlipSeq(floatArrayOf(150f, 125f, 100f), 0.08f, 0.06f, 0.18f) }
    private val nitroUnlockBuf: FloatArray by lazy { makeBlipSeq(floatArrayOf(880f, 1320f), 0.08f, 0.10f, 0.16f) }

    fun start() {
        if (synthJob != null) return
        val minBuf = AudioTrack.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        ).coerceAtLeast(2048)

        val audioTrack = runCatching {
            AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setBufferSizeInBytes(minBuf * 2)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build()
        }.getOrNull() ?: return

        track = audioTrack
        runCatching { audioTrack.play() }

        synthJob = scope.launch {
            val chunk = 512
            val pcm = ShortArray(chunk)
            var ph1 = 0.0
            var ph2 = 0.0
            var phSub = 0.0
            var nitroRamp = 0f
            var prevNoise = 0f
            var lpNoise = 0f
            val dt = 1f / sampleRate
            val twoPi = 2.0 * PI

            while (isActive) {
                val vol = if (muted) 0f else volume.coerceIn(0f, 1f) * 0.6f
                val active = engineActive && vol > 0.001f
                val s = if (active) speedMs.coerceIn(0f, 140f) else 0f
                val thr = if (active) throttle.coerceIn(0f, 1f) else 0f
                val nrTarget = if (active && nitroOn) 1f else 0f
                val sl = if (active) slip.coerceIn(0f, 1f) else 0f

                for (i in 0 until chunk) {
                    var out = 0f
                    if (active) {
                        nitroRamp = if (nrTarget > nitroRamp) {
                            min(1f, nitroRamp + dt / 4f)
                        } else {
                            max(0f, nitroRamp - dt / 0.7f)
                        }
                        if (droneMode) {
                            val df = 72f + thr * 55f + s * 1.1f
                            ph1 += twoPi * df / sampleRate
                            ph2 += twoPi * (df * 1.03f) / sampleRate
                            phSub += twoPi * (520f + thr * 360f) / sampleRate
                            val saw1 = (ph1 / PI % 2.0 - 1.0).toFloat()
                            val saw2 = (ph2 / PI % 2.0 - 1.0).toFloat()
                            out += (saw1 + saw2) * 0.045f + sin(phSub).toFloat() * 0.02f
                        } else {
                            val f0 = 240f + s * 9f + thr * 35f
                            val f = f0 * (3000f / f0.coerceAtLeast(100f)).toDouble().pow(nitroRamp.toDouble()).toFloat()
                            val f2 = f * (1.503f - 0.836f * nitroRamp)
                            ph1 += twoPi * f / sampleRate
                            ph2 += twoPi * f2 / sampleRate
                            phSub += twoPi * (42f + s * 2.4f) / sampleRate
                            if (ph1 > twoPi) ph1 -= twoPi
                            if (ph2 > twoPi) ph2 -= twoPi
                            if (phSub > twoPi) phSub -= twoPi

                            val motorGain = 0.04f + 0.05f * (s / 40f).coerceAtMost(1f) + 0.08f * thr
                            val saw1 = ((ph1 / PI) - 1.0).toFloat()
                            val saw2 = ((ph2 / PI) - 1.0).toFloat()
                            // soft band-limited harmonic mix
                            val whine = (saw1 * 0.35f + saw2 * 0.16f + sin(ph1).toFloat() * 0.6f)
                            out += whine * motorGain
                            out += sin(phSub).toFloat() * (0.06f + 0.08f * thr)

                            // wind & drift noise
                            val raw = Random.nextFloat() * 2f - 1f
                            lpNoise += (raw - lpNoise) * (0.08f + (s / 120f).coerceAtMost(0.25f))
                            val hp = raw - prevNoise
                            prevNoise = raw
                            val sf = (s / 97f).coerceIn(0f, 1f)
                            out += lpNoise * (0.015f + sf * sf * 0.22f + nitroRamp * 0.08f)
                            if (s > 8f && sl > 0.12f) {
                                out += hp * ((sl - 0.12f) * 0.16f).coerceAtMost(0.14f)
                            }
                        }
                    }

                    // Mix active one-shot SFX
                    if (vol > 0.001f) {
                        synchronized(lock) {
                            var idx = activeShots.size - 1
                            while (idx >= 0) {
                                val shot = activeShots[idx]
                                if (shot.pos < shot.samples.size) {
                                    out += shot.samples[shot.pos++]
                                } else {
                                    activeShots.removeAt(idx)
                                }
                                idx--
                            }
                        }
                    }

                    val clamped = (out * vol).coerceIn(-0.95f, 0.95f)
                    pcm[i] = (clamped * 32767f).toInt().toShort()
                }
                val written = runCatching { audioTrack.write(pcm, 0, chunk) }.getOrDefault(-1)
                if (written < 0) break
            }
        }
    }

    fun stop() {
        synthJob?.cancel()
        synthJob = null
        engineActive = false
        synchronized(lock) { activeShots.clear() }
        runCatching {
            track?.pause()
            track?.flush()
            track?.release()
        }
        track = null
    }

    fun playRedLight() = trigger(redBeepBuf)
    fun playGoLight() = trigger(goBeepBuf)
    fun playBoom() = trigger(boomBuf)
    fun playRocket() = trigger(rocketBuf)
    fun playLaser() = trigger(laserBuf)
    fun playPickup() = trigger(pickupBuf)
    fun playShieldBlock() = trigger(shieldBlockBuf)
    fun playShieldOn() = trigger(shieldOnBuf)
    fun playOil() = trigger(oilBuf)
    fun playNitroLock() = trigger(nitroLockBuf)
    fun playNitroUnlock() = trigger(nitroUnlockBuf)

    private fun trigger(buf: FloatArray) {
        if (muted || volume <= 0.01f) return
        synchronized(lock) {
            if (activeShots.size > 10) activeShots.removeAt(0)
            activeShots.add(OneShot(buf))
        }
    }

    private fun makeLightBeep(dur: Float, freq: Float, chirp: Float): FloatArray {
        val n = (sampleRate * (dur + 0.25f)).toInt()
        val d = FloatArray(n)
        var ph = 0.0
        var sub = 0.0
        val twoPi = 2.0 * PI
        for (i in 0 until n) {
            val t = i.toFloat() / sampleRate
            ph += twoPi * freq * (1.0 + chirp * exp(-t * 60.0)) / sampleRate
            sub += twoPi * (55.0 + 110.0 * exp(-t * 25.0)) / sampleRate
            val env = if (t < dur) min(min(t / 0.004f, 1f), (dur - t) / 0.03f) else 0f
            d[i] = env * (0.28f * sin(ph).toFloat() + 0.09f * sin(2 * ph).toFloat() + 0.05f * sin(3 * ph).toFloat()) +
                0.30f * sin(sub).toFloat() * exp(-t * 14.0).toFloat() * min(t / 0.003f, 1f)
        }
        val echo = (sampleRate * 0.11f).toInt()
        for (i in echo until n) d[i] += d[i - echo] * 0.22f
        val tail = (sampleRate * 0.02f).toInt()
        for (i in 0 until tail) d[n - 1 - i] *= i.toFloat() / tail
        return d
    }

    private fun makeSweep(f0: Float, f1: Float, dur: Float, amp: Float, wave: Int): FloatArray {
        val n = (sampleRate * dur).toInt()
        val d = FloatArray(n)
        var ph = 0.0
        for (i in 0 until n) {
            val t = i.toFloat() / sampleRate
            val u = t / dur
            val f = f0 * (f1 / f0).toDouble().pow(u.toDouble()).toFloat()
            ph += 2.0 * PI * f / sampleRate
            val env = min(t / 0.02f, 1f) * (1f - u).coerceAtLeast(0f)
            val s = when (wave) {
                1 -> (2.0 / PI * kotlin.math.asin(sin(ph))).toFloat()
                2 -> ((ph / PI % 2.0) - 1.0).toFloat()
                else -> sin(ph).toFloat()
            }
            d[i] = s * env * amp
        }
        return d
    }

    private fun makeLaserZap(): FloatArray {
        val s1 = makeSweep(180f, 3200f, 0.36f, 0.22f, 2)
        val s2 = makeSweep(90f, 2400f, 0.42f, 0.18f, 0)
        val s3 = makeSweep(60f, 35f, 0.42f, 0.38f, 0)
        val out = FloatArray(s2.size)
        for (i in out.indices) {
            out[i] = (if (i < s1.size) s1[i] else 0f) + s2[i] + s3[i]
        }
        return out
    }

    private fun makeNoiseSweep(dur: Float, amp: Float): FloatArray {
        val n = (sampleRate * dur).toInt()
        val d = FloatArray(n)
        var lp = 0f
        for (i in 0 until n) {
            val u = i.toFloat() / n
            val env = min(u / 0.08f, 1f) * (1f - u)
            val raw = Random.nextFloat() * 2f - 1f
            val alpha = 0.28f * (1f - u * 0.7f)
            lp += (raw - lp) * alpha
            d[i] = lp * env * amp
        }
        return d
    }

    private fun makeBlipSeq(freqs: FloatArray, gap: Float, dur: Float, amp: Float): FloatArray {
        val total = (sampleRate * (freqs.size * gap + dur)).toInt()
        val d = FloatArray(total)
        freqs.forEachIndexed { idx, f ->
            val start = (idx * gap * sampleRate).toInt()
            val len = (dur * sampleRate).toInt()
            var ph = 0.0
            for (i in 0 until len) {
                val p = start + i
                if (p >= total) break
                val t = i.toFloat() / len
                ph += 2.0 * PI * f / sampleRate
                val env = min(t / 0.08f, 1f) * (1f - t)
                d[p] += sin(ph).toFloat() * env * amp
            }
        }
        return d
    }
}

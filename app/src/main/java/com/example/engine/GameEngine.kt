package com.example.engine

import com.example.audio.SoundEngine
import com.example.model.ActiveShot
import com.example.model.BotEntity
import com.example.model.BotItemTimer
import com.example.model.CameraView
import com.example.model.Difficulty
import com.example.model.DroneTelemetry
import com.example.model.DroneVision
import com.example.model.HeroType
import com.example.model.HudSettings
import com.example.model.ItemType
import com.example.model.LightsState
import com.example.model.OilPuddle
import com.example.model.PlayerInputState
import com.example.model.ProjectedTarget
import com.example.model.RaceFinishData
import com.example.model.RaceHudSnapshot
import com.example.model.RemoteRaceState
import com.example.model.TrackItemPickup
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.tan
import kotlin.random.Random

/**
 * Full 60 FPS simulation engine ported directly from game/assets/js/game.js + sim.js + lockon.js.
 * Manages hoverbike physics, battery drain/recharge, nitro boost, bot AI, online opponent sync,
 * 6 holographic pickups, weapons (rocket, laser, shield, oil), auto lock-on, kyber lights,
 * and free-fly drone mode.
 */
class GameEngine(
    val track: TrackGeometry,
    private val sound: SoundEngine,
    private val onFinish: (RaceFinishData) -> Unit,
    private val onRemoteHitSent: (dmg: Int) -> Unit,
    private val onBestLapBeat: (sec: Float) -> Unit
) {
    companion object {
        const val VC = 250f / 3.6f // base max speed (m/s)
        const val VN = 350f / 3.6f // nitro max speed (m/s)
        const val GR = 9.81f
        const val GRIP = 14f
        const val LMAX = 55f * (PI.toFloat() / 180f)
        const val KW = TrackGeometry.KW
        const val ITEM_DURATION = 60f
        const val OIL_COOLDOWN = 6f
    }

    // Player physical state
    var playerX = 0f
    var playerY = 0f
    var playerZ = 0f
    var playerHeading = 0f
    var playerVx = 0f
    var playerVz = 0f
    var playerSpeedMs = 0f
    var playerSteer = 0f
    var playerLean = 0f
    var playerBankAngle = 0f
    var playerSlip = 0f
    var playerBrake = 0f
    var playerPitch = 0f
    var playerTrackIdx = 0
    var playerPrevIdx = -1
    var playerS = 0f
    var playerPrevS: Float? = null
    var playerTotalDist = 0f
    var halfLapReached = false
    var battery = 1f
    var batteryPrevIdx: Int? = null
    var charging = false
    var nitro = 1f
    var nitroOn = false
    var nitroLock = false
    var nitroPrevOn = false
    var nitroBoostFactor = 1f
    var nitroVisualK = 0f
    var lookYaw = 0f
    var lookPitch = 0f
    var lastLookTouchSec = -99f

    // Player crash on oil
    var playerCrashTime = -1f
    var playerCrashSpin = 0f
    var playerCrashRoll = 0f
    var playerCrashDir = 1f
    var playerOiledId = 0

    // Race config
    var activeHero: HeroType = HeroType.BLUE
    var otherHero: HeroType = HeroType.VIOLET
    var difficulty: Difficulty = Difficulty.MEDIUM
    var diffLevelPct: Int = 50
    var totalLaps: Int = 3
    var isOnline: Boolean = false
    var cameraView: CameraView = CameraView.THIRD_PERSON
    var isDroneMode: Boolean = false
    var isPreviewMode: Boolean = false

    // Race progression
    var simTime = 0f
    var raceTime = 0f
    var lapStartTime = -1f
    var lapsCompleted = 0
    var kills = 0
    var gateClosed = true
    var gateHoldExternal = false
    var raceFinished = false
    var finishData: RaceFinishData? = null
    var hurtTimer = 0f
    var messageText = ""
    var messageTimer = 0f
    var centerMapMode = false
    var topDownMap = false
    var bestLapSec = 0f

    // Kyber Lights state
    private var lightsRunning = false
    private var lightsElapsed = 0f
    private var lightsLit = 0
    private var lightsGoFired = false
    var lightsState = LightsState()

    // Combat & inventory
    val inventory = mutableMapOf<ItemType, Float>()
    var selectedWeapon = 0 // 0 none, 1 rocket, 4 laser
    var shieldOn = false
    private var shieldWasOn = false
    var oilCd = 0f
    private var playerFireCd = 0f
    private var playerHitCooldown = 4f
    private var oilIdSeq = 1

    val bots = mutableListOf<BotEntity>()
    val pickups = mutableListOf<TrackItemPickup>()
    val oilPuddles = mutableListOf<OilPuddle>()
    val shots = mutableListOf<ActiveShot>()

    // Lock-on state
    var lockedBotId: Int? = null
    var lockLostTimer = 0f
    var lockProgress = 0f
    var lockPanelOpen = 0f
    var projectedTargets = listOf<ProjectedTarget>()
    var lockedTarget: ProjectedTarget? = null
    var lockState = "idle"

    // Remote online opponent
    private var remoteLatest: RemoteRaceState? = null
    private var remoteHumanName: String? = null
    private var remoteHumanHero: HeroType = HeroType.VIOLET
    private var lastMineSForNet: Float? = null
    private var lastNetVs = 0f
    private var netAccum = 0f

    // Drone state
    var droneX = 0f
    var droneY = 18f
    var droneZ = 0f
    var droneHeading = 0f
    var dronePitch = -0.25f
    var droneVx = 0f
    var droneVy = 0f
    var droneVz = 0f
    var droneScanActive = true
    var droneVision = DroneVision.NORMAL
    var droneHudHidden = false
    var droneTargetCategory: String? = null
    var droneLockedBotIdx: Int? = null
    var droneScanWaveR = -1f
    var droneScanWait = 1f
    var droneToast = ""
    var droneToastTimer = 0f
    var droneTelemetry = DroneTelemetry()

    fun startRace(
        hero: HeroType,
        botsCount: Int,
        difficulty: Difficulty,
        diffLevelPct: Int,
        laps: Int,
        online: Boolean,
        remoteName: String?,
        remoteHero: HeroType?,
        bestLap: Float,
        previewOnly: Boolean = false,
        drone: Boolean = false
    ) {
        activeHero = hero
        otherHero = if (hero == HeroType.BLUE) HeroType.VIOLET else HeroType.BLUE
        this.difficulty = difficulty
        this.diffLevelPct = diffLevelPct
        totalLaps = laps.coerceIn(1, 5)
        isOnline = online
        remoteHumanName = remoteName
        remoteHumanHero = remoteHero ?: otherHero
        bestLapSec = bestLap
        isPreviewMode = previewOnly
        isDroneMode = drone
        remoteLatest = null

        resetEntities(botsCount)
        sound.engineActive = !previewOnly
        sound.droneMode = drone

        if (drone) {
            gateClosed = false
            gateHoldExternal = false
            lightsRunning = false
            lightsState = LightsState()
            droneX = playerX
            droneY = playerY + 14f
            droneZ = playerZ + 18f
            droneHeading = playerHeading
            dronePitch = -0.25f
            droneVx = 0f; droneVy = 0f; droneVz = 0f
            droneScanActive = true
            droneVision = DroneVision.NORMAL
            droneHudHidden = false
            droneTargetCategory = null
            droneLockedBotIdx = null
        } else if (previewOnly) {
            gateClosed = false
            gateHoldExternal = false
            lightsRunning = false
            lightsState = LightsState()
        } else {
            startKyberLights()
        }
    }

    fun startKyberLights() {
        lightsRunning = true
        lightsElapsed = 0f
        lightsLit = 0
        lightsGoFired = false
        gateClosed = true
        lightsState = LightsState(active = true, docked = false, litCount = 0, goShown = false, alpha = 0f, elapsedSec = 0f)
    }

    fun holdAtGateForOpponent(hold: Boolean) {
        gateHoldExternal = hold
        if (hold) {
            gateClosed = true
            showMessage("Очікуємо суперника…", 12f)
        } else {
            startKyberLights()
        }
    }

    fun applyRemoteState(state: RemoteRaceState) {
        remoteLatest = state
    }

    fun applyRemoteHit(dmg: Int) {
        if (battery <= 0f || raceFinished || isDroneMode) return
        if (shieldOn) {
            sound.playShieldBlock()
            showMessage("Щит відбив постріл", 1.6f)
            return
        }
        battery = (battery - dmg / 100f).coerceAtLeast(0f)
        sound.playBoom()
        hurtTimer = 0.6f
        showMessage(if (battery > 0f) "У тебе влучили!" else "Батарея сіла. Зупинись на 10 секунд — зарядиться", if (battery > 0f) 1.6f else 5f)
    }

    fun onRemoteLeft() {
        remoteLatest = null
        bots.firstOrNull { it.isHumanRemote }?.let {
            it.isHumanRemote = false
            showMessage("${it.name} вийшов з гонки", 3f)
        }
    }

    fun toggleCamera() {
        cameraView = if (cameraView == CameraView.FIRST_PERSON) CameraView.THIRD_PERSON else CameraView.FIRST_PERSON
        lookYaw = 0f; lookPitch = 0f
    }

    fun toggleMapMode() {
        centerMapMode = !centerMapMode
    }

    fun toggleTopDownMap() {
        topDownMap = !topDownMap
    }

    fun activateSlot(item: ItemType) {
        val left = inventory[item] ?: 0f
        if (left <= 0f) return
        when (item) {
            ItemType.ROCKET -> selectedWeapon = 1
            ItemType.LASER -> selectedWeapon = 4
            ItemType.SHIELD -> {
                if (!shieldOn) {
                    shieldOn = true
                    inventory[ItemType.SHIELD] = ITEM_DURATION
                    sound.playShieldOn()
                    showMessage("Щит активовано!", 1.5f)
                }
            }
            ItemType.OIL -> {
                if (oilCd <= 0f) {
                    spillOil()
                    oilCd = OIL_COOLDOWN
                    sound.playOil()
                    showMessage("Мастило розлито позаду!", 1.5f)
                } else {
                    showMessage("Мастило буде готове через ${kotlin.math.ceil(oilCd).toInt()} с", 1.2f)
                }
            }
            ItemType.NITRO -> {
                nitro = 1f
                nitroLock = false
            }
            ItemType.BATTERY -> {
                battery = 1f
                charging = false
            }
        }
    }

    fun addLookDelta(dx: Float, dy: Float, sensitivityPct: Float) {
        val s = sensitivityPct / 100f
        if (isDroneMode) {
            droneHeading -= dx * 0.005f * s
            dronePitch = (dronePitch - dy * 0.004f * s).coerceIn(-1.2f, 1.1f)
        } else {
            lastLookTouchSec = simTime
            lookYaw = if (cameraView.isThirdPerson) lookYaw - dx * 0.006f * s else (lookYaw - dx * 0.005f * s).coerceIn(-3.1f, 3.1f)
            lookPitch = (lookPitch - dy * 0.004f * s).coerceIn(-0.6f, 0.9f)
        }
    }

    fun resetDrone() {
        droneX = playerX
        droneY = playerY + 14f
        droneZ = playerZ + 18f
        droneHeading = playerHeading
        dronePitch = -0.25f
        droneVx = 0f; droneVy = 0f; droneVz = 0f
        droneToast = "Позицію скинуто"
        droneToastTimer = 1.6f
    }

    fun cycleDroneVision() {
        droneVision = when (droneVision) {
            DroneVision.NORMAL -> DroneVision.NIGHT
            DroneVision.NIGHT -> DroneVision.THERMAL
            DroneVision.THERMAL -> DroneVision.NORMAL
        }
        droneToast = "Зір: ${droneVision.label}"
        droneToastTimer = 1.5f
    }

    fun toggleDroneScan() {
        droneScanActive = !droneScanActive
        droneToast = if (droneScanActive) "Скан увімкнено" else "Скан вимкнено"
        droneToastTimer = 1.5f
    }

    fun selectDroneTarget(category: String?) {
        droneTargetCategory = category
        if (category == null) {
            droneLockedBotIdx = null
            droneToast = "Захват знято"
        } else if (category == "Бот" && bots.isNotEmpty()) {
            droneLockedBotIdx = ((droneLockedBotIdx ?: -1) + 1) % bots.size
            droneToast = "Ціль: Бот ${(droneLockedBotIdx ?: 0) + 1}"
        } else {
            droneLockedBotIdx = null
            droneToast = "Ціль: $category"
        }
        droneToastTimer = 1.8f
    }

    fun showMessage(text: String, duration: Float = 1.8f) {
        messageText = text
        messageTimer = duration
    }

    private fun resetEntities(botsCount: Int) {
        simTime = 0f
        raceTime = 0f
        lapStartTime = -1f
        lapsCompleted = 0
        kills = 0
        raceFinished = false
        finishData = null
        hurtTimer = 0f
        messageText = ""
        messageTimer = 0f

        val startS = track.startIndex * track.ds
        val spawn = track.sampleAtS(startS - 6f, 4f)
        playerX = spawn.first
        playerY = spawn.second
        playerZ = spawn.third
        playerHeading = track.yawAtS(startS - 6f)
        playerBankAngle = track.bankAngleAtS(startS - 6f)
        playerVx = 0f; playerVz = 0f; playerSpeedMs = 0f
        playerSteer = 0f; playerLean = 0f; playerSlip = 0f; playerBrake = 0f; playerPitch = 0f
        playerTrackIdx = track.nearestIndex(playerX, playerZ)
        playerPrevIdx = playerTrackIdx
        playerS = startS - 6f
        playerPrevS = playerS
        playerTotalDist = 0f
        halfLapReached = false
        battery = 1f; batteryPrevIdx = playerTrackIdx; charging = false
        nitro = 1f; nitroOn = false; nitroLock = false; nitroPrevOn = false; nitroBoostFactor = 1f; nitroVisualK = 0f
        lookYaw = 0f; lookPitch = 0f
        playerCrashTime = -1f; playerCrashSpin = 0f; playerCrashRoll = 0f; playerOiledId = 0

        inventory.clear()
        selectedWeapon = 0
        shieldOn = false; shieldWasOn = false
        oilCd = 0f; playerFireCd = 0f; playerHitCooldown = 4f
        lockedBotId = null; lockLostTimer = 0f; lockProgress = 0f; lockPanelOpen = 0f; lockedTarget = null

        bots.clear()
        oilPuddles.clear()
        shots.clear()
        pickups.clear()

        val hasRemote = isOnline && remoteHumanName != null
        val totalBots = (botsCount + if (hasRemote) 1 else 0).coerceIn(0, 5)
        val gridOffsets = arrayOf(
            floatArrayOf(0f, 0f),
            floatArrayOf(-5f, 9f),
            floatArrayOf(5f, 9f),
            floatArrayOf(-11f, 18f),
            floatArrayOf(0f, 18f),
            floatArrayOf(11f, 18f)
        )
        val itemsList = arrayOf(ItemType.ROCKET, ItemType.SHIELD, ItemType.OIL, ItemType.LASER)
        for (i in 0 until totalBots) {
            val isHuman = hasRemote && i == 0
            val off = gridOffsets[(i + 1).coerceAtMost(gridOffsets.lastIndex)]
            val bS = startS - off[1]
            val pos = track.sampleAtS(bS, off[0])
            val recent = if (isHuman) mutableListOf() else mutableListOf(
                BotItemTimer(itemsList[i % 4], 2f),
                BotItemTimer(itemsList[(i + 1) % 4], 9f)
            )
            bots.add(
                BotEntity(
                    id = i,
                    name = if (isHuman) (remoteHumanName ?: "Гравець") else "Bot ${if (hasRemote) i else i + 1}",
                    hero = if (isHuman) remoteHumanHero else if (i % 2 == 0) otherHero else activeHero,
                    isHumanRemote = isHuman,
                    s = bS,
                    tr = -off[1],
                    side = off[0],
                    x = pos.first,
                    y = pos.second,
                    z = pos.third,
                    yaw = track.yawAtS(bS),
                    bankAngle = track.bankAngleAtS(bS),
                    phase = Random.nextFloat() * 6.28f,
                    weaponId = if (i % 2 == 0) 1 else 4,
                    fireCd = 3f + Random.nextFloat() * 3f,
                    armDist = 500f + Random.nextFloat() * 1000f,
                    recentItems = recent
                )
            )
        }

        // Spawn holographic track pickups
        val types = ItemType.entries
        val count = (track.totalLength / 220f).toInt().coerceAtLeast(12)
        for (i in 0 until count) {
            val type = if (i < 6) types[i % types.size] else types[Random.nextInt(types.size)]
            val s = if (i < 6) startS + 60f + i * 50f else (i + Random.nextFloat() * 0.8f) * (track.totalLength / count)
            val side = if (i < 6) (Random.nextFloat() * 14f - 7f) else (Random.nextFloat() * 34f - 17f)
            val pos = track.sampleAtS(s, side)
            pickups.add(
                TrackItemPickup(
                    id = i,
                    type = type,
                    s = s,
                    side = side,
                    x = pos.first,
                    y = pos.second,
                    z = pos.third
                )
            )
        }
    }

    fun step(
        dtRaw: Float,
        input: PlayerInputState,
        settings: HudSettings,
        screenW: Float,
        screenH: Float,
        sendNetState: ((s: Float, side: Float, vs: Float, tr: Float, bat: Float, fin: Boolean) -> Unit)? = null
    ) {
        val dt = dtRaw.coerceIn(0.001f, 0.05f)
        simTime += dt
        if (hurtTimer > 0f) hurtTimer = (hurtTimer - dt).coerceAtLeast(0f)
        if (messageTimer > 0f) messageTimer = (messageTimer - dt).coerceAtLeast(0f)

        if (isDroneMode) {
            updateDrone(dt, input, settings)
            updateBots(dt, true)
            updateShots(dt)
            return
        }

        // Update Kyber Lights sequence
        if (lightsRunning) {
            lightsElapsed += dt
            val tMs = lightsElapsed * 1000f
            val newLit = ((tMs - 900f) / 850f + 1f).toInt().coerceIn(0, 5)
            if (tMs >= 900f && newLit > lightsLit && !lightsGoFired) {
                lightsLit = newLit
                sound.playRedLight()
            }
            if (tMs >= 5300f && !lightsGoFired) {
                lightsGoFired = true
                if (!gateHoldExternal) gateClosed = false
                sound.playGoLight()
            }
            val docked = tMs >= 7300f
            val alpha = when {
                tMs < 30f -> 0f
                tMs < 500f -> (tMs / 500f).coerceIn(0f, 1f)
                tMs < 7300f -> 1f
                tMs < 7900f -> (1f - (tMs - 7300f) / 600f).coerceIn(0f, 1f)
                else -> 0.95f
            }
            lightsState = LightsState(
                active = true,
                docked = docked,
                litCount = lightsLit,
                goShown = lightsGoFired,
                alpha = alpha,
                elapsedSec = lightsElapsed
            )
            if (tMs >= 8000f) {
                lightsRunning = false
                lightsState = LightsState(active = true, docked = true, litCount = 5, goShown = true, alpha = 0.95f, elapsedSec = lightsElapsed)
            }
        }

        // Nitro & battery logic
        if (nitroLock && nitro > 0.25f) {
            nitroLock = false
            sound.playNitroUnlock()
        }
        val wantGas = (input.gas || input.nitro || input.joyY > 0.2f) && !gateClosed && !raceFinished && playerCrashTime < 0f && battery > 0f
        val wantBrake = (input.brake || input.joyY < -0.25f) && !raceFinished && playerCrashTime < 0f
        val wantNitro = input.nitro && !gateClosed && !nitroLock && nitro > 0.01f && playerSpeedMs > -1f && !raceFinished && playerCrashTime < 0f && battery > 0f
        nitroOn = wantNitro
        if (nitroOn) {
            nitro = (nitro - dt / 8f).coerceAtLeast(0f)
            if (nitro <= 0f) {
                nitroLock = true
                sound.playNitroLock()
            }
        } else {
            nitro = (nitro + dt * 0.06f).coerceAtMost(1f)
        }
        nitroPrevOn = nitroOn
        nitroVisualK += ((if (nitroOn) 1f else 0f) - nitroVisualK) * min(1f, dt * if (nitroOn) 5f else 2.5f)

        // Sub-step vehicle physics
        val offTrack = track.nearestDistance(playerX, playerZ) > TrackGeometry.HALF_WIDTH + 3f
        val steerInput = when {
            playerCrashTime >= 0f || raceFinished -> 0f
            abs(input.joyX) > 0.08f -> -input.joyX.coerceIn(-1f, 1f)
            else -> (if (input.left) 1f else 0f) - (if (input.right) 1f else 0f)
        }

        val subSteps = max(1, kotlin.math.ceil(dt / 0.0111f).toInt())
        val sdt = dt / subSteps
        repeat(subSteps) {
            stepPhysics(sdt, offTrack, wantGas, wantBrake, steerInput)
        }

        // Update elevation & bank tilt smoothly
        val idx = track.nearestIndex(playerX, playerZ)
        playerTrackIdx = idx
        playerBankAngle = atan(track.bank[idx])
        val targetY = track.elevationAt(playerX, playerZ, idx)
        playerY += (targetY - playerY) * min(1f, dt * 14f)

        // Battery drain: 100% lasts exactly 2 laps
        batteryPrevIdx?.let { prev ->
            var dIdx = abs(idx - prev)
            dIdx = min(dIdx, TrackGeometry.N - dIdx)
            if (dIdx < TrackGeometry.N * 0.05f && !isPreviewMode) {
                val was = battery
                battery = (battery - dIdx.toFloat() / (2f * TrackGeometry.N)).coerceAtLeast(0f)
                if (was > 0f && battery == 0f) {
                    showMessage("Батарея сіла. Стій 10 секунд — зарядиться", 5f)
                }
            }
        }
        batteryPrevIdx = idx
        if (abs(playerSpeedMs) < 1f && (battery <= 0f || (battery < 1f && charging))) {
            charging = true
            battery = (battery + dt / 10f).coerceAtMost(1f)
            if (battery >= 1f) charging = false
        } else {
            charging = false
        }

        // Auto-center look angle when idle
        if (simTime - lastLookTouchSec > (if (cameraView.isThirdPerson) 1f else 6f)) {
            lookYaw = atan2(sin(lookYaw), cos(lookYaw))
            val k = max(0f, 1f - 2.5f * dt)
            lookYaw *= k
            lookPitch *= k
        }

        // Race progress & laps
        val sNow = idx * track.ds
        playerS = sNow
        if (!gateClosed && !raceFinished && !isPreviewMode) {
            raceTime += dt
            if (lapStartTime < 0f && playerSpeedMs > 3f) lapStartTime = simTime
            playerPrevS?.let { ps ->
                val ds = track.gapOf(ps, sNow)
                if (abs(ds) < 90f) playerTotalDist += ds
            }
            val relPrev = if (playerPrevIdx >= 0) track.relativeIndex(playerPrevIdx) else 0
            val relCur = track.relativeIndex(idx)
            if (relCur > TrackGeometry.N * 0.4f && relCur < TrackGeometry.N * 0.6f) halfLapReached = true
            if (relPrev > TrackGeometry.N * 0.9f && relCur < TrackGeometry.N * 0.1f && halfLapReached && lapStartTime >= 0f) {
                val lt = simTime - lapStartTime
                lapsCompleted++
                if (bestLapSec == 0f || lt < bestLapSec) {
                    bestLapSec = lt
                    onBestLapBeat(lt)
                    showMessage("КОЛО $lapsCompleted: ${formatTime(lt)} — РЕКОРД!", 2.5f)
                } else {
                    showMessage("КОЛО $lapsCompleted: ${formatTime(lt)}", 2.2f)
                }
                lapStartTime = simTime
                halfLapReached = false
            }
            if (playerTotalDist >= totalLaps * track.totalLength + 10f && !raceFinished) {
                raceFinished = true
                val place = 1 + bots.count { it.tr > playerTotalDist }
                val fd = RaceFinishData(
                    place = place,
                    total = bots.size + 1,
                    laps = totalLaps,
                    timeSec = raceTime,
                    kills = kills,
                    bestLapSec = bestLapSec
                )
                finishData = fd
                onFinish(fd)
            }
        }
        playerPrevS = sNow
        playerPrevIdx = idx

        // Items & shield & oil
        updateInventoryAndPickups(dt)
        updateOilCrash(dt)
        updateBots(dt, false)
        updatePlayerWeapon(dt, input.fire)
        updateShots(dt)
        updateLockOn(dt, screenW, screenH)

        // Update continuous audio params
        sound.speedMs = abs(playerSpeedMs)
        sound.throttle = if (wantGas || wantNitro) 1f else 0f
        sound.nitroOn = nitroOn
        sound.slip = playerSlip

        // Online state broadcast (~20 Hz)
        if (isOnline && sendNetState != null) {
            netAccum += dt
            if (netAccum >= 0.05f) {
                val prevS = lastMineSForNet
                val vs = if (prevS != null) track.gapOf(prevS, playerS) / netAccum else 0f
                lastNetVs += (vs - lastNetVs) * 0.25f
                lastMineSForNet = playerS
                netAccum = 0f
                val side = track.lateral(playerX, playerZ, idx)
                sendNetState(playerS, side, lastNetVs, playerTotalDist, battery, raceFinished)
            }
        }
    }

    private fun stepPhysics(dt: Float, offTrack: Boolean, gas: Boolean, brake: Boolean, steerInput: Float) {
        val fx = -sin(playerHeading)
        val fz = -cos(playerHeading)
        val rx = cos(playerHeading)
        val rz = -sin(playerHeading)

        var vf = playerVx * fx + playerVz * fz
        var vl = playerVx * rx + playerVz * rz

        playerBrake += ((if (brake) 1f else 0f) - playerBrake) * min(1f, dt * if (brake) 2.2f else 6f)
        var acc = 0f
        val bd = 15f * playerBrake * (1f - 0.35f * playerSlip)

        if (gas) acc += 16f * (1f - vf / (VC * 1.03f))
        if (nitroOn) acc += 36f * nitroBoostFactor * max(0f, 1f - vf / (VN * nitroBoostFactor * 1.04f))
        if (!gas && vf > 0f) acc -= 0.0006f * vf * vf + 0.25f
        if (acc < 0f && vf <= 0f) acc = 0f

        playerSteer += (steerInput - playerSteer) * min(1f, dt * 5f)
        val targetLean = playerSteer * LMAX * (0.35f + 0.65f * (abs(vf) / 25f).coerceIn(0f, 1f))
        playerLean += (targetLean - playerLean) * min(1f, dt * 3.2f)

        var om = GR * tan(playerLean * (1f - 0.4f * playerSlip)) / max(abs(vf), 4f)
        om = (om * (abs(vf) / 2f).coerceIn(0f, 1f) * if (vf < 0f) -1f else 1f).coerceIn(-1.8f, 1.8f)

        val aT = if (acc > 0f) acc * 0.5f else 0f
        val demand = hypot(vf * om, (if (vf > 0.5f) bd else 0f) + aT)
        val grip = if (offTrack) 5f else GRIP
        var targetSlip = if (demand > grip) ((demand - grip) / (grip * 0.4f)).coerceIn(0f, 1f) else 0f
        if (playerBrake > 0.8f && vf > 22f) {
            targetSlip = max(targetSlip, (playerBrake - 0.8f) * 3f * (vf / 70f).coerceIn(0.4f, 1f))
        }
        playerSlip += (targetSlip - playerSlip) * min(1f, dt * if (targetSlip > playerSlip) 10f else 2.2f)

        val omEff = om * (1f + playerSlip) + playerSlip * (sin(simTime * 7f) * 1.3f * (if (playerBrake > 0.5f) 1f else 0.3f) + steerInput * 0.8f)
        val kg = (if (offTrack) 3f else 11f) * (1f - playerSlip) + 1.1f * playerSlip
        val vl0 = vl
        vl *= exp(-kg * dt)
        if (vf > 0f) vf = max(0f, vf - abs(vl0 - vl) * (0.03f + 0.35f * playerSlip))
        vf += acc * dt

        if (vf > 0.5f) vf = max(0f, vf - bd * dt)
        else if (brake) vf = max(-6f, vf - 4f * dt)
        else if (vf < 0f) vf = min(0f, vf + 3f * dt)

        if (offTrack && vf > 20f) vf -= (vf - 20f) * min(1f, 1.2f * dt)
        else if (!nitroOn && vf > VC) vf -= (vf - VC) * min(1f, 0.7f * dt)
        if (vf > VN * nitroBoostFactor) vf -= (vf - VN * nitroBoostFactor) * min(1f, dt * 1.5f)

        if (raceFinished) {
            val k = exp(-1.6f * dt)
            vf *= k; vl *= k
        }
        if (playerCrashTime >= 0f) {
            val k = exp(-2.6f * dt)
            vf *= k; vl *= k
        }

        playerVx = fx * vf + rx * vl
        playerVz = fz * vf + rz * vl
        playerHeading += omEff * dt
        playerX += playerVx * KW * dt
        playerZ += playerVz * KW * dt

        // Guardrail bounce
        val bi = track.nearestIndex(playerX, playerZ)
        val lat = track.lateral(playerX, playerZ, bi)
        val limit = TrackGeometry.FENCE_OFFSET - 0.7f
        if (abs(lat) > limit) {
            val sign = if (lat > 0f) 1f else -1f
            val ex = lat - sign * limit
            playerX -= track.nx[bi] * ex
            playerZ -= track.nz[bi] * ex
            val wnx = track.nx[bi] * sign
            val wnz = track.nz[bi] * sign
            val vn = playerVx * wnx + playerVz * wnz
            if (vn > 0f) {
                vf -= (wnx * fx + wnz * fz) * vn
                vl -= (wnx * rx + wnz * rz) * vn
                if (vn > 4f) vf *= 1f - min(0.35f, vn / 70f)
                playerVx = fx * vf + rx * vl
                playerVz = fz * vf + rz * vl
            }
        }
        val aLong = acc - if (vf > 0.5f) bd else 0f
        playerPitch += ((aLong * 0.004f).coerceIn(-0.08f, 0.05f) - playerPitch) * min(1f, dt * 5f)
        playerSpeedMs = hypot(playerVx, playerVz) * if (vf < -0.1f) -1f else 1f
    }

    private fun updateInventoryAndPickups(dt: Float) {
        val expired = mutableListOf<ItemType>()
        inventory.entries.forEach { (k, v) ->
            val nv = v - dt
            if (nv <= 0f) expired.add(k) else inventory[k] = nv
        }
        expired.forEach { inventory.remove(it) }
        if ((inventory[ItemType.SHIELD] ?: 0f) <= 0f) shieldOn = false
        if (shieldOn && !shieldWasOn) sound.playShieldOn()
        shieldWasOn = shieldOn
        nitroBoostFactor = if ((inventory[ItemType.NITRO] ?: 0f) > 0f) 1.4f else 1f
        if (oilCd > 0f) oilCd = (oilCd - dt).coerceAtLeast(0f)

        // Ensure selected weapon is still owned
        val hasRocket = (inventory[ItemType.ROCKET] ?: 0f) > 0f
        val hasLaser = (inventory[ItemType.LASER] ?: 0f) > 0f
        selectedWeapon = when {
            selectedWeapon == 1 && hasRocket -> 1
            selectedWeapon == 4 && hasLaser -> 4
            hasRocket -> 1
            hasLaser -> 4
            else -> 0
        }

        // Check pickup collisions
        for (it in pickups) {
            if (it.respawnTimer > 0f) {
                it.respawnTimer -= dt
                if (it.respawnTimer <= 0f) {
                    it.type = ItemType.entries[Random.nextInt(ItemType.entries.size)]
                    it.s = playerS + 300f + Random.nextFloat() * (track.totalLength - 500f)
                    it.side = Random.nextFloat() * 34f - 17f
                    val p = track.sampleAtS(it.s, it.side)
                    it.x = p.first; it.y = p.second; it.z = p.third
                }
                continue
            }
            if (playerCrashTime < 0f && hypot(it.x - playerX, it.z - playerZ) < 4.5f) {
                it.respawnTimer = 12f
                if (it.type == ItemType.BATTERY) {
                    battery = 1f
                    charging = false
                } else {
                    inventory[it.type] = ITEM_DURATION
                    if (it.type == ItemType.NITRO) {
                        nitro = 1f
                        nitroLock = false
                    }
                }
                sound.playPickup()
                showMessage("Підібрано: ${it.type.displayName}", 1.8f)
            }
        }

        // Expire oil puddles
        val itOil = oilPuddles.iterator()
        while (itOil.hasNext()) {
            val o = itOil.next()
            o.lifeSec -= dt
            if (o.lifeSec <= 0f) itOil.remove()
        }
    }

    private fun spillOil() {
        val backX = playerX + sin(playerHeading) * 3.5f
        val backZ = playerZ + cos(playerHeading) * 3.5f
        val idx = track.nearestIndex(backX, backZ)
        val y = track.elevationAt(backX, backZ, idx)
        oilPuddles.add(OilPuddle(id = oilIdSeq++, x = backX, y = y, z = backZ, s = playerS - 3.5f, side = track.lateral(backX, backZ, idx)))
    }

    private fun updateOilCrash(dt: Float) {
        if (playerCrashTime < 0f && abs(playerSpeedMs) > 4f) {
            val hitOil = oilPuddles.firstOrNull { it.id != playerOiledId && it.lifeSec < 44f && hypot(it.x - playerX, it.z - playerZ) < 3.2f }
            if (hitOil != null) {
                playerOiledId = hitOil.id
                playerCrashTime = 0f
                playerCrashDir = if (Random.nextBoolean()) -1f else 1f
                sound.playOil()
                showMessage("Тебе занесло на мастилі!", 2f)
            }
        }
        if (playerCrashTime >= 0f) {
            playerCrashTime += dt
            val t = playerCrashTime
            val ss: (Float) -> Float = { x -> val c = x.coerceIn(0f, 1f); c * c * (3f - 2f * c) }
            when {
                t < 1.3f -> {
                    val k = t / 1.3f
                    playerCrashSpin = playerCrashDir * (sin(k * 9f) * 0.5f * (1f - k) + 1.35f * ss(k))
                    playerCrashRoll = playerCrashDir * sin(k * 14f) * 0.22f
                }
                t < 4.0f -> {
                    playerCrashSpin = playerCrashDir * 1.35f
                    playerCrashRoll = playerCrashDir * 1.38f * ss((t - 1.3f) / 0.5f)
                }
                t < 4.9f -> {
                    val k = ss((t - 4.0f) / 0.9f)
                    playerCrashSpin = playerCrashDir * 1.35f * (1f - k)
                    playerCrashRoll = playerCrashDir * 1.38f * (1f - k)
                }
                else -> {
                    playerCrashTime = -1f
                    playerCrashSpin = 0f
                    playerCrashRoll = 0f
                }
            }
        }
    }

    private fun updateBots(dt: Float, droneMode: Boolean) {
        val diff = difficulty
        val lk = 0.6f + diffLevelPct / 125f
        val sway = (if (diff == Difficulty.HARD) 0.2f else 0.05f) + diffLevelPct / 400f
        playerHitCooldown -= dt

        for (b in bots) {
            // Age recent item timers for dossier
            b.recentItems.forEach { it.ageSec += dt }
            b.recentItems.removeAll { it.ageSec > 35f }

            if (b.isHumanRemote && remoteLatest != null) {
                val r = remoteLatest!!
                val age = ((System.nanoTime() - r.rxNano) / 1e9).toFloat().coerceAtLeast(0f)
                if (age < 2.5f) {
                    val predS = r.s + r.vs * age
                    val predTr = r.tr + r.vs * age
                    if (!b.remoteSynced || abs(track.gapOf(b.s, predS)) > 80f) {
                        b.s = predS; b.tr = predTr; b.side = r.side; b.remoteSynced = true
                    } else {
                        val k = min(1f, dt * 10f)
                        b.s += track.gapOf(b.s, predS) * k
                        b.tr += (predTr - b.tr) * k
                        b.side += (r.side - b.side) * k
                    }
                    b.speedKmh = max(0f, r.vs) / KW * 3.6f
                    b.battery = (r.bat * 100f).coerceIn(0f, 100f)
                    b.offTimer = 0f; b.crashTime = -1f; b.crashSpin = 0f; b.crashRoll = 0f
                } else {
                    b.remoteSynced = false
                }
            } else {
                val gap = track.gapOf(playerS, b.s)
                if (droneMode) {
                    val dg = track.gapOf(track.nearestIndex(droneX, droneZ) * track.ds, b.s)
                    if (abs(dg) > 200f) {
                        val jump = -dg - 90f - b.id * 22f
                        b.s += jump; b.tr += jump
                    }
                }
                var tv = diff.baseSpeedKmh * (0.96f + diffLevelPct * 0.0008f) *
                    (0.97f + 0.03f * (b.id % 3) + diff.spread * sin(simTime * 0.23f + b.phase))
                if (gap > diff.catchFrom) tv *= 1f - min(diff.catchCut, (gap - diff.catchFrom) / 220f)
                else if (gap < -40f) tv *= 1f + min(diff.catchUp, (-gap - 40f) / 300f)
                tv = max(70f, tv)
                if (b.stunTimer > 0f) { b.stunTimer -= dt; tv *= 0.6f }
                if (gateClosed || raceFinished) tv = 0f
                if (b.offTimer > 0f) {
                    b.offTimer -= dt; tv = 0f
                    if (b.offTimer <= 0f) { b.battery = 100f; b.fireCd = 3f }
                }
                if (b.crashTime >= 0f) {
                    tv = 0f
                    b.crashTime += dt
                    val ct = b.crashTime
                    val ss: (Float) -> Float = { x -> val c = x.coerceIn(0f, 1f); c * c * (3f - 2f * c) }
                    when {
                        ct < 1.3f -> { val k = ct / 1.3f; b.crashSpin = b.crashDir * (sin(k * 9f) * 0.5f * (1f - k) + 1.35f * ss(k)); b.crashRoll = b.crashDir * sin(k * 14f) * 0.22f }
                        ct < 4.0f -> { b.crashSpin = b.crashDir * 1.35f; b.crashRoll = b.crashDir * 1.38f * ss((ct - 1.3f) / 0.5f) }
                        ct < 4.9f -> { val k = ss((ct - 4.0f) / 0.9f); b.crashSpin = b.crashDir * 1.35f * (1f - k); b.crashRoll = b.crashDir * 1.38f * (1f - k) }
                        else -> { b.crashTime = -1f; b.crashSpin = 0f; b.crashRoll = 0f }
                    }
                }
                b.speedKmh += (tv - b.speedKmh) * min(1f, dt * if (b.crashTime >= 0f) 2.6f else if (tv < b.speedKmh) 1.6f else diff.accel)
                val stepS = b.speedKmh / 3.6f * KW * dt
                b.s += stepS
                b.tr += stepS

                val targetSide = ((b.id % 3 - 1) * 5f + sin(simTime * 0.9f + b.id * 2f) * sway * 8f).coerceIn(-16f, 16f)
                if (b.crashTime < 0f && simTime > 6f) {
                    b.side += (targetSide - b.side) * min(1f, dt * 2f)
                }

                // Oil puddle collision for bots
                if (b.crashTime < 0f && b.battery > 0f) {
                    val puddle = oilPuddles.firstOrNull { it.id != b.oiledId && hypot(it.x - b.x, it.z - b.z) < 3.6f }
                    if (puddle != null) {
                        b.oiledId = puddle.id
                        b.crashTime = 0f
                        b.crashDir = if (Random.nextBoolean()) -1f else 1f
                        kills++
                        sound.playOil()
                        showMessage("${b.name} занесло на мастилі!", 2f)
                    }
                }

                // Bot weapon firing
                if (!gateClosed && !raceFinished && !droneMode && b.battery > 0f && b.crashTime < 0f && b.tr > b.armDist) {
                    b.fireCd -= dt
                    if (b.fireCd <= 0f) {
                        val dPlayer = hypot(playerX - b.x, playerZ - b.z)
                        val canHitPlayer = playerHitCooldown <= 0f && battery > 0f && dPlayer < 110f
                        val otherTarget = bots.firstOrNull { it.id != b.id && it.battery > 0f && hypot(it.x - b.x, it.z - b.z) < 110f }
                        val targetPlayer = canHitPlayer && (Random.nextFloat() < diff.chanceTargetPlayer || otherTarget == null)
                        if (targetPlayer || otherTarget != null) {
                            val isMiss = Random.nextFloat() >= diff.accuracy
                            shots.add(
                                ActiveShot(
                                    isRocket = b.weaponId == 1,
                                    fromPlayer = false,
                                    fromBotId = b.id,
                                    targetIsPlayer = targetPlayer,
                                    targetBotId = if (targetPlayer) -1 else otherTarget!!.id,
                                    damage = if (targetPlayer) diff.playerDmg else 12,
                                    missOffsetX = if (isMiss) (if (Random.nextBoolean()) 1f else -1f) * (3f + Random.nextFloat() * 3f) else 0f,
                                    missOffsetZ = if (isMiss) Random.nextFloat() * 6f - 3f else 0f,
                                    duration = if (b.weaponId == 1) 0.78f else 0.36f,
                                    startX = b.x, startY = b.y + 1f, startZ = b.z
                                )
                            )
                            b.fireCd = diff.fireCd / lk * (0.7f + Random.nextFloat() * 0.6f)
                            if (targetPlayer) playerHitCooldown = diff.playerHitGap / lk
                        } else {
                            b.fireCd = 0.5f
                        }
                    }
                }
            }

            val p = track.sampleAtS(b.s, b.side)
            b.x = p.first; b.y = p.second; b.z = p.third
            b.yaw = track.yawAtS(b.s)
            b.bankAngle = track.bankAngleAtS(b.s)
        }
    }

    private fun updatePlayerWeapon(dt: Float, firePressed: Boolean) {
        playerFireCd -= dt
        if (firePressed && selectedWeapon != 0 && playerCrashTime < 0f && battery > 0f && playerFireCd <= 0f && !raceFinished && !gateClosed) {
            val tgt = lockedBotId?.let { id -> bots.firstOrNull { it.id == id && it.battery > 0f } }
            val isRocket = selectedWeapon == 1
            shots.add(
                ActiveShot(
                    isRocket = isRocket,
                    fromPlayer = true,
                    fromBotId = -1,
                    targetIsPlayer = false,
                    targetBotId = tgt?.id ?: -1,
                    damage = if (isRocket) 30 else 20,
                    duration = if (isRocket) 0.72f else 0.32f,
                    startX = playerX, startY = playerY + 1.1f, startZ = playerZ,
                    endX = playerX - sin(playerHeading) * 80f,
                    endY = playerY + 1.1f,
                    endZ = playerZ - cos(playerHeading) * 80f
                )
            )
            if (isRocket) sound.playRocket() else sound.playLaser()
            playerFireCd = if (isRocket) 1.2f else 0.6f
        }
    }

    private fun updateShots(dt: Float) {
        val iter = shots.iterator()
        while (iter.hasNext()) {
            val s = iter.next()
            s.t += dt
            if (s.fromPlayer) {
                s.startX = playerX; s.startY = playerY + 1.1f; s.startZ = playerZ
            } else {
                bots.firstOrNull { it.id == s.fromBotId }?.let {
                    s.startX = it.x; s.startY = it.y + 1.0f; s.startZ = it.z
                }
            }
            when {
                s.targetIsPlayer -> {
                    s.endX = playerX + s.missOffsetX
                    s.endY = playerY + 1.0f
                    s.endZ = playerZ + s.missOffsetZ
                }
                s.targetBotId >= 0 -> {
                    bots.firstOrNull { it.id == s.targetBotId }?.let {
                        s.endX = it.x + s.missOffsetX
                        s.endY = it.y + 1.0f
                        s.endZ = it.z + s.missOffsetZ
                    }
                }
            }
            val u = (s.t / s.duration).coerceIn(0f, 1f)
            s.curX = s.startX + (s.endX - s.startX) * u
            s.curY = s.startY + (s.endY - s.startY) * u
            s.curZ = s.startZ + (s.endZ - s.startZ) * u

            if (!s.hitApplied && s.t >= s.duration * (if (s.isRocket) 0.92f else 0.35f)) {
                s.hitApplied = true
                val missed = s.missOffsetX != 0f || s.missOffsetZ != 0f
                if (!missed) {
                    if (s.targetIsPlayer && battery > 0f) {
                        applyRemoteHit(s.damage)
                    } else if (s.targetBotId >= 0) {
                        bots.firstOrNull { it.id == s.targetBotId && it.battery > 0f }?.let { b ->
                            if (b.isHumanRemote) {
                                if (s.fromPlayer) {
                                    onRemoteHitSent(s.damage)
                                    showMessage("Влучання по ${b.name}!", 1.2f)
                                }
                            } else {
                                b.battery = (b.battery - s.damage).coerceAtLeast(0f)
                                b.stunTimer = 1.2f
                                if (b.battery <= 0f) {
                                    b.offTimer = 10f
                                    if (s.fromPlayer) {
                                        kills++
                                        sound.playBoom()
                                        showMessage("${b.name} вибито!", 2f)
                                    }
                                }
                            }
                        }
                    }
                }
                s.blastTimer = 0f
            }
            if (s.blastTimer >= 0f) s.blastTimer += dt
            if (s.t >= s.duration + 0.35f) iter.remove()
        }
    }

    private fun updateLockOn(dt: Float, screenW: Float, screenH: Float) {
        if (screenW <= 1f || screenH <= 1f) return
        val cam = computeCamera()
        val list = mutableListOf<ProjectedTarget>()
        for (b in bots) {
            val d = hypot(b.x - playerX, b.z - playerZ)
            if (d > 220f) continue
            val base = projectWorldPoint(b.x, b.y, b.z, cam, screenW, screenH) ?: continue
            val top = projectWorldPoint(b.x, b.y + 2.1f, b.z, cam, screenW, screenH) ?: continue
            val hh = (base.second - top.second).coerceIn(14f, screenH * 0.34f)
            val vis = b.battery > 0f && base.first > 0f && base.first < screenW
            list.add(
                ProjectedTarget(
                    id = b.id,
                    name = b.name,
                    screenX = base.first,
                    screenY = base.second - hh * 0.5f,
                    screenTop = base.second - hh,
                    screenHeight = hh,
                    distanceM = d.toInt(),
                    battery = b.battery.toInt(),
                    visible = vis,
                    items = b.recentItems.toList()
                )
            )
        }
        projectedTargets = list

        val visList = list.filter { it.visible }.sortedBy { it.distanceM }
        val near = visList.firstOrNull()
        var cur = visList.firstOrNull { it.id == lockedBotId }
        if (cur != null) lockLostTimer = 0f else if (lockedBotId != null) lockLostTimer += dt
        if (near != null && (lockedBotId == null || lockLostTimer > 0.6f || (cur != null && near.distanceM < cur.distanceM * 0.85f))) {
            cur = near
            lockedBotId = near.id
            lockLostTimer = 0f
        }
        if (cur == null && lockLostTimer > 0.6f) {
            lockedBotId = null
            lockLostTimer = 0f
        }
        lockProgress = if (cur != null) 1f else 0f
        lockState = if (cur != null) "lock" else "idle"
        lockedTarget = cur
        lockPanelOpen = if (cur != null) min(1f, lockPanelOpen + dt * 4.5f) else 0f
    }

    private fun updateDrone(dt: Float, input: PlayerInputState, settings: HudSettings) {
        if (droneToastTimer > 0f) droneToastTimer = (droneToastTimer - dt).coerceAtLeast(0f)
        val sens = settings.sensitivity / 190f
        droneHeading += input.joyX * -1.4f * sens * dt
        val maxSpd = droneTelemetry.maxSpeedKmh / 3.6f
        val fwdX = -sin(droneHeading)
        val fwdZ = -cos(droneHeading)
        val thrust = if (input.gas || input.joyY > 0.1f) 1f else if (input.brake || input.joyY < -0.1f) -1f else 0f
        val accel = 42f
        val tvx = fwdX * thrust * maxSpd * 0.55f
        val tvz = fwdZ * thrust * maxSpd * 0.55f
        val tvy = (if (input.nitro) 16f else if (input.fire) -16f else 0f) + input.joyY * 8f
        droneVx += (tvx - droneVx) * min(1f, dt * 3f)
        droneVz += (tvz - droneVz) * min(1f, dt * 3f)
        droneVy += (tvy - droneVy) * min(1f, dt * 3f)
        droneX += droneVx * dt
        droneZ += droneVz * dt
        droneY = (droneY + droneVy * dt).coerceIn(4f, 180f)

        droneScanWait -= dt
        if (droneScanActive && droneScanWait <= 0f) {
            droneScanWait = 5f
            droneScanWaveR = 0f
        }
        if (droneScanWaveR >= 0f) {
            droneScanWaveR += dt * 45f
            if (droneScanWaveR > droneTelemetry.scanRangeM) droneScanWaveR = -1f
        }

        val locked = droneLockedBotIdx?.let { bots.getOrNull(it) }
        val spd = (hypot(droneVx, droneVz) * 3.6f).toInt()
        sound.speedMs = spd / 3.6f
        sound.throttle = abs(thrust)
        val deg = (((-droneHeading * 180f / PI.toFloat()) % 360f) + 360f).toInt() % 360
        droneTelemetry = droneTelemetry.copy(
            altitudeM = droneY,
            headingDeg = deg,
            speedKmh = spd,
            batteryPct = (100 - (simTime * 0.4f).toInt() % 100).coerceIn(0, 100),
            objectsInFrame = bots.size,
            scanActive = droneScanActive,
            vision = droneVision,
            hudHidden = droneHudHidden,
            targetCategory = droneTargetCategory,
            lockedLabel = locked?.name,
            lockedDistM = locked?.let { hypot(it.x - droneX, it.z - droneZ) } ?: 0f,
            lockedSpeedKmh = locked?.speedKmh?.toInt() ?: 0,
            toastMessage = if (droneToastTimer > 0f) droneToast else ""
        )
    }

    data class CameraFrame(
        val x: Float, val y: Float, val z: Float,
        val yaw: Float, val pitch: Float, val roll: Float,
        val fovDeg: Float,
        val sinY: Float, val cosY: Float,
        val sinP: Float, val cosP: Float
    )

    fun computeCamera(rear: Boolean = false): CameraFrame {
        if (isDroneMode) {
            return CameraFrame(
                x = droneX, y = droneY, z = droneZ,
                yaw = droneHeading, pitch = dronePitch, roll = 0f,
                fovDeg = 68f,
                sinY = sin(droneHeading), cosY = cos(droneHeading),
                sinP = sin(dronePitch), cosP = cos(dronePitch)
            )
        }
        if (rear) {
            val cy = playerHeading + PI.toFloat()
            val cp = -0.13f
            return CameraFrame(
                x = playerX + sin(playerHeading) * 1.4f,
                y = playerY + 2.0f,
                z = playerZ + cos(playerHeading) * 1.4f,
                yaw = cy, pitch = cp, roll = 0f,
                fovDeg = 78f,
                sinY = sin(cy), cosY = cos(cy),
                sinP = sin(cp), cosP = cos(cp)
            )
        }
        val sp2 = (abs(playerSpeedMs) / VN).coerceIn(0f, 1f)
        val fov = (72f + sp2 * 18f + nitroVisualK * 14f).coerceIn(60f, 120f)
        return if (cameraView.isThirdPerson) {
            val dist = 5.4f
            val cy = playerHeading + lookYaw
            val cx = playerX + sin(cy) * dist
            val cz = playerZ + cos(cy) * dist
            val cIdx = track.nearestIndex(cx, cz)
            val groundDy = track.elevationAt(cx, cz, cIdx) - playerY
            val cyPos = max(playerY + 0.8f, playerY + 2.75f + groundDy)
            val cp = -0.22f + lookPitch * 0.4f
            CameraFrame(
                x = cx, y = cyPos, z = cz,
                yaw = cy, pitch = cp, roll = playerBankAngle * 0.35f,
                fovDeg = fov,
                sinY = sin(cy), cosY = cos(cy),
                sinP = sin(cp), cosP = cos(cp)
            )
        } else {
            val cy = playerHeading + lookYaw
            val cp = -0.06f + lookPitch
            CameraFrame(
                x = playerX, y = playerY + 1.55f, z = playerZ,
                yaw = cy, pitch = cp, roll = playerLean * 0.42f + playerBankAngle * 0.55f,
                fovDeg = fov + 10f,
                sinY = sin(cy), cosY = cos(cy),
                sinP = sin(cp), cosP = cos(cp)
            )
        }
    }

    /**
     * Projects world point (wx, wy, wz) into screen pixel coordinates (sx, sy) with camera space depth.
     * Returns null if behind near plane.
     */
    fun projectWorldPoint(
        wx: Float, wy: Float, wz: Float,
        cam: CameraFrame,
        screenW: Float, screenH: Float
    ): Triple<Float, Float, Float>? {
        val dx = wx - cam.x
        val dy = wy - cam.y
        val dz = wz - cam.z
        // Rotate by -yaw around Y
        val rx = dx * cam.cosY - dz * cam.sinY
        val rz = dx * cam.sinY + dz * cam.cosY
        // Rotate by -pitch around X (forward is -rz)
        val forward = -rz * cam.cosP + dy * cam.sinP
        if (forward < 0.8f) return null
        val up = dy * cam.cosP + rz * cam.sinP
        // Apply roll
        val cr = cos(cam.roll)
        val sr = sin(cam.roll)
        val rrx = rx * cr - up * sr
        val rry = rx * sr + up * cr

        val focal = (screenH * 0.5f) / tan(cam.fovDeg * PI.toFloat() / 360f)
        val sx = screenW * 0.5f + rrx * (focal / forward)
        val sy = screenH * 0.5f - rry * (focal / forward)
        return Triple(sx, sy, forward)
    }

    fun snapshot(rearView: Boolean, pingMs: Int?): RaceHudSnapshot {
        val place = 1 + bots.count { it.tr > playerTotalDist }
        val lap = (kotlin.math.floor(playerTotalDist / track.totalLength).toInt() + 1).coerceIn(1, totalLaps)
        val next = track.nextTurn(playerTrackIdx)
        val rearList = if (rearView) {
            bots.map { Pair(it.name, (-track.gapOf(playerS, it.s)).toInt()) }
                .filter { it.second > 0 }
                .sortedBy { it.second }
        } else emptyList()
        val remKm = (((TrackGeometry.N - playerTrackIdx) % TrackGeometry.N) * track.ds / KW / 1000f)
        return RaceHudSnapshot(
            speedKmh = abs(playerSpeedMs) * 3.6f,
            battery = battery,
            nitro = nitro,
            nitroActive = nitroOn,
            shieldActive = shieldOn,
            charging = charging,
            place = place,
            totalRacers = bots.size + 1,
            lap = lap,
            totalLaps = totalLaps,
            raceTimeSec = raceTime,
            lapTimeSec = if (lapStartTime >= 0f) simTime - lapStartTime else 0f,
            distToFinishKm = remKm,
            nextTurnDir = next.first,
            nextTurnMeters = next.second,
            kills = kills,
            cameraView = cameraView,
            rearView = rearView,
            rearRiders = rearList,
            inventory = inventory.toMap(),
            selectedWeapon = selectedWeapon,
            message = messageText,
            messageAlpha = if (messageTimer > 0f) min(1f, messageTimer) else 0f,
            hurtAlpha = (hurtTimer * 0.9f).coerceIn(0f, 0.6f),
            centerMapMode = centerMapMode,
            topDownMap = topDownMap,
            lights = lightsState,
            finishData = finishData,
            lockedTarget = lockedTarget,
            lockState = lockState,
            playerAngleRad = if (cameraView.isThirdPerson) 0f else -playerLean * 0.45f,
            playerLeanRad = playerLean,
            gateClosed = gateClosed,
            pingMs = pingMs
        )
    }

    fun formatTime(sec: Float): String {
        val m = (sec / 60f).toInt()
        val s = sec - m * 60f
        return "$m:${"%04.1f".format(s)}"
    }
}

package com.example.model

import kotlinx.serialization.Serializable

enum class AppScreen {
    SPLASH,
    MAIN_MENU,
    SOLO_SETUP,
    HERO_SELECT,
    ONLINE_LOBBY,
    LOADING_RACE,
    RACE,
    DRONE
}

enum class HeroType(val key: String, val modelName: String, val label: String) {
    BLUE("blue", "MotoDeva", "Синій"),
    VIOLET("violet", "MotoDiva", "Фіолетовий")
}

enum class Difficulty(
    val label: String,
    val baseSpeedKmh: Float,
    val spread: Float,
    val catchFrom: Float,
    val catchCut: Float,
    val catchUp: Float,
    val accel: Float,
    val fireCd: Float,
    val accuracy: Float,
    val chanceTargetPlayer: Float,
    val playerDmg: Int,
    val playerHitGap: Float
) {
    EASY("Легко", 225f, 0.16f, 60f, 0.45f, 0.25f, 0.8f, 6.0f, 0.45f, 0.35f, 3, 6.0f),
    MEDIUM("Середньо", 252f, 0.08f, 220f, 0.10f, 0.30f, 1.0f, 4.0f, 0.65f, 0.50f, 4, 3.5f),
    HARD("Складно", 278f, 0.05f, 1e6f, 0.0f, 0.35f, 1.3f, 2.8f, 0.85f, 0.65f, 5, 2.2f)
}

enum class CityDensity(val key: String, val label: String) {
    SPARSE("sparse", "🏘 Місто: рідке"),
    DENSE("dense", "🏙 Місто: щільне"),
    OFF("off", "🚫 Без міста");

    fun next(): CityDensity = when (this) {
        SPARSE -> DENSE
        DENSE -> OFF
        OFF -> SPARSE
    }
}

enum class ItemType(
    val key: String,
    val displayName: String,
    val dotColor: Long
) {
    ROCKET("rocket_launcher", "ракетниця", 0xFFFF44CC),
    SHIELD("armor_shield", "щит (натисни значок)", 0xFFAA66FF),
    OIL("oil_canister", "мастило (натисни значок)", 0xFFFFBB22),
    LASER("energy_cannon", "енергогармата", 0xFF3388FF),
    NITRO("nitro", "нітро +40% на 1 хвилину", 0xFF22EEFF),
    BATTERY("lightning_battery", "енергія — батарея повна", 0xFF00FFCC)
}

enum class CameraView(val label: String, val isThirdPerson: Boolean) {
    FIRST_PERSON("👁 1-ша особа", false),
    THIRD_PERSON("👁 ВИД 3", true)
}

enum class DroneVision(val label: String) {
    NORMAL("звичайний"),
    NIGHT("нічний"),
    THERMAL("тепло")
}

enum class ControlButtonId(val key: String) {
    LEFT("left"),
    RIGHT("right"),
    GAS("gas"),
    BRAKE("brake"),
    NITRO("nitro"),
    FIRE("fire"),
    SLOT_ROCKET("i1"),
    SLOT_SHIELD("i2"),
    SLOT_OIL("i3"),
    SLOT_LASER("i4"),
    SLOT_NITRO("i5"),
    VIEW("view"),
    REAR("rear"),
    ZOOM("zoom")
}

@Serializable
data class ButtonPlacement(
    val xPct: Float,
    val yPct: Float,
    val scalePct: Float = 100f
)

@Serializable
data class ViewTuning(
    val reticleSizePct: Float = 100f,
    val reticleOffsetX: Float = 0f,
    val reticleOffsetYPct: Float = 50f,
    val reticleAboveHeadPct: Float = 8f,
    val camHeight: Float = 0f,
    val camZ: Float = 0f,
    val camFovOffset: Float = 0f,
    val camZoomPct: Float = 100f,
    val thirdDist: Float = 0f,
    val thirdHeight: Float = 0f
)

@Serializable
data class HudSettings(
    val nick: String = "",
    val laps: Int = 3,
    val diffLevels: Map<String, Int> = mapOf("Легко" to 50, "Середньо" to 50, "Складно" to 100),
    val reticleSize: Float = 100f,
    val reticleOpacity: Float = 100f,
    val reticleHue: Float = 185f,
    val reticleVisibility: Int = 0,
    val sensitivity: Float = 190f,
    val soundVolume: Int = 100,
    val soundMuted: Boolean = false,
    val showTargetInfo: Boolean = true,
    val useJoystick: Boolean = false,
    val cityDensity: String = CityDensity.SPARSE.key,
    val speedoScaleFp: Int = 2,
    val speedoScaleTp: Int = 2,
    val lockTime: Float = 0.5f,
    val lockNear: Float = 19f,
    val lockBreak: Float = 90f,
    val lockDodge: Float = 350f,
    val posLandscape: Map<String, ButtonPlacement> = emptyMap(),
    val posPortrait: Map<String, ButtonPlacement> = emptyMap(),
    val pillX: Float = -1f,
    val pillY: Float = -1f,
    val bestLapSec: Float = 0f,
    val view1: ViewTuning = ViewTuning(reticleSizePct = 99f, reticleOffsetYPct = 43f, camHeight = -42f, camZ = -15f, camFovOffset = 40f),
    val view3: ViewTuning = ViewTuning(reticleSizePct = 68f, reticleOffsetYPct = 51f, reticleAboveHeadPct = 5f, thirdDist = 36f, thirdHeight = 1f)
)

data class PlayerInputState(
    val gas: Boolean = false,
    val brake: Boolean = false,
    val left: Boolean = false,
    val right: Boolean = false,
    val nitro: Boolean = false,
    val fire: Boolean = false,
    val joyX: Float = 0f,
    val joyY: Float = 0f,
    val rearView: Boolean = false
)

data class TrackItemPickup(
    val id: Int,
    var type: ItemType,
    var s: Float,
    var side: Float,
    var x: Float = 0f,
    var y: Float = 0f,
    var z: Float = 0f,
    var respawnTimer: Float = 0f
)

data class BotEntity(
    val id: Int,
    var name: String,
    var hero: HeroType,
    var isHumanRemote: Boolean = false,
    var s: Float = 0f,
    var tr: Float = 0f,
    var side: Float = 0f,
    var speedKmh: Float = 0f,
    var x: Float = 0f,
    var y: Float = 0f,
    var z: Float = 0f,
    var yaw: Float = 0f,
    var bankAngle: Float = 0f,
    var battery: Float = 100f,
    var offTimer: Float = 0f,
    var stunTimer: Float = 0f,
    var fireCd: Float = 3f,
    var phase: Float = 0f,
    var weaponId: Int = 1,
    var armDist: Float = 800f,
    var crashTime: Float = -1f,
    var crashSpin: Float = 0f,
    var crashRoll: Float = 0f,
    var crashDir: Float = 1f,
    var oiledId: Int = 0,
    var recentItems: MutableList<BotItemTimer> = mutableListOf(),
    // remote interpolation
    var remoteSynced: Boolean = false,
    var remoteAge: Float = 99f,
    var remoteVs: Float = 0f,
    var remoteTr: Float = 0f,
    var remoteSide: Float = 0f
)

data class BotItemTimer(
    val type: ItemType,
    var ageSec: Float
)

data class OilPuddle(
    val id: Int,
    val x: Float,
    val y: Float,
    val z: Float,
    val s: Float,
    val side: Float,
    var lifeSec: Float = 45f
)

data class ActiveShot(
    val isRocket: Boolean,
    val fromPlayer: Boolean,
    val fromBotId: Int,
    val targetIsPlayer: Boolean,
    val targetBotId: Int,
    val damage: Int,
    val missOffsetX: Float = 0f,
    val missOffsetZ: Float = 0f,
    var t: Float = 0f,
    val duration: Float = 0.75f,
    var hitApplied: Boolean = false,
    var startX: Float = 0f,
    var startY: Float = 0f,
    var startZ: Float = 0f,
    var curX: Float = 0f,
    var curY: Float = 0f,
    var curZ: Float = 0f,
    var endX: Float = 0f,
    var endY: Float = 0f,
    var endZ: Float = 0f,
    var blastTimer: Float = -1f
)

data class ProjectedTarget(
    val id: Int,
    val name: String,
    val screenX: Float,
    val screenY: Float,
    val screenTop: Float,
    val screenHeight: Float,
    val distanceM: Int,
    val battery: Int,
    val visible: Boolean,
    val items: List<BotItemTimer>
)

data class RaceFinishData(
    val place: Int,
    val total: Int,
    val laps: Int,
    val timeSec: Float,
    val kills: Int,
    val bestLapSec: Float
)

data class LightsState(
    val active: Boolean = false,
    val docked: Boolean = false,
    val litCount: Int = 0, // 0..5 red/amber lamps
    val goShown: Boolean = false,
    val alpha: Float = 0f,
    val elapsedSec: Float = 0f
)

data class OnlinePlayerInfo(
    val name: String = "",
    val hero: HeroType? = null,
    val ready: Boolean = false
)

data class RemoteRaceState(
    val s: Float,
    val side: Float,
    val vs: Float,
    val tr: Float,
    val bat: Float,
    val fin: Boolean,
    val rxNano: Long
)

data class OnlineLobbyState(
    val active: Boolean = false,
    val isQuickMatch: Boolean = false,
    val isHost: Boolean = false,
    val roomCode: String = "",
    val statusText: String = "Підключення…",
    val connected: Boolean = false,
    val latencyMs: Int? = null,
    val choosingHero: Boolean = false,
    val me: OnlinePlayerInfo = OnlinePlayerInfo(),
    val other: OnlinePlayerInfo? = null,
    val botsCount: Int = 2,
    val waitingForOpponentAtGate: Boolean = false
)

data class RaceHudSnapshot(
    val speedKmh: Float = 0f,
    val battery: Float = 1f,
    val nitro: Float = 1f,
    val nitroActive: Boolean = false,
    val shieldActive: Boolean = false,
    val charging: Boolean = false,
    val place: Int = 1,
    val totalRacers: Int = 4,
    val lap: Int = 1,
    val totalLaps: Int = 3,
    val raceTimeSec: Float = 0f,
    val lapTimeSec: Float = 0f,
    val distToFinishKm: Float = 0f,
    val nextTurnDir: Int = 0, // -1 left, 0 straight, 1 right
    val nextTurnMeters: Int = 0,
    val kills: Int = 0,
    val cameraView: CameraView = CameraView.THIRD_PERSON,
    val rearView: Boolean = false,
    val rearRiders: List<Pair<String, Int>> = emptyList(),
    val inventory: Map<ItemType, Float> = emptyMap(),
    val selectedWeapon: Int = 0, // 0 none, 1 rocket, 4 laser
    val message: String = "",
    val messageAlpha: Float = 0f,
    val hurtAlpha: Float = 0f,
    val centerMapMode: Boolean = false,
    val topDownMap: Boolean = false,
    val lights: LightsState = LightsState(),
    val finishData: RaceFinishData? = null,
    val lockedTarget: ProjectedTarget? = null,
    val lockState: String = "idle",
    val playerAngleRad: Float = 0f,
    val playerLeanRad: Float = 0f,
    val gateClosed: Boolean = true,
    val pingMs: Int? = null
)

data class DroneTelemetry(
    val altitudeM: Float = 14f,
    val headingDeg: Int = 0,
    val speedKmh: Int = 0,
    val batteryPct: Int = 100,
    val objectsInFrame: Int = 0,
    val scanActive: Boolean = true,
    val vision: DroneVision = DroneVision.NORMAL,
    val hudHidden: Boolean = false,
    val targetCategory: String? = null,
    val lockedLabel: String? = null,
    val lockedDistM: Float = 0f,
    val lockedSpeedKmh: Int = 0,
    val scanRangeM: Float = 250f,
    val maxSpeedKmh: Float = 260f,
    val sensitivity: Float = 1.0f,
    val toastMessage: String = ""
)

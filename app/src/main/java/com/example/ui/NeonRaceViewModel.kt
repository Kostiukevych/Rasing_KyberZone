package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.audio.SoundEngine
import com.example.data.SettingsRepository
import com.example.engine.GameEngine
import com.example.engine.TrackGeometry
import com.example.model.AppScreen
import com.example.model.CityDensity
import com.example.model.Difficulty
import com.example.model.DroneTelemetry
import com.example.model.HeroType
import com.example.model.HudSettings
import com.example.model.ItemType
import com.example.model.OnlineLobbyState
import com.example.model.OnlinePlayerInfo
import com.example.model.PlayerInputState
import com.example.model.RaceHudSnapshot
import com.example.net.RaceNetClient
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class NeonRaceViewModel(application: Application) : AndroidViewModel(application) {

    private val settingsRepo = SettingsRepository(application)
    val sound = SoundEngine()
    val track = TrackGeometry()

    private val _settings = MutableStateFlow(settingsRepo.load())
    val settings: StateFlow<HudSettings> = _settings.asStateFlow()

    private val _screen = MutableStateFlow(AppScreen.SPLASH)
    val screen: StateFlow<AppScreen> = _screen.asStateFlow()

    private val _splashProgress = MutableStateFlow(0f)
    val splashProgress: StateFlow<Float> = _splashProgress.asStateFlow()

    private val _selectedHero = MutableStateFlow(HeroType.BLUE)
    val selectedHero: StateFlow<HeroType> = _selectedHero.asStateFlow()

    private val _botsCount = MutableStateFlow(3)
    val botsCount: StateFlow<Int> = _botsCount.asStateFlow()

    private val _difficulty = MutableStateFlow(Difficulty.MEDIUM)
    val difficulty: StateFlow<Difficulty> = _difficulty.asStateFlow()

    private val _onlineLobby = MutableStateFlow(OnlineLobbyState())
    val onlineLobby: StateFlow<OnlineLobbyState> = _onlineLobby.asStateFlow()

    private val _raceSnapshot = MutableStateFlow(RaceHudSnapshot())
    val raceSnapshot: StateFlow<RaceHudSnapshot> = _raceSnapshot.asStateFlow()

    private val _droneTelemetry = MutableStateFlow(DroneTelemetry())
    val droneTelemetry: StateFlow<DroneTelemetry> = _droneTelemetry.asStateFlow()

    private val _tutorialOpen = MutableStateFlow(false)
    val tutorialOpen: StateFlow<Boolean> = _tutorialOpen.asStateFlow()

    private val _editingLayout = MutableStateFlow(false)
    val editingLayout: StateFlow<Boolean> = _editingLayout.asStateFlow()

    private val _backConfirmAsked = MutableStateFlow(false)
    val backConfirmAsked: StateFlow<Boolean> = _backConfirmAsked.asStateFlow()

    private val _playerInput = MutableStateFlow(PlayerInputState())
    val playerInput: StateFlow<PlayerInputState> = _playerInput.asStateFlow()

    private val _frameTick = MutableStateFlow(0L)
    val frameTick: StateFlow<Long> = _frameTick.asStateFlow()

    private val _previewOnly = MutableStateFlow(false)
    val previewOnly: StateFlow<Boolean> = _previewOnly.asStateFlow()

    private var remoteRaceReady = false
    private var localRaceInProgress = false
    private var gateWaitJob: Job? = null
    private var backConfirmJob: Job? = null
    private var loadJob: Job? = null

    val engine: GameEngine = GameEngine(
        track = track,
        sound = sound,
        onFinish = { _ -> /* finishData already stored inside snapshot */ },
        onRemoteHitSent = { dmg -> net.sendHit(dmg) },
        onBestLapBeat = { sec ->
            updateSettings(_settings.value.copy(bestLapSec = sec))
        }
    )

    val net: RaceNetClient = RaceNetClient(
        onStatus = { connected, text ->
            viewModelScope.launch {
                _onlineLobby.update { it.copy(connected = connected, statusText = text) }
            }
        },
        onWelcome = { room, count ->
            viewModelScope.launch {
                val cur = _onlineLobby.value
                val isHost = cur.isHost || (!cur.isQuickMatch && cur.roomCode.isBlank()) || (cur.isQuickMatch && count <= 1)
                _onlineLobby.update {
                    it.copy(
                        roomCode = room.ifBlank { it.roomCode },
                        isHost = isHost,
                        connected = true,
                        statusText = if (count > 1) "● Суперник у кімнаті" else "● Очікуємо суперника…"
                    )
                }
                if (room.isNotBlank()) net.updateRoom(room)
                net.sendHello()
                broadcastLobbyState()
            }
        },
        onPlayerJoined = {
            viewModelScope.launch {
                _onlineLobby.update {
                    it.copy(
                        other = it.other ?: OnlinePlayerInfo(name = "Гравець"),
                        statusText = "● Суперник приєднався"
                    )
                }
                broadcastLobbyState()
            }
        },
        onPlayerLeft = {
            viewModelScope.launch {
                _onlineLobby.update {
                    it.copy(other = null, statusText = "● Суперник вийшов")
                }
                if (localRaceInProgress && engine.isOnline) {
                    engine.onRemoteLeft()
                }
            }
        },
        onLobbyState = { fromHost, info, bots ->
            viewModelScope.launch {
                val isHost = _onlineLobby.value.isHost
                _onlineLobby.update {
                    val newBots = if (!isHost && fromHost) bots.coerceIn(0, 4) else it.botsCount
                    it.copy(other = info, botsCount = newBots)
                }
            }
        },
        onLobbyHello = {
            viewModelScope.launch {
                broadcastLobbyState()
            }
        },
        onLobbyGo = { bots ->
            viewModelScope.launch {
                if (!_onlineLobby.value.isHost) {
                    _onlineLobby.update { it.copy(botsCount = bots.coerceIn(0, 4)) }
                    launchOnlineRaceInternal()
                }
            }
        },
        onLobbyBye = {
            viewModelScope.launch {
                _onlineLobby.update { it.copy(other = null, statusText = "● Суперник покинув кімнату") }
                if (localRaceInProgress && engine.isOnline) {
                    engine.onRemoteLeft()
                }
            }
        },
        onRemoteHit = { dmg ->
            viewModelScope.launch {
                engine.applyRemoteHit(dmg)
            }
        },
        onRemoteReady = {
            viewModelScope.launch {
                remoteRaceReady = true
                if (localRaceInProgress && _onlineLobby.value.waitingForOpponentAtGate) {
                    _onlineLobby.update { it.copy(waitingForOpponentAtGate = false) }
                    gateWaitJob?.cancel()
                    engine.holdAtGateForOpponent(false)
                }
            }
        },
        onRemoteRaceState = { rs ->
            engine.applyRemoteState(rs)
        },
        onLatency = { ms ->
            viewModelScope.launch {
                _onlineLobby.update { it.copy(latencyMs = ms) }
            }
        }
    )

    init {
        applyAudioSettings(_settings.value)
        runStartupSplash()
    }

    private fun runStartupSplash() {
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            _screen.value = AppScreen.SPLASH
            _splashProgress.value = 0f
            val steps = 40
            repeat(steps) { idx ->
                delay(50L)
                _splashProgress.value = (idx + 1).toFloat() / steps
            }
            _screen.value = AppScreen.MAIN_MENU
        }
    }

    fun startAudio() {
        sound.start()
        applyAudioSettings(_settings.value)
    }

    fun stopAudio() {
        sound.engineActive = false
        sound.stop()
    }

    fun updateSettings(newSettings: HudSettings) {
        _settings.value = newSettings
        settingsRepo.save(newSettings)
        applyAudioSettings(newSettings)
    }

    private fun applyAudioSettings(s: HudSettings) {
        sound.muted = s.soundMuted
        sound.volume = (s.soundVolume / 100f).coerceIn(0f, 1f)
    }

    fun currentCityDensity(): CityDensity =
        CityDensity.entries.firstOrNull { it.key == _settings.value.cityDensity } ?: CityDensity.SPARSE

    fun cycleCityDensity() {
        val next = currentCityDensity().next()
        updateSettings(_settings.value.copy(cityDensity = next.key))
    }

    fun setTutorialOpen(open: Boolean) {
        _tutorialOpen.value = open
    }

    fun setSelectedHero(hero: HeroType) {
        _selectedHero.value = hero
    }

    fun setBotsCount(count: Int) {
        _botsCount.value = count.coerceIn(0, 5)
    }

    fun setLapsCount(count: Int) {
        updateSettings(_settings.value.copy(laps = count.coerceIn(1, 5)))
    }

    fun setDifficulty(diff: Difficulty) {
        _difficulty.value = diff
    }

    fun setDiffLevel(label: String, pct: Int) {
        val updated = _settings.value.diffLevels.toMutableMap()
        updated[label] = pct.coerceIn(0, 100)
        updateSettings(_settings.value.copy(diffLevels = updated))
    }

    fun setNickname(nick: String) {
        updateSettings(_settings.value.copy(nick = nick.take(12)))
    }

    fun openSoloSetup() {
        _screen.value = AppScreen.SOLO_SETUP
    }

    fun openHeroSelect() {
        _screen.value = AppScreen.HERO_SELECT
    }

    fun backToMainMenu() {
        loadJob?.cancel()
        gateWaitJob?.cancel()
        localRaceInProgress = false
        sound.engineActive = false
        sound.droneMode = false
        _editingLayout.value = false
        _backConfirmAsked.value = false
        _playerInput.value = PlayerInputState()
        _screen.value = AppScreen.MAIN_MENU
    }

    fun startSoloRace() {
        _previewOnly.value = false
        _editingLayout.value = false
        _backConfirmAsked.value = false
        _playerInput.value = PlayerInputState()
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            _screen.value = AppScreen.LOADING_RACE
            _splashProgress.value = 0f
            repeat(18) { i ->
                delay(45L)
                _splashProgress.value = (i + 1) / 18f
            }
            val s = _settings.value
            val diff = _difficulty.value
            engine.startRace(
                hero = _selectedHero.value,
                botsCount = _botsCount.value,
                difficulty = diff,
                diffLevelPct = s.diffLevels[diff.label] ?: 50,
                laps = s.laps,
                online = false,
                remoteName = null,
                remoteHero = null,
                bestLap = s.bestLapSec,
                previewOnly = false,
                drone = false
            )
            localRaceInProgress = true
            _raceSnapshot.value = engine.snapshot(false, null)
            _screen.value = AppScreen.RACE
        }
    }

    fun restartRace() {
        if (engine.isOnline) {
            leaveOnlineLobby()
            return
        }
        startSoloRace()
    }

    fun openLayoutEditorFromMenu() {
        val s = _settings.value
        _previewOnly.value = true
        _editingLayout.value = true
        _backConfirmAsked.value = false
        _playerInput.value = PlayerInputState()
        engine.startRace(
            hero = _selectedHero.value,
            botsCount = 1,
            difficulty = _difficulty.value,
            diffLevelPct = 50,
            laps = s.laps,
            online = false,
            remoteName = null,
            remoteHero = null,
            bestLap = s.bestLapSec,
            previewOnly = true,
            drone = false
        )
        localRaceInProgress = true
        _raceSnapshot.value = engine.snapshot(false, null)
        _screen.value = AppScreen.RACE
    }

    fun startDroneMode() {
        val s = _settings.value
        _previewOnly.value = false
        _editingLayout.value = false
        _backConfirmAsked.value = false
        _playerInput.value = PlayerInputState()
        engine.startRace(
            hero = _selectedHero.value,
            botsCount = 3,
            difficulty = _difficulty.value,
            diffLevelPct = 50,
            laps = s.laps,
            online = false,
            remoteName = null,
            remoteHero = null,
            bestLap = s.bestLapSec,
            previewOnly = false,
            drone = true
        )
        localRaceInProgress = true
        _droneTelemetry.value = engine.droneTelemetry
        _screen.value = AppScreen.DRONE
    }

    // Online Lobby & Multiplayer
    fun createOnlineRoom() {
        val code = generateRoomCode()
        remoteRaceReady = false
        val defaultName = _settings.value.nick.ifBlank { "Гравець" }
        _onlineLobby.value = OnlineLobbyState(
            active = true,
            isQuickMatch = false,
            isHost = true,
            roomCode = code,
            statusText = "Підключення…",
            choosingHero = true,
            me = OnlinePlayerInfo(name = defaultName, hero = _selectedHero.value, ready = false),
            botsCount = 2
        )
        _screen.value = AppScreen.ONLINE_LOBBY
        net.connect(code)
    }

    fun startQuickMatch() {
        remoteRaceReady = false
        val defaultName = _settings.value.nick.ifBlank { "Гравець" }
        _onlineLobby.value = OnlineLobbyState(
            active = true,
            isQuickMatch = true,
            isHost = false,
            roomCode = "",
            statusText = "Пошук суперника…",
            choosingHero = true,
            me = OnlinePlayerInfo(name = defaultName, hero = _selectedHero.value, ready = false),
            botsCount = 2
        )
        _screen.value = AppScreen.ONLINE_LOBBY
        net.connect(null)
    }

    fun confirmOnlineHero(hero: HeroType, name: String) {
        _selectedHero.value = hero
        setNickname(name)
        _onlineLobby.update {
            it.copy(
                choosingHero = false,
                me = OnlinePlayerInfo(name = name, hero = hero, ready = true)
            )
        }
        broadcastLobbyState()
    }

    fun changeOnlineHero() {
        _onlineLobby.update {
            it.copy(choosingHero = true, me = it.me.copy(ready = false))
        }
        broadcastLobbyState()
    }

    fun setOnlineBots(count: Int) {
        val max = if (_onlineLobby.value.other != null) 4 else 5
        _onlineLobby.update { it.copy(botsCount = count.coerceIn(0, max)) }
        broadcastLobbyState()
    }

    fun startOnlineRace() {
        val lob = _onlineLobby.value
        if (!lob.isHost) return
        net.sendGo(lob.botsCount)
        launchOnlineRaceInternal()
    }

    private fun launchOnlineRaceInternal() {
        val lob = _onlineLobby.value
        val hasOpponent = lob.other != null
        _previewOnly.value = false
        _editingLayout.value = false
        _backConfirmAsked.value = false
        _playerInput.value = PlayerInputState()
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            _screen.value = AppScreen.LOADING_RACE
            _splashProgress.value = 0f
            repeat(18) { i ->
                delay(45L)
                _splashProgress.value = (i + 1) / 18f
            }
            val s = _settings.value
            val hero = lob.me.hero ?: _selectedHero.value
            val diff = _difficulty.value
            engine.startRace(
                hero = hero,
                botsCount = lob.botsCount,
                difficulty = diff,
                diffLevelPct = s.diffLevels[diff.label] ?: 50,
                laps = s.laps,
                online = true,
                remoteName = lob.other?.name?.ifBlank { "Суперник" },
                remoteHero = lob.other?.hero,
                bestLap = s.bestLapSec,
                previewOnly = false,
                drone = false
            )
            localRaceInProgress = true
            net.sendReadyForRace()

            if (hasOpponent && !remoteRaceReady) {
                _onlineLobby.update { it.copy(waitingForOpponentAtGate = true) }
                engine.holdAtGateForOpponent(true)
                gateWaitJob?.cancel()
                gateWaitJob = viewModelScope.launch {
                    delay(12_000L)
                    if (_onlineLobby.value.waitingForOpponentAtGate) {
                        _onlineLobby.update { it.copy(waitingForOpponentAtGate = false) }
                        engine.holdAtGateForOpponent(false)
                    }
                }
            }
            _raceSnapshot.value = engine.snapshot(false, lob.latencyMs)
            _screen.value = AppScreen.RACE
        }
    }

    fun leaveOnlineLobby() {
        net.sendBye()
        net.disconnect()
        _onlineLobby.value = OnlineLobbyState()
        remoteRaceReady = false
        backToMainMenu()
    }

    fun buildInviteText(): String {
        val code = _onlineLobby.value.roomCode.ifBlank { "LOBBY" }
        return "Приєднуйся до перегонів у Neon Race! Кімната: $code"
    }

    private fun broadcastLobbyState() {
        val lob = _onlineLobby.value
        if (!lob.active) return
        net.sendLobbyState(lob.isHost, lob.me, lob.botsCount)
    }

    // In-Race Controls & Actions
    fun updateInput(transform: (PlayerInputState) -> PlayerInputState) {
        _playerInput.update(transform)
    }

    fun addLookDelta(dx: Float, dy: Float) {
        engine.addLookDelta(dx, dy, _settings.value.sensitivity)
    }

    fun onSlotTap(item: ItemType) {
        engine.activateSlot(item)
    }

    fun toggleCameraView() {
        engine.toggleCamera()
    }

    fun setRearView(rear: Boolean) {
        _playerInput.update { it.copy(rearView = rear) }
    }

    fun scaleSpeedo(delta: Int) {
        val s = _settings.value
        val updated = if (engine.cameraView.isThirdPerson) {
            s.copy(speedoScaleTp = (s.speedoScaleTp + delta).coerceIn(0, 5))
        } else {
            s.copy(speedoScaleFp = (s.speedoScaleFp + delta).coerceIn(0, 5))
        }
        updateSettings(updated)
    }

    fun toggleMute() {
        updateSettings(_settings.value.copy(soundMuted = !_settings.value.soundMuted))
    }

    fun toggleTargetInfo() {
        updateSettings(_settings.value.copy(showTargetInfo = !_settings.value.showTargetInfo))
    }

    fun toggleJoystick() {
        updateSettings(_settings.value.copy(useJoystick = !_settings.value.useJoystick))
    }

    fun toggleEditingLayout() {
        _editingLayout.value = !_editingLayout.value
    }

    fun resetSettings() {
        val keepNick = _settings.value.nick
        val keepBest = _settings.value.bestLapSec
        updateSettings(HudSettings(nick = keepNick, bestLapSec = keepBest))
    }

    fun requestRaceBack() {
        if (_editingLayout.value) {
            _editingLayout.value = false
            if (_previewOnly.value) {
                backToMainMenu()
            }
            return
        }
        if (_backConfirmAsked.value) {
            backConfirmJob?.cancel()
            _backConfirmAsked.value = false
            if (engine.isOnline) leaveOnlineLobby() else backToMainMenu()
        } else {
            _backConfirmAsked.value = true
            backConfirmJob?.cancel()
            backConfirmJob = viewModelScope.launch {
                delay(2200L)
                _backConfirmAsked.value = false
            }
        }
    }

    fun toggleMapMode() = engine.toggleMapMode()
    fun toggleTopDownMap() = engine.toggleTopDownMap()

    // Drone actions
    fun toggleDroneScan() = engine.toggleDroneScan()
    fun cycleDroneVision() = engine.cycleDroneVision()
    fun selectDroneTarget(category: String?) = engine.selectDroneTarget(category)
    fun toggleDroneHud() {
        engine.droneHudHidden = !engine.droneHudHidden
    }
    fun resetDrone() = engine.resetDrone()

    fun stepFrame(dt: Float, screenW: Float, screenH: Float) {
        val curScreen = _screen.value
        if (curScreen != AppScreen.RACE && curScreen != AppScreen.DRONE) return

        val input = _playerInput.value
        engine.step(
            dtRaw = dt,
            input = input,
            settings = _settings.value,
            screenW = screenW,
            screenH = screenH,
            sendNetState = if (engine.isOnline) { s, side, vs, tr, bat, fin ->
                net.sendRaceState(s, side, vs, tr, bat, fin)
            } else null
        )

        if (curScreen == AppScreen.RACE) {
            _raceSnapshot.value = engine.snapshot(input.rearView, _onlineLobby.value.latencyMs)
        } else {
            _droneTelemetry.value = engine.droneTelemetry
        }
        _frameTick.value += 1L
    }

    private fun generateRoomCode(): String {
        val chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return (1..5).map { chars.random() }.joinToString("")
    }

    override fun onCleared() {
        super.onCleared()
        gateWaitJob?.cancel()
        backConfirmJob?.cancel()
        loadJob?.cancel()
        sound.stop()
        net.disconnect()
    }
}

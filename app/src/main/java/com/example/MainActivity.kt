package com.example

import android.content.Intent
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.ViewModelProvider
import com.example.model.AppScreen
import com.example.ui.NeonRaceViewModel
import com.example.ui.components.RaceCanvas
import com.example.ui.components.RaceHudOverlay
import com.example.ui.screens.DroneHudOverlay
import com.example.ui.screens.HeroSelectScreen
import com.example.ui.screens.MainMenuScreen
import com.example.ui.screens.OnlineLobbyScreen
import com.example.ui.screens.SoloSetupScreen
import com.example.ui.screens.SplashScreen
import com.example.ui.screens.TutorialOverlay
import com.example.ui.theme.NeonRaceTheme

class MainActivity : ComponentActivity() {

    private lateinit var viewModel: NeonRaceViewModel

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val insetsController = WindowCompat.getInsetsController(window, window.decorView)
        insetsController.isAppearanceLightStatusBars = false
        insetsController.isAppearanceLightNavigationBars = false
        insetsController.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        insetsController.hide(WindowInsetsCompat.Type.systemBars())

        viewModel = ViewModelProvider(
            this,
            ViewModelProvider.AndroidViewModelFactory.getInstance(application)
        )[NeonRaceViewModel::class.java]

        setContent {
            NeonRaceTheme {
                NeonRaceApp(viewModel = viewModel)
            }
        }
    }

    override fun onResume() {
        super.onResume()
        viewModel.startAudio()
    }

    override fun onPause() {
        super.onPause()
        viewModel.stopAudio()
    }
}

@Composable
private fun NeonRaceApp(viewModel: NeonRaceViewModel) {
    val context = LocalContext.current
    val screen by viewModel.screen.collectAsState()
    val splashProgress by viewModel.splashProgress.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val selectedHero by viewModel.selectedHero.collectAsState()
    val botsCount by viewModel.botsCount.collectAsState()
    val difficulty by viewModel.difficulty.collectAsState()
    val onlineLobby by viewModel.onlineLobby.collectAsState()
    val raceSnapshot by viewModel.raceSnapshot.collectAsState()
    val droneTelemetry by viewModel.droneTelemetry.collectAsState()
    val tutorialOpen by viewModel.tutorialOpen.collectAsState()
    val editingLayout by viewModel.editingLayout.collectAsState()
    val backConfirmAsked by viewModel.backConfirmAsked.collectAsState()
    val playerInput by viewModel.playerInput.collectAsState()
    val frameTick by viewModel.frameTick.collectAsState()

    val cityDensity = viewModel.currentCityDensity()

    // Back button handling across all secondary screens
    BackHandler(enabled = tutorialOpen) {
        viewModel.setTutorialOpen(false)
    }
    BackHandler(enabled = !tutorialOpen && screen == AppScreen.SOLO_SETUP) {
        viewModel.backToMainMenu()
    }
    BackHandler(enabled = !tutorialOpen && screen == AppScreen.HERO_SELECT) {
        viewModel.openSoloSetup()
    }
    BackHandler(enabled = !tutorialOpen && screen == AppScreen.ONLINE_LOBBY) {
        viewModel.leaveOnlineLobby()
    }
    BackHandler(enabled = !tutorialOpen && screen == AppScreen.RACE) {
        viewModel.requestRaceBack()
    }
    BackHandler(enabled = !tutorialOpen && screen == AppScreen.DRONE) {
        viewModel.backToMainMenu()
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val density = LocalDensity.current
        val screenWPx = with(density) { maxWidth.toPx() }
        val screenHPx = with(density) { maxHeight.toPx() }

        // 60 FPS frame ticker when racing or flying drone
        LaunchedEffect(screen, screenWPx, screenHPx) {
            if (screen != AppScreen.RACE && screen != AppScreen.DRONE) return@LaunchedEffect
            var lastNanos = 0L
            while (true) {
                withFrameNanos { now ->
                    if (lastNanos != 0L) {
                        val dt = ((now - lastNanos) / 1_000_000_000f).coerceIn(0.001f, 0.05f)
                        viewModel.stepFrame(dt, screenWPx, screenHPx)
                    }
                    lastNanos = now
                }
            }
        }

        when (screen) {
            AppScreen.SPLASH -> {
                SplashScreen(
                    progress = splashProgress,
                    heroArt = null,
                    isRaceLoading = false
                )
            }

            AppScreen.LOADING_RACE -> {
                SplashScreen(
                    progress = splashProgress,
                    heroArt = selectedHero,
                    isRaceLoading = true
                )
            }

            AppScreen.MAIN_MENU -> {
                MainMenuScreen(
                    settings = settings,
                    cityDensity = cityDensity,
                    onPlaySolo = { viewModel.openSoloSetup() },
                    onCreateRoom = { viewModel.createOnlineRoom() },
                    onQuickMatch = { viewModel.startQuickMatch() },
                    onOpenLayoutEditor = { viewModel.openLayoutEditorFromMenu() },
                    onCycleCity = { viewModel.cycleCityDensity() },
                    onOpenTutorial = { viewModel.setTutorialOpen(true) },
                    onOpenDrone = { viewModel.startDroneMode() },
                    onUpdateSettings = { viewModel.updateSettings(it) }
                )
            }

            AppScreen.SOLO_SETUP -> {
                SoloSetupScreen(
                    botsCount = botsCount,
                    lapsCount = settings.laps,
                    difficulty = difficulty,
                    diffLevels = settings.diffLevels,
                    maxBots = 5,
                    onBotsChange = { viewModel.setBotsCount(it) },
                    onLapsChange = { viewModel.setLapsCount(it) },
                    onDifficultyChange = { viewModel.setDifficulty(it) },
                    onDiffLevelChange = { label, pct -> viewModel.setDiffLevel(label, pct) },
                    onNext = { viewModel.openHeroSelect() },
                    onBack = { viewModel.backToMainMenu() }
                )
            }

            AppScreen.HERO_SELECT -> {
                HeroSelectScreen(
                    selectedHero = selectedHero,
                    nickname = settings.nick,
                    onHeroChange = { viewModel.setSelectedHero(it) },
                    onNickChange = { viewModel.setNickname(it) },
                    onStart = { viewModel.startSoloRace() },
                    onBack = { viewModel.openSoloSetup() }
                )
            }

            AppScreen.ONLINE_LOBBY -> {
                OnlineLobbyScreen(
                    lobby = onlineLobby,
                    defaultNick = settings.nick,
                    defaultHero = selectedHero,
                    onHeroConfirmed = { hero, name -> viewModel.confirmOnlineHero(hero, name) },
                    onChangeHero = { viewModel.changeOnlineHero() },
                    onBotsChange = { viewModel.setOnlineBots(it) },
                    onInvite = {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_TEXT, viewModel.buildInviteText())
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Запросити друга"))
                    },
                    onStartRace = { viewModel.startOnlineRace() },
                    onLeave = { viewModel.leaveOnlineLobby() }
                )
            }

            AppScreen.RACE -> {
                Box(modifier = Modifier.fillMaxSize()) {
                    RaceCanvas(
                        engine = viewModel.engine,
                        frameTick = frameTick,
                        cityDensity = cityDensity,
                        rearView = playerInput.rearView,
                        modifier = Modifier
                            .fillMaxSize()
                            .pointerInput(editingLayout) {
                                if (!editingLayout) {
                                    detectDragGestures { change, dragAmount ->
                                        change.consume()
                                        viewModel.addLookDelta(dragAmount.x, dragAmount.y)
                                    }
                                }
                            }
                    )
                    RaceHudOverlay(
                        engine = viewModel.engine,
                        snapshot = raceSnapshot,
                        settings = settings,
                        editingLayout = editingLayout,
                        backConfirmAsked = backConfirmAsked,
                        onInputUpdate = { transform -> viewModel.updateInput(transform) },
                        onSlotTap = { viewModel.onSlotTap(it) },
                        onToggleView = { viewModel.toggleCameraView() },
                        onToggleRear = { viewModel.setRearView(it) },
                        onScaleSpeedo = { viewModel.scaleSpeedo(it) },
                        onToggleMute = { viewModel.toggleMute() },
                        onToggleInfo = { viewModel.toggleTargetInfo() },
                        onToggleJoystick = { viewModel.toggleJoystick() },
                        onToggleEdit = { viewModel.toggleEditingLayout() },
                        onBackClick = { viewModel.requestRaceBack() },
                        onToggleMapMode = { viewModel.toggleMapMode() },
                        onToggleTopDownMap = { viewModel.toggleTopDownMap() },
                        onSettingsUpdate = { viewModel.updateSettings(it) },
                        onResetSettings = { viewModel.resetSettings() },
                        onRestart = { viewModel.restartRace() },
                        onExitRace = {
                            if (viewModel.engine.isOnline) viewModel.leaveOnlineLobby()
                            else viewModel.backToMainMenu()
                        },
                        isOnline = viewModel.engine.isOnline
                    )
                }
            }

            AppScreen.DRONE -> {
                Box(modifier = Modifier.fillMaxSize()) {
                    RaceCanvas(
                        engine = viewModel.engine,
                        frameTick = frameTick,
                        cityDensity = cityDensity,
                        rearView = false,
                        modifier = Modifier
                            .fillMaxSize()
                            .pointerInput(Unit) {
                                detectDragGestures { change, dragAmount ->
                                    change.consume()
                                    viewModel.addLookDelta(dragAmount.x, dragAmount.y)
                                }
                            }
                    )
                    DroneHudOverlay(
                        telemetry = droneTelemetry,
                        onInputUpdate = { transform -> viewModel.updateInput(transform) },
                        onToggleScan = { viewModel.toggleDroneScan() },
                        onCycleVision = { viewModel.cycleDroneVision() },
                        onSelectTarget = { viewModel.selectDroneTarget(it) },
                        onToggleHud = { viewModel.toggleDroneHud() },
                        onReset = { viewModel.resetDrone() },
                        onExit = { viewModel.backToMainMenu() }
                    )
                }
            }
        }

        if (tutorialOpen) {
            TutorialOverlay(onClose = { viewModel.setTutorialOpen(false) })
        }
    }
}

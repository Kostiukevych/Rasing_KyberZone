package com.example.ui.screens

import android.content.res.Configuration
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.model.CityDensity
import com.example.model.Difficulty
import com.example.model.DroneTelemetry
import com.example.model.HeroType
import com.example.model.HudSettings
import com.example.model.OnlineLobbyState
import com.example.model.PlayerInputState
import com.example.ui.components.CyberButton
import com.example.ui.components.CyberHudIconButton
import com.example.ui.components.CyberPanel
import com.example.ui.components.NeonTitleText
import com.example.ui.components.ReticlePreviewCanvas
import com.example.ui.theme.NeonAmber
import com.example.ui.theme.NeonCyan
import com.example.ui.theme.NeonCyanMuted
import com.example.ui.theme.NeonCyanSoft
import com.example.ui.theme.NeonLime
import com.example.ui.theme.NeonMagenta
import com.example.ui.theme.NeonText
import com.example.ui.theme.NeonViolet
import com.example.ui.theme.PanelSolid
import com.example.ui.theme.VoidAbyss
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

@Composable
fun SplashScreen(
    progress: Float,
    heroArt: HeroType? = null,
    isRaceLoading: Boolean = false
) {
    val isLandscape = LocalConfiguration.current.orientation == Configuration.ORIENTATION_LANDSCAPE
    val bgRes = when (heroArt) {
        HeroType.BLUE -> if (isLandscape) R.drawable.img_blue_w else R.drawable.img_blue
        HeroType.VIOLET -> if (isLandscape) R.drawable.img_violet_w else R.drawable.img_violet
        null -> if (isLandscape) R.drawable.img_splash_w else R.drawable.img_splash
    }
    val inf = rememberInfiniteTransition(label = "hover")
    val hoverY by inf.animateFloat(
        initialValue = 0f,
        targetValue = -4f,
        animationSpec = infiniteRepeatable(tween(240), RepeatMode.Reverse),
        label = "riderHover"
    )
    val flicker by inf.animateFloat(
        initialValue = 0.85f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1300), RepeatMode.Reverse),
        label = "neonFlicker"
    )

    Box(modifier = Modifier.fillMaxSize().background(VoidAbyss)) {
        Image(
            painter = painterResource(id = bgRes),
            contentDescription = "Cyber Zone Splash",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Brush.verticalGradient(listOf(Color(0x4406021A), Color(0x2206021A), Color(0xCC06021A))))
        )
        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .padding(horizontal = 20.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Bottom
        ) {
            if (!isRaceLoading) {
                NeonTitleText(
                    text = "Welcome to Cyber Zone",
                    fontSizeSp = if (isLandscape) 30f else 28f,
                    limeStroke = true,
                    modifier = Modifier.alpha(flicker)
                )
                Spacer(modifier = Modifier.height(6.dp))
                NeonTitleText(
                    text = "Для членів клану naZONE",
                    fontSizeSp = if (isLandscape) 24f else 22f,
                    limeStroke = true,
                    modifier = Modifier.alpha(flicker)
                )
                Spacer(modifier = Modifier.height(64.dp))
            } else {
                Text(
                    text = "Завантаження траси…",
                    color = NeonCyanSoft,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(52.dp))
            }

            // Progress bar with hovering rider sprite
            BoxWithConstraints(
                modifier = Modifier
                    .widthIn(max = 520.dp)
                    .fillMaxWidth(0.9f)
                    .height(84.dp),
                contentAlignment = Alignment.BottomCenter
            ) {
                // Rider positioned accurately along actual bar width
                val clamped = progress.coerceIn(0f, 1f)
                val maxTravel = (maxWidth - 64.dp).coerceAtLeast(0.dp)
                Box(modifier = Modifier.fillMaxWidth().align(Alignment.TopStart)) {
                    Image(
                        painter = painterResource(id = R.drawable.img_rider),
                        contentDescription = "Hover rider",
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .height(64.dp)
                            .align(Alignment.TopStart)
                            .offset(x = maxTravel * clamped, y = hoverY.dp)
                    )
                }
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(14.dp)
                        .clip(RoundedCornerShape(9.dp))
                        .background(Color(0x88000000))
                        .border(1.dp, NeonCyan, RoundedCornerShape(9.dp))
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxHeight()
                            .fillMaxWidth(clamped)
                            .background(Brush.horizontalGradient(listOf(NeonViolet, NeonCyan)))
                    )
                }
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "${(progress * 100f).toInt()}%",
                color = NeonText,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp,
                style = TextStyle(shadow = Shadow(NeonCyan, blurRadius = 10f))
            )
        }
    }
}

@Composable
fun MainMenuScreen(
    settings: HudSettings,
    cityDensity: CityDensity,
    onPlaySolo: () -> Unit,
    onCreateRoom: () -> Unit,
    onQuickMatch: () -> Unit,
    onOpenLayoutEditor: () -> Unit,
    onCycleCity: () -> Unit,
    onOpenTutorial: () -> Unit,
    onOpenDrone: () -> Unit,
    onUpdateSettings: (HudSettings) -> Unit
) {
    var drawerOpen by remember { mutableStateOf(false) }

    Box(modifier = Modifier.fillMaxSize().background(VoidAbyss)) {
        Image(
            painter = painterResource(id = R.drawable.img_city),
            contentDescription = "Cyber city background",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize()
        )
        Box(modifier = Modifier.fillMaxSize().background(Color(0x5506021A)))

        // Main menu column
        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            NeonTitleText(text = "NEON RACE", fontSizeSp = 40f)
            Spacer(modifier = Modifier.height(22.dp))
            Column(verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                CyberButton(text = "Грати самому", onClick = onPlaySolo, testTag = "menu_solo_button")
                CyberButton(text = "Створити кімнату", onClick = onCreateRoom, testTag = "menu_create_room_button")
                CyberButton(text = "⚡ Швидка гра онлайн", onClick = onQuickMatch, testTag = "menu_quick_match_button")
                CyberButton(text = "🛠 Кнопки та спідометр", onClick = onOpenLayoutEditor, testTag = "menu_layout_button")
                CyberButton(
                    text = cityDensity.label,
                    onClick = onCycleCity,
                    selected = cityDensity != CityDensity.SPARSE,
                    testTag = "menu_city_button"
                )
                CyberButton(text = "🎓 Ознайомлення з геймплеєм", onClick = onOpenTutorial, testTag = "menu_tutorial_button")
            }
        }

        // Top-right Burger Menu button
        CyberHudIconButton(
            text = "☰",
            onClick = { drawerOpen = true },
            modifier = Modifier
                .align(Alignment.TopEnd)
                .safeDrawingPadding()
                .padding(12.dp),
            testTag = "menu_burger_button"
        )

        // Side Settings Drawer
        AnimatedVisibility(
            visible = drawerOpen,
            enter = slideInHorizontally(initialOffsetX = { it }),
            exit = slideOutHorizontally(targetOffsetX = { it }),
            modifier = Modifier.align(Alignment.CenterEnd)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxHeight()
                    .width(300.dp)
                    .background(PanelSolid)
                    .border(1.5.dp, NeonCyan)
                    .safeDrawingPadding()
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text("Розмір прицілу", color = NeonText, fontWeight = FontWeight.Bold)
                Slider(
                    value = settings.reticleSize,
                    onValueChange = { onUpdateSettings(settings.copy(reticleSize = it)) },
                    valueRange = 40f..250f,
                    colors = SliderDefaults.colors(thumbColor = NeonCyan, activeTrackColor = NeonViolet)
                )
                Text("Прозорість прицілу", color = NeonText, fontWeight = FontWeight.Bold)
                Slider(
                    value = settings.reticleOpacity,
                    onValueChange = { onUpdateSettings(settings.copy(reticleOpacity = it)) },
                    valueRange = 5f..100f,
                    colors = SliderDefaults.colors(thumbColor = NeonCyan, activeTrackColor = NeonViolet)
                )
                ReticlePreviewCanvas(
                    color = Color.hsl(settings.reticleHue, 1f, 0.65f),
                    radiusPx = 42f * (settings.reticleSize / 100f).coerceIn(0.4f, 1.8f),
                    alpha = (settings.reticleOpacity / 100f).coerceIn(0.1f, 1f),
                    modifier = Modifier.size(140.dp)
                )
                CyberButton(text = "🛸 Режим дрона", onClick = { drawerOpen = false; onOpenDrone() }, minWidth = 220.dp, testTag = "drawer_drone_button")
                CyberButton(text = "Розставити кнопки", onClick = { drawerOpen = false; onOpenLayoutEditor() }, minWidth = 220.dp, testTag = "drawer_layout_button")
                CyberButton(text = "Закрити", onClick = { drawerOpen = false }, minWidth = 220.dp, testTag = "drawer_close_button")
            }
        }
    }
}

@Composable
fun SoloSetupScreen(
    botsCount: Int,
    lapsCount: Int,
    difficulty: Difficulty,
    diffLevels: Map<String, Int>,
    maxBots: Int = 5,
    onBotsChange: (Int) -> Unit,
    onLapsChange: (Int) -> Unit,
    onDifficultyChange: (Difficulty) -> Unit,
    onDiffLevelChange: (String, Int) -> Unit,
    onNext: () -> Unit,
    onBack: () -> Unit
) {
    Box(modifier = Modifier.fillMaxSize().background(VoidAbyss)) {
        Image(painterResource(R.drawable.img_city), contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
        Box(modifier = Modifier.fillMaxSize().background(Color(0x6606021A)))

        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            CyberPanel(modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth()) {
                Text("Боти", color = NeonCyanSoft, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (n in 0..maxBots) {
                        CyberButton(
                            text = "$n",
                            onClick = { onBotsChange(n) },
                            selected = botsCount == n,
                            minWidth = 48.dp,
                            compact = true,
                            testTag = "bots_$n"
                        )
                    }
                }
                Text("Кола", color = NeonCyanSoft, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (n in 1..5) {
                        CyberButton(
                            text = "$n",
                            onClick = { onLapsChange(n) },
                            selected = lapsCount == n,
                            minWidth = 48.dp,
                            compact = true,
                            testTag = "laps_$n"
                        )
                    }
                }
                Text("Складність", color = NeonCyanSoft, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                Difficulty.entries.forEach { d ->
                    val pct = diffLevels[d.label] ?: 50
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        CyberButton(
                            text = d.label,
                            onClick = { onDifficultyChange(d) },
                            selected = difficulty == d,
                            minWidth = 120.dp,
                            compact = true
                        )
                        Slider(
                            value = pct.toFloat(),
                            onValueChange = {
                                onDiffLevelChange(d.label, it.roundToInt())
                                if (difficulty != d) onDifficultyChange(d)
                            },
                            valueRange = 0f..100f,
                            modifier = Modifier.weight(1f),
                            colors = SliderDefaults.colors(thumbColor = Color.White, activeTrackColor = NeonViolet)
                        )
                        Text("$pct%", color = NeonCyanSoft, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.width(38.dp))
                    }
                }
            }
            Spacer(modifier = Modifier.height(16.dp))
            CyberButton(text = "Далі", onClick = onNext, testTag = "solo_next_button")
            Spacer(modifier = Modifier.height(10.dp))
            CyberButton(text = "Назад", onClick = onBack, testTag = "solo_back_button")
        }
    }
}

@Composable
fun HeroSelectScreen(
    selectedHero: HeroType,
    nickname: String,
    onHeroChange: (HeroType) -> Unit,
    onNickChange: (String) -> Unit,
    onStart: () -> Unit,
    onBack: () -> Unit
) {
    Box(modifier = Modifier.fillMaxSize().background(VoidAbyss)) {
        Image(painterResource(R.drawable.img_city), contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
        Box(modifier = Modifier.fillMaxSize().background(Color(0x6606021A)))

        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            NeonTitleText(text = "ГЕРОЙ", fontSizeSp = 34f)
            Spacer(modifier = Modifier.height(16.dp))
            Row(
                horizontalArrangement = Arrangement.spacedBy(16.dp),
                modifier = Modifier.widthIn(max = 520.dp)
            ) {
                HeroType.entries.forEach { hero ->
                    val res = if (hero == HeroType.BLUE) R.drawable.img_blue else R.drawable.img_violet
                    val sel = hero == selectedHero
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(14.dp))
                            .border(if (sel) 3.dp else 1.5.dp, if (sel) NeonMagenta else NeonCyan.copy(alpha = 0.5f), RoundedCornerShape(14.dp))
                            .background(Color(0x880A0530))
                            .clickable { onHeroChange(hero) }
                            .padding(6.dp)
                    ) {
                        Image(
                            painter = painterResource(id = res),
                            contentDescription = hero.label,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(220.dp)
                                .clip(RoundedCornerShape(10.dp))
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(hero.label, color = if (sel) NeonMagenta else NeonCyanSoft, fontWeight = FontWeight.Bold)
                    }
                }
            }
            Spacer(modifier = Modifier.height(18.dp))
            Box(
                modifier = Modifier
                    .widthIn(max = 300.dp)
                    .fillMaxWidth()
                    .background(Color(0xCC08041E), RoundedCornerShape(10.dp))
                    .border(2.dp, NeonLime, RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                contentAlignment = Alignment.Center
            ) {
                BasicTextField(
                    value = nickname,
                    onValueChange = { if (it.length <= 12) onNickChange(it) },
                    singleLine = true,
                    cursorBrush = SolidColor(NeonLime),
                    textStyle = TextStyle(color = NeonLime, fontWeight = FontWeight.Bold, fontSize = 18.sp, textAlign = TextAlign.Center),
                    decorationBox = { inner ->
                        if (nickname.isEmpty()) {
                            Text("Введіть своє імʼя", color = NeonLime.copy(alpha = 0.5f), fontWeight = FontWeight.Bold, fontSize = 16.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
                        }
                        inner()
                    },
                    modifier = Modifier.fillMaxWidth().testTag("nick_input")
                )
            }
            Spacer(modifier = Modifier.height(16.dp))
            CyberButton(text = "Старт", onClick = onStart, testTag = "hero_start_button")
            Spacer(modifier = Modifier.height(10.dp))
            CyberButton(text = "Назад", onClick = onBack, testTag = "hero_back_button")
        }
    }
}

@Composable
fun OnlineLobbyScreen(
    lobby: OnlineLobbyState,
    defaultNick: String,
    defaultHero: HeroType,
    onHeroConfirmed: (HeroType, String) -> Unit,
    onChangeHero: () -> Unit,
    onBotsChange: (Int) -> Unit,
    onInvite: () -> Unit,
    onStartRace: () -> Unit,
    onLeave: () -> Unit
) {
    var pickHero by remember(lobby.choosingHero) { mutableStateOf(lobby.me.hero ?: defaultHero) }
    var nameInput by remember(lobby.choosingHero) { mutableStateOf(lobby.me.name.ifBlank { defaultNick }) }

    val inf = rememberInfiniteTransition(label = "lobbySky")
    val skyT by inf.animateFloat(0f, 100f, infiniteRepeatable(tween(40000, easing = LinearEasing)), label = "skyT")

    Box(modifier = Modifier.fillMaxSize().background(Color(0xFF030617))) {
        // Animated Space Sky background matching lobby.js
        Canvas(modifier = Modifier.fillMaxSize()) {
            val cx = size.width * 0.5f
            val cy = size.height * 0.5f
            for (i in 0 until 120) {
                val a = i * 2.4f + skyT * 0.08f
                val r = ((i * 37) % 100) / 100f * size.maxDimension * 0.6f
                val sx = cx + cos(a) * r
                val sy = cy + sin(a) * r * 0.7f
                drawCircle(
                    color = if (i % 3 == 0) NeonCyan.copy(alpha = 0.7f) else if (i % 5 == 0) NeonViolet.copy(alpha = 0.7f) else Color.White.copy(alpha = 0.65f),
                    radius = (i % 3 + 1).toFloat(),
                    center = Offset(sx, sy)
                )
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            if (lobby.isQuickMatch && lobby.roomCode.isBlank()) {
                NeonTitleText(text = "ШВИДКА ГРА", fontSizeSp = 28f)
                Spacer(modifier = Modifier.height(10.dp))
                Text(lobby.statusText, color = NeonCyanSoft, fontSize = 14.sp)
                Spacer(modifier = Modifier.height(10.dp))
                Text("Шукаємо кімнату…", color = NeonText)
                Spacer(modifier = Modifier.height(20.dp))
                CyberButton(text = "Вийти", onClick = onLeave)
            } else if (lobby.choosingHero) {
                NeonTitleText(text = "ОБЕРИ ТРАНСПОРТ", fontSizeSp = 26f)
                Text(lobby.statusText, color = NeonCyanSoft, fontSize = 13.sp, modifier = Modifier.padding(vertical = 6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.widthIn(max = 460.dp)) {
                    HeroType.entries.forEach { hero ->
                        val res = if (hero == HeroType.BLUE) R.drawable.img_blue else R.drawable.img_violet
                        val sel = pickHero == hero
                        Image(
                            painter = painterResource(res),
                            contentDescription = hero.label,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .weight(1f)
                                .height(190.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(if (sel) 3.dp else 1.dp, if (sel) NeonMagenta else NeonCyan, RoundedCornerShape(12.dp))
                                .clickable { pickHero = hero }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(14.dp))
                Box(
                    modifier = Modifier
                        .widthIn(max = 280.dp)
                        .fillMaxWidth()
                        .background(Color(0xCC0A0530), RoundedCornerShape(10.dp))
                        .border(2.dp, NeonCyan, RoundedCornerShape(10.dp))
                        .padding(12.dp)
                ) {
                    BasicTextField(
                        value = nameInput,
                        onValueChange = { if (it.length <= 14) nameInput = it },
                        singleLine = true,
                        cursorBrush = SolidColor(NeonCyan),
                        textStyle = TextStyle(color = NeonText, fontWeight = FontWeight.Bold, fontSize = 16.sp, textAlign = TextAlign.Center),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
                Spacer(modifier = Modifier.height(14.dp))
                CyberButton(text = "Готовий", onClick = { onHeroConfirmed(pickHero, nameInput.trim().ifBlank { "Гравець" }) })
                Spacer(modifier = Modifier.height(10.dp))
                CyberButton(text = "Вийти", onClick = onLeave)
            } else {
                NeonTitleText(text = "КІМНАТА ${lobby.roomCode}", fontSizeSp = 28f)
                Text(lobby.statusText, color = NeonCyanSoft, fontSize = 13.sp, modifier = Modifier.padding(vertical = 6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.widthIn(max = 520.dp).fillMaxWidth()) {
                    LobbyPlayerCard("Ти", lobby.me, Modifier.weight(1f))
                    LobbyPlayerCard("Друг", lobby.other, Modifier.weight(1f))
                }
                Spacer(modifier = Modifier.height(14.dp))
                val maxBots = if (lobby.other != null) 4 else 5
                Text("Боти: ${if (lobby.isHost) "" else lobby.botsCount}", color = NeonText, fontWeight = FontWeight.Bold)
                if (lobby.isHost) {
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(vertical = 8.dp)) {
                        for (n in 0..maxBots) {
                            CyberButton(text = "$n", onClick = { onBotsChange(n) }, selected = lobby.botsCount == n, minWidth = 48.dp, compact = true)
                        }
                    }
                    val allReady = lobby.me.ready && (lobby.other == null || lobby.other.ready)
                    CyberButton(text = "Запросити друга", onClick = onInvite)
                    Spacer(modifier = Modifier.height(8.dp))
                    CyberButton(text = "Транспорт та імʼя", onClick = onChangeHero)
                    Spacer(modifier = Modifier.height(8.dp))
                    CyberButton(text = "Старт", onClick = onStartRace, enabled = allReady)
                } else {
                    Text("Чекаємо, поки творець кімнати натисне «Старт»", color = NeonCyanMuted, textAlign = TextAlign.Center, modifier = Modifier.padding(vertical = 10.dp))
                }
                Spacer(modifier = Modifier.height(8.dp))
                CyberButton(text = "Вийти", onClick = onLeave)
            }
        }
    }
}

@Composable
private fun LobbyPlayerCard(label: String, info: com.example.model.OnlinePlayerInfo?, modifier: Modifier = Modifier) {
    CyberPanel(modifier = modifier) {
        Text(label, color = NeonCyanSoft, fontWeight = FontWeight.Bold)
        if (info?.ready == true && info.hero != null) {
            val res = if (info.hero == HeroType.BLUE) R.drawable.img_blue else R.drawable.img_violet
            Image(painterResource(res), contentDescription = info.hero.label, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxWidth().height(140.dp).clip(RoundedCornerShape(8.dp)))
        } else {
            Box(modifier = Modifier.fillMaxWidth().height(140.dp).background(Color(0x44000000), RoundedCornerShape(8.dp)), contentAlignment = Alignment.Center) {
                Text(if (info == null) "⚪" else "🟢", fontSize = 36.sp)
            }
        }
        Text(info?.name?.ifBlank { "Гравець" } ?: "Очікуємо…", color = NeonText, fontWeight = FontWeight.Bold, maxLines = 1)
        Text(
            text = when {
                info == null -> "⚪ очікуємо"
                info.ready -> "✅ готовий"
                else -> "🟢 онлайн, не готовий"
            },
            color = NeonCyanMuted,
            fontSize = 12.sp
        )
    }
}

@Composable
fun TutorialOverlay(onClose: () -> Unit) {
    var pageIdx by remember { mutableIntStateOf(0) }
    val pages = listOf(
        "Суть гри" to listOf(
            "Перегони на мотоциклах. Мета: фінішувати першим.",
            "Стеж за зарядом батареї: повного вистачає рівно на 2 кола.",
            "Підбирай предмети в голокубах, наїжджаючи на них."
        ),
        "Керування" to listOf(
            "◀ ▶ — Поворот ліворуч і праворуч.",
            "ГАЗ — розгін.",
            "ГАЛЬМО — сповільнення.",
            "НІТРО — ривок швидкості.",
            "ВОГОНЬ — постріл по суперниках.",
            "🕹 — перемикає стрілки на джойстик і назад."
        ),
        "Нижній ряд: предмети" to listOf(
            "Ракета — постріл по супернику попереду.",
            "Щит — захищає від удару.",
            "Масло — лишає слизьку пляму позаду для переслідувачів.",
            "Лазер — постріл променем по супернику.",
            "NOS — нітро, різкий ривок уперед (+40% на 1 хвилину)."
        ),
        "Кнопки екрана" to listOf(
            "ВИД — вигляд від 1-ї чи 3-ї особи.",
            "ЗАД — тримай, щоб бачити, хто позаду; відпусти, щоб дивитися вперед.",
            "− / + — зменшує або збільшує спідометр.",
            "ⓘ — показати/сховати картку цілі."
        ),
        "Спідометр" to listOf(
            "1 — Швидкість у км/год. Дуга росте, коли тиснеш ГАЗ.",
            "2 — Заряд батареї. Повного вистачає на 2 кола.",
            "3 — Режим їзди (COMFORT / NITRO) та час.",
            "4 — Твій транспорт / кількість збитих суперників.",
            "5 — Найближчий поворот і відстань до нього.",
            "6 — Карта траси (стрілка це ти), нижче відстань і час."
        ),
        "Вид траси зверху" to listOf(
            "1 — Натисни на стрілку біля транспорту на спідометрі: замість нього зʼявиться карта.",
            "2 — Натисни на карту один раз: вигляд траси зміниться на вид зверху.",
            "3 — Щоб повернути звичайний вид, зроби ті самі дії."
        )
    )
    val (title, lines) = pages[pageIdx]

    Box(modifier = Modifier.fillMaxSize().background(Color(0xF2050B1C)), contentAlignment = Alignment.Center) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            NeonTitleText(text = title, fontSizeSp = 24f)
            Spacer(modifier = Modifier.height(14.dp))
            CyberPanel(modifier = Modifier.widthIn(max = 560.dp).fillMaxWidth()) {
                if (pageIdx == 2) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        listOf(R.drawable.ic_item_rocket, R.drawable.ic_item_shield, R.drawable.ic_item_oil, R.drawable.ic_item_laser, R.drawable.btn_nitro).forEach {
                            Image(painterResource(it), contentDescription = null, modifier = Modifier.size(40.dp))
                        }
                    }
                }
                if (pageIdx == 4) {
                    Image(painterResource(R.drawable.img_panel), contentDescription = "Speedometer diagram", contentScale = ContentScale.FillWidth, modifier = Modifier.fillMaxWidth())
                }
                lines.forEach {
                    Text(it, color = NeonCyanSoft, fontSize = 15.sp, modifier = Modifier.fillMaxWidth())
                }
            }
            Spacer(modifier = Modifier.height(16.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                CyberButton(text = "◀ Назад", onClick = { pageIdx-- }, enabled = pageIdx > 0, minWidth = 96.dp, compact = true)
                CyberButton(text = "Закрити", onClick = onClose, minWidth = 96.dp, compact = true)
                CyberButton(text = "Далі ▶", onClick = { pageIdx++ }, enabled = pageIdx < pages.lastIndex, minWidth = 96.dp, compact = true)
            }
        }
    }
}

@Composable
fun DroneHudOverlay(
    telemetry: DroneTelemetry,
    onInputUpdate: ((PlayerInputState) -> PlayerInputState) -> Unit,
    onToggleScan: () -> Unit,
    onCycleVision: () -> Unit,
    onSelectTarget: (String?) -> Unit,
    onToggleHud: () -> Unit,
    onReset: () -> Unit,
    onExit: () -> Unit
) {
    var targetMenuOpen by remember { mutableStateOf(false) }

    Box(modifier = Modifier.fillMaxSize().safeDrawingPadding()) {
        // Exit button always visible
        CyberHudIconButton(
            text = "‹",
            onClick = onExit,
            modifier = Modifier.align(Alignment.TopStart).padding(10.dp),
            testTag = "drone_exit_button"
        )

        if (!telemetry.hudHidden) {
            Column(
                modifier = Modifier.align(Alignment.TopCenter).padding(top = 10.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    "HOLO-DRONE · ALT ${"%.1f".format(telemetry.altitudeM)}m · HDG ${telemetry.headingDeg}° · ${telemetry.speedKmh} km/h · BAT ${telemetry.batteryPct}%",
                    color = Color(0xFF8FF8FF),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    "Об'єктів у кадрі: ${telemetry.objectsInFrame} · Зір: ${telemetry.vision.label}",
                    color = NeonCyanMuted,
                    fontSize = 11.sp
                )
                telemetry.lockedLabel?.let { lbl ->
                    Text(
                        "LOCKED // $lbl · ${telemetry.lockedDistM.roundToInt()} м · ${telemetry.lockedSpeedKmh} км/год",
                        color = Color(0xFFFF3D7F),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
            }
        }

        if (telemetry.toastMessage.isNotEmpty()) {
            Box(
                modifier = Modifier
                    .align(Alignment.Center)
                    .offset(y = (-90).dp)
                    .background(Color(0xDD06202E), RoundedCornerShape(10.dp))
                    .border(1.dp, Color(0xFF2BE8FF), RoundedCornerShape(10.dp))
                    .padding(horizontal = 14.dp, vertical = 6.dp)
            ) {
                Text(telemetry.toastMessage, color = Color(0xFF8FF8FF), fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
        }

        // Dual drone joysticks (Left: Altitude/Yaw, Right: Forward/Pitch)
        if (!telemetry.hudHidden) {
            DroneStick(
                label = "висота / поворот",
                modifier = Modifier.align(Alignment.BottomStart).padding(start = 12.dp, bottom = 72.dp),
                onMove = { jx, jy ->
                    onInputUpdate { it.copy(joyX = jx, nitro = jy > 0.25f, fire = jy < -0.25f) }
                }
            )
            DroneStick(
                label = "нахил / політ",
                modifier = Modifier.align(Alignment.BottomEnd).padding(end = 12.dp, bottom = 72.dp),
                onMove = { _, jy ->
                    onInputUpdate { it.copy(gas = jy > 0.15f, brake = jy < -0.15f) }
                }
            )
        }

        if (targetMenuOpen) {
            Row(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 66.dp)
                    .background(Color(0xEE04121C), RoundedCornerShape(12.dp))
                    .border(1.dp, Color(0xFF2BE8FF), RoundedCornerShape(12.dp))
                    .padding(8.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                listOf("Бот" to "Бот", "Будинок" to "Будинок", "Білборд" to "Білборд", "Вимк" to null).forEach { (lbl, val_) ->
                    CyberHudIconButton(text = lbl, wide = true, onClick = {
                        onSelectTarget(val_)
                        targetMenuOpen = false
                    })
                }
            }
        }

        // Bottom drone action bar
        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(horizontal = 6.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            CyberHudIconButton(text = "Скан", wide = true, borderColor = if (telemetry.scanActive) NeonLime else NeonCyan, onClick = onToggleScan)
            CyberHudIconButton(text = "Ціль", wide = true, borderColor = if (telemetry.targetCategory != null) NeonMagenta else NeonCyan, onClick = { targetMenuOpen = !targetMenuOpen })
            CyberHudIconButton(text = "Зір", wide = true, onClick = onCycleVision)
            CyberHudIconButton(text = "HUD", wide = true, onClick = onToggleHud)
            CyberHudIconButton(text = "↺", onClick = onReset)
        }
    }
}

@Composable
private fun DroneStick(
    label: String,
    modifier: Modifier = Modifier,
    onMove: (Float, Float) -> Unit
) {
    var kx by remember { mutableFloatStateOf(0f) }
    var ky by remember { mutableFloatStateOf(0f) }
    val maxR = 40f
    Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, color = Color(0xAA8FF8FF), fontSize = 10.sp)
        Spacer(modifier = Modifier.height(4.dp))
        Box(
            modifier = Modifier
                .size(110.dp)
                .clip(RoundedCornerShape(55.dp))
                .background(Color(0x5506202E))
                .border(2.dp, Color(0x992BE8FF), RoundedCornerShape(55.dp))
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragEnd = { kx = 0f; ky = 0f; onMove(0f, 0f) },
                        onDragCancel = { kx = 0f; ky = 0f; onMove(0f, 0f) },
                        onDrag = { change, d ->
                            change.consume()
                            kx = (kx + d.x).coerceIn(-maxR, maxR)
                            ky = (ky + d.y).coerceIn(-maxR, maxR)
                            onMove(kx / maxR, -ky / maxR)
                        }
                    )
                },
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .offset { IntOffset(kx.roundToInt(), ky.roundToInt()) }
                    .background(Color(0xAA2BE8FF), RoundedCornerShape(20.dp))
            )
        }
    }
}

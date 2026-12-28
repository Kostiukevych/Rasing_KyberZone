package com.example.net

import com.example.model.HeroType
import com.example.model.OnlinePlayerInfo
import com.example.model.RemoteRaceState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.net.URLEncoder
import java.security.SecureRandom
import java.util.concurrent.TimeUnit
import kotlin.math.min

/**
 * WebSocket multiplayer client matching assets/js/net.js + lobby.js + racenet.js
 * connecting to the Neon Racing Cloudflare Worker server.
 */
class RaceNetClient(
    private val onStatus: (connected: Boolean, text: String) -> Unit,
    private val onWelcome: (room: String, playersCount: Int) -> Unit,
    private val onPlayerJoined: () -> Unit,
    private val onPlayerLeft: () -> Unit,
    private val onLobbyState: (fromHost: Boolean, player: OnlinePlayerInfo, bots: Int) -> Unit,
    private val onLobbyHello: () -> Unit,
    private val onLobbyGo: (bots: Int) -> Unit,
    private val onLobbyBye: () -> Unit,
    private val onRemoteHit: (dmg: Int) -> Unit,
    private val onRemoteReady: () -> Unit,
    private val onRemoteRaceState: (RemoteRaceState) -> Unit,
    private val onLatency: (ms: Int) -> Unit
) {
    companion object {
        const val SERVER_URL = "wss://neon-racing-server.kostiukevych31.workers.dev/ws"
    }

    private val client = OkHttpClient.Builder()
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .pingInterval(20, TimeUnit.SECONDS)
        .build()

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var ws: WebSocket? = null
    private var pingJob: Job? = null
    private var reconnectJob: Job? = null

    private var currentUrl: String = SERVER_URL
    private var manualClose = false
    private var attempt = 0
    private var fails = 0
    private var openedOnce = false
    private var lastStateSentMs = 0L

    private val secret: String = ByteArray(12).also { SecureRandom().nextBytes(it) }
        .joinToString("") { "%02x".format(it) }

    val isOpen: Boolean get() = ws != null && openedOnce

    fun connect(roomCode: String?) {
        disconnect()
        manualClose = false
        attempt = 0
        fails = 0
        currentUrl = if (!roomCode.isNullOrBlank()) {
            "$SERVER_URL?room=${URLEncoder.encode(roomCode, "UTF-8")}"
        } else {
            SERVER_URL
        }
        onStatus(false, "Підключення…")
        openSocket()
    }

    fun updateRoom(roomCode: String) {
        currentUrl = "$SERVER_URL?room=${URLEncoder.encode(roomCode, "UTF-8")}"
    }

    private fun openSocket() {
        val sep = if (currentUrl.contains("?")) "&" else "?"
        val fullUrl = "$currentUrl${sep}k=$secret"
        val req = Request.Builder().url(fullUrl).build()

        ws = client.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                if (ws !== webSocket) return
                openedOnce = true
                attempt = 0
                fails = 0
                onStatus(true, "● Сервер підключено")
                startPingLoop()
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                if (ws !== webSocket) return
                handleMessage(text)
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                if (ws !== webSocket) return
                handleDisconnect()
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                if (ws !== webSocket) return
                handleDisconnect()
            }
        })
    }

    private fun handleDisconnect() {
        pingJob?.cancel()
        val wasOpen = openedOnce
        openedOnce = false
        ws = null
        if (manualClose) return
        if (!wasOpen && ++fails >= 3) {
            onStatus(false, "Кімната заповнена або немає звʼязку з сервером. Пробуємо ще…")
        } else {
            onStatus(false, if (wasOpen) "Звʼязок втрачено, перепідключення…" else "Підключення…")
        }
        scheduleReconnect()
    }

    private fun scheduleReconnect() {
        reconnectJob?.cancel()
        val delayMs = min(1000L shl attempt.coerceAtMost(4), 15000L) + (0..500).random()
        attempt++
        reconnectJob = scope.launch {
            delay(delayMs)
            if (!manualClose && ws == null) openSocket()
        }
    }

    private fun startPingLoop() {
        pingJob?.cancel()
        pingJob = scope.launch {
            while (isActive && !manualClose) {
                delay(15000)
                sendJson(JSONObject().put("type", "ping").put("t", System.currentTimeMillis()))
            }
        }
    }

    private fun handleMessage(raw: String) {
        val m = runCatching { JSONObject(raw) }.getOrNull() ?: return
        when (m.optString("type")) {
            "welcome" -> {
                val room = m.optString("room", "")
                val count = m.optInt("playersCount", 1)
                onWelcome(room, count)
            }
            "player_joined" -> onPlayerJoined()
            "player_left" -> onPlayerLeft()
            "pong" -> {
                val ct = m.optLong("clientT", 0L)
                if (ct > 0L) onLatency((System.currentTimeMillis() - ct).toInt().coerceAtLeast(0))
            }
            "state" -> {
                val p = m.optJSONObject("payload") ?: return
                if (!p.has("s")) return
                onRemoteRaceState(
                    RemoteRaceState(
                        s = p.optDouble("s", 0.0).toFloat(),
                        side = p.optDouble("side", 0.0).toFloat(),
                        vs = p.optDouble("vs", 0.0).toFloat(),
                        tr = p.optDouble("tr", 0.0).toFloat(),
                        bat = p.optDouble("bat", 1.0).toFloat(),
                        fin = p.optInt("fin", 0) == 1,
                        rxNano = System.nanoTime()
                    )
                )
            }
            "relay" -> {
                val p = m.optJSONObject("payload") ?: return
                when (p.optString("t")) {
                    "hello" -> onLobbyHello()
                    "state" -> {
                        val fromHost = p.optBoolean("from", false)
                        val bots = p.optInt("bots", 0)
                        val pj = p.optJSONObject("p")
                        val heroStr = pj?.optString("hero", "")
                        val hero = when (heroStr) {
                            "blue" -> HeroType.BLUE
                            "violet" -> HeroType.VIOLET
                            else -> null
                        }
                        val info = OnlinePlayerInfo(
                            name = (pj?.optString("name", "") ?: "").take(14),
                            hero = hero,
                            ready = pj?.optBoolean("ready", false) ?: false
                        )
                        onLobbyState(fromHost, info, bots)
                    }
                    "go" -> onLobbyGo(p.optInt("bots", 0))
                    "bye" -> onLobbyBye()
                    "hit" -> onRemoteHit(p.optInt("dmg", 0).coerceIn(0, 60))
                    "rdy" -> onRemoteReady()
                }
            }
        }
    }

    fun sendRelay(payload: JSONObject) {
        sendJson(JSONObject().put("type", "relay").put("payload", payload))
    }

    fun sendHello() = sendRelay(JSONObject().put("t", "hello"))
    fun sendBye() = sendRelay(JSONObject().put("t", "bye"))
    fun sendReadyForRace() = sendRelay(JSONObject().put("t", "rdy"))
    fun sendHit(dmg: Int) = sendRelay(JSONObject().put("t", "hit").put("dmg", dmg))
    fun sendGo(bots: Int) = sendRelay(JSONObject().put("t", "go").put("bots", bots))

    fun sendLobbyState(fromHost: Boolean, me: OnlinePlayerInfo, bots: Int) {
        val pj = JSONObject()
            .put("name", me.name)
            .put("hero", me.hero?.key ?: JSONObject.NULL)
            .put("ready", me.ready)
        sendRelay(JSONObject().put("t", "state").put("from", fromHost).put("p", pj).put("bots", bots))
    }

    fun sendRaceState(s: Float, side: Float, vs: Float, tr: Float, bat: Float, fin: Boolean) {
        val now = System.currentTimeMillis()
        if (now - lastStateSentMs < 50L) return
        lastStateSentMs = now
        val payload = JSONObject()
            .put("type", "state")
            .put("t", now)
            .put("s", (s * 100f).toInt() / 100.0)
            .put("side", (side * 100f).toInt() / 100.0)
            .put("vs", (vs * 10f).toInt() / 10.0)
            .put("tr", (tr * 10f).toInt() / 10.0)
            .put("bat", (bat * 1000f).toInt() / 1000.0)
            .put("fin", if (fin) 1 else 0)
        sendJson(payload)
    }

    private fun sendJson(obj: JSONObject) {
        runCatching { ws?.send(obj.toString()) }
    }

    fun disconnect() {
        manualClose = true
        pingJob?.cancel()
        reconnectJob?.cancel()
        openedOnce = false
        runCatching { ws?.close(1000, "Client disconnect") }
        ws = null
    }
}

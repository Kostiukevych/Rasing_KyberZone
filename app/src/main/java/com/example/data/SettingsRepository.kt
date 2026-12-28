package com.example.data

import android.content.Context
import com.example.model.HudSettings
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class SettingsRepository(context: Context) {
    private val prefs = context.getSharedPreferences("neon_race_prefs", Context.MODE_PRIVATE)
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    fun load(): HudSettings {
        val raw = prefs.getString("hud_settings_v1", null) ?: return HudSettings()
        return runCatching { json.decodeFromString<HudSettings>(raw) }
            .getOrDefault(HudSettings())
    }

    fun save(settings: HudSettings) {
        val encoded = json.encodeToString(settings)
        prefs.edit().putString("hud_settings_v1", encoded).apply()
    }
}

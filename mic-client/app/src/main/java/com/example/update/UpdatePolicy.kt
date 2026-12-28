package com.example.update

import java.net.URL
import java.util.Locale

/** Reglas puras del actualizador, separadas para poder probarlas en JVM. */
internal object UpdatePolicy {
    private val SHA256 = Regex("[0-9a-fA-F]{64}")

    fun isNewer(latestCode: Long, currentCode: Long): Boolean = latestCode > currentCode

    fun isAllowedGitHubHost(host: String?): Boolean {
        val normalized = host?.lowercase(Locale.ROOT) ?: return false
        return normalized == "github.com" || normalized.endsWith(".githubusercontent.com")
    }

    fun isAllowedApkUrl(rawUrl: String?): Boolean {
        return try {
            val url = URL(rawUrl?.trim().orEmpty())
            url.protocol.equals("https", ignoreCase = true) &&
                isAllowedGitHubHost(url.host) &&
                url.path.lowercase(Locale.ROOT).endsWith(".apk")
        } catch (_: Exception) {
            false
        }
    }

    fun isValidSha256(value: String?): Boolean = value != null && SHA256.matches(value.trim())
}

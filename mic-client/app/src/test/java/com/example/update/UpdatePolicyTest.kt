package com.example.update

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class UpdatePolicyTest {
    @Test
    fun onlyVersionCodesGreaterThanCurrentAreUpdates() {
        assertTrue(UpdatePolicy.isNewer(5, 4))
        assertFalse(UpdatePolicy.isNewer(4, 4))
        assertFalse(UpdatePolicy.isNewer(3, 4))
    }

    @Test
    fun acceptsOnlyHttpsApksHostedByGitHub() {
        assertTrue(UpdatePolicy.isAllowedApkUrl("https://raw.githubusercontent.com/blooderscrew1-alt/SerchTube-PC/main/public/SerchMicClient-1.3.apk"))
        assertTrue(UpdatePolicy.isAllowedApkUrl("https://github.com/blooderscrew1-alt/SerchTube-PC/releases/download/v1.3/SerchMicClient.apk"))
        assertTrue(UpdatePolicy.isAllowedApkUrl("https://release-assets.githubusercontent.com/asset.apk?sig=abc"))
        assertTrue(UpdatePolicy.isAllowedApkUrl("https://objects.githubusercontent.com/asset.APK"))

        assertFalse(UpdatePolicy.isAllowedApkUrl("http://raw.githubusercontent.com/blooderscrew1-alt/SerchTube-PC/main/public/a.apk"))
        assertFalse(UpdatePolicy.isAllowedApkUrl("https://github.com.evil.example/a.apk"))
        assertFalse(UpdatePolicy.isAllowedApkUrl("https://evilgithub.com/a.apk"))
        assertFalse(UpdatePolicy.isAllowedApkUrl("https://raw.githubusercontent.com.evil.example/a.apk"))
        assertFalse(UpdatePolicy.isAllowedApkUrl("https://raw.githubusercontent.com@evil.example/a.apk"))
        assertFalse(UpdatePolicy.isAllowedApkUrl("https://raw.githubusercontent.com/blooderscrew1-alt/SerchTube-PC/main/public/a.txt"))
        assertFalse(UpdatePolicy.isAllowedApkUrl("not a url"))
    }

    @Test
    fun requiresAFullHexSha256() {
        assertTrue(UpdatePolicy.isValidSha256("5f16d475c1df45111a622beb5e0e4ecfea0c2a00bd04ea4fe19f1b5eda001cf6"))
        assertTrue(UpdatePolicy.isValidSha256("A".repeat(64)))
        assertFalse(UpdatePolicy.isValidSha256(null))
        assertFalse(UpdatePolicy.isValidSha256(""))
        assertFalse(UpdatePolicy.isValidSha256("abc"))
        assertFalse(UpdatePolicy.isValidSha256("z".repeat(64)))
    }
}

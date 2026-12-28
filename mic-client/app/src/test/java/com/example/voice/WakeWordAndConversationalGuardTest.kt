package com.example.voice

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WakeWordAndConversationalGuardTest {

    @Test
    fun testPhoneticExclusionsBlockFalsePositives() {
        val master = "Música"

        // Palabras fonéticamente similares pero ajenas deben ser estrictamente bloqueadas
        assertFalse(VoiceCommandEngine.isWakeWordDetected("musa", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("musa de mi vida", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("museo", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("museo nacional de arte", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("músico", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("musico callejero", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("muslo", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("muslo de pollo", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mucho", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mucho gusto", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mujer", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mujer trabajadora", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mudo", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("muro", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mutuo", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("mueble", master))

        // Bloqueo incluso con fórmulas de llamada
        assertFalse(VoiceCommandEngine.isWakeWordDetected("oye museo", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("hey musa", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("oye mucho cuidado", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("oye músico", master))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("hey mujer", master))
    }

    @Test
    fun testUnequivocalWakeWordDetection() {
        val master = "Música"

        // Fórmulas válidas deben ser detectadas unívocamente
        assertTrue(VoiceCommandEngine.isWakeWordDetected("música", master))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("musica", master))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("oye música", master))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("hey música", master))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("ok música", master))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("música pon Queen", master))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("oye música pon Coldplay", master))

        // Palabra maestra personalizada (ej: "serchtube")
        assertTrue(VoiceCommandEngine.isWakeWordDetected("serchtube", "serchtube"))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("oye serchtube", "serchtube"))
        assertTrue(VoiceCommandEngine.isWakeWordDetected("hey serchtube pon rock", "serchtube"))
        assertFalse(VoiceCommandEngine.isWakeWordDetected("museo", "serchtube"))
    }

    @Test
    fun testStrictRequirementNoDirectSearchShortcuts() {
        // Sin palabra clave, frases cotidianas con verbos como "pon", "toca", "escucha" o "play"
        // ya no deben arrancar búsquedas ni activar reproducciones
        val res1 = VoiceCommandEngine.parse("pon la mesa", "Música", allowDirectCommands = true)
        assertTrue(res1.command is VoiceCommand.None)

        val res2 = VoiceCommandEngine.parse("ponte la chaqueta", "Música", allowDirectCommands = true)
        assertTrue(res2.command is VoiceCommand.None)

        val res3 = VoiceCommandEngine.parse("toca la puerta", "Música", allowDirectCommands = true)
        assertTrue(res3.command is VoiceCommand.None)

        val res4 = VoiceCommandEngine.parse("play store", "Música", allowDirectCommands = true)
        assertTrue(res4.command is VoiceCommand.None)

        // Controles de reproducción explícitos sí funcionan con allowDirectCommands
        val resPause = VoiceCommandEngine.parse("pausa", "Música", allowDirectCommands = true)
        assertEquals(VoiceCommand.Pause, resPause.command)

        val resVol = VoiceCommandEngine.parse("sube el volumen", "Música", allowDirectCommands = true)
        assertEquals(VoiceCommand.VolumeUp, resVol.command)
    }

    @Test
    fun testConversationalSpeechProtection() {
        // Preguntas y charlas cotidianas NO deben generar búsquedas en YouTube
        val resHora = VoiceCommandEngine.parse("música qué hora es", "Música", allowDirectCommands = false)
        assertTrue(resHora.command is VoiceCommand.ConversationalReply)
        val replyHora = (resHora.command as VoiceCommand.ConversationalReply).spokenResponse
        assertTrue(replyHora.contains("Son las"))

        val resComer = VoiceCommandEngine.parse("música vamos a comer", "Música", allowDirectCommands = false)
        assertTrue(resComer.command is VoiceCommand.ConversationalReply)
        val replyComer = (resComer.command as VoiceCommand.ConversationalReply).spokenResponse
        assertTrue(replyComer.contains("provecho", ignoreCase = true))

        val resDonde = VoiceCommandEngine.parse("oye música dónde estás", "Música", allowDirectCommands = false)
        assertTrue(resDonde.command is VoiceCommand.ConversationalReply)
        val replyDonde = (resDonde.command as VoiceCommand.ConversationalReply).spokenResponse
        assertTrue(replyDonde.contains("aquí", ignoreCase = true) || replyDonde.contains("aqui", ignoreCase = true))

        val resGracias = VoiceCommandEngine.parse("música muchas gracias", "Música", allowDirectCommands = false)
        assertTrue(resGracias.command is VoiceCommand.ConversationalReply)

        // En parseDirect (PTT / wake window activa):
        val directHora = VoiceCommandEngine.parseDirect("qué hora es")
        assertTrue(directHora.command is VoiceCommand.ConversationalReply)

        val directComer = VoiceCommandEngine.parseDirect("vamos a comer")
        assertTrue(directComer.command is VoiceCommand.ConversationalReply)

        val directMesa = VoiceCommandEngine.parseDirect("pon la mesa")
        assertTrue(directMesa.command is VoiceCommand.ConversationalReply)
    }

    @Test
    fun testLegitimateMusicRequestsStillWork() {
        val res1 = VoiceCommandEngine.parse("música pon Bohemian Rhapsody", "Música", allowDirectCommands = false)
        assertTrue(res1.command is VoiceCommand.SearchAndPlay)
        val query1 = (res1.command as VoiceCommand.SearchAndPlay).songQuery
        assertTrue(query1.contains("Bohemian Rhapsody", ignoreCase = true))

        val res2 = VoiceCommandEngine.parse("oye música reproduce Michael Jackson", "Música", allowDirectCommands = false)
        assertTrue(res2.command is VoiceCommand.SearchAndPlay)
        val query2 = (res2.command as VoiceCommand.SearchAndPlay).songQuery
        assertTrue(query2.contains("Michael Jackson", ignoreCase = true))
    }
}

package com.example.voice

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Protección contra reproducción accidental de charlas y conversaciones cotidianas.
 *
 * Evita que preguntas cotidianas (ej: "¿qué hora es?", "¿dónde estás?", "¿cómo estás?")
 * o frases de conversación ambiental (ej: "vamos a comer", "pon la mesa", "ponte la chaqueta",
 * "toca la puerta", "play store", "gracias") se interpreten como títulos de canciones para buscar
 * en YouTube y arranquen reproducciones aleatorias.
 *
 * En su lugar, responde de forma conversacional y amigable, o solicita indicar la canción deseada
 * sin realizar búsquedas ni reproducciones musicales accidentales.
 */
object ConversationalSpeechGuard {

    data class ConversationMatch(
        val isConversation: Boolean,
        val responseMessage: String,
        val category: String
    )

    private val TIME_QUESTIONS = listOf(
        "que hora es", "que horas son", "dime la hora", "tienes la hora",
        "me dices la hora", "que hora tienes", "a que hora estamos",
        "que hora sera", "sabes que hora es", "la hora por favor", "la hora"
    )

    private val LOCATION_QUESTIONS = listOf(
        "donde estas", "donde te encuentras", "donde andas", "donde esta",
        "adonde vas", "a donde vas", "donde fuiste", "donde te metiste"
    )

    private val HOW_ARE_YOU_QUESTIONS = listOf(
        "como estas", "como te va", "como andas", "que tal", "que hubo",
        "que onda", "que pasa", "que paso", "todo bien", "como te sientes",
        "como va todo", "que cuentas"
    )

    private val GREETINGS = listOf(
        "hola", "buenos dias", "buen dia", "buenas tardes", "buenas noches",
        "buenas", "que tal amigo", "saludos", "hola amigo", "hola reproductor"
    )

    private val FOOD_AND_MEALS = listOf(
        "vamos a comer", "vamos a almorzar", "vamos a cenar", "vamos a desayunar",
        "a comer", "hora de comer", "a almorzar", "a cenar", "a desayunar",
        "tengo hambre", "tengo sed", "sirve la comida", "pon la mesa", "a la mesa",
        "pasame la sal", "pasame el agua", "dame agua", "pon el agua",
        "pon la tetera", "pon la olla", "pon la comida", "que hay de comer",
        "vamos a cenar", "ya esta la comida", "a merendar", "vamos a merendar"
    )

    private val COURTESY_PHRASES = listOf(
        "gracias", "muchas gracias", "mil gracias", "te lo agradezco",
        "de nada", "no hay de que", "con gusto", "a la orden", "por favor"
    )

    private val EVERYDAY_CHORES_AND_PHRASES = listOf(
        "ponte la chaqueta", "ponte el abrigo", "ponte los zapatos", "ponte la ropa",
        "ponte la camisa", "ponte el pantalon", "ponte comodo", "ponte comoda",
        "toca la puerta", "tocan la puerta", "estan tocando la puerta", "play store",
        "abre la puerta", "cierra la puerta", "abre la ventana", "cierra la ventana",
        "apaga la luz", "enciende la luz", "vamos a salir", "vamos al cine",
        "ya me voy", "ya regreso", "ahorita vengo", "vengo luego", "hasta luego",
        "hasta manana", "nos vemos", "adios", "chao", "voy al bano", "tengo sueno",
        "tengo frio", "tengo calor", "estoy cansado", "estoy cansada",
        "no me digas", "en serio", "de verdad", "claro que si", "por supuesto"
    )

    private val GENERAL_QUESTIONS = listOf(
        "quien eres", "como te llamas", "de donde eres", "que haces",
        "que estas haciendo", "cuanto cuesta", "cuanto vale", "que dia es hoy",
        "que fecha es", "que tiempo hace", "como esta el clima", "va a llover",
        "que dijiste", "como dices", "mande", "que fue eso", "me escuchas",
        "estas ahi", "estas despierto", "estas lista", "estas listo"
    )

    /**
     * Evalúa si un texto hablado corresponde a una conversación ambiental o pregunta cotidiana
     * en lugar de una petición de canción real.
     *
     * @param rawText Texto transcrito (o parte de la orden)
     * @param hasExplicitArtist Si ya se detectó un artista explícito (ej: "de The Beatles"),
     *                          no se considera charla para no bloquear canciones con títulos conversacionales.
     */
    fun check(rawText: String, hasExplicitArtist: Boolean = false): ConversationMatch? {
        if (hasExplicitArtist) return null

        val norm = VoiceCommandEngine.normalize(rawText)
        if (norm.isBlank()) return null

        // 1. Preguntas de hora
        for (pattern in TIME_QUESTIONS) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                val timeStr = SimpleDateFormat("h:mm a", Locale.forLanguageTag("es-ES")).format(Date())
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "Son las $timeStr. ¿Qué canción te gustaría escuchar?",
                    category = "TIME"
                )
            }
        }

        // 2. Preguntas de ubicación
        for (pattern in LOCATION_QUESTIONS) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "Estoy aquí contigo en tu teléfono. Dime qué canción o artista te gustaría poner.",
                    category = "LOCATION"
                )
            }
        }

        // 3. Comida y almuerzo / cena
        for (pattern in FOOD_AND_MEALS) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "¡Buen provecho! Si gustas, dime qué música te pongo para acompañar.",
                    category = "FOOD"
                )
            }
        }

        // 4. Saludos y estado de ánimo
        for (pattern in HOW_ARE_YOU_QUESTIONS) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "¡Hola! Todo muy bien por aquí. ¿Qué canción deseas escuchar?",
                    category = "GREETING"
                )
            }
        }

        for (pattern in GREETINGS) {
            if (norm == pattern || norm.startsWith("$pattern ")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "¡Hola! Listo para poner música. Dime qué artista o canción deseas.",
                    category = "GREETING"
                )
            }
        }

        // 5. Agradecimientos y cortesía
        for (pattern in COURTESY_PHRASES) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "¡De nada! Con gusto. Aquí estoy cuando quieras poner música.",
                    category = "COURTESY"
                )
            }
        }

        // 6. Frases de tareas cotidianas y charla ambiental (pon la mesa, ponte la chaqueta, toca la puerta, etc.)
        for (pattern in EVERYDAY_CHORES_AND_PHRASES) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "Te escucho. Para reproducir música, dime el título de la canción o artista.",
                    category = "CHORES"
                )
            }
        }

        // 7. Preguntas generales
        for (pattern in GENERAL_QUESTIONS) {
            if (norm == pattern || norm.startsWith("$pattern ") || norm.endsWith(" $pattern")) {
                return ConversationMatch(
                    isConversation = true,
                    responseMessage = "Soy tu reproductor de música. Dime qué canción o artista deseas poner.",
                    category = "GENERAL"
                )
            }
        }

        return null
    }

    fun isConversational(text: String, hasExplicitArtist: Boolean = false): Boolean {
        return check(text, hasExplicitArtist) != null
    }
}

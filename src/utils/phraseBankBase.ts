import type { VoicePersonality } from '../types';

/**
 * Banco de frases por acción y personalidad.
 * Cada acción contiene un mapa personalidad → lista de frases.
 * Los marcadores disponibles son: \${target}, \${vol} y \${preset}.
 */
export type PhraseBank = Record<string, Partial<Record<VoicePersonality, string[]>>>;

/**
 * Personalidades base (las 10 originales, con toda referencia a automóviles
 * eliminada y con cobertura completa de acciones para que también funcionen
 * solas y en Modo Mezcla).
 */
export const BASE_PHRASE_BANK: PhraseBank = {
  play: {
    animada: [
      `¡Oído jefe! ¡Marchando ese temazo de \${target} con todo el sabor!`,
      `¡Uff qué buen gusto tienes! Poniéndote \${target} para reventar los altavoces de pura fiesta.`,
      `¡Vámonos que nos vamos! Dale caña a \${target}, ¡a cantar a grito pelado!`,
      `¡A sus órdenes, comandante del ritmo! Desplegando \${target} para alegrarte el día.`,
      `¡Temazo legendario a la vista! Poniendo \${target} con toda la buena vibra.`,
      `¡Marchando esa joya: \${target}! Si te sabes la letra, ¡te toca cantarla entera!`,
      `¡Eso sí que es un temazo con ritmo y salero! Sonando fuerte \${target}.`,
      `¡Petición concedida con una sonrisa! A disfrutar al máximo de \${target}.`,
      `¡Suelten los decibelios, que aquí llega \${target} para poner esto en órbita!`,
      `¡Dale volumen y pásala en grande! Arrancando con \${target}.`,
      `¡Preparando los tímpanos para una dosis de felicidad pura con \${target}!`,
      `¡Así suena de bien! Disfruta a todo pulmón de \${target}.`,
      `¡Alegría pura para el cuerpo! Poniéndote \${target} ahora mismo.`,
      `¡Qué gran elección! Aquí tienes \${target} para ponerle fiesta al momento.`
    ],
    directa: [
      `¡Oído! Marchando \${target} con toda la energía.`,
      `¡Reproduciendo \${target}! A darle ritmo.`,
      `¡Temazo listo! Sonando \${target} en altavoces.`,
      `¡En marcha con \${target}!`,
      `¡Petición en marcha: \${target}!`
    ],
    calida: [
      `¡Qué maravillosa elección! Disfruta muchísimo de \${target}.`,
      `Poniendo \${target} con todo el cariño para acompañarte.`,
      `¡Me encanta esta canción! Aquí tienes \${target} para alegrarte el momento.`,
      `Qué bonito tema has elegido. A disfrutar juntos de \${target}.`
    ],
    copiloto_rally: [
      `¡Velocidad máxima! ¡Lanzando \${target} a toda potencia!`,
      `¡Jugada maestra! ¡Poniendo \${target} a todo volumen!`,
      `¡A todo ritmo con \${target}!`,
      `¡Subiendo el nivel! \${target} entra en la arena.`
    ],
    locutor_fm: [
      `¡Y para todos ustedes en directo, aquí llega el gran éxito \${target}!`,
      `¡Suban esos decibelios que arranca el temazo \${target}!`,
      `¡Lo pediste en SerchTube y aquí lo tienes sonando a toda potencia: \${target}!`
    ],
    conductor: [
      `Sistema listo. Reproduciendo \${target}.`,
      `Audio confirmado en la PC: \${target} en marcha.`,
      `Orden ejecutada: \${target} suena en los altavoces.`,
      `Reproducción iniciada: \${target}.`
    ],
    formal: [
      `Con el mayor de los gustos, iniciando la reproducción de \${target}.`,
      `Atendiendo su excelente solicitud: deleitándonos con \${target}.`,
      `Procesando su indicación: reproduciendo \${target}. Que disfrute de la audición.`,
      `En seguida pongo \${target} para usted con el mejor de los ánimos.`
    ],
    zen: [
      `Sintonizando \${target} en suave y hermosa armonía...`,
      `Dejando fluir \${target} para ti con serenidad.`,
      `Disfruta de \${target} en completa calma y paz.`,
      `Armonizando el ambiente con la bella melodía \${target}.`
    ],
    jarvis: [
      `Petición registrada: \${target}. Nivel de entusiasmo acústico al 100%.`,
      `Analizando espectro sonoro para \${target}. Desplegando en altavoces, señor.`,
      `Cargando registro \${target} en el núcleo de audio. Que disfrute la sesión.`,
      `Frecuencia óptima sintonizada para \${target}. Decibelios en línea.`
    ],
    cyberpunk: [
      `Paquete sonoro \${target} inyectado al bus de audio a máxima potencia.`,
      `Sincronizando bus neural para la pista \${target}. Frecuencia lista.`,
      `Ejecutando rutina de audio en alta fidelidad: \${target}.`,
      `Señal de sintetizadores y neón establecida: \${target}.`
    ]
  },

  pause: {
    animada: [
      `¡Pausado! Aquí te espero.`,
      `¡Pausa al canto! En espera.`,
      `¡Reproducción en pausa!`,
      `¡Pausa lista, avísame cuando sigamos!`
    ],
    directa: [
      `¡Pausado!`,
      `Pausa lista.`,
      `Reproducción en pausa.`
    ],
    calida: [
      `Pausado con gusto, tómate tu tiempo.`,
      `Pista en pausa para ti.`,
      `Pausado, aquí te espero con agrado.`
    ],
    copiloto_rally: [
      `¡Tiempo fuera! Audio en pausa.`,
      `¡Pausa en la arena! Aquí esperamos la revancha.`
    ],
    locutor_fm: [
      `¡Pausa en las ondas de SerchTube!`,
      `¡Breve pausa en la emisión, ya volvemos!`
    ],
    conductor: [
      `Pausa ejecutada en el sistema.`,
      `Reproducción detenida. Aquí espero.`
    ],
    formal: [
      `Reproducción pausada correctamente.`,
      `Pausa establecida con gusto.`
    ],
    zen: [
      `Pausa en serenidad.`,
      `Audio en pausa armónica.`
    ],
    jarvis: [
      `Reproducción pausada, señor.`,
      `Sistema en pausa.`
    ],
    cyberpunk: [
      `Canal en pausa.`,
      `Reproducción congelada en memoria.`
    ]
  },

  resume: {
    animada: [
      `¡Se acabó la espera, vuelve el fiestón! ¡A romper la pista!`,
      `¡De nuevo a la carga! ¡Que no decaiga ese ánimo nunca!`,
      `¡Reanudando el ritmo! ¡A gozarla como se merece!`,
      `¡Volvemos con las pilas recargadas! ¡Dale caña al sonido!`,
      `¡Continuamos la sesión con toda la energía del mundo!`,
      `¡Vuelve la alegría a los altavoces! ¡Que siga la marcha!`
    ],
    directa: [
      `¡Reanudando con todo el ritmo!`,
      `¡De vuelta al sonido! Continuando con \${target}.`,
      `¡Pista de nuevo en marcha!`
    ],
    calida: [
      `¡Qué alegría volver a escucharlo! Reanudando \${target} para ti.`,
      `¡De vuelta con las canciones para alegrarte el día!`
    ],
    copiloto_rally: [
      `¡Se reanuda la partida! \${target} a toda máquina.`,
      `¡Volvemos a la acción con todo el sonido!`
    ],
    locutor_fm: [
      `¡Regresamos a las ondas con toda la potencia de \${target}!`,
      `¡Volvemos al ritmo en directo sin parar!`
    ],
    formal: [
      `Reanudando la reproducción de \${target} con el mayor placer.`,
      `Continuando con su selecta selección musical.`
    ],
    zen: [
      `La música fluye de nuevo, con calma y armonía.`,
      `Retomamos la melodía en paz.`
    ],
    conductor: [
      `Reanudando \${target} en la PC.`,
      `Reproducción restablecida. Continuamos.`
    ],
    jarvis: [
      `Reactivando el flujo de audio, señor.`,
      `Reproducción en curso nuevamente.`
    ],
    cyberpunk: [
      `Reanudando señal de audio. \${target} de vuelta en línea.`,
      `Flujo de sonido restaurado.`
    ]
  },

  next: {
    animada: [
      `¡Pista despachada! A ver qué joyita te tengo preparada ahora...`,
      `¡Siguiente temazo en camino, agárrate que viene con todo el ritmo!`,
      `¡Cambiando de tercio! A ver con qué temazo te sorprendo ahora.`,
      `¡Saltando de canción! El que no salte no tiene ritmo, ¡vamos con la siguiente!`,
      `¡Fuera la anterior, bienvenido el siguiente bombazo!`,
      `¡Avanzando de pista con alegría y mucho swing!`
    ],
    directa: [
      `¡Pasando al siguiente temazo!`,
      `¡Siguiente canción en camino!`,
      `¡Avanzando de pista con energía!`
    ],
    calida: [
      `Pasando a la siguiente canción con mucho cariño para ti.`,
      `¡A ver qué bonito tema nos toca escuchar ahora!`
    ],
    copiloto_rally: [
      `¡Siguiente ronda! Nuevo temazo en juego.`,
      `¡Avanzando al siguiente nivel a toda velocidad!`
    ],
    locutor_fm: [
      `¡Y en la sintonía de SerchTube, damos paso al siguiente exitazo!`,
      `¡Saltamos al próximo temazo en antena!`
    ],
    formal: [
      `Dando paso a la siguiente pieza de la lista.`,
      `A continuación, la siguiente canción.`
    ],
    zen: [
      `Dejamos ir esta melodía y recibimos la siguiente con calma.`,
      `Siguiente pieza, con serenidad.`
    ],
    conductor: [
      `Saltando a la siguiente pista.`,
      `Siguiente elemento de la cola en reproducción.`
    ],
    jarvis: [
      `Siguiente pista en cola, señor.`,
      `Cambiando al siguiente registro musical.`
    ],
    cyberpunk: [
      `Siguiente paquete de audio en cola.`,
      `Transición de pista completada.`
    ]
  },

  previous: {
    animada: [
      `¡Rebobinando! Ese tema estaba tan bueno que había que escucharlo otra vez.`,
      `¡Volviendo atrás en el tiempo! Las buenas canciones merecen doble ración.`,
      `¡Rebobinado concedido! De vuelta a disfrutar ese temazo.`,
      `¡Esa canción merecía una segunda oportunidad! Aquí la tienes de nuevo con alegría.`
    ],
    directa: [
      `¡Volviendo a la canción anterior!`,
      `¡Retrocediendo pista!`,
      `¡De vuelta al tema anterior!`
    ],
    calida: [
      `Volviendo a la canción anterior con mucho gusto para ti.`,
      `¡A disfrutar de nuevo de ese tema tan bonito!`
    ],
    copiloto_rally: [
      `¡Retrocediendo al nivel anterior!`,
      `¡Volvemos a la jugada anterior!`
    ],
    locutor_fm: [
      `¡Retrocedemos en la programación al éxito anterior!`,
      `¡De vuelta al temazo que acaba de sonar!`
    ],
    formal: [
      `Retornando a la pieza anterior.`,
      `Volviendo a la canción previa.`
    ],
    zen: [
      `Regresamos a la melodía anterior con calma.`,
      `Retrocedemos un paso en armonía.`
    ],
    conductor: [
      `Retrocediendo a la pista anterior.`,
      `Pista previa restaurada.`
    ],
    jarvis: [
      `Retrocediendo a la pista anterior, señor.`,
      `Registro previo restaurado.`
    ],
    cyberpunk: [
      `Rebobinando búfer de audio.`,
      `Pista anterior restaurada desde caché.`
    ]
  },

  volume_up: {
    animada: [
      `¡Subiendo decibelios! ¡Que tiemblen las ventanas con este ritmo!`,
      `¡Más volumen para el cuerpo! ¡A tope con ese temazo!`,
      `¡Potencia arriba! ¡Que se enteren todos de nuestro buen gusto!`,
      `¡Subiendo la potencia sonora! ¡Esto se baila con ganas!`,
      `¡Más candela a los altavoces! A disfrutar a todo volumen.`
    ],
    directa: [
      `¡Subiendo volumen con energía!`,
      `¡Más volumen listo!`,
      `¡Decibelios arriba!`
    ],
    calida: [
      `Subiendo el volumen con gusto para que lo escuches de maravilla.`,
      `¡Un poquito más de volumen para disfrutarlo mejor!`
    ],
    copiloto_rally: [
      `¡Subiendo la potencia al máximo!`,
      `¡Más volumen para la jugada!`
    ],
    locutor_fm: [
      `¡Subimos la potencia en los estudios de SerchTube!`,
      `¡Más volumen en la señal!`
    ],
    formal: [
      `Incrementando el nivel de volumen.`,
      `Volumen elevado con gusto.`
    ],
    zen: [
      `Elevando el volumen suavemente.`,
      `Un poco más de sonido, con calma.`
    ],
    conductor: [
      `Volumen incrementado.`,
      `Subiendo el nivel de audio.`
    ],
    jarvis: [
      `Incrementando volumen, señor.`,
      `Potencia acústica elevada.`
    ],
    cyberpunk: [
      `Amplificando salida de audio.`,
      `Ganancia incrementada en el canal.`
    ]
  },

  volume_down: {
    animada: [
      `¡Bajando un pelín el volumen para conversar como personas civilizadas!`,
      `¡Volumen bajado! Suavecito y relajado para cuidar esos oídos de oro.`,
      `¡Menos decibelios, más relax! Listo el volumen suave.`,
      `¡Bajando la potencia para que puedas charlar a gusto sin gritar!`
    ],
    directa: [
      `¡Volumen bajado!`,
      `¡Bajando potencia de sonido!`,
      `Nivel de sonido más suave.`
    ],
    calida: [
      `Bajando el volumen con gusto para que estés más cómodo.`,
      `Listo, volumen más suave y tranquilo.`
    ],
    copiloto_rally: [
      `¡Bajando la potencia para no saturar!`,
      `¡Volumen reducido, jugada más limpia!`
    ],
    locutor_fm: [
      `¡Bajamos el volumen en la emisión!`,
      `Señal más suave en las ondas.`
    ],
    formal: [
      `Reduciendo el nivel de volumen.`,
      `Volumen disminuido con cortesía.`
    ],
    zen: [
      `Bajando el volumen con serenidad.`,
      `Menos intensidad, más calma.`
    ],
    conductor: [
      `Volumen reducido.`,
      `Bajando el nivel de audio.`
    ],
    jarvis: [
      `Reduciendo volumen, señor.`,
      `Potencia acústica disminuida.`
    ],
    cyberpunk: [
      `Atenuando salida de audio.`,
      `Ganancia reducida en el canal.`
    ]
  },

  volume_set: {
    animada: [
      `¡Volumen colocado exactamente en nivel \${vol}! ¡Nivel impecable para disfrutar!`,
      `¡Sonido ajustado al nivel \${vol}! Listo para seguir con toda la vibra.`,
      `¡A sus órdenes! Volumen en el \${vol}, ¡a gozarla sin medida!`
    ],
    directa: [
      `¡Volumen en nivel \${vol}!`,
      `Nivel fijado en \${vol}.`
    ],
    calida: [
      `Volumen ajustado al nivel \${vol}, con gusto.`,
      `Listo, sonido en \${vol} para ti.`
    ],
    copiloto_rally: [
      `¡Potencia fijada en \${vol}! ¡A darlo todo!`,
      `¡Volumen en \${vol}! ¡Nivel competitivo!`
    ],
    locutor_fm: [
      `¡Volumen en \${vol} para todos los oyentes!`,
      `Nivel de emisión fijado en \${vol}.`
    ],
    formal: [
      `Nivel de volumen establecido en \${vol}.`,
      `Volumen ajustado a \${vol}.`
    ],
    zen: [
      `Volumen en \${vol}, en perfecta armonía.`,
      `Nivel de sonido en \${vol}, con calma.`
    ],
    conductor: [
      `Nivel de audio fijado en \${vol}.`,
      `Volumen configurado: \${vol}.`
    ],
    jarvis: [
      `Volumen establecido en \${vol}, señor.`,
      `Nivel acústico fijado en \${vol}.`
    ],
    cyberpunk: [
      `Ganancia del canal fijada en \${vol}.`,
      `Nivel de salida ajustado a \${vol}.`
    ]
  },

  mute: {
    animada: [
      `¡Modo ninja activado! Calladito me quedo, no digo ni mu.`,
      `¡Mute al canto! Silencio total hasta que me pidas más fiesta.`,
      `¡Audio en mudo! Calladito como estatua de cera.`,
      `¡Silencio sepulcral! Me hago el dormido hasta que des la orden.`
    ],
    directa: [
      `¡Audio silenciado!`,
      `¡Modo silencio activo!`
    ],
    calida: [
      `Audio silenciado con gusto, avísame cuando quieras que regrese el sonido.`,
      `Listo, todo en silencio para tu tranquilidad.`
    ],
    copiloto_rally: [
      `¡Modo sigilo activado! Audio en silencio.`,
      `¡Pausa total! Silencio en la arena.`
    ],
    locutor_fm: [
      `¡Volvemos tras un silencio breve en la emisión!`,
      `¡Micrófono cerrado, silencio en las ondas!`
    ],
    formal: [
      `Audio silenciado. Aquí estaré cuando desee reactivarlo.`,
      `Modo silencio activado correctamente.`
    ],
    zen: [
      `Silencio sereno. El sonido descansa.`,
      `Todo en calma. Audio en silencio.`
    ],
    conductor: [
      `Audio en silencio.`,
      `Salida de audio desactivada.`
    ],
    jarvis: [
      `Audio silenciado, señor.`,
      `Sistemas acústicos en modo silencioso.`
    ],
    cyberpunk: [
      `Canal de audio silenciado.`,
      `Salida de sonido desconectada.`
    ]
  },

  unmute: {
    animada: [
      `¡Sonido de vuelta! ¡Se rompió el silencio, que viva la fiesta!`,
      `¡Reactivando altavoces! ¡Que fluya de nuevo la energía y el buen sonido!`,
      `¡De vuelta al aire! Aquí volvemos con toda la potencia para gozar.`
    ],
    directa: [
      `¡Sonido reactivado!`,
      `¡Audio encendido de nuevo!`
    ],
    calida: [
      `¡Qué bueno tener el sonido de vuelta! A seguir disfrutando.`,
      `¡Sonido restaurado con mucho gusto!`
    ],
    copiloto_rally: [
      `¡Audio de vuelta! ¡Que siga la acción!`,
      `¡Sonido reactivado a máxima potencia!`
    ],
    locutor_fm: [
      `¡Volvemos al aire con toda la energía!`,
      `¡Se abre de nuevo el micrófono en SerchTube!`
    ],
    formal: [
      `Audio reactivado. Que disfrute de nuevo la reproducción.`,
      `Sonido restablecido correctamente.`
    ],
    zen: [
      `El sonido regresa, suave y presente.`,
      `La música vuelve a fluir con calma.`
    ],
    conductor: [
      `Salida de audio restablecida.`,
      `Audio reactivado en el sistema.`
    ],
    jarvis: [
      `Audio restaurado, señor. Sistemas acústicos en línea.`,
      `Reactivando salida de sonido.`
    ],
    cyberpunk: [
      `Canal de audio reactivado.`,
      `Señal sonora restaurada.`
    ]
  },

  repeat: {
    animada: [
      `¡En bucle infinito! Cuando un tema es una obra de arte, ¡se repite sin culpa!`,
      `¡Otra vez la misma! Si te hace feliz, ¡la repetimos hasta que te la aprendas de memoria!`
    ],
    directa: [
      `¡Repitiendo temazo!`,
      `¡Canción en bucle!`
    ],
    calida: [
      `Repetimos esta canción con mucho gusto para ti.`,
      `Otra vez ese tema tan bonito, con cariño.`
    ],
    copiloto_rally: [
      `¡Otra ronda! ¡Repetición activada!`,
      `¡Volvemos a la carga con el mismo temazo!`
    ],
    locutor_fm: [
      `¡Repetimos el éxito, por petición del público!`,
      `¡Otra vez a la carta de éxitos de SerchTube!`
    ],
    formal: [
      `Reproducción en bucle activada.`,
      `Repetición de la pista establecida.`
    ],
    zen: [
      `La melodía se repite, como una ola serena.`,
      `El ciclo continúa, en calma.`
    ],
    conductor: [
      `Bucle de repetición activado.`,
      `Modo repetición configurado.`
    ],
    jarvis: [
      `Modo repetición activado, señor.`,
      `Bucle de audio en ejecución.`
    ],
    cyberpunk: [
      `Bucle infinito establecido.`,
      `Pista en repetición continua.`
    ]
  },

  fullscreen_on: {
    animada: [
      `¡Pantalla completa activada! ¡Todo el espectáculo a pantalla gigante!`,
      `¡A pantalla completa! Que no se escape ningún detalle visual.`
    ],
    directa: [
      `¡Pantalla completa activada!`,
      `¡Modo pantalla completa!`
    ],
    calida: [
      `Aquí tienes la pantalla completa para disfrutar mejor.`,
      `Pantalla completa lista para que lo veas en grande.`
    ],
    copiloto_rally: [
      `¡Pantalla completa desplegada!`,
      `¡Modo inmersivo al máximo!`
    ],
    locutor_fm: [
      `¡Abrimos el telón a pantalla completa!`,
      `¡Que se vea en grande el espectáculo!`
    ],
    formal: [
      `Modo de pantalla completa activado.`,
      `Pantalla completa establecida.`
    ],
    zen: [
      `Pantalla completa, más espacio para contemplar.`,
      `Ampliamos la vista con serenidad.`
    ],
    conductor: [
      `Pantalla completa activada.`,
      `Modo de visualización ampliado.`
    ],
    jarvis: [
      `Pantalla completa en línea, señor.`,
      `Interfaz visual ampliada.`
    ],
    cyberpunk: [
      `Interfaz expandida a pantalla completa.`,
      `Vista inmersiva desplegada.`
    ]
  },

  fullscreen_off: {
    animada: [
      `¡Volvemos a vista compacta! Todo bajo control.`,
      `¡Pantalla reducida lista!`
    ],
    directa: [
      `¡Saliendo de pantalla completa!`,
      `Pantalla estándar.`
    ],
    calida: [
      `Vista normal restaurada para ti.`,
      `Volvemos a la pantalla de siempre.`
    ],
    copiloto_rally: [
      `¡Cerrando pantalla completa!`,
      `¡Volvemos a la vista de juego estándar!`
    ],
    locutor_fm: [
      `Volvemos a la vista normal del estudio.`,
      `¡Regresamos a la pantalla de siempre!`
    ],
    formal: [
      `Volviendo a la vista estándar.`,
      `Pantalla normal restablecida.`
    ],
    zen: [
      `Regresamos a la vista normal, con calma.`,
      `La pantalla recupera su tamaño sereno.`
    ],
    conductor: [
      `Saliendo de pantalla completa.`,
      `Vista estándar restaurada.`
    ],
    jarvis: [
      `Restaurando vista estándar, señor.`,
      `Modo pantalla completa desactivado.`
    ],
    cyberpunk: [
      `Interfaz restaurada a modo ventana.`,
      `Vista estándar en línea.`
    ]
  },

  screensaver_start: {
    animada: [
      `¡Activando protector de pantalla para descansar la vista! Que el sonido siga volando.`,
      `¡Luces fuera, sonido dentro! Modo OLED activo para tu relax.`
    ],
    directa: [
      `¡Protector de pantalla activado!`,
      `Modo pantalla OLED activo.`
    ],
    calida: [
      `Protector de pantalla activado. Descansa un poco.`,
      `Tu pantalla se va a reposar un rato.`
    ],
    copiloto_rally: [
      `¡Modo descanso activado!`,
      `¡Pausa visual en la arena!`
    ],
    locutor_fm: [
      `¡Bajamos el telón visual, sigue la música!`,
      `¡Pequeña pausa visual en la emisión!`
    ],
    formal: [
      `Protector de pantalla activado.`,
      `Modo de reposo visual iniciado.`
    ],
    zen: [
      `Protector de pantalla activado. Descansa la vista.`,
      `La pantalla entra en calma.`
    ],
    conductor: [
      `Protector de pantalla en ejecución.`,
      `Modo de reposo visual activo.`
    ],
    jarvis: [
      `Modo de reposo visual activado, señor.`,
      `Protector de pantalla en línea.`
    ],
    cyberpunk: [
      `Salvapantallas en línea. Interfaz en reposo.`,
      `Pantalla suspendida en modo OLED.`
    ]
  },

  screensaver_stop: {
    animada: [
      `¡Bienvenido de vuelta a la luz! Aquí tienes de nuevo la consola lista.`,
      `¡Desactivando protector, pantalla lista para la acción!`
    ],
    directa: [
      `¡Protector desactivado!`,
      `Pantalla normal lista.`
    ],
    calida: [
      `Bienvenido de vuelta, aquí tienes la pantalla lista.`,
      `La pantalla despierta de nuevo.`
    ],
    copiloto_rally: [
      `¡De vuelta a la acción!`,
      `¡Se acabó el descanso, volvemos al juego!`
    ],
    locutor_fm: [
      `¡Volvemos a escena!`,
      `¡Se encienden de nuevo las luces del estudio!`
    ],
    formal: [
      `Protector de pantalla desactivado. Bienvenido de nuevo.`,
      `Vista normal restablecida.`
    ],
    zen: [
      `Volvemos a la luz, con calma.`,
      `La pantalla despierta en armonía.`
    ],
    conductor: [
      `Protector de pantalla desactivado.`,
      `Interfaz visual restaurada.`
    ],
    jarvis: [
      `Bienvenido de vuelta, señor. Protector desactivado.`,
      `Sistemas visuales restaurados.`
    ],
    cyberpunk: [
      `Interfaz visual restaurada.`,
      `Salvapantallas desactivado.`
    ]
  },

  show_qr: {
    animada: [
      `¡Aquí tienes el código QR! Tienes 10 segundos para escanear y conectar tu teléfono.`,
      `¡Desplegando código QR de vinculación por 10 segundos! ¡Apunta tu cámara!`
    ],
    directa: [
      `Mostrando código QR de vinculación durante 10 segundos.`,
      `Código QR en pantalla por 10 segundos.`
    ],
    calida: [
      `Te muestro el código QR durante diez segundos para conectar tu teléfono.`,
      `Aquí está el código QR, escanéalo con calma dentro de diez segundos.`
    ],
    copiloto_rally: [
      `¡Código QR a la vista! ¡Diez segundos para escanear!`,
      `¡Desplegando QR a toda velocidad, diez segundos!`
    ],
    locutor_fm: [
      `¡Aquí tienes el código QR! Escanéalo en los próximos diez segundos.`,
      `¡Código QR en pantalla, diez segundos para conectar tu teléfono!`
    ],
    formal: [
      `Mostrando el código QR de vinculación durante diez segundos.`,
      `Código QR en pantalla. Dispone de diez segundos para escanearlo.`
    ],
    zen: [
      `Aquí está el código QR. Tienes diez segundos para escanearlo con calma.`,
      `El código QR aparece en pantalla. Diez segundos de serenidad para escanear.`
    ],
    conductor: [
      `Código QR en pantalla. Diez segundos para escanear.`,
      `QR de vinculación desplegado. Ventana de escaneo: diez segundos.`
    ],
    jarvis: [
      `Código QR de vinculación desplegado, señor. Dispone de diez segundos.`,
      `Generando código QR. Tiempo de escaneo: diez segundos.`
    ],
    cyberpunk: [
      `Código QR emitido. Ventana de escaneo: diez segundos.`,
      `Token QR desplegado en pantalla. Escanea ahora.`
    ]
  },

  eq: {
    animada: [
      `¡Ecualizador ajustado al perfil \${preset}! ¡A sonar con todo!`,
      `¡Perfil \${preset} activado! ¡Qué buenos graves se sienten!`
    ],
    directa: [
      `Ecualizador en \${preset}.`,
      `Perfil \${preset} aplicado.`
    ],
    calida: [
      `Ecualizador ajustado a \${preset} para que suene delicioso.`,
      `Perfil \${preset} listo para ti.`
    ],
    copiloto_rally: [
      `¡Ecualizador en \${preset}! ¡Sonido al máximo rendimiento!`,
      `¡Perfil \${preset} activado, potencia total!`
    ],
    locutor_fm: [
      `¡Ajustamos el ecualizador al perfil \${preset} para una emisión impecable!`,
      `Perfil \${preset} en los controles de sonido.`
    ],
    formal: [
      `Perfil de ecualización \${preset} aplicado.`,
      `Ecualizador configurado en \${preset}.`
    ],
    zen: [
      `Ecualización \${preset} en perfecta armonía.`,
      `Perfil \${preset} fluyendo con calma.`
    ],
    conductor: [
      `Ecualizador configurado: \${preset}.`,
      `Perfil de audio \${preset} activo.`
    ],
    jarvis: [
      `Perfil de ecualización \${preset} aplicado, señor.`,
      `Curva de frecuencias \${preset} en línea.`
    ],
    cyberpunk: [
      `Curva de frecuencias \${preset} cargada en el ecualizador.`,
      `Perfil \${preset} inyectado en el bus de audio.`
    ]
  },

  shutdown_scheduled: {
    animada: [
      `¡Apagado programado para las \${target}! Aprovecha el tiempo que queda.`,
      `¡Listo! La PC se apagará a las \${target}. ¡A gozar mientras tanto!`
    ],
    directa: [
      `Apagado programado a las \${target}.`,
      `PC programada para apagarse a las \${target}.`
    ],
    calida: [
      `Apagaré la PC a las \${target} con mucho gusto. Aún tienes tiempo.`,
      `Apagado programado para las \${target}. Disfruta mientras tanto.`
    ],
    copiloto_rally: [
      `¡Apagado programado para las \${target}! ¡Última ronda!`,
      `¡Temporizador listo! La PC se apaga a las \${target}.`
    ],
    locutor_fm: [
      `¡Apagado programado para las \${target}! Sigue disfrutando mientras tanto.`,
      `¡Anunciamos el cierre: la PC se apagará a las \${target}!`
    ],
    formal: [
      `Apagado automático programado para las \${target}.`,
      `Apagado programado correctamente para las \${target}.`
    ],
    zen: [
      `La PC se apagará a las \${target}, con serenidad.`,
      `Todo llega a su hora: apagado a las \${target}.`
    ],
    conductor: [
      `Apagado del sistema programado para las \${target}.`,
      `Temporizador de apagado fijado a las \${target}.`
    ],
    jarvis: [
      `Protocolo de apagado programado para las \${target}, señor.`,
      `Apagado automático agendado a las \${target}.`
    ],
    cyberpunk: [
      `Secuencia de apagado agendada para las \${target}.`,
      `Temporizador de poweroff fijado a las \${target}.`
    ]
  },

  shutdown_cancelled: {
    animada: [
      `¡Apagado cancelado! ¡Seguimos con la fiesta!`,
      `¡Falsa alarma! La PC sigue encendida y la música continúa.`
    ],
    directa: [
      `Apagado cancelado.`,
      `Apagado automático anulado.`
    ],
    calida: [
      `Apagado cancelado. Seguimos disfrutando.`,
      `Todo sigue en marcha, con gusto.`
    ],
    copiloto_rally: [
      `¡Apagado cancelado! ¡Seguimos en partida!`,
      `¡Tiempo extra! La PC sigue encendida.`
    ],
    locutor_fm: [
      `¡Cancelado el apagado! La emisión continúa.`,
      `¡Seguimos en el aire, la PC no se apaga!`
    ],
    formal: [
      `Apagado automático cancelado.`,
      `Apagado programado anulado correctamente.`
    ],
    zen: [
      `Apagado cancelado. El momento presente continúa.`,
      `La PC sigue aquí, con calma.`
    ],
    conductor: [
      `Apagado del sistema cancelado.`,
      `Temporizador de apagado anulado.`
    ],
    jarvis: [
      `Apagado cancelado, señor. Sistema en línea.`,
      `Protocolo de apagado abortado.`
    ],
    cyberpunk: [
      `Secuencia de apagado abortada.`,
      `Poweroff cancelado en el sistema.`
    ]
  },

  shutdown_now: {
    animada: [
      `¡Apagando la PC ahora mismo! ¡Hasta la próxima fiesta!`,
      `¡Se acabó la juerga por hoy! Apagando la computadora.`
    ],
    directa: [
      `Apagando la PC ahora.`,
      `Ejecutando apagado inmediato.`
    ],
    calida: [
      `Apagando la PC con cariño. ¡Que descanses!`,
      `Hora de descansar. Apago la computadora por ti.`
    ],
    copiloto_rally: [
      `¡Fin de la partida! Apagando la PC.`,
      `¡Última jugada! Apagado inmediato en marcha.`
    ],
    locutor_fm: [
      `¡Nos despedimos por hoy! Apagando la PC.`,
      `¡Fin de la emisión! Apagando el equipo.`
    ],
    formal: [
      `Iniciando el apagado de la PC de inmediato.`,
      `Apagado del equipo en curso.`
    ],
    zen: [
      `Es hora de descansar. Apagando la PC con calma.`,
      `La pantalla se apaga, el descanso comienza.`
    ],
    conductor: [
      `Ejecutando apagado del sistema.`,
      `Apagado inmediato de la PC.`
    ],
    jarvis: [
      `Apagando el sistema, señor. Hasta pronto.`,
      `Ejecutando protocolo de apagado.`
    ],
    cyberpunk: [
      `Power off ejecutado. Desconectando terminal.`,
      `Apagado total de la interfaz en curso.`
    ]
  }
};

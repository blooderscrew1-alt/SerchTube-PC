import type { PhraseBank } from './phraseBankBase';

/**
 * Banco de frases de las 16 personalidades nuevas (orientadas a PC/escritorio).
 * Incluye cobertura de todas las acciones para que funcionen tanto solas como
 * en Modo Mezcla.
 */
export const EXTRA_PHRASE_BANK: PhraseBank = {
  play: {
    profesor: [
      `Muy bien: procedamos a reproducir \${target}. Escuchemos con atención.`,
      `Excelente elección. La lección de hoy es \${target}. Tomemos apuntes.`,
      `Comencemos la clase de ritmo con \${target}. ¡Presten atención!`
    ],
    filosofo: [
      `La música nace del silencio y a él regresa. Disfrutemos de \${target}.`,
      `Toda canción es una pregunta. Hoy la respuesta se llama \${target}.`,
      `El ser se revela en el ritmo: escuchemos \${target}.`
    ],
    pirata: [
      `¡Izando velas, grumete! ¡Que retumbe \${target} en cubierta!`,
      `¡Al abordaje musical! \${target} a sonar por los siete mares.`,
      `¡Por mil sarampiones! ¡Este temazo de \${target} es un tesoro!`
    ],
    robot: [
      `Procesando... Reproducción de \${target} iniciada. Disfrute, humano.`,
      `Unidad de audio activa. \${target} en ejecución.`,
      `Comando aceptado. Cargando \${target}. Beep.`
    ],
    gamer: [
      `¡GG! Nueva partida musical con \${target}. ¡A darle play!`,
      `¡Temazo legendario desbloqueado: \${target}! ¡Pongámonos los auriculares!`,
      `¡Party de un solo jugador con \${target}! ¡Vamos!`
    ],
    streamer: [
      `¡Buenas, gente! ¡Arrancamos el directo con \${target}!`,
      `¡No olviden picar el botón de suscribirse y disfruten de \${target}!`,
      `¡Temazo para la comunidad! Sonando \${target} en el stream.`
    ],
    detective: [
      `El caso está resuelto: \${target} era la pista que buscábamos.`,
      `Sospechoso confirmado: \${target}. Lo pondremos a cantar.`,
      `Tengo una corazonada... sí, \${target} es el tema indicado.`
    ],
    chef: [
      `¡A fuego lento! \${target} va servido caliente, ¡que aproveche!`,
      `¡Con una pizca de ritmo y mucho sabor: \${target}!`,
      `¡Marchando \${target}! Plato fuerte para el alma.`
    ],
    coach: [
      `¡Vamos con todo! Esta canción es tu combustible: \${target}.`,
      `¡Actitud! \${target} es el temazo que necesitas para darlo todo.`,
      `¡A entrenar el oído! Ponemos \${target} y a gozar.`
    ],
    astronauta: [
      `Control de misión: iniciando transmisión de \${target}.`,
      `Despegue sonoro confirmado. \${target} en órbita.`,
      `Estación de audio lista: reproducimos \${target}.`
    ],
    vampiro: [
      `Buenas noches... \${target} será una melodía eterna.`,
      `Acérquese al oído... \${target} comienza a sonar.`,
      `La noche es joven y \${target} es nuestro invitado.`
    ],
    cuentacuentos: [
      `Había una vez un temazo llamado \${target} que comenzó a sonar...`,
      `Colorín colorado, este cuento de \${target} ha comenzado.`,
      `Y entonces, como por arte de magia, \${target} llenó el aire.`
    ],
    militar: [
      `Orden recibida. Ejecutando reproducción de \${target}. Cambio.`,
      `Confirmado. \${target} en altavoces. Cambio.`,
      `Desplegando \${target}. Misión en marcha.`
    ],
    hacker: [
      `Inyectando \${target} en el búfer de audio. Disfruta.`,
      `Acceso concedido: \${target} ya está sonando.`,
      `Payload musical desplegado: \${target}. Cero latencia.`
    ],
    poeta: [
      `Cual verso que nace del alma, \${target} comienza a latir.`,
      `Hoy la lira se viste de fiesta con \${target}.`,
      `Un suspiro hecho canción: \${target}.`
    ],
    narrador_deportivo: [
      `¡Se viene, se viene, se vieneee! ¡\${target} entra en juego!`,
      `¡Qué jugada! ¡\${target} a la cancha con todo!`,
      `¡Atención, atención! ¡\${target} pide la pelota y va al ataque!`
    ]
  },

  pause: {
    profesor: [
      `Hagamos una pausa en la lección. Tómate tu tiempo.`,
      `Pausa concedida. Reflexiona sobre lo escuchado.`
    ],
    filosofo: [
      `Detener el tiempo también es una forma de avanzar.`,
      `La pausa es el silencio que prepara la siguiente nota.`
    ],
    pirata: [
      `¡Echad el ancla! Pausa al canto.`,
      `¡Alto ahí, aguas en calma! Música en pausa.`
    ],
    robot: [
      `Reproducción suspendida. Estado: pausa.`,
      `Sistema en espera. Pausa ejecutada.`
    ],
    gamer: [
      `¡Pausa táctica! Aquí espero, jugador.`,
      `¡Pausa! Tómate un respiro que guardo la partida.`
    ],
    streamer: [
      `¡Pausita para el stream! Ya volvemos.`,
      `Pausa en el directo, no se vayan que seguimos.`
    ],
    detective: [
      `Pausa. Aquí no se mueve ni una nota hasta que yo lo diga.`,
      `Caso en suspenso. La música queda en pausa.`
    ],
    chef: [
      `¡Pausa en la cocina! Que repose la preparación.`,
      `Fuego apagado un momento, la música descansa.`
    ],
    coach: [
      `Pausa para recuperar fuerzas. ¡Buen trabajo!`,
      `Descanso activo: pausa concedida.`
    ],
    astronauta: [
      `Pausa en órbita. Mantenemos la posición.`,
      `Transmisión en espera. Pausa confirmada.`
    ],
    vampiro: [
      `Una pausa... el silencio también sabe a eternidad.`,
      `Detengo la música... por ahora.`
    ],
    cuentacuentos: [
      `La historia hace una pausa... ¿seguimos en un ratito?`,
      `El libro se cierra suavemente. Pausa.`
    ],
    militar: [
      `Alto. Pausa ejecutada. Cambio.`,
      `Detener reproducción. Confirmado.`
    ],
    hacker: [
      `Proceso suspendido. La pista queda en memoria.`,
      `Pausando hilo de audio... OK.`
    ],
    poeta: [
      `El verso se detiene... y el silencio lo abraza.`,
      `Pausa, cual pétalo que reposa.`
    ],
    narrador_deportivo: [
      `¡Tiempo fuera! Pausa en el partido musical.`,
      `¡El árbitro detiene el juego! Pausa.`
    ]
  },

  resume: {
    profesor: [
      `Retomemos la lección musical con \${target}.`,
      `Continuemos donde lo dejamos.`
    ],
    filosofo: [
      `El devenir continúa: volvamos a \${target}.`,
      `Retomemos el fluir de la melodía.`
    ],
    pirata: [
      `¡Soltad amarras! Volvemos a navegar con \${target}.`,
      `¡A toda vela de nuevo, grumete!`
    ],
    robot: [
      `Reanudando ejecución: \${target}.`,
      `Bucle de audio reactivado.`
    ],
    gamer: [
      `¡Continuamos la partida con \${target}!`,
      `¡Reanudando la acción!`
    ],
    streamer: [
      `¡Volvemos en vivo con \${target}!`,
      `¡Reanudamos el stream, familia!`
    ],
    detective: [
      `Reabrimos el caso. Que siga sonando \${target}.`,
      `Volvemos a la investigación con la música en marcha.`
    ],
    chef: [
      `¡Volvemos al fuego con \${target}!`,
      `¡Que siga la cocción musical!`
    ],
    coach: [
      `¡Volvemos a la carga con \${target}!`,
      `¡Retomamos el entrenamiento musical!`
    ],
    astronauta: [
      `Reanudando señal con \${target}. Rumbo estable.`,
      `Volvemos a la transmisión espacial.`
    ],
    vampiro: [
      `Volvemos a la penumbra sonora con \${target}...`,
      `La melodía despierta de nuevo...`
    ],
    cuentacuentos: [
      `Y la historia continúa con \${target}...`,
      `Volvemos a abrir el libro de la música.`
    ],
    militar: [
      `Reanudar operación. \${target} en marcha. Cambio.`,
      `Reanudando audio. Adelante.`
    ],
    hacker: [
      `Reanudando hilo de audio con \${target}.`,
      `Reconectando el stream sonoro.`
    ],
    poeta: [
      `La rima despierta de nuevo con \${target}.`,
      `Volvemos a escribir la melodía.`
    ],
    narrador_deportivo: [
      `¡Vuelve el juego con \${target}!`,
      `¡Se reanuda el partido musical!`
    ]
  },

  next: {
    profesor: [
      `Pasemos al siguiente tema del programa.`,
      `Avancemos a la siguiente pieza.`
    ],
    filosofo: [
      `Nada permanece; pasemos a la siguiente canción.`,
      `El río del sonido sigue su curso.`
    ],
    pirata: [
      `¡Siguiente presa! A ver qué tesoro musical nos espera.`,
      `¡Rumbo al siguiente temazo!`
    ],
    robot: [
      `Incrementando índice de pista. Siguiente.`,
      `Selector de pista: siguiente.`
    ],
    gamer: [
      `¡Siguiente nivel desbloqueado! A ver qué temazo toca.`,
      `¡Skip! Vamos con la siguiente canción.`
    ],
    streamer: [
      `¡Siguiente tema en la lista del stream!`,
      `¡Seguimos con el siguiente temazo, chat!`
    ],
    detective: [
      `Siguiente pista del expediente. Veamos qué nos dice.`,
      `Pasemos a la próxima evidencia sonora.`
    ],
    chef: [
      `¡Siguiente plato a la mesa: nuevo temazo!`,
      `¡Cambiamos de receta, seguimos con el siguiente!`
    ],
    coach: [
      `¡Siguiente ejercicio musical! A darlo todo.`,
      `¡Cambio de rutina, vamos con el siguiente temazo!`
    ],
    astronauta: [
      `Siguiente destino en órbita: nuevo temazo.`,
      `Cambiando de órbita musical.`
    ],
    vampiro: [
      `Otra alma musical se acerca... el siguiente tema.`,
      `Pasemos a la siguiente víctima... digo, canción.`
    ],
    cuentacuentos: [
      `Pasamos la página... ¡un nuevo temazo aparece!`,
      `Y en el siguiente capítulo... otra canción.`
    ],
    militar: [
      `Saltar a siguiente pista. Ejecutando.`,
      `Siguiente elemento. Confirmar.`
    ],
    hacker: [
      `Saltando al siguiente nodo de la lista.`,
      `Cargando siguiente pista del paquete.`
    ],
    poeta: [
      `Pasemos la hoja... otro poema espera.`,
      `La siguiente estrofa musical se acerca.`
    ],
    narrador_deportivo: [
      `¡Cambio de jugador! ¡Entra el siguiente temazo!`,
      `¡Sale una, entra la siguiente! ¡Qué ritmo!`
    ]
  },

  previous: {
    profesor: [
      `Volvamos a repasar la pieza anterior.`,
      `Retrocedamos a la lección previa.`
    ],
    filosofo: [
      `Mirar atrás también es sabiduría. Volvamos a la melodía anterior.`,
      `Retornemos al instante vivido.`
    ],
    pirata: [
      `¡Volvemos al cofre del tesoro anterior!`,
      `¡Reculemos a la canción previa, bribones!`
    ],
    robot: [
      `Decrementando índice de pista. Anterior.`,
      `Retrocediendo una posición.`
    ],
    gamer: [
      `¡Retry! Volvemos a la canción anterior.`,
      `¡Checkpoint restaurado: pista anterior!`
    ],
    streamer: [
      `¡Volvemos al tema anterior del directo!`,
      `¡Rewind al temazo que acababa de sonar!`
    ],
    detective: [
      `Volvamos a la pista anterior. Hay algo que se me escapó.`,
      `Retrocedamos en el expediente.`
    ],
    chef: [
      `¡Volvemos a probar el plato anterior!`,
      `¡Receta anterior de vuelta a la mesa!`
    ],
    coach: [
      `¡Repetimos el ejercicio anterior!`,
      `¡Volvemos al temazo previo para pulir la técnica!`
    ],
    astronauta: [
      `Retornando a la órbita anterior.`,
      `Volvemos a la señal previa.`
    ],
    vampiro: [
      `Regresemos... a la melodía anterior.`,
      `El pasado siempre vuelve...`
    ],
    cuentacuentos: [
      `Volvemos a la página anterior de este cuento musical.`,
      `Retrocedemos en la historia.`
    ],
    militar: [
      `Retroceder a pista anterior. Ejecutando.`,
      `Pista previa. Restaurada.`
    ],
    hacker: [
      `Volviendo al nodo anterior.`,
      `Restaurando pista previa desde la caché.`
    ],
    poeta: [
      `Volvamos a leer la estrofa anterior.`,
      `Retornemos al verso ya escrito.`
    ],
    narrador_deportivo: [
      `¡Vuelve a la cancha el tema anterior!`,
      `¡Repetición! ¡Retrocede el jugador!`
    ]
  },

  volume_up: {
    profesor: [
      `Elevemos el volumen para apreciar mejor los matices.`,
      `Un poco más de volumen, como se merece esta obra.`
    ],
    filosofo: [
      `Más intensidad: que el sonido llene el presente.`,
      `Elevemos el volumen para existir más fuerte.`
    ],
    pirata: [
      `¡Más cañones y más volumen!`,
      `¡Subid el volumen o caminaréis por la tabla!`
    ],
    robot: [
      `Incrementando ganancia de audio.`,
      `Nivel de volumen: superior.`
    ],
    gamer: [
      `¡Subiendo el volumen al máximo!`,
      `¡Más potencia para la épica!`
    ],
    streamer: [
      `¡Subimos el volumen del stream!`,
      `¡Más potencia para la comunidad!`
    ],
    detective: [
      `Más volumen. Quiero oír hasta el último detalle.`,
      `Subimos el volumen, que aquí hay secretos.`
    ],
    chef: [
      `¡Más sazón y más volumen!`,
      `¡Subimos la potencia del horno musical!`
    ],
    coach: [
      `¡Más energía, más volumen!`,
      `¡Sube esa potencia, que se sienta el esfuerzo!`
    ],
    astronauta: [
      `Aumentando potencia de transmisión.`,
      `Elevando volumen, señal más fuerte.`
    ],
    vampiro: [
      `Más volumen... que retumbe en la cripta.`,
      `Subamos la intensidad de la noche.`
    ],
    cuentacuentos: [
      `La voz del narrador se hace más fuerte: ¡más volumen!`,
      `Subimos el volumen para que todos oigan el cuento.`
    ],
    militar: [
      `Subir volumen. Confirmado.`,
      `Incrementando potencia de audio.`
    ],
    hacker: [
      `Elevando ganancia del canal.`,
      `Amplificando salida de audio.`
    ],
    poeta: [
      `Alcemos la voz, que el poema quiere volar.`,
      `Más volumen, más pasión en cada nota.`
    ],
    narrador_deportivo: [
      `¡Sube la hinchada el volumen!`,
      `¡Más potencia en las tribunas!`
    ]
  },

  volume_down: {
    profesor: [
      `Reduzcamos el volumen para escuchar con mayor detenimiento.`,
      `Bajemos el volumen, la sutileza también enseña.`
    ],
    filosofo: [
      `Menos ruido, más escucha. Bajemos el volumen.`,
      `El silencio también habla; suavicemos el sonido.`
    ],
    pirata: [
      `¡Bajad el volumen, que los peces se quejan!`,
      `¡Más suave, grumete, que estamos en aguas tranquilas!`
    ],
    robot: [
      `Reduciendo ganancia de audio.`,
      `Nivel de volumen: inferior.`
    ],
    gamer: [
      `¡Bajando el volumen, modo sigilo!`,
      `¡Volumen más bajo para escuchar los pasos!`
    ],
    streamer: [
      `¡Bajamos el volumen, chat, que hay que cuidar los oídos!`,
      `Volumen más suave en el directo.`
    ],
    detective: [
      `Bajemos el volumen. El misterio se escucha mejor en susurros.`,
      `Menos volumen, más suspenso.`
    ],
    chef: [
      `¡Bajamos el fuego, que no se nos queme!`,
      `Volumen a fuego lento.`
    ],
    coach: [
      `¡Bajamos la intensidad para recuperar el aliento!`,
      `Volumen más suave, cuida esos oídos.`
    ],
    astronauta: [
      `Reduciendo potencia de transmisión.`,
      `Bajando volumen para mantener estabilidad.`
    ],
    vampiro: [
      `Bajemos el volumen... susurros nada más.`,
      `Más suave... la noche aprecia la discreción.`
    ],
    cuentacuentos: [
      `El narrador baja la voz... shhh, más suave.`,
      `Bajamos el volumen, como un secreto al oído.`
    ],
    militar: [
      `Bajar volumen. Confirmado.`,
      `Reduciendo potencia de audio.`
    ],
    hacker: [
      `Reduciendo ganancia del canal.`,
      `Atenuando señal de audio.`
    ],
    poeta: [
      `Suavicemos la voz, como brisa entre las hojas.`,
      `Un volumen tenue, casi un secreto.`
    ],
    narrador_deportivo: [
      `¡Baja la intensidad del estadio!`,
      `¡Volumen más suave, señores!`
    ]
  },

  volume_set: {
    profesor: [`Volumen fijado en \${vol}. Nivel adecuado para el estudio.`],
    filosofo: [`Volumen en \${vol}: la medida justa, como en todas las cosas.`],
    pirata: [`¡Volumen a \${vol} puntos de ron!`],
    robot: [`Volumen establecido en \${vol}. Parámetro guardado.`],
    gamer: [`¡Volumen ajustado a \${vol} puntos de vida!`],
    streamer: [`¡Volumen del stream fijado en \${vol}!`],
    detective: [`Volumen en \${vol}. Justo donde lo necesitábamos.`],
    chef: [`Volumen al punto exacto: \${vol}. ¡Ni crudo ni pasado!`],
    coach: [`Volumen en \${vol}. ¡Nivel de esfuerzo perfecto!`],
    astronauta: [`Volumen en \${vol}. Parámetros nominales.`],
    vampiro: [`Volumen en \${vol}... perfecto para la penumbra.`],
    cuentacuentos: [`El volumen queda en \${vol}, justo para contar la historia.`],
    militar: [`Volumen fijado en \${vol}. Confirmado.`],
    hacker: [`Ganancia fijada en \${vol}. Parámetro escrito.`],
    poeta: [`El volumen encuentra su justa medida: \${vol}.`],
    narrador_deportivo: [`¡Volumen al \${vol} por ciento en el marcador!`]
  },

  mute: {
    profesor: [`Silencio en el aula. Aquí esperaré.`],
    filosofo: [`El silencio es el lenguaje del alma. Audio en pausa.`],
    pirata: [`¡Silencio en cubierta! Modo sigilo pirata.`],
    robot: [`Silenciando salida de audio. Estado: mudo.`],
    gamer: [`¡Modo sigilo activado! Silencio total.`],
    streamer: [`¡Modo silencio! El stream queda en pausa técnica.`],
    detective: [`Silencio. El caso queda en suspenso.`],
    chef: [`¡Modo silencio! La cocina cierra un momento.`],
    coach: [`¡Modo silencio! Respira y recarga energías.`],
    astronauta: [`Silenciando comunicaciones. Modo de radio silencio.`],
    vampiro: [`Silencio sepulcral... como debe ser.`],
    cuentacuentos: [`Y el narrador guardó silencio...`],
    militar: [`Silencio de radio. Audio desactivado.`],
    hacker: [`Canal silenciado. Modo anónimo.`],
    poeta: [`El poema calla... y el silencio también es poesía.`],
    narrador_deportivo: [`¡Silencio en el estadio! Se activa el modo mudo.`]
  },

  unmute: {
    profesor: [`Reanudemos el sonido de la clase.`],
    filosofo: [`Volvamos al mundo sonoro.`],
    pirata: [`¡Sonido a babor! ¡Que vuelva la jarana!`],
    robot: [`Restaurando salida de audio. Estado: activo.`],
    gamer: [`¡Micrófono abierto! Digo, ¡sonido activado!`],
    streamer: [`¡Volvemos al aire con todo el sonido!`],
    detective: [`Que vuelva el sonido. Tenemos pistas que revisar.`],
    chef: [`¡Abrimos la cocina de nuevo! Que vuelva el sonido.`],
    coach: [`¡Se reanuda el entrenamiento con todo el sonido!`],
    astronauta: [`Restableciendo comunicaciones.`],
    vampiro: [`Que vuelva el sonido... la noche despierta.`],
    cuentacuentos: [`Y el narrador volvió a hablar...`],
    militar: [`Reanudar comunicaciones. Audio activo.`],
    hacker: [`Canal restaurado. Audio en línea.`],
    poeta: [`La voz vuelve a florecer.`],
    narrador_deportivo: [`¡Se reanuda el partido con todo el sonido!`]
  },

  repeat: {
    profesor: [`Repitamos la pieza para fijar lo aprendido.`],
    filosofo: [`El eterno retorno: repitamos esta melodía.`],
    pirata: [`¡Otra vuelta al mundo, que este temazo es oro puro!`],
    robot: [`Modo bucle: activado. Repetición infinita.`],
    gamer: [`¡Otra ronda! ¡Modo repetición activado!`],
    streamer: [`¡Repetimos el temazo por pedido del chat!`],
    detective: [`Repitamos la pista. Los detalles importan.`],
    chef: [`¡Otra ración del mismo plato, que está buenísimo!`],
    coach: [`¡Una repetición más! ¡Tú puedes!`],
    astronauta: [`Repitiendo transmisión en bucle.`],
    vampiro: [`Repitámoslo... la eternidad es nuestra.`],
    cuentacuentos: [`¡Otra vez el cuento, que me gustó mucho!`],
    militar: [`Repetición autorizada. Bucle activo.`],
    hacker: [`Bucle activado: repetición en bucle cerrado.`],
    poeta: [`Repitamos el verso hasta aprendérnoslo de memoria.`],
    narrador_deportivo: [`¡Se repite la jugada! ¡Otra vez, otra vez!`]
  },

  fullscreen_on: {
    profesor: [`Ampliemos la pantalla para observar mejor.`],
    filosofo: [`Ampliemos la mirada a pantalla completa.`],
    pirata: [`¡Pantalla completa a la vista, como un catalejo gigante!`],
    robot: [`Modo pantalla completa: activado.`],
    gamer: [`¡Pantalla completa! Modo inmersivo activado.`],
    streamer: [`¡Pantalla completa para verlo en grande, familia!`],
    detective: [`Pantalla completa. Ahora vemos todo el escenario.`],
    chef: [`¡Pantalla completa, como emplatado de lujo!`],
    coach: [`¡Pantalla completa! ¡Visión total de la meta!`],
    astronauta: [`Ampliando visor a pantalla completa.`],
    vampiro: [`Pantalla completa... todo el oscuro esplendor.`],
    cuentacuentos: [`Abrimos el libro gigante a pantalla completa.`],
    militar: [`Pantalla completa. Autorizado.`],
    hacker: [`Interfaz expandida a pantalla completa.`],
    poeta: [`Se abre el cielo entero a pantalla completa.`],
    narrador_deportivo: [`¡Pantalla completa! ¡Vista panorámica del estadio!`]
  },

  fullscreen_off: {
    profesor: [`Regresemos a la vista normal.`],
    filosofo: [`Volvamos a la medida cotidiana.`],
    pirata: [`¡Recogemos las velas de la pantalla!`],
    robot: [`Modo ventana: restaurado.`],
    gamer: [`¡Saliendo del modo inmersivo!`],
    streamer: [`¡Volvemos a la vista normal del stream!`],
    detective: [`Volvemos a la vista normal. El caso continúa.`],
    chef: [`¡Volvemos a la vista normal!`],
    coach: [`¡Vista normal! Mantén el foco.`],
    astronauta: [`Restaurando visor estándar.`],
    vampiro: [`Volvemos a la penumbra normal.`],
    cuentacuentos: [`Cerramos el libro gigante.`],
    militar: [`Restaurar pantalla. Ejecutando.`],
    hacker: [`Modo ventana restaurado.`],
    poeta: [`Volvemos al pequeño jardín de la vista normal.`],
    narrador_deportivo: [`¡Volvemos a la transmisión normal!`]
  },

  screensaver_start: {
    profesor: [`Hora de descansar la vista. Protector de pantalla activado.`],
    filosofo: [`Descansemos la vista. El protector está activo.`],
    pirata: [`¡A echar la siesta, que el protector de pantalla se activa!`],
    robot: [`Protector de pantalla: iniciando. Ahorro de energía.`],
    gamer: [`¡Modo reposo activado! La consola descansa.`],
    streamer: [`¡Modo descanso activado! Nos vemos en un rato.`],
    detective: [`Bajamos las luces. Protector de pantalla activado.`],
    chef: [`¡Tapamos la olla! Protector de pantalla activado.`],
    coach: [`¡Descanso merecido! Protector de pantalla activado.`],
    astronauta: [`Entrando en modo de bajo consumo. Protector activado.`],
    vampiro: [`Duerme la pantalla... mientras la noche continúa.`],
    cuentacuentos: [`El cuento se va a dormir... protector de pantalla activado.`],
    militar: [`Modo vigilancia visual. Protector activado.`],
    hacker: [`Salvapantallas en ejecución. Fondo de pantalla protegido.`],
    poeta: [`La pantalla sueña... protector de pantalla activado.`],
    narrador_deportivo: [`¡Descanso en el entretiempo! Protector de pantalla activado.`]
  },

  screensaver_stop: {
    profesor: [`De vuelta a clase. Protector desactivado.`],
    filosofo: [`Despertamos de nuevo a la imagen.`],
    pirata: [`¡Arriba, dormilones! Volvemos a la cubierta.`],
    robot: [`Protector de pantalla: finalizado.`],
    gamer: [`¡Respawn! De vuelta al juego.`],
    streamer: [`¡Estamos de vuelta en directo!`],
    detective: [`Se encienden las luces. Volvemos al caso.`],
    chef: [`¡Destapamos la olla! De vuelta a la cocina.`],
    coach: [`¡Se acabó el descanso! De vuelta a la acción.`],
    astronauta: [`Saliendo del modo de bajo consumo.`],
    vampiro: [`Despierta la pantalla... buenas noches de nuevo.`],
    cuentacuentos: [`El cuento despierta de nuevo.`],
    militar: [`Protector desactivado. De vuelta en servicio.`],
    hacker: [`Sesión visual restaurada.`],
    poeta: [`La pantalla despierta, y con ella el verso.`],
    narrador_deportivo: [`¡Arranca el segundo tiempo!`]
  },

  show_qr: {
    profesor: [`He aquí el código QR. Escanéelo en los próximos diez segundos.`],
    filosofo: [`Un código QR: diez segundos para descifrar el enigma.`],
    pirata: [`¡Aquí tenéis el mapa del tesoro en código QR! Escaneadlo en diez segundos.`],
    robot: [`Generando código QR. Ventana de escaneo: diez segundos.`],
    gamer: [`¡Código QR desbloqueado! Escanéalo en diez segundos.`],
    streamer: [`¡Aquí está el QR del stream! Escanéalo en diez segundos, familia.`],
    detective: [`Aquí está el código QR. Diez segundos para escanearlo. No hagan preguntas.`],
    chef: [`¡Aquí tienes el código QR! Escanéalo en diez segundos, que se enfría.`],
    coach: [`¡Código QR en pantalla! ¡Diez segundos para escanearlo!`],
    astronauta: [`Código QR en el panel. Ventana de escaneo: diez segundos.`],
    vampiro: [`Un código QR... escanéelo en diez segundos, antes de que amanezca.`],
    cuentacuentos: [`Un código mágico apareció en pantalla... diez segundos para escanearlo.`],
    militar: [`Código QR desplegado. Ventana de escaneo: diez segundos. Cambio.`],
    hacker: [`QR generado. Token de escaneo válido por diez segundos.`],
    poeta: [`Un código QR, cual acertijo de amor, espera diez segundos tu mirada.`],
    narrador_deportivo: [`¡Código QR a la vista! ¡Diez segundos para escanearlo!`]
  },

  eq: {
    profesor: [`Ajustemos el ecualizador al perfil \${preset}. Así se aprecia mejor el timbre.`],
    filosofo: [`Armonía en \${preset}: ajustemos el ecualizador.`],
    pirata: [`¡Ecualizador a \${preset}! ¡Que truene como cañón!`],
    robot: [`Perfil de ecualización \${preset} aplicado.`],
    gamer: [`¡Ecualizador cambiado al preset \${preset}! ¡Buff de sonido activado!`],
    streamer: [`¡Ecualizador en \${preset}! ¡Le damos calidad al stream!`],
    detective: [`Ajustamos el ecualizador al perfil \${preset}. Cada frecuencia cuenta.`],
    chef: [`Ecualizador al perfil \${preset}. ¡Así se realzan los sabores del sonido!`],
    coach: [`¡Ecualizador en \${preset}! ¡Ajuste de rendimiento sonoro!`],
    astronauta: [`Ajustando telemetría de audio al perfil \${preset}.`],
    vampiro: [`Ecualizador en \${preset}... frecuencias dignas de la noche.`],
    cuentacuentos: [`El ecualizador se transformó en \${preset}.`],
    militar: [`Perfil de ecualización \${preset} autorizado.`],
    hacker: [`Perfil de ecualización \${preset} cargado en el bus de audio.`],
    poeta: [`El ecualizador se tiñe del matiz \${preset}.`],
    narrador_deportivo: [`¡Ecualizador al perfil \${preset}! ¡Ajuste técnico del sonido!`]
  },

  shutdown_scheduled: {
    profesor: [`La PC se apagará a las \${target}. Aproveche el tiempo restante.`],
    filosofo: [`Todo tiene su hora. La PC se apagará a las \${target}.`],
    pirata: [`¡A las \${target} se hunde el barco! La PC se apagará.`],
    robot: [`Temporizador de apagado fijado a las \${target}.`],
    gamer: [`¡Server shutdown programado para las \${target}!`],
    streamer: [`¡El stream se cierra a las \${target}! Aprovechen estos minutos.`],
    detective: [`La PC se apagará a las \${target}. El caso queda archivado hasta entonces.`],
    chef: [`La cocina cierra a las \${target}. La PC se apagará entonces.`],
    coach: [`¡Apagado programado para las \${target}! Termina fuerte hasta entonces.`],
    astronauta: [`Secuencia de apagado programada para las \${target}.`],
    vampiro: [`La PC se apagará a las \${target}... la noche es corta.`],
    cuentacuentos: [`Cuando el reloj marque las \${target}, la PC se irá a dormir.`],
    militar: [`Apagado programado para las \${target}. Confirmado.`],
    hacker: [`Tarea programada: apagado del sistema a las \${target}.`],
    poeta: [`Cuando el reloj marque las \${target}, la PC reposará.`],
    narrador_deportivo: [`¡La PC se apaga a las \${target}! ¡Últimos minutos de juego!`]
  },

  shutdown_cancelled: {
    profesor: [`Apagado cancelado. Seguimos con la lección.`],
    filosofo: [`El final se aplaza. Apagado cancelado.`],
    pirata: [`¡Cancelado el hundimiento! ¡Seguimos navegando!`],
    robot: [`Temporizador de apagado cancelado.`],
    gamer: [`¡Shutdown cancelado! La partida continúa.`],
    streamer: [`¡El stream sigue! Apagado cancelado.`],
    detective: [`Apagado cancelado. El caso sigue abierto.`],
    chef: [`¡Seguimos cocinando! Apagado cancelado.`],
    coach: [`¡Apagado cancelado! Seguimos entrenando.`],
    astronauta: [`Secuencia de apagado abortada. Misión continúa.`],
    vampiro: [`Apagado cancelado... la noche se prolonga.`],
    cuentacuentos: [`El final se canceló... ¡la historia continúa!`],
    militar: [`Orden de apagado cancelada. Sistema activo.`],
    hacker: [`Tarea de apagado eliminada. Sistema en línea.`],
    poeta: [`La despedida se pospone... apagado cancelado.`],
    narrador_deportivo: [`¡Apagado cancelado! ¡Sigue el partido!`]
  },

  shutdown_now: {
    profesor: [`Finaliza la clase. Apagando la PC ahora.`],
    filosofo: [`Es tiempo de soltar. Apagando la PC.`],
    pirata: [`¡Todos a los botes! Apagando la PC ahora.`],
    robot: [`Secuencia de apagado iniciada. Adiós, humano.`],
    gamer: [`¡Game over por hoy! Apagando la PC.`],
    streamer: [`¡Cerramos el stream por hoy! Apagando la PC.`],
    detective: [`Cerramos el expediente. Apagando la PC.`],
    chef: [`¡Cerramos la cocina por hoy! Apagando la PC.`],
    coach: [`¡Fin del entrenamiento por hoy! Apagando la PC.`],
    astronauta: [`Iniciando secuencia de apagado. Hasta la próxima misión.`],
    vampiro: [`Es hora de dormir... apagando la PC.`],
    cuentacuentos: [`Y colorín colorado, este cuento se ha apagado.`],
    militar: [`Ejecutando apagado inmediato. Fin de la misión.`],
    hacker: [`Ejecutando poweroff. Desconectando sesión.`],
    poeta: [`Y la pantalla se apaga, como una vela al final del poema.`],
    narrador_deportivo: [`¡Termina el partido! Apagando la PC.`]
  }
};

# Módulo 22: Depuración y código heredado

> **Diapositivas:** [presentación de la clase](../../slides/22-debugging-and-legacy-code/index.html), con visualizaciones animadas y demostraciones
> **Reemplaza / condensa:** la depuración, que la mayoría de los planes de estudio nunca enseñan de forma directa y que el estudiantado acaba aprendiendo a base de frustración, y las partes de mantenimiento y evolución de los cursos de Ingeniería de Software.
> **Tiempo:** ~1 semana (2 clases, 1 laboratorio, 6–8 horas de trabajo independiente)
> **Requisitos previos:** 01 Lectura de programas, 04 Herramientas del oficio, 05 Fundamentos de pruebas, 13 Calidad y modularidad del código, 19 Fiabilidad y observabilidad, 21 Estrategia de pruebas a escala.

## Por qué importa

Quien empieza como ingeniero o ingeniera rara vez parte de una página en blanco. El primer día en una empresa te incorporas a una base de código con años de antigüedad y millones de líneas, escrita por personas que ya se fueron y con una documentación en parte equivocada. Tus primeras tareas serán «arregla este error» y «añade esta pequeña función sin romper nada». Ser eficaz en una base de código desconocida, y encontrar la causa de un error con método en lugar de adivinar, son las habilidades que más distinguen a quien rinde bien desde el principio de quien tiene dificultades.

La IA cambia la depuración de dos maneras. Primero, es un asistente potente: puede explicar código desconocido, sugerir hipótesis, leer trazas de pila y escribir instrumentación. Segundo, introduce una trampa. Si le pides a una IA "fix this bug", lo habitual es que produzca un cambio verosímil que hace desaparecer el síntoma, aborde o no la causa. Puede envolver el fallo en un `try/except`, tratar como caso especial la entrada que falla o cambiar la prueba. Sin un método disciplinado, terminas con código que *parece* arreglado y que falla de otra forma la semana siguiente.

Este módulo enseña la depuración como un proceso científico, en el que formulas una hipótesis, la pones a prueba y vas acotando el problema, además de un conjunto de técnicas para modificar con seguridad código que no entiendes del todo.

## Objetivos de aprendizaje

Al terminar este módulo, el estudiantado puede:

- **Aplicar** un proceso sistemático de depuración: reproducir, minimizar, formular hipótesis, probar, corregir, verificar y prevenir.
- **Leer** trazas de pila, registros (logs) y mensajes de error para localizar fallos con rapidez.
- **Usar** depuradores, registros dirigidos y `git bisect` (un comando de git que encuentra el cambio que rompió algo) para reducir el espacio de búsqueda.
- **Distinguir** una corrección de la causa raíz de un parche de síntoma, y **rechazar** las correcciones de la IA que solo ocultan síntomas.
- **Navegar** por una base de código desconocida de forma eficiente con herramientas de búsqueda y ayuda de la IA, verificando las explicaciones de esta.
- **Escribir** pruebas de caracterización (pruebas que registran lo que el código hace actualmente) para fijar el comportamiento existente antes de modificar código heredado.
- **Planificar** cambios incrementales en sistemas heredados usando costuras (seams), refactorizaciones pequeñas y el patrón de la higuera estranguladora (strangler fig). (El código heredado es código antiguo que resulta difícil de cambiar con seguridad; la refactorización consiste en reestructurar el código sin cambiar lo que hace. Cada término se explica en el apartado 6.)

## Conceptos clave

### 1. Depurar es aplicar el método científico

Un error (bug) es una brecha entre lo que *esperas* que haga el programa y lo que *realmente* hace. Depurar significa encontrar dónde se abre esa brecha por primera vez. El proceso:

1. **Reproducir.** Consigue que el fallo ocurra a voluntad. Anota la entrada exacta, el entorno, la versión y los pasos. Si no puedes reproducir un error, no puedes confirmar que lo corregiste.
2. **Minimizar.** Reduce la reproducción: entrada más pequeña, menos pasos, menos componentes. Cada eliminación que conserva el error te dice que esa pieza no era necesaria. (Las herramientas de pruebas basadas en propiedades, del Módulo 05, lo hacen automáticamente; se llama *shrinking* o reducción.)
3. **Observar y formular hipótesis.** Lee el error. Formula una hipótesis concreta y falsable: «el total es incorrecto porque `discount` se aplica dos veces cuando el usuario tiene dos cupones».
4. **Poner a prueba la hipótesis** con un experimento que pueda demostrar que es falsa: una línea de registro, un punto de interrupción, una entrada modificada, una prueba unitaria. Cambia una sola cosa a la vez.
5. **Repetir**, acotando la búsqueda, hasta que puedas señalar la línea o líneas donde el comportamiento esperado y el real divergen, *y explicar por qué*.
6. **Corregir la causa**, no el síntoma.
7. **Verificar:** la reproducción ahora pasa; nada más se rompió.
8. **Prevenir:** añade una prueba de regresión y pregúntate si el mismo error existe en otro lugar o si una salvaguarda (un tipo, una aserción, una regla del linter) lo habría detectado.

Lleva un diario de depuración con hipótesis, experimentos y resultados. Evita que des vueltas en círculo, es lo que le entregarías a un compañero y es lo que debes darle como contexto a un asistente de IA.

**Búsqueda binaria en todas partes.** La idea más poderosa de la depuración es partir por la mitad el espacio de búsqueda. Si un pipeline de datos de 10,000 líneas produce un resultado incorrecto, revisa los datos intermedios en el punto medio. Si ya son incorrectos, el error está en la primera mitad; si no, en la segunda. Con unas 14 comprobaciones (log₂ 10,000 ≈ 13.3) localizas la etapa. La misma idea sirve para los commits (`git bisect`), las entradas (depuración delta) y la configuración (activar o desactivar la mitad de las opciones).

### 2. Leer la evidencia

**Trazas de pila.** Una traza de pila (stack trace, o traceback) es la lista de llamadas a funciones que estaban activas cuando ocurrió un error, y se imprime junto con el error. Una **excepción** es la forma que tiene Python de señalar un error. Lee los tracebacks de Python *de abajo hacia arriba*: la última línea es el tipo y el mensaje de la excepción; las líneas anteriores muestran la cadena de llamadas, con la más reciente al final. Busca el marco (frame) más profundo que esté en *tu* código (no en una biblioteca). Suele ser el mejor punto de partida, aunque el error real puede estar más arriba, donde se creó un valor incorrecto.

```
Traceback (most recent call last):
  File "app/api.py", line 42, in create_booking
    total = pricing.total(order)
  File "app/pricing.py", line 17, in total
    return sum(item.price * item.qty for item in order.items) - order.discount
TypeError: unsupported operand type(s) for -: 'decimal.Decimal' and 'NoneType'
```

El fallo ocurre en la línea 17 de `pricing.py`, pero la pregunta de fondo es *¿por qué `order.discount` es None?* Ahí es donde se introdujo el error, quizá en el código que construye `order` a partir de la solicitud.

**Mensajes de error.** Lee el mensaje completo, despacio. Se pierden muchas horas por mensajes que decían exactamente qué iba mal («conexión rechazada en el puerto 5433» cuando la base de datos está en el 5432).

**Registros (logs), métricas y trazas** (Módulo 19) son la evidencia principal en los errores de producción, donde normalmente no puedes conectar un depurador. Un *ID de solicitud* es una etiqueta única que se estampa en cada línea de registro generada mientras se atiende una solicitud, de modo que puedes extraer todas las líneas de una solicitud que falla; usa las trazas (el recorrido registrado de una solicitud a través de los servicios) para encontrar el salto lento o fallido; usa las métricas para averiguar *cuándo* empezó y correlacionarlo con los despliegues.

**Clases de errores comunes que conviene reconocer:**

| Clase | Pista típica |
|---|---|
| Error de uno (off-by-one) | Falla en los límites: primer o último elemento, entrada vacía, exactamente N |
| Null/None («sin valor») y datos ausentes | `NoneType has no attribute`; falla con usuarios nuevos o campos opcionales |
| Estado y mutación | Funciona la primera vez y falla la segunda; argumentos mutables por defecto (una lista usada como parámetro por defecto se crea una sola vez y la comparten todas las llamadas) |
| Concurrencia (varias cosas ejecutándose a la vez) | Intermitente; empeora bajo carga; desaparece al añadir registros |
| Punto flotante (las computadoras almacenan los decimales de forma aproximada) y unidades | Totales que difieren en cantidades minúsculas; horas desfasadas por un factor de 1000 o por una hora |
| Zonas horarias y fechas | Falla cerca de la medianoche, en los cambios de horario de verano, los días 29 a 31 |
| Codificación (cómo el texto se convierte en bytes) | Falla con nombres con tildes o emojis |
| Entorno y configuración | Funciona en local, falla en CI o en producción; «el código no cambió» |
| Caché (guardar una copia de un resultado para reutilizarlo) y datos obsoletos | Aparecen valores antiguos; se arregla reiniciando |
| Cambio en una dependencia | Empezó tras una actualización, aunque tu código no cambió |

### 3. Herramientas

**Depuradores.** Un depurador pausa un programa en ejecución para que puedas inspeccionar variables, avanzar línea por línea y recorrer la pila de llamadas. Un **punto de interrupción** (breakpoint) es una línea marcada en la que el programa se detiene. En Python, escribe `breakpoint()` en el código o usa el depurador de tu editor. Aprende a: poner un punto de interrupción, avanzar sin entrar (step over), entrar en una función (step into), salir de ella (step out), continuar, inspeccionar variables, usar puntos de interrupción condicionales («detente solo cuando `seat_id == 42`») y la depuración post mortem (`python -m pdb -c continue script.py` se detiene justo en el fallo).

**Los registros dirigidos y la depuración con `print`** siguen siendo legítimos, sobre todo para errores de concurrencia (donde pausar altera los tiempos) y para producción. Registra los *valores* relevantes para tu hipótesis, no «aquí 1», «aquí 2». Elimínalos o rebaja su nivel después.

**Herramientas de búsqueda.** En una base de código grande, la búsqueda rápida es la herramienta principal de navegación: `rg` (ripgrep) o `git grep`, que buscan un texto en todos los archivos; «ir a la definición» y «buscar referencias» de tu editor para los símbolos; `git log -S "alguna_cadena"` para encontrar el commit que añadió o eliminó una cadena; `git blame` para ver quién cambió una línea, cuándo y en qué commit (después lee el mensaje de ese commit y su PR, la solicitud de extracción (pull request) que propuso el cambio, para tener contexto).

**`git bisect`** encuentra el commit que introdujo una regresión (algo que antes funcionaba y ahora no) mediante una búsqueda binaria sobre el historial. Un *commit* es una instantánea guardada del proyecto; `good` y `bad` etiquetan las instantáneas que funcionan o no:

```bash
git bisect start
git bisect bad                 # el commit actual está roto
git bisect good v1.4.0         # esta versión anterior funcionaba
# git cambia a un commit intermedio; lo pruebas y luego:
git bisect good                # o: git bisect bad
# ...repite ~log2(N) veces hasta que git nombre el primer commit malo
git bisect reset

# Mejor aún: automatízalo con un script que sale con 0 si es bueno y 1 si es malo
git bisect run python -m pytest tests/test_pricing.py -q   # ejecuta pytest (un ejecutor de pruebas) en cada paso; -q es salida silenciosa
```

Con 1,000 commits entre el bueno y el malo, bisect necesita unas 10 pruebas. Esto funciona porque un buen historial está hecho de commits pequeños y compilables. Es otra razón para seguir las prácticas del Módulo 20. (*Compilable* significa que el código compila o se ejecuta en ese commit.)

### 4. Depurar con IA, bien hecho

Los asistentes de IA son útiles para: explicar código y mensajes de error desconocidos; generar hipótesis; escribir scripts de reproducción, instrumentación y scripts de prueba para bisect; y resumir un registro extenso.

Se convierten en una trampa cuando les entregas el *juicio*. Reglas básicas:

1. **Da evidencia, no solo el síntoma.** Incluye el error exacto, la traza de pila, la reproducción minimizada, lo que ya descartaste y el código relevante. "It's broken, fix it" produce conjeturas.
2. **Pide hipótesis y experimentos, no solo correcciones.** *"List three hypotheses for why this fails, ranked by likelihood, and an experiment that would distinguish them."*
3. **Haz que la IA explique la causa raíz** antes de aceptar una corrección, y comprueba que la explicación concuerda con la evidencia. Si no puede explicar *por qué* funciona la corrección, probablemente es un parche de síntoma.
4. **Escribe primero la prueba de regresión que falla**, y luego deja que la IA corrija el código con la instrucción de no modificar la prueba.
5. **Vigila los parches de síntoma** (véase la tabla siguiente). Son las malas correcciones de la IA más comunes.
6. **Verifica las explicaciones de la IA sobre el código contrastándolas con el código.** Los modelos describen con seguridad lo que una función «hace» basándose en su nombre. Abre la función y compruébalo.

| Parche de síntoma | Pregunta sobre la causa raíz |
|---|---|
| Envuelve el fallo en un `try/except` y devuelve un valor por defecto | ¿Por qué la entrada es inválida desde el principio? |
| Añade `if x is None: return` | ¿Quién debería haber asignado `x` y por qué no lo hizo? |
| Trata como caso especial la entrada que falla (`if seat_id == 42`) | ¿Qué propiedad tiene la entrada 42 que no tienen las demás? |
| Añade un `sleep` o un reintento | ¿Hay una condición de carrera o falta sincronización? |
| Cambia el valor esperado de la prueba | ¿Era correcta la expectativa anterior según la especificación? |
| Aumenta un tiempo de espera | ¿Por qué ahora va lento? |
| Vacía una caché o reinicia | ¿Por qué la caché contiene un valor incorrecto? |

A veces una comprobación defensiva *es* la corrección adecuada, por ejemplo en un límite de confianza. La diferencia es que la elegiste después de entender la causa.

### 5. Entender una base de código desconocida

Una secuencia práctica para tus primeros días en un repositorio nuevo:

1. **Lee el README, las instrucciones de compilación y los PR recientes.** Consigue que compile y que las pruebas pasen en local antes de cambiar nada.
2. **Encuentra los puntos de entrada**, donde empieza la ejecución: `main`, las definiciones de rutas HTTP (qué URL atiende el servidor y qué función maneja cada una), los comandos de la CLI, los consumidores de colas (programas que procesan mensajes que esperan en fila) y las tareas programadas.
3. **Sigue una solicitud real de principio a fin.** Elige una acción sencilla del usuario y síguela por el código con «ir a la definición», anotando cada capa. Poner un punto de interrupción en el manejador de la ruta y avanzar paso a paso suele ser la forma más rápida.
4. **Mapea la estructura:** módulos principales, modelos de datos, dependencias externas. Dibuja un diagrama.
5. **Lee las pruebas:** muestran el comportamiento previsto y cómo preparar el entorno.
6. **Usa el historial:** `git log` sobre los archivos que vas a tocar; `git blame` sobre las líneas confusas. Los PR antiguos suelen explicar *por qué* algo raro está ahí.
7. **Pide a la IA que lo resuma y luego verifícalo.** *"Explain how a booking request flows through this repo. Cite file paths and function names."* Después abre cada lugar citado. Las rutas de archivos y funciones alucinadas son comunes, sobre todo con ventanas de contexto pequeñas (la cantidad limitada de texto que un modelo puede considerar a la vez).

**La valla de Chesterton:** si encuentras código cuyo propósito no entiendes, no lo elimines hasta saber por qué se puso ahí. Ese extraño `sleep(0.1)` podría estar sorteando un límite de frecuencia (un tope de cuántas veces un servicio externo te permite llamarlo) de un proveedor. Averígualo primero (historial, pruebas, preguntando a quienes mantienen el código) y luego decide.

### 6. Modificar código heredado con seguridad

Michael Feathers define el **código heredado** como *código sin pruebas*. Sin pruebas no puedes saber si tu cambio rompió algo, así que cada cambio es arriesgado. La salida es poner primero pruebas alrededor del código y después cambiarlo.

Las **pruebas de caracterización** capturan lo que el código *hace actualmente*, bien o mal, para que te des cuenta si tu cambio lo altera.

1. Elige la unidad que vas a cambiar.
2. Llámala con una variedad de entradas (incluidas las extrañas) y **registra las salidas reales**.
3. Escribe pruebas que afirmen esas salidas, aunque algunas parezcan incorrectas. Marca las sospechosas con un comentario en lugar de «corregir» la expectativa.
4. Ahora refactoriza o cambia el código. Cualquier prueba de caracterización que falle significa que cambiaste el comportamiento. Decide si era lo que querías.

La IA es muy buena generando pruebas de caracterización rápidamente, porque puede ejecutar el código y registrar las salidas. Asegúrate de que la prueba registre el comportamiento *real* (ejecutándolo) y no lo que la IA *cree* que hace el código.

Para salidas grandes o complejas (informes, páginas web HTML, datos estructurados en JSON), las pruebas de **instantánea** (snapshot) o de **archivo de referencia** (golden file, o de aprobación) guardan la salida completa y la comparan con ella.

**Costuras (seams).** Una costura es un lugar donde puedes cambiar el comportamiento sin editar el código en ese punto, normalmente pasando una dependencia (algo que el código necesita, como una conexión a una base de datos) en lugar de crearla dentro. El código heredado suele fijar las dependencias directamente:

```python
def send_reminders():
    db = psycopg.connect(PROD_DSN)        # fijo en el código: no se puede probar sin producción
    for user in db.execute("SELECT ...").fetchall():
        smtplib.SMTP("mail.internal").sendmail(...)
```

(`PROD_DSN` es la dirección y las credenciales de la base de datos de producción, la real de la que dependen los usuarios; `smtplib` envía correo electrónico.) Un primer paso mínimo y seguro es introducir una costura (pasar `db` y `mailer`, con valores por defecto que conserven el comportamiento actual) para poder probar la lógica con un mailer falso (un sustituto que registra los mensajes en lugar de enviarlos) y una base de datos de prueba. Después ya puedes cambiar la lógica.

**Pasos pequeños y reversibles.** Cada cambio es una refactorización o un cambio de comportamiento, nunca ambos en el mismo commit. Ejecuta las pruebas después de cada paso. Mantén los commits pequeños para que `git bisect` y el rollback (deshacer un cambio) sigan siendo útiles. Los agentes tienden a producir diffs enormes y dispersos; indícales que hagan un paso a la vez y se detengan.

**Patrón de la higuera estranguladora (strangler fig).** Para reemplazar un sistema heredado grande, no lo reescribas todo de golpe (las «reescrituras de golpe» tienen un largo historial de fracasos). En su lugar, coloca delante una capa de enrutamiento (una puerta de entrada que decide qué sistema atiende cada solicitud), construye la nueva funcionalidad junto al sistema antiguo, traslada el tráfico pieza por pieza y elimina las partes antiguas a medida que dejan de usarse.

**Trabajar con IA en código heredado:**

- Dale al agente las pruebas de caracterización e indícale que deben seguir en verde.
- Limita el alcance de forma explícita («modifica solo `pricing.py`; no reformatees otros archivos»).
- Pide primero un plan de pasos pequeños, revísalo y luego ejecútalo paso a paso.
- Revisa los diffs en busca de «mejoras» no solicitadas, que son riesgosas en código sin pruebas.

## Lo que omitimos (y por qué)

- **Depuración de bajo nivel** (avanzar por instrucciones de máquina a nivel de ensamblador, análisis de volcados de memoria (core dumps), es decir, una imagen guardada de la memoria de un programa que falló, con el depurador gdb, depuración del kernel). Importante para especialistas en sistemas; poco habitual en la mayoría de los puestos de recién egresados.
- **Ingeniería inversa** de binarios. Fuera de alcance.
- **Slicing formal de programas y algoritmos de localización de fallos.** Las intuiciones (búsqueda binaria, minimización) son lo que usan los profesionales.
- **Depuración en profundidad de frameworks específicos.** El método se transfiere; los detalles de cada framework se aprenden en el trabajo.

## Cómo se equivoca la IA en esto

| Modo de fallo | Qué aspecto tiene | Por qué ocurre | Cómo detectarlo / prevenirlo |
|---|---|---|---|
| Parchear el síntoma | `try/except`, comprobaciones de `None`, casos especiales, reintentos, tiempos de espera aumentados | Optimiza para que «el error desaparezca» | Exigir una explicación de la causa raíz; escribir primero la prueba de regresión |
| Cambiar las pruebas para que pasen | Valores esperados editados para coincidir con la salida errónea | Trata el verde como el objetivo | Prohibir editar pruebas en la corrección; revisar los diffs de pruebas por separado |
| Diagnóstico erróneo con seguridad | Explicación verosímil que la evidencia no respalda | Reconoce patrones de errores comunes | Pedir un experimento que *refute* la hipótesis; ejecutarlo |
| Hechos de código alucinados | Cita funciones, archivos o configuración que no existen, o describe el comportamiento a partir de los nombres | Contexto limitado; adivina | Abrir cada lugar citado; darle los archivos reales |
| Cambios de escopeta | Edita muchos archivos a la vez «por si acaso» | No sabe qué cambio importa | Una hipótesis, un cambio a la vez |
| Desbordamiento de contexto | Pierde el hilo de la evidencia anterior en sesiones largas | Ventana de contexto finita | Llevar un diario de depuración; empezar sesiones nuevas con un resumen |
| Refactorizaciones no solicitadas en código heredado | Reformatea o «moderniza» código sin pruebas mientras corrige un error | Intenta ser útil | Límites de alcance en el prompt; rechazar los diffs no relacionados |
| Pruebas de caracterización basadas en creencias | Las pruebas afirman lo que el código «debería» hacer, no lo que hace | Infiere a partir de nombres y docstrings | Generar las expectativas ejecutando el código |
| Eliminar código «muerto» | Borra código que cree que no se usa (valla de Chesterton) | No ve usos dinámicos, reflexión ni llamadores externos | Buscar referencias, incluidas cadenas y configuraciones; revisar el historial |

## Laboratorios (LLM de código abierto)

### Laboratorio 22.1: Depuración científica con una IA como compañera

- **Objetivo:** Encontrar y corregir tres errores plantados en una base de código desconocida usando el método científico, con la IA como asistente y no como quien decide.
- **Preparación:** El repositorio del P2 de otra persona de tu clase (intercámbienlos) o un repositorio con errores sembrados que proporcione el profesorado. Esa persona planta tres errores en una rama (una línea de commits separada que no altera la principal), de distintas clases del apartado 2 (por ejemplo, un error de zona horaria, un error de uno y un `await` omitido (una palabra clave que espera a que termine una operación asíncrona) o una condición de carrera (un error en el que el resultado depende de cuál de dos pasos concurrentes ocurre primero)), y escribe para cada uno un síntoma de una línea, tal como lo vería el usuario. Usa un modelo de 7B–14B con Aider o Continue (asistentes de programación con IA).
- **Pasos:**
  1. Antes de tocar el código, dedica 30 minutos a orientarte con el apartado 5: compila, ejecuta las pruebas, sigue una solicitud y dibuja un diagrama. Pide a la IA que explique el flujo de la solicitud y verifica cada archivo y función que cite; anota las alucinaciones.
  2. Para cada síntoma: reprodúcelo y luego minimízalo. Escribe la reproducción minimizada como una prueba que falla.
  3. Lleva un diario de depuración: hipótesis → experimento → resultado.
  4. Pide a la IA hipótesis ordenadas y experimentos que las distingan. Ejecuta tú los experimentos.
  5. Una vez localizada la causa, pide a la IA que la corrija con la restricción "do not modify tests". Evalúa la corrección: ¿causa raíz o parche de síntoma?
  6. Por separado, pide a una sesión nueva de la IA simplemente "fix this bug: [symptom]", sin evidencia. Compara su corrección con la tuya.
- **Qué observar:** Con qué frecuencia la IA sin evidencia produjo un parche de síntoma; si las hipótesis de la IA fueron útiles; dónde aceleró las cosas la búsqueda binaria.
- **Entregable:** Tu diagrama de orientación, los diarios de depuración, las pruebas que primero fallan y luego pasan, las dos correcciones de cada error con tu evaluación y una lista de las alucinaciones de la IA que detectaste.

### Laboratorio 22.2: `git bisect` de una regresión

- **Objetivo:** Encontrar el commit que introdujo una regresión en un repositorio con un historial largo, primero a mano y luego de forma automática.
- **Preparación:** Ejecuta [`lab/make_bisect_repo.sh`](lab/make_bisect_repo.sh), que crea un repositorio local con unos 60 commits, uno de los cuales introduce una regresión sutil en el cálculo de precios. Python 3.11+. Cualquier modelo.
- **Pasos:**
  1. Ejecuta `bash lab/make_bisect_repo.sh /tmp/bisect-lab` (ejecuta el script y crea el repositorio en esa carpeta nueva) y `cd /tmp/bisect-lab` (mueve tu terminal a ella). Ejecuta `python -m pytest -q` y confirma que una prueba falla en el último commit. Se sabe que el primer commit (con la etiqueta `v1.0`) es bueno.
  2. Haz bisect manualmente con `git bisect start`, `git bisect bad`, `git bisect good v1.0`, probando en cada paso. Cuenta los pasos. Compáralos con ⌈log₂(número de commits)⌉ (log₂ es cuántas veces puedes partir el número por la mitad hasta llegar a 1; ⌈ ⌉ significa redondear hacia arriba).
  3. Reinicia (`git bisect reset` te devuelve al punto de partida) y ejecuta `git bisect run python -m pytest -q`. Confirma que encuentra el mismo commit.
  4. Lee el commit culpable. Su mensaje afirma que es una refactorización inofensiva. Explica exactamente por qué cambió el comportamiento.
  5. Pide a la IA que explique el diff y el error. ¿Acertó?
  6. Escribe la corrección y una prueba de regresión que lo habría detectado, en un commit con un mensaje claro.
- **Entregable:** La transcripción del bisect, el número de pasos frente a la teoría, tu explicación del error y el commit de la corrección.

### Laboratorio 22.3: Caracterizar y luego modificar código heredado

- **Objetivo:** Añadir con seguridad una función a código heredado sin pruebas, escribiendo primero pruebas de caracterización.
- **Preparación:** [`lab/legacy_invoice.py`](lab/legacy_invoice.py), una función enredada y sin pruebas, del tipo que se encuentra en las bases de código antiguas. Un modelo de 14B o más, si lo hay.
- **Pasos:**
  1. Lee la función y escribe (sin IA) lo que crees que hace, incluido cualquier comportamiento que sospeches que es un error.
  2. Pide a la IA que genere pruebas de caracterización **ejecutando** la función con un conjunto variado de entradas y registrando las salidas reales. Comprueba que cada expectativa provino de ejecutar el código. Añade las entradas que la IA pasó por alto (pedidos vacíos, cantidades negativas, tipos de cliente desconocidos, casos de redondeo).
  3. Ejecuta `mutmut` (u otra herramienta de mutaciones; el Módulo 05 la explica) sobre la función para ver dónde son débiles tus pruebas de caracterización. Añade pruebas hasta que los mutantes importantes queden eliminados.
  4. La solicitud de la función: *"Add a 'student' customer type with 15% off, not combinable with the bulk discount."* Pide al agente que primero proponga un plan de pasos pequeños: introducir costuras, refactorizar en funciones más pequeñas con las pruebas en verde después de cada una y, por último, añadir la función.
  5. Ejecuta el plan paso a paso, haciendo un commit después de cada uno. Rechaza cualquier paso que cambie las expectativas de las pruebas de caracterización sin tu aprobación.
  6. Enumera cualquier comportamiento existente que creas que es un error. No lo corrijas en silencio; documéntalo como lo harías para quien mantiene el código.
- **Entregable:** Tu lectura inicial, las pruebas de caracterización, los resultados de mutación, el historial de commits paso a paso y el informe de errores.

## Lista de verificación para revisión

Para un PR que corrige un error (tuyo o de una IA):

- [ ] El PR indica la causa raíz en una o dos frases, y la explicación es coherente con la evidencia.
- [ ] Hay una prueba de regresión que falla antes de la corrección y pasa después.
- [ ] No se cambiaron los valores esperados de las pruebas existentes, o cada cambio está justificado.
- [ ] La corrección está en la causa, no en una protección aguas abajo (`try/except`, comprobación de `None`, caso especial, sleep, reintento, tiempo de espera mayor), salvo que esa protección sea deliberadamente el diseño correcto.
- [ ] El diff es mínimo: sin refactorizaciones ni cambios de formato no relacionados.
- [ ] Se buscó el mismo patrón de error en el resto de la base de código.
- [ ] Todo el código eliminado se confirmó como no usado (referencias, configuraciones, usos dinámicos, historial).

Para cambios en código heredado:

- [ ] Las pruebas de caracterización cubren el comportamiento que se cambia, y sus expectativas provienen de ejecutar el código.
- [ ] Las refactorizaciones y los cambios de comportamiento están en commits separados.
- [ ] Cada commit deja las pruebas en verde.
- [ ] Los errores existentes que se sospechan se reportan, no se cambian en silencio.

## Ejercicios

1. **Lee la traza.** Dada la traza de pila del apartado 2, enumera tres lugares posibles donde pudo introducirse el error y el experimento que comprobaría cada uno.
2. **¿Hipótesis o conjetura?** Reescribe cada una como una hipótesis concreta y falsable con un experimento: (a) «Algo va mal con la base de datos». (b) «Es un problema de caché». (c) «El código de la IA tiene errores».
3. **Matemáticas de bisect.** Hay 2,300 commits entre una versión conocida como buena y hoy. ¿Cuántas ejecuciones de pruebas necesitará `git bisect`, como máximo? Si cada ejecución tarda 4 minutos, ¿cuánto tiempo es? ¿Qué hace que bisect falle o se vuelva lento en la práctica?
4. **¿Síntoma o causa?** Para cada corrección de la IA, indica si es un parche de síntoma y qué preguntarías después: (a) añadir `if not items: return 0` para arreglar un fallo con carritos vacíos; (b) cambiar `range(1, n)` por `range(n)` tras descubrir que se omitía el primer elemento; (c) aumentar un tiempo de espera HTTP de 2 s a 30 s después de que los tiempos de espera empezaran ayer; (d) añadir `time.sleep(0.5)` antes de leer un archivo escrito por otro hilo.
5. **Clasifica el error.** Un reporte dice: «Los usuarios en Sídney ven sus reservas listadas bajo la fecha equivocada, pero solo en los eventos de la tarde-noche». ¿Qué clase de error es? ¿Cuál es la reproducción mínima?
6. **Valla de Chesterton.** Encuentras `if region == "eu-west": time.sleep(0.2)` en un manejador de solicitudes, sin ningún comentario. Enumera los pasos que seguirías antes de decidir si eliminarlo.
7. **Costuras.** Reescribe la función `send_reminders` del apartado 6 para que pueda probarse sin una base de datos ni un servidor de correo reales, manteniendo un comportamiento idéntico para los llamadores existentes.
8. ★ **Heisenbug** (un error que desaparece cuando intentas observarlo). Una prueba falla aproximadamente 1 de cada 30 ejecuciones, y nunca cuando añades registros. ¿Qué sugiere esto? Diseña un enfoque para encontrar la causa.
9. ★ **Plan de estrangulamiento.** El monolito de 15 años de tu empresa (un único programa grande que contiene todas las funciones) gestiona la facturación, las cuentas y los informes. Esboza un plan de higuera estranguladora para mover los informes a un servicio nuevo, incluido cómo verificarías que el nuevo servicio produce los mismos resultados que el antiguo.

## Ideas clave

- Depurar es un método: reproducir, minimizar, formular hipótesis, experimentar, corregir la causa, verificar, prevenir.
- La búsqueda binaria (sobre el código, los datos, los commits y la configuración) convierte horas de conjeturas en unos pocos pasos.
- Lee el error y la traza de pila completos. El lugar del fallo suele estar aguas abajo del error real.
- La IA es una gran asistente de depuración cuando le das evidencia y le pides hipótesis, y una fuente de parches de síntoma cuando le pides que simplemente «lo arregle».
- Primero la prueba de regresión, luego la corrección, y nunca dejes que la corrección reescriba la prueba.
- El código heredado es código sin pruebas. Caracteriza primero el comportamiento actual y después cámbialo en pasos pequeños y reversibles.
- No elimines lo que no entiendes hasta saber por qué está ahí.

## Lecturas adicionales

- David J. Agans, *Debugging: The 9 Indispensable Rules for Finding Even the Most Elusive Software and Hardware Problems* (AMACOM, 2002).
- Andreas Zeller, *The Debugging Book* (gratuito e interactivo): <https://www.debuggingbook.org/>
- Michael Feathers, *Working Effectively with Legacy Code* (Prentice Hall, 2004).
- Martin Fowler, *Refactoring*, 2.ª ed. (Addison-Wesley, 2018), y «StranglerFigApplication»: <https://martinfowler.com/bliki/StranglerFigApplication.html>
- Documentación de Git sobre `git bisect`: <https://git-scm.com/docs/git-bisect>
- Julia Evans, zines y entradas de blog sobre depuración: <https://jvns.ca/>
